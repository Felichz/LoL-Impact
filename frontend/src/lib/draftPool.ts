/* Common picks per role, by Data Dragon id, for the quick random draft. */
import type { Role } from "./api";

export const POOL: Record<Role, string[]> = {
  TOP: ["Darius", "Garen", "Malphite", "Sett", "Fiora", "Camille", "Ornn", "Aatrox", "Jax", "Renekton", "Mordekaiser", "Shen"],
  JUNGLE: ["LeeSin", "Vi", "Warwick", "Amumu", "Hecarim", "Kayn", "Viego", "JarvanIV", "Sejuani", "Graves", "Kindred", "XinZhao"],
  MIDDLE: ["Ahri", "Syndra", "Orianna", "Zed", "Viktor", "Yasuo", "Lux", "Katarina", "Annie", "Malzahar", "Akali", "Veigar"],
  BOTTOM: ["Jinx", "Caitlyn", "Ezreal", "Kaisa", "Jhin", "MissFortune", "Ashe", "Vayne", "Sivir", "Xayah", "Lucian", "Draven"],
  UTILITY: ["Thresh", "Leona", "Lulu", "Nautilus", "Nami", "Soraka", "Blitzcrank", "Janna", "Rakan", "Karma", "Braum", "Morgana"],
};

/** A random pick per role, skipping champions already taken (and any Data Dragon doesn't know). */
export function randomTeam(taken: Set<string>, known: Set<string>): Record<Role, string> {
  const out = {} as Record<Role, string>;
  for (const role of Object.keys(POOL) as Role[]) {
    const options = POOL[role].filter((c) => !taken.has(c) && (known.size === 0 || known.has(c)));
    const pick = options[Math.floor(Math.random() * options.length)] ?? "";
    out[role] = pick;
    if (pick) taken.add(pick);
  }
  return out;
}
