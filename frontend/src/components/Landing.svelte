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
  <figure class="panel">
    <div class="mins"><MinuteBar points={POINTS} bind:selected={sel} /></div>
    <div class="map"><Rift {pins} yourSide="blue" {lanes} /></div>
    <figcaption class="small">{t.onboard.sampleCaption} {t.rift.caption}</figcaption>
  </figure>
</section>

<style>
  .landing { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 588px); gap: 28px clamp(28px, 5vw, 88px); align-items: center; padding-top: 12px; }
  .copy { display: grid; gap: 26px; }
  h1 { background-image: linear-gradient(170deg, var(--ink) 45%, color-mix(in srgb, var(--ink) 55%, transparent)); background-clip: text; color: transparent; padding-bottom: 0.08em; }
  .lead { font-size: 17px; line-height: 1.55; max-width: 46ch; color: var(--ink-2); text-wrap: pretty; }
  form, .offer { display: grid; gap: 14px; }
  label { font-weight: 600; font-size: 14px; }
  .row { display: flex; flex-wrap: wrap; gap: 10px; }
  .row .field { height: 44px; }
  .row input { flex: 1 1 220px; max-width: 320px; }
  .row .btn { --h: 44px; padding-inline: 20px; }
  .copy .small { max-width: 58ch; color: var(--ink-3); }
  ul { max-width: 58ch; }
  li { position: relative; padding: 12px 0 12px 22px; border-top: 1px solid var(--rule); font-size: 14px; color: var(--ink-2); }
  li::before { content: ""; position: absolute; left: 2px; top: 20px; width: 6px; height: 6px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--ink-3); transition: box-shadow 0.25s; }
  li:hover::before { box-shadow: inset 0 0 0 3px var(--ink); }
  li b { font-weight: 600; color: var(--ink); }
  .mins { padding: 8px; border-bottom: 1px solid var(--rule); }
  .map { padding: 4px 18px; margin-inline: 1px; background-color: var(--well); background-image: radial-gradient(70% 60% at 50% 45%, var(--panel-2), transparent); }
  figcaption { padding: 14px 20px 18px; border-top: 1px solid var(--rule); font-size: 12px; color: var(--ink-3); }
  @media (max-width: 1000px) {
    .landing { grid-template-columns: minmax(0, 1fr); }
    figure { max-width: 640px; }
    .map { padding: 4px; }
  }
</style>
