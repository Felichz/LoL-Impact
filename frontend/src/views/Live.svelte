<script lang="ts">
  import { api, ApiError, ROLES, type LiveEntry, type LiveResult } from "../lib/api";
  import { app } from "../lib/state.svelte";
    import { day } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import Loader from "../components/Loader.svelte";
  import Rift, { type Pin } from "../components/Rift.svelte";
  import TeamBoard, { type PickRow } from "../components/TeamBoard.svelte";
  import WinHead from "../components/WinHead.svelte";
  import { isMarksman, type WCEntry } from "../lib/story";

  let status = $state<"idle" | "loading" | "ok" | "error">("idle");
  let data = $state<LiveResult | null>(null);
  let error = $state("");

  const t = $derived(i18n.t.liveView);
  const tc = $derived(i18n.t.common);

  function openDemo() {
    const d = app.demo;
    if (!d) return;
    app.riotId = d.riot_id;
    app.region = d.region;
    // after the reset above has run for the new account
    queueMicrotask(detect);
  }

  // another account in the header: the game on screen is no longer theirs
  let seq = 0;
  $effect(() => {
    app.riotId; app.region;
    seq++; status = "idle"; data = null;
  });

  async function detect() {
    if (!app.riotId.trim()) return;
    const my = ++seq;
    status = "loading";
    try {
      const res = await api.live(app.riotId.trim(), app.region);
      if (my !== seq) return;
      data = res;
      status = "ok";
    } catch (e) {
      if (my !== seq) return;
      data = null;
      status = "error";
      error = e instanceof ApiError && e.status === 503
        ? t.noKeysError
        : e instanceof ApiError && e.status === 404
        ? t.accountNotFound(app.riotId, app.region)
        : e instanceof ApiError ? i18n.server(e.message)
        : e instanceof Error ? e.message : tc.unknownError;
    }
  }

  const sorted = (xs: LiveEntry[]) => [...xs].sort((a, b) => b.kill2 - a.kill2);
  const game = $derived(data && data.en_partida ? data : null);
  const rivals = $derived(game ? sorted(game[game.tu_lado === "blue" ? "red" : "blue"]) : []);
  const allies = $derived(game ? sorted(game[game.tu_lado]) : []);
  const toWC = (xs: LiveEntry[]): WCEntry[] =>
    xs.map((x) => ({ champ: x.champ, role: x.role, tags: x.tags, value: x.kill2, se: x.se_kill2, sure: x.identificado }));

  const rows = (xs: LiveEntry[]): PickRow[] =>
    xs.map((x) => ({ key: x.champ, role: x.role, champ: x.champ, tags: x.tags, value: x.kill2, se: x.se_kill2, sure: x.identificado }));
  const pins = $derived.by((): Pin[] => {
    if (!game) return [];
    return (["blue", "red"] as const).flatMap((side) =>
      // roles are inferred and can repeat: one pin per spot
      ROLES.flatMap((role) => game[side].find((x) => x.role === role) ?? []).map((x) =>
        ({ champ: x.champ, role: x.role, side, wc: side !== game.tu_lado && isMarksman(x) })));
  });

  const SAMPLE: LiveEntry[] = [
    { champ: "Jinx", role: "BOTTOM", tags: ["Marksman"], pp1000: 12.9, se: 2, kill1: 7.7, kill2: 15.5, se_kill2: 2.4, identificado: true },
    { champ: "Ahri", role: "MIDDLE", tags: ["Mage", "Assassin"], pp1000: 11.1, se: 2.1, kill1: 6.7, kill2: 13.3, se_kill2: 2.5, identificado: true },
    { champ: "Leona", role: "UTILITY", tags: ["Tank", "Support"], pp1000: 1.8, se: 1.8, kill1: 1.1, kill2: 2.1, se_kill2: 2.2, identificado: false },
  ];
</script>

