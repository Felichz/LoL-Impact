<script lang="ts">
  /* Before the game, lane by lane: how far a clear lead there moves it, to whichever side gets it. */
  import { flip } from "svelte/animate";
  import { cubicOut } from "svelte/easing";
  import { champions } from "../lib/champions.svelte";
  import { either, goldAbs, plainRange, reducedMotion } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { watched, type Read } from "../lib/story";
  import ChampIcon from "./ChampIcon.svelte";
  import RangeBar from "./RangeBar.svelte";
  import RoleIcon from "./RoleIcon.svelte";

  let { read }: { read: Read } = $props();
  const t = $derived(i18n.t.swings);
  const MAX = 35;
  const top = $derived(new Set(watched(read).map((l) => l.role)));
</script>

<section class="swings panel" aria-labelledby="sw-h">
  <div class="hd"><h2 class="sec" id="sw-h">{t.title(read.m)}</h2><p class="lede">{t.intro}</p></div>
  <ol>
    {#each read.lanes as l (l.role)}
      <li class:top={top.has(l.role)} animate:flip={{ duration: reducedMotion() ? 0 : 260, easing: cubicOut }}>
        <span class="ic"><ChampIcon id={l.mine} size={36} /><ChampIcon id={l.theirs} size={36} /></span>
        <span class="who">
          <b><RoleIcon role={l.role} />{i18n.t.common.role[l.role]}</b>
          <span class="small">{t.vs(champions.name(l.mine), champions.name(l.theirs))}</span>
        </span>
        <span class="bar"><RangeBar v={l.pp} lo={l.lo} hi={l.hi} sure min={0} max={MAX} tone="ink"
          label={t.aria(i18n.t.common.role[l.role], either(l.pp), plainRange(l.lo, l.hi))} /></span>
        <span class="vv"><b>{either(l.pp)}</b><span class="small">{plainRange(l.lo, l.hi)}</span></span>
        <span class="ex small"><span>{t.lead(goldAbs(l.lead_k))}</span><span>{t.kill(`${Math.round(l.kill)}`)}</span></span>
      </li>
    {/each}
  </ol>
  <p class="small fine">{t.fine}</p>
</section>

<style>
  .swings { container-type: inline-size; padding: 22px 0 18px; --pad: 24px; }
  .hd, .fine { padding-inline: var(--pad); }
  .lede { margin-top: 4px; font-size: 14px; }
  ol { margin-top: 16px; border-top: 1px solid var(--rule); }
  li { display: grid; grid-template-columns: 78px 190px minmax(0, 1fr) 76px 170px; column-gap: 20px; align-items: center; min-height: 64px; padding: 10px var(--pad); margin-inline: 1px; border-bottom: 1px solid var(--rule-2); background: var(--panel); }
  li:last-child { border-bottom-color: var(--rule); }
  li.top { background: var(--raise); }
  .ic { display: flex; gap: 6px; }
  .who { min-width: 0; }
  .who b { display: flex; align-items: center; gap: 8px; font-size: 14.5px; font-weight: 600; line-height: 1.3; letter-spacing: -0.01em; }
  .who b :global(svg) { color: var(--ink-3); }
  .who .small { display: block; font-size: 12px; color: var(--ink-3); }
  .vv { text-align: right; }
  .vv b { display: block; font-size: 18px; font-weight: 600; line-height: 1.1; letter-spacing: -0.02em; }
  .vv .small { font-size: 11.5px; color: var(--ink-3); white-space: nowrap; }
  .ex { font-size: 12px; color: var(--ink-3); }
  .ex span { display: block; }
  .fine { margin-top: 14px; font-size: 12px; color: var(--ink-3); max-width: 120ch; }
  @container (max-width: 800px) {
    li { grid-template-columns: 78px minmax(0, 1fr) 76px; gap: 8px 14px; }
    .bar { grid-column: 1 / -1; grid-row: 2; }
    .ex { grid-column: 1 / -1; }
    .ex span { display: inline; }
    .ex span:first-child::after { content: "; "; }
  }
  @media (max-width: 640px) { .swings { --pad: 16px; padding-top: 18px; } }
</style>
