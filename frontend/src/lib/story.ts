/* Plain-language reading of a game, computed from the model's output. */
import type { ChampRead, Contrib, CurvePoint, DraftMinute, LaneSwing, MatchSummary, Role, Side } from "./api";

export type StoryKey = "comeback" | "dominated" | "leadLost" | "behindEarly" | "decidedLate";

/** One label per game, from the team's win chance between min 8 and 20. */
export function storyOf(m: MatchSummary): StoryKey | null {
  if (!m.curve?.length) return null;
  const ps = m.curve.map((c) => (m.side === "red" ? 1 - c.p : c.p));
  const lo = Math.min(...ps), hi = Math.max(...ps), last = ps[ps.length - 1];
  if (m.win) {
    if (lo < 0.4) return "comeback";
    if (last >= 0.7) return "dominated";
    return "decidedLate";
  }
  if (hi > 0.6) return "leadLost";
  if (last <= 0.3) return "behindEarly";
  return "decidedLate";
}

export interface LaneEffect {
  role: Role;
  pp: number;       // win-chance points for the viewer's team
  lo: number;       // 95% range, in the same points
  hi: number;
  sure: boolean;
  goldK: number;    // lane gold lead for the viewer's team, in thousands
}

export const lanesFor = (c: CurvePoint | undefined, side: Side): LaneEffect[] =>
  (c?.contribs ?? []).map((x: Contrib) => ({
    role: x.rol,
    pp: side === "red" ? -x.pp : x.pp,
    lo: side === "red" ? -x.hi : x.lo,
    hi: side === "red" ? -x.lo : x.hi,
    sure: x.identificado,
    goldK: side === "red" ? -x.val_k : x.val_k,
  }));

export interface Verdict {
  win: boolean | null;
  minute: number;
  /** the team's win chance at that minute */
  lastP: number;
  decisive: LaneEffect | null;   // null = no lane stood out by the last evaluated minute
  mine: LaneEffect | null;
  swing: { from: number; to: number; delta: number; p0: number; p1: number } | null;
}

const STANDS_OUT = 3; // win-chance points

/** Which lane explains the result, judged at the last minute the model evaluates. */
export function verdictOf(curve: CurvePoint[], side: Side, win: boolean | null, myRole: string): Verdict {
  const last = curve[curve.length - 1];
  const lanes = lanesFor(last, side);
  let decisive: LaneEffect | null = null;
  if (lanes.length && win != null) {
    const pick = [...lanes].sort((a, b) => (win ? b.pp - a.pp : a.pp - b.pp))[0];
    if (win ? pick.pp >= STANDS_OUT : pick.pp <= -STANDS_OUT) decisive = pick;
  }
  const ps = curve.map((c) => (side === "red" ? 1 - c.p_blue : c.p_blue));
  let swing: Verdict["swing"] = null;
  for (let i = 1; i < ps.length; i++) {
    const d = (ps[i] - ps[i - 1]) * 100;
    if (!swing || Math.abs(d) > Math.abs(swing.delta)) swing = { from: curve[i - 1].landmark, to: curve[i].landmark, delta: d, p0: ps[i - 1], p1: ps[i] };
  }
  return {
    win,
    minute: last?.landmark ?? 0,
    lastP: ps[ps.length - 1] ?? 0.5,
    decisive,
    mine: lanes.find((l) => l.role === myRole) ?? null,
    swing,
  };
}

/** A draft at one minute, from the viewer's side. */
export interface Read {
  m: number;
  /** win chance with every lane even; `goldK` is the team lead the viewer needs to make it 50/50 */
  even: (TPoint & { goldK: number }) | null;
  lanes: (LaneSwing & { mine: string; theirs: string })[];   // biggest swing first
  mine: ChampRead[]; theirs: ChampRead[];
}
export const readFor = (d: DraftMinute, side: Side): Read => {
  const red = side === "red", e = d.even;
  return {
    m: d.m,
    even: e && (red ? { m: d.m, p: 1 - e.p, lo: 1 - e.hi, hi: 1 - e.lo, goldK: -e.gold_k } : { m: d.m, p: e.p, lo: e.lo, hi: e.hi, goldK: e.gold_k }),
    lanes: d.lanes.map((l) => ({ ...l, mine: red ? l.red : l.blue, theirs: red ? l.blue : l.red })).sort((a, b) => b.pp - a.pp),
    mine: red ? d.red : d.blue,
    theirs: red ? d.blue : d.red,
  };
};

/** The lane that can move the game the most, with a second one when the model can't tell them apart. */
export const watched = (r: Read) => {
  const [a, b] = [...r.lanes].sort((x, y) => (y.top ?? 0) - (x.top ?? 0) || y.pp - x.pp);
  return !a ? [] : a.top != null && a.top < 0.75 && b ? [a, b] : [a];
};

/** Rival champions that usually get ahead in gold in their lanes, most first. */
export const snowballers = (r: Read) =>
  r.theirs.filter((c) => (c.lead ?? 0) >= 150).sort((a, b) => b.lead! - a.lead!).slice(0, 2);

/** "usually +350 gold, swingy lane": how a champion's lane usually goes, when it stands out. */
export function laneNote(c: ChampRead | undefined, t: { usual: (g: string) => string; swingy: string; steady: string }): string {
  if (!c) return "";
  const out: string[] = [];
  if (c.lead != null && Math.abs(c.lead) >= 100) out.push(t.usual(`${c.lead > 0 ? "+" : "−"}${Math.abs(c.lead)}`));
  if (c.vol != null && c.vol >= 1.1) out.push(t.swingy);
  if (c.vol != null && c.vol <= 0.9) out.push(t.steady);
  return out.join(", ");
}

/** A champion's classes without the one its role already names ("Support, Support"). */
export const classes = (tags: string[], roleLabel: string) =>
  tags.filter((t) => t.toLowerCase() !== roleLabel.toLowerCase());

/** One evaluated minute, from your team's side. */
export interface TPoint { m: number; p: number; lo: number; hi: number }
/** Ahead or behind only when the whole range is on that side of the coin flip. */
export const standing = (p: TPoint): "ahead" | "behind" | "even" => (p.lo > 0.5 ? "ahead" : p.hi < 0.5 ? "behind" : "even");

/** The minute an arrow key, Home or End leads to; null for any other key. */
export function stepKey(e: KeyboardEvent, from: number, last: number): number | null {
  let n: number;
  if (e.key === "ArrowRight" || e.key === "ArrowUp") n = Math.min(from + 1, last);
  else if (e.key === "ArrowLeft" || e.key === "ArrowDown") n = Math.max(from - 1, 0);
  else if (e.key === "Home") n = 0;
  else if (e.key === "End") n = last;
  else return null;
  e.preventDefault();
  return n;
}
