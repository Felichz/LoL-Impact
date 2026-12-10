<script lang="ts">
  /* What the draft says before the game, in words: the lane to watch, who even gold favors, and which
     rivals usually get ahead. */
  import type { Snippet } from "svelte";
  import { champions } from "../lib/champions.svelte";
  import { either, goldAbs, listed, pct, plainRange } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { snowballers, standing, watched, type Read } from "../lib/story";

  let { read, big = false, split = false, more }:
    { read: Read; big?: boolean; split?: boolean; more?: Snippet } = $props();
  const t = $derived(i18n.t.winCon);
  const lanes = $derived(watched(read));
  const names = $derived(listed(lanes.map((l) => i18n.t.verdict.lanePhrase[l.role])));
  const rivals = $derived(snowballers(read));
  const even = $derived(read.even);
</script>

<div class="wh" class:big class:split>
  <p class="head">{t.watch(names, lanes.length)}</p>
  <div>
    {#each lanes as l, i (l.role)}
      <p>{i === 0
        ? t.lane(champions.name(l.mine), champions.name(l.theirs), goldAbs(l.lead_k), read.m, either(l.pp), plainRange(l.lo, l.hi))
        : t.lane2(champions.name(l.mine), champions.name(l.theirs), either(l.pp), plainRange(l.lo, l.hi))}</p>
    {/each}
    {#if even}
      <p>{t.even(standing(even), pct(even.p), pct(even.lo), pct(even.hi), read.m)}
        {#if standing(even) !== "even"}{t.evenGold(even.goldK > 0, goldAbs(even.goldK))}{/if}</p>
    {/if}
    {#if rivals.length}
      <p>{t.ahead(listed(rivals.map((c) => champions.name(c.champ))), listed(rivals.map((c) => `+${c.lead}`)), rivals.length, read.m)}</p>
    {/if}
    {@render more?.()}
  </div>
</div>

<style>
  .wh { display: grid; gap: 8px; }
  .wh > div { display: grid; gap: 8px; align-content: start; max-width: 66ch; }
  .wh > div > :global(p) { font-size: 14px; line-height: 1.55; color: var(--ink-2); max-width: 66ch; text-wrap: pretty; }
  .head { font-size: 22px; font-weight: 600; line-height: 1.2; letter-spacing: -0.02em; word-spacing: 0.04em; color: var(--ink); text-wrap: balance; }
  .big { gap: 16px; }
  .split { grid-template-columns: 5fr 6fr; gap: 8px 32px; }
  .wh.big > div > :global(p) { font-size: 16px; }
  .big .head { font-size: clamp(32px, 3.5vw, 48px); line-height: 1.06; letter-spacing: -0.034em; max-width: 20ch; }
  @media (max-width: 640px) { .split { grid-template-columns: 1fr; } }
</style>