{#snippet preview()}
  <figure class="preview" aria-label={t.previewLabel}>
    <figcaption class="small">{t.previewCaption}</figcaption>
    <WinHead rival={toWC(SAMPLE)} />
    <TeamBoard title={i18n.t.draftView.rival} unit={t.scale} tone="riv" rows={rows(SAMPLE)} />
  </figure>
{/snippet}

<section class="live">
  <div class="top" class:alone={!game}>
    <div class="say">
      <div class="title">
        <h1>{t.title}</h1>
        {#if !(app.noKeys && app.demo?.live && status === "idle")}
          <button class="btn" type="button" onclick={detect} disabled={!app.riotId.trim() || status === "loading"}>
            {status === "loading" ? t.detecting : t.detect}
          </button>
        {/if}
      </div>
      {#if game}
        <p class="small meta" role="status"><i></i>{t.metaLine(t.modeName(game.gameMode), Math.floor(game.minutos))}</p>
        <WinHead rival={toWC(rivals)} own={toWC(allies)} big early />
        {#if game.demo}<p class="small"><b>{i18n.t.matches.demoTitle}:</b> {t.demoBody(day(game.captured ?? "", i18n.lang))}</p>{/if}
      {:else if status === "idle" && app.noKeys && app.demo?.live}
        <p class="lede">{t.demoOffer(day(app.demo.captured, i18n.lang))}</p>
        <div><button class="btn" type="button" onclick={openDemo}>{t.demoCta}</button></div>
      {:else if !app.riotId.trim()}
        <p class="notice">{t.noRiotId}</p>
      {:else if status === "idle"}
        <p class="notice">{t.idlePrompt} {t.idleSearching(app.riotId, app.region)}</p>
      {:else if status === "loading"}
        <Loader label={t.searching} />
      {:else if status === "error"}
        <p class="notice" role="alert">{error}</p>
      {:else if data && !data.en_partida}
        <p class="notice"><b>{t.noGameTitle}.</b> {i18n.server(data.mensaje)} {t.noGameRest}</p>
      {/if}
      <p class="lede">{t.intro}</p>
    </div>
    {#if game}
      <figure>
        <Rift {pins} yourSide={game.tu_lado} />
        <figcaption class="small">{i18n.t.rift.captionPins}{#if pins.some((p) => p.wc)}{" "}{i18n.t.rift.dashed}{/if}</figcaption>
      </figure>
    {/if}
  </div>

  {#if game}
    <div class="boards">
      <TeamBoard title={i18n.t.draftView.yourTeam} unit={t.scale} tone="you" max={35} rows={rows(allies)} />
      <TeamBoard title={i18n.t.draftView.rival} unit={t.scale} tone="riv" max={35} rows={rows(rivals)} />
    </div>
    <p class="small fine">{i18n.t.winCon.rest} {t.fine}</p>
  {:else if status === "idle" && (app.riotId.trim() || (app.noKeys && app.demo?.live))}
    {@render preview()}
  {/if}
</section>

<style>
  .live { display: grid; gap: 32px; }
  .top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 430px); gap: 28px 40px; align-items: start; }
  .top.alone { grid-template-columns: minmax(0, 1fr); }
  .say { display: grid; gap: 18px; align-content: start; }
  .title { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-height: 42px; }
  h1 { margin-right: 10px; font-size: 22px; font-weight: 900; line-height: 1; color: var(--ink-2); }
  .meta i { display: inline-block; width: 10px; height: 10px; margin-right: 8px; background: var(--you); animation: pulse 1.6s ease-in-out infinite; }
  .say .small { max-width: 80ch; }
  .say b { font-weight: 700; color: var(--ink); }
  @keyframes pulse { 50% { opacity: 0.3; } }
  .say > .lede:last-of-type { padding-top: 14px; border-top: 2px solid var(--rule); }
  figcaption { margin-top: 8px; }
  .preview { display: grid; gap: 18px; max-width: 760px; pointer-events: none; }
  .preview figcaption { margin: 0; padding: 6px 10px; justify-self: start; border: 2px dashed var(--edge); }
  .boards { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px 40px; }
  .fine { max-width: 100ch; }
  @media (max-width: 1000px) {
    .top, .boards { grid-template-columns: minmax(0, 1fr); }
    figure { max-width: 440px; }
    .preview { max-width: none; }
  }
</style>
