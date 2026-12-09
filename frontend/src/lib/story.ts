/* Plain-language reading of a game, computed from the model's output. */
import type { Contrib, CurvePoint, MatchSummary, Role, Side } from "./api";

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
    lo: (side === "red" ? -x.pp : x.pp) - 1.96 * x.se_pp,
    hi: (side === "red" ? -x.pp : x.pp) + 1.96 * x.se_pp,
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

/** One champion's gold conversion, for the win-condition panel (Draft, Live and match history share it). */
export interface WCEntry { champ: string; role: Role; tags: string[]; value: number; se: number; sure: boolean }

/** Marksmen are the only class whose higher gold conversion survived the model audit. */
export const isMarksman = (e: { tags: string[] }) => e.tags.includes("Marksman");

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
