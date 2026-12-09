<script lang="ts">
  /* How much and how sure: your team's chance to win at the chosen minute, with its range on a 0 to 100 scale. */
  import { Tween } from "svelte/motion";
  import { cubicOut } from "svelte/easing";
  import { untrack, type Snippet } from "svelte";
  import { i18n } from "../lib/i18n.svelte";
  import { reducedMotion } from "../lib/format";
  import { standing, type TPoint } from "../lib/story";

  let { point, children }: { point: TPoint; children?: Snippet } = $props();
  const t = $derived(i18n.t.matchDetail);
  const st = $derived(standing(point));
  const n = new Tween(untrack(() => Math.round(point.p * 100)), { duration: 260, easing: cubicOut });
  $effect(() => { n.set(Math.round(point.p * 100), reducedMotion() ? { duration: 0 } : undefined); });
</script>

<section class="fig {st}" aria-label={t.figure}>
  <p class="top"><span class="chip tab">{t.min(point.m)}</span><span class="st"><i></i>{t.state[st]}</span></p>
  <p class="big"><span class="sr-only" aria-live="polite">{Math.round(point.p * 100)}%</span><span aria-hidden="true">{Math.round(n.current)}<span class="pc">%</span></span></p>
  <div class="how">
    <div class="scale" aria-hidden="true">
      <i class="base"></i>
      {#each [0, 25, 75, 100] as v}<i class="tk" style:left="{v}%"></i>{/each}<i class="tk half" style:left="50%"></i>
      <span class="lb a">0</span><span class="lb b">50</span><span class="lb c">100</span>
      <i class="br" style:left="{point.lo * 100}%" style:width="{(point.hi - point.lo) * 100}%"></i>
      <i class="pt" style:left="{point.p * 100}%"></i>
    </div>
    <p class="rng">{i18n.t.common.range(String(Math.round(point.lo * 100)), String(Math.round(point.hi * 100)))}</p>
    <p class="small">{t.rangeNote}</p>
  </div>
  {#if children}<p class="note">{@render children()}</p>{/if}
</section>

<style>
  .fig {
    --c: var(--ink); --d: var(--ink-3);
    display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 26px; align-items: end;
    padding-top: 14px; border-top: 2px solid var(--rule);
  }
  .fig.ahead { --c: var(--you); --d: var(--you); }
  .fig.behind { --c: var(--rival); --d: var(--rival); }
  .top { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; font-family: var(--label); font-size: 13px; font-weight: 600; line-height: 1; color: var(--ink-2); }
  .chip { padding: 5px 7px 4px; font-family: var(--voice); font-weight: 800; color: var(--page); background: var(--ink); }
  .st i { display: inline-block; width: 10px; height: 10px; margin-right: 6px; vertical-align: -1px; background: var(--d); }
  .big { margin-top: 14px; font-size: 148px; font-weight: 900; line-height: 0.84; letter-spacing: -0.055em; font-variant-numeric: tabular-nums; white-space: nowrap; color: var(--c); }
  .pc { margin-left: 0.06em; font-size: 0.4em; letter-spacing: 0; vertical-align: 0.95em; }
  .how { min-width: 0; padding-bottom: 4px; }
  .scale { position: relative; height: 42px; }
  .base { position: absolute; left: 0; right: 0; top: 27px; height: 2px; background: var(--ink-3); opacity: 0.6; }
  .tk { position: absolute; top: 23px; width: 1px; height: 10px; background: var(--ink-3); }
  .tk.half { top: 19px; width: 2px; height: 18px; margin-left: -1px; background: var(--ink-2); }
  .lb { position: absolute; top: 0; font-family: var(--label); font-size: 11px; font-weight: 500; line-height: 1; color: var(--ink-3); }
  .lb.a { left: 0; } .lb.b { left: 50%; transform: translateX(-50%); } .lb.c { right: 0; }
  .br { position: absolute; top: 20px; height: 16px; border: solid var(--ink); border-width: 0 2px; transition: left var(--t) var(--ease), width var(--t) var(--ease); }
  .br::before { content: ""; position: absolute; inset: 6px 0; background: var(--ink); opacity: 0.35; }
  .pt { position: absolute; top: 22px; width: 12px; height: 12px; margin-left: -6px; background: var(--d); transition: left var(--t) var(--ease); }
  .rng { margin-top: 6px; font-size: 22px; font-weight: 800; line-height: 1.1; letter-spacing: -0.01em; }
  .note { grid-column: 1 / -1; margin-top: 12px; font-size: 14px; color: var(--ink-2); }
  @media (max-width: 1439px) { .big { font-size: 124px; } }
  @media (max-width: 640px) { .big { font-size: 104px; } .fig { column-gap: 16px; } }
</style>
