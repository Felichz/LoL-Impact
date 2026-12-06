import { api, ApiError, type Health, type Profile } from "./api";
import { i18n } from "./i18n.svelte";

/* ---------- per-visitor preferences (never critical) ---------- */
function load(key: string, fallback = "") {
  try { return localStorage.getItem(`lolimpact.${key}`) ?? fallback; } catch { return fallback; }
}
function save(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(`lolimpact.${key}`);
    else localStorage.setItem(`lolimpact.${key}`, value);
  } catch { /* storage blocked: no big deal */ }
}

/* ---------- rutas por hash ---------- */
export type View = "partidas" | "vivo" | "draft";
function parseHash(): { view: View; matchId: string | null } {
  const [, view, id] = (location.hash || "#/partidas").split("/");
  const v: View = view === "vivo" || view === "draft" ? view : "partidas";
  return { view: v, matchId: v === "partidas" && id ? decodeURIComponent(id) : null };
}

class AppState {
  route = $state(parseHash());
  // ?rid=Nombre%23TAG&region=LAS permite compartir el enlace de un perfil
  riotId = $state(new URLSearchParams(location.search).get("rid") ?? load("riotId"));
  region = $state(new URLSearchParams(location.search).get("region") ?? load("region", "LAS"));
  theme = $state<"light" | "dark">(load("theme") === "light" ? "light" : "dark");

  health = $state<Health | null>(null);
  healthError = $state(false);

  profile = $state<Profile | null>(null);
  profileStatus = $state<"idle" | "loading" | "ok" | "error">("idle");
  profileError = $state("");
  loadedName = $state("");   // nombre (sin #tag) del perfil cargado
  /** null while looking up the account; then games read so far out of the total */
  progress = $state<{ done: number; total: number } | null>(null);

  constructor() {
    window.addEventListener("hashchange", () => (this.route = parseHash()));
  }

  go(view: View, matchId: string | null = null) {
    location.hash = matchId ? `#/${view}/${encodeURIComponent(matchId)}` : `#/${view}`;
  }

  setTheme(t: "light" | "dark") {
    this.theme = t;
    save("theme", t);
    document.documentElement.dataset.theme = t;
  }

  /** No live Riot key on this deployment: only the demo snapshot and Draft work. */
  get noKeys() { return this.health?.claves_vivas === 0; }
  get demo() { return this.health?.demo ?? null; }

  openDemo() {
    const d = this.demo;
    if (!d) return;
    this.riotId = d.riot_id;
    this.region = d.region;
    this.profile = null;
    this.go("partidas");
    this.loadProfile();
  }

  #req = 0;
  #loaded = "";   // "riot id|region" of the profile on screen

  async loadHealth() {
    try { this.health = await api.health(); this.healthError = false; }
    catch { this.healthError = true; }
  }

  async loadProfile() {
    const rid = this.riotId.trim();
    if (!rid) return;
    const my = ++this.#req;
    const stale = () => my !== this.#req;
    save("riotId", rid);
    save("region", this.region);
    this.profileStatus = "loading";
    this.profileError = "";
    this.progress = null;
    const name = rid.split("#")[0].trim();
    // the Riot API can take almost a minute: show the last saved view meanwhile
    const key = `profile:${rid.toLowerCase()}:${this.region}`;
    // another account: never leave the previous one's games on screen
    if (this.#loaded !== `${rid.toLowerCase()}|${this.region}`) this.profile = null;
    this.#loaded = `${rid.toLowerCase()}|${this.region}`;
    if (!this.profile) {
      try {
        const cached = JSON.parse(load(key) || "null") as Profile | null;
        if (cached) { this.profile = cached; this.loadedName = name; }
      } catch { /* unreadable cache: ignored */ }
    }
    // with nothing saved, games show up one by one as they arrive
    const partial = !this.profile;
    // on the two-column layout the first game opens beside the list; on a phone the list comes first
    const openFirst = (id?: string) => {
      if (id && matchMedia("(min-width: 961px)").matches && this.route.view === "partidas" && !this.route.matchId)
        this.go("partidas", id);
    };
    try {
      const p = await api.profileStream(rid, this.region, (ev) => {
        if (stale()) return;
        if (ev.type === "start") this.progress = { done: 0, total: ev.total };
        if (ev.type !== "match") return;
        this.progress = { done: ev.done, total: ev.total };
        if (!partial || !ev.entry) return;
        if (!this.profile) {
          this.profile = { riot_id: rid, api_viva: true, matches: [], patron: null };
          this.loadedName = name;
        }
        this.profile.matches.push(ev.entry);
        openFirst(ev.entry.match_id);
      });
      if (stale()) return;
      this.profile = p;
      save(key, JSON.stringify(p));
      // the name as the server knows it (the demo accepts "lpfelix" for "LP Felix")
      this.loadedName = (p.riot_id || rid).split("#")[0].trim();
      this.profileStatus = "ok";
      this.progress = null;
      openFirst(p.matches[0]?.match_id);
    } catch (e) {
      if (stale()) return;
      this.progress = null;
      this.profileStatus = "error";
      const t = i18n.t;
      this.profileError =
        e instanceof ApiError && e.status === 404
          ? t.matches.notFound(rid, this.region)
          : e instanceof ApiError ? i18n.server(e.message)
          : e instanceof Error ? e.message : t.common.unknownError;
    }
  }
}

export const app = new AppState();
