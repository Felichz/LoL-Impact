import { i18n } from "./i18n.svelte";

export const sign = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "");
export const signed = (v: number, d = 0) => {
  const r = Number(Math.abs(v).toFixed(d));
  return r === 0 ? (0).toFixed(d) : `${sign(v)}${r.toFixed(d)}`;
};
export const pct = (p: number) => `${Math.round(p * 100)}%`;
export const gold = (g: number) =>
  Math.abs(g) >= 1000 ? `${signed(g / 1000, 1)}k` : `${signed(g)}`;

const logit = (p: number) => Math.log(p / (1 - p));
const sigm = (x: number) => 1 / (1 + Math.exp(-x));

/** Rebuilds intervals of a different coverage from the 95% CI (symmetric in logit space). */
export function interval(lo95: number, hi95: number, z: number) {
  const a = logit(Math.min(Math.max(lo95, 1e-6), 1 - 1e-6));
  const b = logit(Math.min(Math.max(hi95, 1e-6), 1 - 1e-6));
  const mid = (a + b) / 2;
  const se = (b - a) / (2 * 1.96);
  return [sigm(mid - z * se), sigm(mid + z * se)] as const;
}

/** Win-chance points shown as "+18%" (they are percentage points of win probability). */
export const chance = (pp: number, d = 0) => `${dec(signed(pp, d))}%`;
/** An effect that can go either way: "±18%". */
export const either = (pp: number) => `±${Math.round(pp)}%`;
/** Gold lead in thousands, signed: "+2.2k" ("+2,2k" in Spanish); a lead under 50 gold is "0". */
export const goldK = (k: number) => (Math.abs(k) < 0.05 ? "0" : `${dec(signed(k, 1))}k`);
/** The same, unsigned: "0.9k". */
export const goldAbs = (k: number) => (Math.abs(k) < 0.05 ? "0" : `${dec(Math.abs(k).toFixed(1))}k`);
export const dec = (s: string) => (i18n.lang === "es" ? s.replace(".", ",") : s);

/** First letter in upper case (server notes come in lower case). */
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** "2026-12-06" as a short date in the UI language. */
export const day = (iso: string, lang: string) => {
  const d = new Date(`${iso}T12:00:00`);
  return isNaN(+d) ? iso : d.toLocaleDateString(lang === "es" ? "es" : "en", { day: "numeric", month: "short", year: "numeric" });
};

/** Riot names compare without spaces or case ("lpfelix" is "LP Felix"). */
export const sameName = (a: string, b: string) =>
  !!a && !!b && a.replace(/\s+/g, "").toLowerCase() === b.replace(/\s+/g, "").toLowerCase();

/** A range of win-chance points, "+21 to +32"; one decimal when whole numbers would hide it. */
export const range = (lo: number, hi: number) => {
  const d = Math.abs(hi - lo) < 3 ? 1 : 0;
  return i18n.t.common.range(dec(signed(lo, d)), dec(signed(hi, d)));
};

/** A range of unsigned points, "20 to 25". */
export const plainRange = (lo: number, hi: number) => i18n.t.common.range(`${Math.round(lo)}`, `${Math.round(hi)}`);

/** "Jinx, Ahri and Lux" in the UI language. */
export const listed = (xs: string[]) =>
  xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${i18n.t.winCon.and} ${xs[xs.length - 1]}`;

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A smooth line through points that never overshoots them, as SVG path segments after the first point. */
export function smooth(pts: (readonly [number, number])[]): string {
  const n = pts.length;
  if (n < 2) return "";
  const s = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const m = pts.map((_, i) => {
    if (i === 0) return s[0];
    if (i === n - 1) return s[n - 2];
    return s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]);
  });
  return pts.slice(1).map(([x, y], i) => {
    const [x0, y0] = pts[i], h = (x - x0) / 3;
    return `C${x0 + h},${y0 + m[i] * h} ${x - h},${y - m[i + 1] * h} ${x},${y}`;
  }).join("");
}
