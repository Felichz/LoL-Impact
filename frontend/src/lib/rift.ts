/* Where things are on the map. Units are the 512 x 512 grid of the traced minimap.
   Lines run from the blue base (bottom left) to the red base (top right). */
import { lanes, type Pt } from "./riftData";
import type { Role, Side } from "./api";

export const PAD = 20;             // air around the map, so the fountains are drawn whole
export const VB = 512 + 2 * PAD;   // side of the padded viewBox
/** A map coordinate as a percentage of the padded box. */
export const pctOf = (v: number) => ((v + PAD) / VB) * 100;

/** Moves a line sideways; d > 0 moves it toward the centre of the map. */
function offset(pts: Pt[], d: number): Pt[] {
  const n = pts.map((_, i): Pt => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
    return [-ty / l, tx / l];
  });
  const mid = Math.floor(pts.length / 2);
  const s = Math.sign(n[mid][0] * (256 - pts[mid][0]) + n[mid][1] * (256 - pts[mid][1])) || 1;
  return pts.map((p, i) => [p[0] + n[i][0] * d * s, p[1] + n[i][1] * d * s]);
}

/** The point at fraction t of a line's length. */
function along(pts: Pt[], t: number): Pt {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const target = t * L[L.length - 1];
  const i = Math.max(1, L.findIndex((v) => v >= target));
  const k = (target - L[i - 1]) / (L[i] - L[i - 1] || 1);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
}

const BOT_GAP = 7;   // bot lane carries two strokes: the carry's inside, the support's outside
const LINES: Record<Exclude<Role, "JUNGLE">, Pt[]> = {
  TOP: lanes.top, MIDDLE: lanes.mid, BOTTOM: offset(lanes.bot, BOT_GAP), UTILITY: offset(lanes.bot, -BOT_GAP),
};

/* The jungle has no lane: its effect is one ring in each jungle quadrant (north and east are the
   red side's, south and west the blue side's). */
const QUAD = { N: [226, 112], E: [400, 286], S: [286, 400], W: [112, 226] } as Record<string, Pt>;
const R = 24;

const line = (pts: Pt[]) => "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");
export const PATHS: Record<Role, string> = {
  TOP: line(LINES.TOP),
  JUNGLE: Object.values(QUAD).map(([x, y]) => `M${x - R} ${y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z`).join(""),
  MIDDLE: line(LINES.MIDDLE),
  BOTTOM: line(LINES.BOTTOM),
  UTILITY: line(LINES.UTILITY),
};

/* a champion's spot: its role's line, in its own side's half */
const AT: Record<Exclude<Role, "JUNGLE">, [blue: number, red: number]> = {
  TOP: [0.27, 0.74], MIDDLE: [0.36, 0.64], BOTTOM: [0.25, 0.74], UTILITY: [0.12, 0.88],
};
export function spot(role: Role, side: Side): Pt {
  if (role === "JUNGLE") return side === "red" ? QUAD.N : QUAD.S;
  return along(LINES[role], AT[role][side === "red" ? 1 : 0]);
}

const PER_POINT = 0.5;   // map units of stroke per win-chance point
/** Stroke width for an effect: a 1-point effect is a hairline, and no stroke outgrows its lane. */
export const weight = (pp: number) => Math.min(20, Math.max(1, Math.abs(pp) * PER_POINT));

/* Value labels. Pins and strokes sit in the same places in every game, so each label has a fixed spot that
   clears them; `room` is how far it can run before it meets one. */
export interface LabelSpot { x: number; y: number; anchor: "start" | "end"; room: number }
export const LABELS: Record<Role, LabelSpot> = {
  TOP: { x: 66, y: 300, anchor: "start", room: 124 },
  JUNGLE: { x: 322, y: 408, anchor: "start", room: 122 },
  MIDDLE: { x: 236, y: 186, anchor: "end", room: 160 },
  BOTTOM: { x: 438, y: 200, anchor: "end", room: 112 },
  UTILITY: { x: 438, y: 354, anchor: "end", room: 130 },
};
export const LABELS_NARROW: Record<Role, LabelSpot> = {
  ...LABELS,
  JUNGLE: { x: 256, y: 386, anchor: "end", room: 90 },
  MIDDLE: { x: 236, y: 160, anchor: "end", room: 90 },
  BOTTOM: { x: 438, y: 180, anchor: "end", room: 90 },
  UTILITY: { x: 438, y: 336, anchor: "end", room: 90 },
};
