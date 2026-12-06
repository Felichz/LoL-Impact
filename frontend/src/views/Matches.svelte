<script lang="ts">
  import { app } from "../lib/state.svelte";
  import { REGIONS } from "../lib/api";
  import { i18n } from "../lib/i18n.svelte";
  import { champions } from "../lib/champions.svelte";
  import { day } from "../lib/format";
  import Loader from "../components/Loader.svelte";
  import MatchDetail from "../components/MatchDetail.svelte";
  import MatchList from "../components/MatchList.svelte";
  import PatternNote from "../components/PatternNote.svelte";
  import Timeline from "../components/Timeline.svelte";

  const t = $derived(i18n.t);
  // a game from another account in the address falls back to this profile's first game
  const current = $derived(
    app.profile?.matches.some((m) => m.match_id === app.route.matchId) ? app.route.matchId
    : app.profile?.matches[0]?.match_id ?? null);
  const progressText = $derived(
    app.progress ? t.matches.loadingGame(Math.min(app.progress.done + 1, app.progress.total), app.progress.total) : t.matches.findingAccount,
  );
  const progressFrac = $derived(app.progress ? app.progress.done / Math.max(1, app.progress.total) : 0);

  // ejemplo ilustrativo para la portada (no son datos reales)
  const SAMPLE = [
    { m: 8, p: 0.46, lo: 0.36, hi: 0.57 },
    { m: 10, p: 0.41, lo: 0.3, hi: 0.53 },
    { m: 12, p: 0.52, lo: 0.4, hi: 0.63 },
    { m: 15, p: 0.71, lo: 0.59, hi: 0.81 },
    { m: 18, p: 0.78, lo: 0.66, hi: 0.87 },
    { m: 20, p: 0.86, lo: 0.75, hi: 0.93 },
  ];
  let sampleSel = $state(3);

  function submit(e: SubmitEvent) {
    e.preventDefault();
    app.loadProfile();
  }
</script>

