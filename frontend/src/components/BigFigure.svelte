<script lang="ts">
  /* How much and how sure: your team's chance to win at the chosen minute, as digits that roll and a
     gauge of a hundred ticks where the lit ones are the 95% range. */
  import type { Snippet } from "svelte";
  import { i18n } from "../lib/i18n.svelte";
  import { standing, type TPoint } from "../lib/story";

  let { point, children }: { point: TPoint; children?: Snippet } = $props();
  const t = $derived(i18n.t.matchDetail);
  const st = $derived(standing(point));
  const val = $derived(Math.round(point.p * 100));
  // keyed from the units up, so 9 to 10 adds a digit on the left
  const digits = $derived([...String(val)].map((d, i, a) => ({ d: +d, k: a.length - i })));
  const lo = $derived(Math.round(point.lo * 100)), hi = $derived(Math.round(point.hi * 100));
  const tick = (i: number) => (i === val ? "pt" : i >= lo && i <= hi ? "in" : i % 10 === 0 ? "ten" : "");
</script>

<section class="fig {st}" aria-label={t.figure}>
  <p class="top"><span class="st"><i></i>{t.state[st]}</span><span class="mn">{t.min(point.m)}</span></p>
  <div class="row">
    <p class="big">
      <span class="sr-only" aria-live="polite">{val}%</span>
      <span class="num" aria-hidden="true" data-value={val}>{#each digits as x (x.k)}<span class="d"><span class="col" style:transform="translateY({-x.d * 10}%)">{#each { length: 10 } as _, n}<b>{n}</b>{/each}</span></span>{/each}<span class="pc">%</span></span>
    </p>
    <p class="rng"><b class="tab">{i18n.t.common.range(`${lo}%`, `${hi}%`)}</b><span>{t.rangeNote}</span></p>
  </div>
  <div class="gauge" aria-hidden="true">
    {#each { length: 101 } as _, i}<i class={tick(i)} style:transition-delay="{Math.min(160, Math.abs(i - val) * 4)}ms"></i>{/each}
  </div>
  <p class="ax" aria-hidden="true"><span>0</span><span>50</span><span>100</span></p>
  {#if children}<p class="note">{@render children()}</p>{/if}
</section>

<style>
  .fig { --c: var(--ink); --c2: var(--ink); padding: 18px 20px 18px; }
  .fig.ahead { --c: var(--you); --c2: var(--you-2); }
  .fig.behind { --c: var(--rival); --c2: var(--rival-2); }
  .top { display: flex; justify-content: space-between; font-size: 13px; font-weight: 550; line-height: 1; color: var(--ink-2); }
  .st { color: var(--ink); }
  .st i { display: inline-block; width: 7px; height: 7px; margin-right: 8px; border-radius: 50%; vertical-align: 1px; background: var(--c); box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 22%, transparent); transition: background-color var(--t), box-shadow var(--t); }
  .mn { color: var(--ink-3); }

  .row { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin: 14px 0 18px; }
  .num { display: flex; font-size: 104px; font-weight: 620; line-height: 1; letter-spacing: -0.05em; }
  .d { display: block; height: 0.86em; overflow: hidden; }
  .col { display: block; margin-top: -0.07em; transition: transform 0.55s var(--ease); }
  .col b { display: block; height: 1em; padding-right: 0.055em; margin-right: -0.005em; font-weight: inherit; }
  .col b, .pc { color: transparent; background-image: linear-gradient(var(--c2), var(--c) 62%); background-clip: text; }
  .pc { align-self: flex-start; margin-left: 0.02em; font-size: 0.36em; font-weight: 550; line-height: 1.15; padding-right: 0.1em; letter-spacing: 0; }
  .rng { max-width: 19ch; padding-bottom: 2px; text-align: right; font-size: 12.5px; line-height: 1.4; color: var(--ink-3); }
  .rng b { display: block; font-size: 17px; font-weight: 600; letter-spacing: -0.02em; color: var(--ink); }

  .gauge { display: flex; justify-content: space-between; align-items: flex-end; height: 30px; }
  .gauge i { width: 1.5px; height: 30px; border-radius: 1px; background: var(--edge); transform: scaleY(0.36); transform-origin: bottom; transition: transform 0.4s var(--ease), background-color 0.3s; }
  .gauge .ten { transform: scaleY(0.56); background: var(--ink-3); }
  .gauge .in { transform: scaleY(0.72); background: color-mix(in srgb, var(--c) 62%, transparent); }
  .gauge .pt { transform: none; background: var(--c); box-shadow: 0 0 0 0.75px var(--c); }
  .ax { display: flex; justify-content: space-between; margin-top: 7px; font-family: var(--mono); font-size: 10.5px; line-height: 1; color: var(--ink-3); }
  .note { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--rule-2); font-size: 13px; line-height: 1.45; color: var(--ink-2); }
  @media (max-width: 1439px) { .num { font-size: 92px; } }
  @media (max-width: 640px) { .fig { padding: 16px; } .num { font-size: 84px; } .gauge i { width: 1px; } }
</style>
