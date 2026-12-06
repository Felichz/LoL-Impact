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
</script>

<section class="list" aria-labelledby="ml-h">
  <div class="head">
    <h2 id="ml-h" class="sec-title">{t.matchList.title} <Tip text={t.matchList.storyTip} /></h2>
    <span class="tally num">{t.matchList.tally(wins, matches.length - wins)}</span>
  </div>

  <ol>
    {#each matches as m (m.match_id)}
      {@const story = storyOf(m)}
      <li>
        <button type="button" class="item" class:on={m.match_id === current} class:loss={!m.win}
          onclick={() => onpick(m.match_id)} aria-current={m.match_id === current ? "true" : undefined}>
          <span class="res" class:w={m.win}>{t.matchList.result(m.win)}</span>
          <ChampIcon id={m.champ} size={40} />
          <span class="who">
            <span class="line1">
              <span class="champ">{champions.name(m.champ)}</span>
              {#if story}<span class="story">{t.matchList.story[story]}</span>{/if}
            </span>
            <span class="meta">{t.common.role[m.role] ?? "—"} · <span class="num">{m.kda.join("/")}</span> · {m.duration_min}′</span>
          </span>
        </button>
      </li>
    {/each}
  </ol>
</section>

<style>
  .list { display: grid; gap: 12px; }
  /* "Victoria" and "Derrota" are longer than "Win" and "Loss" */
  :global(html[lang="es"]) .list { --resw: 74px; }
  .head { display: flex; justify-content: space-between; align-items: baseline; }
  .tally { font-size: 12px; color: var(--ink-3); }
  ol { list-style: none; padding: 4px; display: grid; gap: 2px; background: var(--paper); border: 1px solid var(--rule); border-radius: var(--radius-lg); box-shadow: var(--shadow); }
  .item {
    position: relative;
    width: 100%;
    display: grid;
    grid-template-columns: var(--resw, 48px) 40px minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 9px 10px;
    text-align: left;
    border-radius: var(--radius);
    transition: background 0.15s;
  }
  .item:hover { background: var(--paper-2); }
  .item.on { background: var(--paper-2); box-shadow: inset 0 0 0 1px var(--accent); }
  /* result in the client's colors: blue win, red loss */
  .res {
    display: grid; place-items: center; height: 24px;
    font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
    color: var(--enemy-ink); background: var(--enemy-wash); border-radius: 4px;
  }
  .res.w { color: var(--ally-ink); background: var(--ally-wash); }
  .who { min-width: 0; display: grid; gap: 1px; }
  /* the story word sits beside the name, so role, KDA and minutes keep the whole second line */
  .line1 { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; min-width: 0; }
  .champ { font-weight: 600; font-size: 14.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meta { font-size: 12px; color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .story { flex: none; font-size: 12px; font-weight: 600; color: var(--ink-2); white-space: nowrap; }
  .item.loss .story { color: var(--ink-3); }
</style>
