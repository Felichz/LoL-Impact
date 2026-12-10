/* Tipos y llamadas al backend FastAPI. */

export type Role = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
export type Side = "blue" | "red";

export const ROLES: Role[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
export const REGIONS = ["LAS", "LAN", "NA", "EUW", "EUNE", "KR"];

export interface DemoInfo { riot_id: string; region: string; captured: string; games: number; live: boolean }
export interface Health { ok: boolean; claves_vivas: number; claves_muertas: number; modelo: string; demo?: DemoInfo | null }

export interface MatchSummary {
  match_id: string;
  champ: string;
  role: Role | "";
  win: boolean;
  side: Side;
  kda: [number, number, number];
  duration_min: number;
  patch: string;
  curve?: { m: number; p: number }[];
  my_gold_adv_10?: number;
}
export interface Range { n: number; mean: number | null; lo: number | null; hi: number | null }
export interface Profile {
  riot_id: string;
  api_viva: boolean;
  matches: MatchSummary[];
  patron: { wins: Range; losses: Range } | null;
  degradado?: boolean;
  motivo?: string;
  /** bundled snapshot served without a live Riot key */
  demo?: boolean;
  captured?: string;
}

export interface Contrib { rol: Role; pp: number; lo: number; hi: number; identificado: boolean; val_k: number }
export interface CurvePoint {
  landmark: number; p_blue: number; lo: number; hi: number; confidence: number; contribs: Contrib[];
}
export interface PlayerAt {
  landmark: number; name: string; champ: string; role: Role; side: Side;
  gold_adv: number; cs_adv: number; kills: number; deaths: number; pct: number | null; tags: string[];
}
export interface MatchDetail {
  match_id: string; patch: string; duration_min: number; blue_win: number | null;
  curve: CurvePoint[]; players: PlayerAt[];
  final: { name: string; champ: string; kda: number[]; side: Side; win: boolean; damage: number }[];
}

export interface PickEntry { champ: string; role: Role; tags: string[] }
/** A champion at equal gold (win-chance points for its team), and how its lane usually goes. */
export interface ChampRead {
  champ: string; role: Role; pp: number; lo: number; hi: number; identificado: boolean;
  /** usual gold lead over the opposite lane; null when it can't be told */
  lead: number | null;
  /** spread of its lane's gold, 1 = normal for the role; null with too few games */
  vol: number | null;
}
/** One lane before the game: what a clear lead there is worth, to whichever side gets it. */
export interface LaneSwing {
  role: Role; blue: string; red: string; lead_k: number; kill: number;
  pp: number; lo: number; hi: number;
  /** chance that it's the lane that moves this game the most; only for full drafts */
  top?: number;
}
/** What a draft says before the game, at one minute. */
export interface DraftMinute {
  m: number;
  /** blue's win chance with every lane even, and the team gold (k) that would make it 50/50 */
  even: { p: number; lo: number; hi: number; gold_k: number } | null;
  lanes: LaneSwing[]; blue: ChampRead[]; red: ChampRead[];
}
export interface DraftResult { blue: PickEntry[]; red: PickEntry[]; reading: DraftMinute[] }

export type LiveResult =
  | { en_partida: false; mensaje: string }
  | { en_partida: true; gameMode: string; minutos: number; tu_lado: Side; blue: PickEntry[]; red: PickEntry[]; reading: DraftMinute[]; demo?: boolean; captured?: string };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// fixed Spanish text, like the backend's: translated on the client via i18n.server()
const NO_SERVER = "No hay conexión con el servidor.";

export type ProfileEvent =
  | { type: "start"; total: number }
  | { type: "match"; done: number; total: number; entry: MatchSummary | null }
  | { type: "done"; profile: Profile }
  | { type: "error"; status: number; detail: string };

/** Streams the profile as NDJSON progress events; resolves with the final profile. */
async function profileStream(riotId: string, region: string, onEvent: (e: ProfileEvent) => void): Promise<Profile> {
  let r: Response;
  try {
    r = await fetch(`/api/profile/stream?riot_id=${encodeURIComponent(riotId)}&region=${region}`);
  } catch {
    throw new ApiError(0, NO_SERVER);
  }
  if (!r.ok || !r.body) throw new ApiError(r.status, r.statusText);
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (value) buf += value;
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      const ev = JSON.parse(line) as ProfileEvent;
      if (ev.type === "error") throw new ApiError(ev.status, ev.detail);
      if (ev.type === "done") return ev.profile;
      onEvent(ev);
    }
    if (done) throw new ApiError(0, NO_SERVER);
  }
}

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, init);
  } catch {
    throw new ApiError(0, NO_SERVER);
  }
  if (!r.ok) {
    let msg = r.statusText;
    try { msg = (await r.json()).detail ?? msg; } catch { /* non-JSON body */ }
    throw new ApiError(r.status, msg);
  }
  return r.json() as Promise<T>;
}

export const api = {
  health: () => req<Health>("/api/health"),
  profileStream,
  match: (region: string, id: string) => req<MatchDetail>(`/api/match/${region}/${id}`),
  draft: (blue: Partial<Record<Role, string>>, red: Partial<Record<Role, string>>) =>
    req<DraftResult>("/api/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blue, red }),
    }),
  live: (riotId: string, region: string) =>
    req<LiveResult>(`/api/live?riot_id=${encodeURIComponent(riotId)}&region=${region}`),
};
