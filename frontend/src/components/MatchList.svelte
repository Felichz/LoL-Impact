<script lang="ts">
  import type { MatchSummary } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { i18n } from "../lib/i18n.svelte";
  import { storyOf } from "../lib/story";
  import ChampIcon from "./ChampIcon.svelte";
  import Spark from "./Spark.svelte";
  import Tip from "./Tip.svelte";

  let { matches, current, onpick }: { matches: MatchSummary[]; current: string | null; onpick: (id: string) => void } = $props();

  const t = $derived(i18n.t);
  const wins = $derived(matches.filter((m) => m.win).length);
  const form = $derived([...matches].reverse());   // oldest first, as time runs
  const ps = (m: MatchSummary) => (m.curve ?? []).map((c) => (m.side === "red" ? 1 - c.p : c.p));
  let ol: HTMLOListElement | undefined = $state();
  let shown = "";

  // the list scrolls itself (never the page) to the open game
  $effect(() => {
    const on = current && ol?.querySelector<HTMLElement>("[aria-current]")?.parentElement;
    if (!on || !ol || shown === current) return;
    shown = current!;
    if (ol.scrollHeight > ol.clientHeight + 2) ol.scrollTop = on.offsetTop - ol.offsetTop - (ol.clientHeight - on.offsetHeight) / 2;
    if (ol.scrollWidth > ol.clientWidth + 2) ol.scrollLeft = on.offsetLeft - ol.offsetLeft - (ol.clientWidth - on.offsetWidth) / 2;
  });
</script>

<section class="list" aria-labelledby="ml-h">
  <div class="head">
    <h2 id="ml-h">{t.matchList.title}<Tip text={t.matchList.storyTip} /></h2>
    <span class="small">{t.matchList.tally(wins, matches.length - wins)}</span>
  </div>

  <div class="form" aria-hidden="true">
    {#each form as m (m.match_id)}<i class:w={m.win} class:on={m.match_id === current}></i>{/each}
  </div>

  <ol bind:this={ol}>
    {#each matches as m (m.match_id)}
      {@const story = storyOf(m)}
      <li>
        <button type="button" onclick={() => onpick(m.match_id)} aria-current={m.match_id === current ? "true" : undefined}>
          <i class="side" class:w={m.win}></i>
          <ChampIcon id={m.champ} size={34} />
          <span class="who">
            <span class="top"><b>{champions.name(m.champ)}</b>{#if ps(m).length > 1}<Spark ps={ps(m)} />{/if}<b class="kd tab">{m.kda.join("/")}</b></span>
            <span class="small"><b>{t.matchList.result(m.win)}</b>{#if story}, {t.matchList.story[story].toLowerCase()}{/if}</span>
          </span>
        </button>
      </li>
    {/each}
  </ol>
</section>

<style>
  .list { display: flex; flex-direction: column; min-height: 0; flex: 1; }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  h2 { font-size: 15px; font-weight: 600; line-height: 1.3; letter-spacing: -0.015em; white-space: nowrap; }
  .head .small { font-size: 12px; text-align: right; line-height: 1.2; text-wrap: balance; color: var(--ink-3); }

  /* every game as a tick, wins up and losses down, oldest first */
  .form { display: flex; gap: 3px; height: 22px; margin: 12px 0 10px; background: linear-gradient(var(--rule), var(--rule)) center / 100% 1px no-repeat; }
  .form i { flex: 1; height: 9px; margin-top: 13px; border-radius: 1.5px; background: var(--rival); opacity: 0.5; transition: opacity 0.25s; }
  .form i.w { margin-top: 0; background: var(--you); }
  .form i.on { opacity: 1; }

  ol {
    flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: none; margin-inline: -8px; padding: 2px 0 18px;
    mask-image: linear-gradient(#000 calc(100% - 44px), transparent);
  }
  li + li { margin-top: 2px; }
  button {
    position: relative; width: 100%; display: grid; grid-template-columns: 3px 36px minmax(0, 1fr); column-gap: 10px; align-items: center;
    padding: 8px; text-align: left; border-radius: var(--r-2); transition: background-color 0.18s;
  }
  button:hover { background: color-mix(in srgb, var(--raise) 70%, transparent); }
  button:focus-visible { outline-offset: -2px; }
  button[aria-current] { background: var(--raise); box-shadow: inset 0 0 0 1px var(--edge), inset 0 1.5px 0 var(--lit); }
  .side { height: 26px; border-radius: 3px; background: var(--rival); opacity: 0.7; transition: height var(--t) var(--ease), opacity 0.2s; }
  .side.w { background: var(--you); }
  button:hover .side, button[aria-current] .side { height: 36px; opacity: 1; }
  .who { min-width: 0; }
  .top { display: flex; align-items: center; gap: 10px; line-height: 1.2; }
  .top b:first-child { flex: 1; min-width: 0; font-size: 14px; font-weight: 600; letter-spacing: -0.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .top :global(svg) { flex: none; opacity: 0.75; }
  button:hover .top :global(svg), button[aria-current] .top :global(svg) { opacity: 1; }
  .top .kd { flex: none; min-width: 54px; text-align: right; font-size: 12px; font-weight: 550; color: var(--ink-2); }
  .who .small { display: block; margin-top: 3px; font-size: 12px; line-height: 1.25; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .small b { font-weight: 550; color: var(--ink-2); }

  /* a strip across the top */
  @media (max-width: 1179px) {
    ol { display: flex; gap: 4px; overflow: auto hidden; margin-inline: calc(-1 * var(--gutter)); padding: 1px var(--gutter) 4px; mask-image: linear-gradient(90deg, transparent, #000 var(--gutter), #000 calc(100% - 48px), transparent); }
    li { flex: none; }
    li + li { margin: 0; }
    button { grid-template-columns: 3px 36px auto; padding-right: 14px; }
    .top .kd { display: none; }
    .head, .form { max-width: 420px; }
    .head { max-width: none; }
  }
</style>
