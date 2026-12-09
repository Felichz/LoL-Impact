<script lang="ts">
  /* The first screen: what the app does, beside a map that already does it. */
  import { app } from "../lib/state.svelte";
  import { REGIONS, ROLES, type Role } from "../lib/api";
  import { day } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import type { LaneEffect } from "../lib/story";
  import MinuteBar from "./MinuteBar.svelte";
  import Rift, { type Pin } from "./Rift.svelte";

  const t = $derived(i18n.t);

  // an invented game, and the page says so
  const POINTS = [
    { m: 8, p: 0.46, lo: 0.36, hi: 0.57 },
    { m: 10, p: 0.41, lo: 0.3, hi: 0.53 },
    { m: 12, p: 0.52, lo: 0.4, hi: 0.63 },
    { m: 15, p: 0.71, lo: 0.59, hi: 0.81 },
    { m: 18, p: 0.78, lo: 0.66, hi: 0.87 },
    { m: 20, p: 0.86, lo: 0.75, hi: 0.93 },
  ];
  // win-chance points and standard error per lane (top, jungle, mid, bot, support) at each minute
  const EFFECTS: [number, number][][] = [
    [[-5, 2], [2, 1.6], [3, 2], [-4, 1.8], [0.6, 1.4]],
    [[-9, 2.2], [3, 1.6], [4, 2], [-7, 1.9], [-1, 1.4]],
    [[-8, 2.2], [5, 1.8], [6, 2.2], [-3, 2], [2, 1.5]],
    [[-6, 2.4], [8, 2], [9, 2.4], [8, 2.2], [3, 1.6]],
    [[-7, 2.5], [9, 2.2], [11, 2.6], [14, 2.4], [4, 1.7]],
    [[-5, 2.8], [10, 2.4], [13, 2.8], [18, 2.6], [6, 1.8]],
  ];
  let sel = $state(3);
  const lanes = $derived(ROLES.map((role, i): LaneEffect => {
    const [pp, se] = EFFECTS[sel][i];
    const lo = pp - 1.96 * se, hi = pp + 1.96 * se;
    return { role, pp, lo, hi, sure: lo > 0 || hi < 0, goldK: pp / 8 };
  }));
  const picks: Record<"blue" | "red", string[]> = {
    blue: ["Ornn", "Vi", "Ahri", "Jinx", "Thresh"],
    red: ["Fiora", "LeeSin", "Syndra", "Caitlyn", "Lulu"],
  };
  const pins: Pin[] = (["blue", "red"] as const).flatMap((side) =>
    picks[side].map((champ, i) => ({ champ, side, role: ROLES[i] as Role, me: side === "blue" && i === 3, wc: side === "red" && i === 3 })));

  function submit(e: SubmitEvent) {
    e.preventDefault();
    app.loadProfile();
  }
</script>

<section class="landing">
  <div class="copy">
    <h1 class="huge">{t.onboard.title}</h1>
    <p class="lead">{t.onboard.lead}</p>
    {#if !app.noKeys}
      <form onsubmit={submit}>
        <label for="rid-big">{t.onboard.yourRiotId}</label>
        <div class="row">
          <input id="rid-big" class="field" placeholder={t.header.riotIdPlaceholder} autocomplete="off" spellcheck="false" bind:value={app.riotId} />
          <select class="field" bind:value={app.region} aria-label={t.onboard.region}>
            {#each REGIONS as r}<option>{r}</option>{/each}
          </select>
          <button class="btn" type="submit" disabled={!app.riotId.trim()}>{t.onboard.cta}</button>
        </div>
        <p class="small">{t.onboard.leadFine}</p>
      </form>
    {/if}
    {#if app.profileStatus === "error"}<p class="notice" role="alert">{app.profileError}</p>{/if}
    {#if app.noKeys}
      <div class="offer">
        <div class="row">
          {#if app.demo}<button class="btn" type="button" onclick={() => app.openDemo()}>{t.onboard.demoCta}</button>{/if}
          <a class="btn ghost" href="#/draft">{t.onboard.noKeysCta}</a>
        </div>
        <p class="small">{app.demo ? t.onboard.demoOffer(app.demo.games, day(app.demo.captured, i18n.lang)) : t.onboard.noKeys}</p>
      </div>
    {/if}
    <ul>
      {#each t.onboard.points as p}<li><b>{p.b}</b> {p.rest}</li>{/each}
    </ul>
  </div>
  <figure>
    <MinuteBar points={POINTS} bind:selected={sel} />
    <div class="map"><Rift {pins} yourSide="blue" {lanes} /></div>
    <figcaption class="small">{t.onboard.sampleCaption} {t.rift.caption}</figcaption>
  </figure>
</section>

<style>
  .landing { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 612px); gap: 28px clamp(28px, 5vw, 80px); align-items: start; }
  .copy { display: grid; gap: 22px; padding-top: clamp(12px, 7vh, 72px); }
  .lead { font-size: 18px; max-width: 46ch; text-wrap: pretty; }
  form, .offer { display: grid; gap: 10px; }
  label { font-weight: 700; font-size: 15px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row .field { height: 46px; }
  .row input { flex: 1 1 220px; max-width: 320px; }
  .row .btn { --h: 46px; }
  .small { max-width: 62ch; }
  ul { border-top: 2px solid var(--rule); max-width: 62ch; }
  li { padding: 10px 0; font-size: 15px; color: var(--ink-2); }
  li + li { border-top: 1px solid var(--rule-2); }
  li b { font-weight: 700; color: var(--ink); }
  .map { margin-top: 12px; }
  figcaption { margin-top: 12px; }
  @media (max-width: 1000px) {
    .landing { grid-template-columns: minmax(0, 1fr); }
    .copy { padding-top: 8px; }
    figure { max-width: 640px; }
  }
</style>
