<script lang="ts">
  import type { MatchSummary } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { i18n } from "../lib/i18n.svelte";
  import { storyOf } from "../lib/story";
  import ChampIcon from "./ChampIcon.svelte";
  import Tip from "./Tip.svelte";

  let { matches, current, onpick }: { matches: MatchSummary[]; current: string | null; onpick: (id: string) => void } = $props();

  const t = $derived(i18n.t);
  const wins = $derived(matches.filter((m) => m.win).length);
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

  <ol bind:this={ol}>
    {#each matches as m (m.match_id)}
      {@const story = storyOf(m)}
      <li>
        <button type="button" onclick={() => onpick(m.match_id)} aria-current={m.match_id === current ? "true" : undefined}>
          <i class="side" class:w={m.win}></i>
          <ChampIcon id={m.champ} size={34} />
          <span class="who">
            <span class="top"><b>{champions.name(m.champ)}</b><b class="kd tab">{m.kda.join("/")}</b></span>
            <span class="small"><b>{t.matchList.result(m.win)}</b>{#if story}, {t.matchList.story[story].toLowerCase()}{/if}</span>
          </span>
        </button>
      </li>
    {/each}
  </ol>
</section>

<style>
  .list { display: flex; flex-direction: column; min-height: 0; flex: 1; }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding-bottom: 10px; border-bottom: 2px solid var(--rule); }
  h2 { font-size: 18px; font-weight: 800; line-height: 1.2; white-space: nowrap; }
  .head .small { text-align: right; line-height: 1.2; text-wrap: balance; }
  ol { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--rule) transparent; }
  li { border-bottom: 1px solid var(--rule-2); }
  button {
    width: 100%; display: grid; grid-template-columns: 4px 34px minmax(0, 1fr); column-gap: 10px; align-items: center;
    padding: 8px 8px 8px 0; text-align: left;
  }
  button:hover { background: var(--raise); }
  button:focus-visible { outline-offset: -2px; }
  button[aria-current] { background: var(--ink); color: var(--page); }
  button[aria-current] .small, button[aria-current] .small b { color: var(--page); }
  .side { align-self: stretch; background: var(--rival); }
  .side.w { background: var(--you); }
  .who { min-width: 0; }
  .top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; line-height: 1.15; }
  .top b { font-size: 15px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .who .small { display: block; margin-top: 2px; font-size: 12.5px; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .small b { font-weight: 700; color: var(--ink); }
  .top .kd { flex: none; font-size: 12.5px; }

  /* a strip across the top */
  @media (max-width: 1179px) {
    .head { border-bottom: 0; padding-bottom: 8px; }
    ol { display: flex; overflow: auto hidden; border-top: 2px solid var(--rule); border-bottom: 1px solid var(--rule-2); }
    li { flex: none; border-bottom: 0; border-right: 1px solid var(--rule-2); }
    button { grid-template-columns: 4px 34px auto; padding-right: 14px; }
    .top .kd { display: none; }
  }
</style>
