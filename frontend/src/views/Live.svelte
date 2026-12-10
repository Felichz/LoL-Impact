<script lang="ts">
  import { api, ApiError, type LiveResult, type Role, type Side } from "../lib/api";
  import { app } from "../lib/state.svelte";
  import { day } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import Loader from "../components/Loader.svelte";
  import LaneSwings from "../components/LaneSwings.svelte";
  import MinuteBar from "../components/MinuteBar.svelte";
  import Rift, { type Pin } from "../components/Rift.svelte";
  import TeamBoard, { type PickRow } from "../components/TeamBoard.svelte";
  import WinHead from "../components/WinHead.svelte";
  import { laneNote, readFor, watched, type Read } from "../lib/story";

  let status = $state<"idle" | "loading" | "ok" | "error">("idle");
  let data = $state<LiveResult | null>(null);
  let error = $state("");
  let sel = $state(3);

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
      // the next minute the model reads, from 10 on
      if (res.en_partida) {
        const next = res.reading.findIndex((r) => r.m >= Math.max(10, res.minutos));
        sel = next < 0 ? res.reading.length - 1 : next;
      }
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

  const game = $derived(data && data.en_partida ? data : null);
  const reads = $derived(game ? game.reading.map((d) => readFor(d, game.tu_lado)) : []);
  const read = $derived(reads[sel]);
  const points = $derived(reads.flatMap((r) => r.even ?? []));
  const watch = $derived(new Set(read ? watched(read).map((l) => l.theirs) : []));
  const other = (s: Side): Side => (s === "blue" ? "red" : "blue");

  const rowsOf = (side: Side): PickRow[] => (game?.[side] ?? []).map((x) => {
    const mine = side === game!.tu_lado;
    const c = read?.[mine ? "mine" : "theirs"].find((y) => y.role === x.role);
    return { key: x.champ, role: x.role, champ: x.champ, tags: x.tags, value: c?.pp, lo: c?.lo, hi: c?.hi,
      sure: c?.identificado, watch: !mine && watch.has(x.champ), note: laneNote(c, i18n.t.swings) };
  });
  const pins = $derived((["blue", "red"] as const).flatMap((side) => rowsOf(side).map((r): Pin =>
    ({ champ: r.champ, role: r.role, side, wc: !!r.watch }))));

  const sw = (role: Role, mine: string, theirs: string, pp: number, lead_k: number, kill: number) =>
    ({ role, mine, theirs, blue: mine, red: theirs, pp, lo: pp - 2.5, hi: pp + 2.5, lead_k, kill });
  const SAMPLE: Read = {
    m: 10, mine: [], theirs: [], even: { m: 10, p: 0.44, lo: 0.37, hi: 0.49, goldK: 0.5 },
    lanes: [
      { ...sw("BOTTOM", "Ashe", "Samira", 17, 1, 10), top: 0.97 }, sw("TOP", "Ornn", "Darius", 13, 0.9, 8),
      sw("MIDDLE", "Ahri", "Yone", 12, 0.8, 9), sw("JUNGLE", "Vi", "Graves", 11, 0.8, 8), sw("UTILITY", "Lulu", "Leona", 3, 0.5, 3),
    ],
  };
</script>

{#snippet preview()}
  <figure class="preview" aria-label={t.previewLabel}>
    <figcaption class="small">{t.previewCaption}</figcaption>
    <WinHead read={SAMPLE} />
    <LaneSwings read={SAMPLE} />
  </figure>
{/snippet}

<section class="live" class:pair={!game && status === "idle"}>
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
        {#if read}<WinHead {read} big />{/if}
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
      <figure class="map panel">
        {#if points.length}<div class="mins"><MinuteBar {points} bind:selected={sel} /></div>{/if}
        <Rift {pins} yourSide={game.tu_lado} />
        <figcaption class="small">{#if points.length}{i18n.t.swings.evenCaption}{" "}{/if}{i18n.t.rift.captionPins}{#if pins.some((p) => p.wc)}{" "}{i18n.t.rift.dashed}{/if}</figcaption>
      </figure>
    {/if}
  </div>

  {#if game}
    {#if read?.lanes.length}<LaneSwings {read} />{/if}
    <div class="boards">
      <TeamBoard title={i18n.t.draftView.yourTeam} unit={i18n.t.draftView.unitLine(read?.m ?? 10)} tone="you" rows={rowsOf(game.tu_lado)} />
      <TeamBoard title={i18n.t.draftView.rival} unit={i18n.t.draftView.unitLine(read?.m ?? 10)} tone="riv" rows={rowsOf(other(game.tu_lado))} />
    </div>
    <p class="small fine">{i18n.t.swings.boardFine} {t.fine}</p>
  {:else if status === "idle" && (app.riotId.trim() || (app.noKeys && app.demo?.live))}
    {@render preview()}
  {/if}
</section>

<style>
  .live { display: grid; gap: 28px; }

  .top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 420px); gap: 28px 48px; align-items: center; }
  .top.alone { grid-template-columns: minmax(0, 1fr); }
  .say { display: grid; gap: 22px; align-content: start; }
  .title { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-height: 40px; }
  h1 { margin-right: 8px; font-size: 15px; font-weight: 600; line-height: 1; letter-spacing: -0.015em; color: var(--ink-3); }
  .say > .lede:last-of-type { max-width: 70ch; padding-top: 18px; border-top: 1px solid var(--rule); font-size: 14px; }
  figure.map { overflow: clip; }
  .mins { padding: 8px; border-bottom: 1px solid var(--rule); }
  figure.map > :global(.rift) { margin: 10px 14px; width: auto; }
  figure.map figcaption { padding: 12px 18px 14px; border-top: 1px solid var(--rule); font-size: 12px; color: var(--ink-3); }
  .boards { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; }
  .fine { max-width: 100ch; padding-inline: 4px; font-size: 12px; color: var(--ink-3); }
  @media (max-width: 1000px) {
    .top, .boards { grid-template-columns: minmax(0, 1fr); }
    figure.map { max-width: 460px; }
    .preview { max-width: none; }
  }
  .meta { display: flex; align-items: center; }
  .meta i { flex: none; width: 7px; height: 7px; margin: 0 11px 0 3px; border-radius: 50%; background: var(--you); box-shadow: 0 0 0 3px color-mix(in srgb, var(--you) 22%, transparent); animation: pulse 1.8s ease-in-out infinite; }
  @media (min-width: 1001px) {
    .pair { grid-template-columns: minmax(0, 1fr) minmax(0, 620px); gap: 48px; align-items: start; }
    .pair .preview { padding-top: 8px; }
  }
  @keyframes pulse { 50% { opacity: 0.4; } }
  .say .small { max-width: 80ch; }
  .say b { font-weight: 600; color: var(--ink); }
  .preview { display: grid; gap: 18px; max-width: 760px; pointer-events: none; }
  .preview figcaption { padding: 7px 12px; justify-self: start; border: 1px dashed var(--edge); border-radius: 99px; font-size: 12px; }
</style>