{#if app.profileStatus === "idle" || (app.profileStatus === "error" && !app.profile)}
  <section class="onboard">
    <div class="copy">
      <p class="label kicker">{t.onboard.kicker}</p>
      <h1 class="display">{t.onboard.titleLine1}<br /><span class="hl">{t.onboard.titleLine2}</span></h1>
      <p class="lead">{t.onboard.lead}</p>
      <p class="lead-fine">{t.onboard.leadFine}</p>
      {#if !app.noKeys}
      <form class="load" onsubmit={submit}>
        <label for="rid-big" class="label">{t.onboard.yourRiotId}</label>
        <div class="row">
          <input id="rid-big" class="field" placeholder={t.header.riotIdPlaceholder} autocomplete="off" spellcheck="false" bind:value={app.riotId} />
          <select class="field" bind:value={app.region} aria-label={t.onboard.region}>
            {#each REGIONS as r}<option>{r}</option>{/each}
          </select>
          <button class="btn" type="submit" disabled={!app.riotId.trim()}>{t.onboard.cta}</button>
        </div>
      </form>
      {/if}
      {#if app.profileStatus === "error"}<p class="err" role="alert">{app.profileError}</p>{/if}
      {#if app.noKeys && app.demo}
        <div class="banner nokeys demo-offer" role="status">
          <p>{t.onboard.demoOffer(app.demo.games, day(app.demo.captured, i18n.lang))}</p>
          <div class="demo-actions">
            <button class="btn" type="button" onclick={() => app.openDemo()}>{t.onboard.demoCta}</button>
            <a class="btn ghost" href="#/draft">{t.onboard.noKeysCta}</a>
          </div>
        </div>
      {:else if app.noKeys}
        <p class="banner nokeys" role="status">
          {t.onboard.noKeys} <a href="#/draft">{t.onboard.noKeysCta}</a>
        </p>
      {/if}
      <ul class="points">
        {#each t.onboard.points as p}
          <li><b>{p.b}</b> {p.rest}</li>
        {/each}
      </ul>
    </div>
    <figure class="sample card" style:--splash="url({champions.splash('Jinx')})">
      <Timeline points={SAMPLE} bind:selected={sampleSel} duration={31} win={true} />
      <figcaption class="label">{t.onboard.sampleCaption}</figcaption>
    </figure>
  </section>
{:else if app.profileStatus === "loading" && !app.profile}
  <div class="center">
    <Loader label={progressText} sub={t.matches.loadingSub} progress={app.progress ? progressFrac : null} />
  </div>
{:else if app.profile}
  {#snippet notices()}
    {#if app.profile?.demo}
      <p class="banner" role="status">
        <b>{t.matches.demoTitle}</b> · {t.matches.demoBody(day(app.profile.captured ?? "", i18n.lang))}
      </p>
    {/if}
    {#if app.profile?.degradado}
      <p class="banner" role="status">
        <b>{t.matches.offline}</b> — {i18n.server(app.profile.motivo ?? "")}. {t.matches.offlineShowingCached}
      </p>
    {/if}
    {#if app.profileStatus === "loading"}
      <div class="refresh" role="status">
        <p class="label"><span class="spin"></span>{app.progress && (app.profile?.matches.length ?? 0) < app.progress.total ? progressText : t.matches.refreshing}</p>
        {#if app.progress}<span class="bar" style:--f={progressFrac}></span>{/if}
      </div>
    {/if}
    {#if app.profileStatus === "error"}
      <p class="banner" role="alert"><b>{t.matches.updateFailed}</b> — {app.profileError}</p>
    {/if}
  {/snippet}

  {#if app.profile.matches.length === 0}
    {@render notices()}
    <div class="center"><p class="prose">{t.matches.noRankedGames}</p></div>
  {:else}
    <div class="split" class:has-detail={!!app.route.matchId}>
      <aside class="rail">
        <MatchList matches={app.profile.matches} {current} onpick={(id) => app.go("partidas", id)} />
        {#if app.profile.patron}
          <PatternNote wins={app.profile.patron.wins} losses={app.profile.patron.losses} />
        {/if}
      </aside>
      <div class="main">
        {@render notices()}
        <a class="back label" href="#/partidas">{t.matches.backToAll}</a>
        {#if current}
          {#key current}<MatchDetail matchId={current} />{/key}
        {/if}
      </div>
    </div>
  {/if}
{/if}

<style>
  .onboard {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: clamp(32px, 5vw, 80px);
    align-items: center;
    padding: clamp(16px, 5vh, 56px) 0;
  }
  .copy { display: grid; gap: 20px; }
  .kicker { color: var(--accent-ink); }
  h1 { font-size: clamp(44px, 6vw, 84px); }
  .hl { color: var(--accent-ink); }
  .lead { font-size: 17px; line-height: 1.55; color: var(--ink-2); max-width: 48ch; text-wrap: pretty; }
  .lead-fine { font-size: 13px; color: var(--ink-3); max-width: 60ch; margin-top: -8px; }
  .load { display: grid; gap: 8px; margin-top: 4px; }
  .load .row { display: flex; gap: 8px; flex-wrap: wrap; }
  .load .field { height: 46px; font-size: 15px; }
  .load input { flex: 1 1 220px; }
  .load .btn { --h: 46px; }
  .err { font-size: 14px; color: var(--enemy-ink); max-width: 60ch; }
  .points { list-style: none; padding: 0; display: grid; gap: 10px; margin-top: 6px; }
  .points li { font-size: 14px; color: var(--ink-2); padding-left: 22px; position: relative; }
  .points li::before { content: ""; position: absolute; left: 3px; top: 8px; width: 7px; height: 7px; border-radius: 50%; background: var(--accent); }
  .points b { color: var(--ink); font-weight: 600; }

  .sample {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: grid;
    gap: 12px;
    width: 100%;
    padding: 24px 24px 18px;
  }
  .sample::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--splash) 60% 20% / cover no-repeat;
    opacity: 0.16;
    -webkit-mask-image: linear-gradient(180deg, #000, transparent 75%);
    mask-image: linear-gradient(180deg, #000, transparent 75%);
  }
  .sample figcaption { text-align: center; }

  .center { min-height: 50vh; display: grid; place-items: center; }

  .banner {
    margin-bottom: 20px;
    padding: 12px 16px;
    font-size: 14px;
    color: var(--ink-2);
    background: var(--accent-wash);
    border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
    border-radius: var(--radius);
  }
  .nokeys { max-width: 62ch; margin: 0; }
  .demo-offer { display: grid; gap: 12px; }
  .demo-offer p { margin: 0; color: var(--ink); }
  .demo-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .demo-actions a.btn { text-decoration: none; }
  .nokeys a { color: var(--accent-ink); font-weight: 600; }
  .banner b { color: var(--accent-ink); font-weight: 600; }

  .refresh { display: grid; gap: 8px; margin-bottom: 18px; max-width: 520px; }
  .refresh .label { display: flex; align-items: center; gap: 10px; color: var(--ink-2); }
  .refresh .bar { height: 3px; border-radius: 2px; background: linear-gradient(var(--accent), var(--accent)) left / calc(var(--f) * 100%) 100% no-repeat, var(--rule); transition: background-size 0.4s var(--ease-out); }
  .spin { width: 18px; height: 2px; background: var(--accent); transform-origin: left; animation: tense 1.2s var(--ease-out) infinite alternate; }
  @keyframes tense { from { transform: scaleX(0.2); } to { transform: scaleX(1); } }

  .split {
    --railw: var(--rail);
    --gap: 40px;
    display: grid;
    grid-template-columns: var(--railw) minmax(0, 1fr);
    gap: var(--gap);
    align-items: start;
  }
  .rail {
    position: sticky;
    top: 78px;
    display: grid;
    gap: 24px;
    padding: 4px 6px 24px;
    margin-left: -6px;
    scrollbar-width: thin;
  }
  /* the list scrolls inside its card, so "Your pattern" stays in view under it */
  .rail :global(ol) { max-height: min(56dvh, 600px); overflow-y: auto; scrollbar-width: thin; }
  .main { min-width: 0; }
  .back { display: none; margin-bottom: 18px; text-decoration: none; color: var(--ink-2); }

  @media (max-width: 1180px) {
    .split { --railw: 320px; --gap: 28px; }
  }
  @media (max-width: 960px) {
    .onboard { grid-template-columns: minmax(0, 1fr); }
    .split { grid-template-columns: minmax(0, 1fr); }
    .rail { position: static; }
    .rail :global(ol) { max-height: none; overflow: visible; }
    .split.has-detail .rail { display: none; }
    .split:not(.has-detail) .main { display: none; }
    /* the way back to the list stays at hand while reading a long game */
    .back {
      display: inline-flex; align-items: center; min-height: 40px; padding: 0 4px;
      position: sticky; top: 0; z-index: 5; background: var(--ground);
    }
  }
</style>
