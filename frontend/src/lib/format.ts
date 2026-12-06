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
export const chance = (pp: number, d = 0) => `${signed(pp, d)}%`;
/** Gold lead in thousands: "+2.2k". */
export const goldK = (k: number) => `${signed(k, 1)}k`;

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
