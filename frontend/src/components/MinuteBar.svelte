<script lang="ts">
  /* The minutes the model reads, as buttons over the line they draw: each one's chance to win, its 95%
     range, and a thumb that slides to the one being read. */
  import { pct } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { standing, stepKey, type TPoint } from "../lib/story";

  let { points, selected = $bindable(0) }: { points: TPoint[]; selected?: number } = $props();
  const t = $derived(i18n.t);
  let host: HTMLDivElement | undefined = $state();

  const line = $derived("M" + points.map((p, i) => `${i + 0.5},${1 - p.p}`).join("L"));
  const band = $derived("M" + [...points.map((p, i) => `${i + 0.5},${1 - p.hi}`), ...points.map((p, i) => `${i + 0.5},${1 - p.lo}`).reverse()].join("L") + "Z");

  function onKey(e: KeyboardEvent) {
    const n = stepKey(e, selected, points.length - 1);
    if (n == null) return;
    selected = n;
    host?.querySelectorAll<HTMLElement>("button")[n]?.focus();
  }
</script>

<!-- svelte-ignore a11y_interactive_supports_focus -->
<div class="mins" role="radiogroup" aria-label={t.matchDetail.minutes} bind:this={host} onkeydown={onKey} style:--n={points.length}>
  <i class="thumb" style:transform="translateX({selected * 100}%)" aria-hidden="true"></i>
  <div class="plot" aria-hidden="true">
    <svg viewBox="0 0 {points.length} 1" preserveAspectRatio="none">
      <path d="M0 .5H{points.length}" class="coin" />
      <path d={band} class="band" />
      <path d={line} class="line" />
    </svg>
    {#each points as p, i}<i class="dot {standing(p)}" class:on={i === selected} style:left="{((i + 0.5) / points.length) * 100}%" style:top="{(1 - p.p) * 100}%"></i>{/each}
  </div>
  {#each points as p, i}
    <button type="button" role="radio" aria-checked={i === selected} tabindex={i === selected ? 0 : -1}
      aria-label={t.timeline.node(p.m, pct(p.p), pct(p.lo), pct(p.hi))} onclick={() => (selected = i)}>
      <span class="m">{t.matchDetail.min(p.m)}</span>
      <span class="p tab">{pct(p.p)}</span>
    </button>
  {/each}
</div>

<style>
  .mins { position: relative; display: grid; grid-template-columns: repeat(var(--n), 1fr); height: 104px; }
  .thumb {
    position: absolute; left: 0; top: 0; bottom: 0; width: calc(100% / var(--n));
    transition: transform var(--t) var(--ease);
  }
  .thumb::before {
    content: ""; position: absolute; inset: 0; border-radius: var(--r-2);
    background-color: var(--raise); box-shadow: inset 0 0 0 1px var(--edge), inset 0 1.5px 0 var(--lit);
  }
  .plot { position: absolute; left: 0; right: 0; bottom: 10px; height: 34px; pointer-events: none; }
  svg { width: 100%; height: 100%; overflow: visible; }
  path { fill: none; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
  .coin { stroke: var(--edge); stroke-dasharray: 1 4; stroke-linecap: round; }
  .band { fill: var(--ink); opacity: 0.07; }
  .line { stroke: url(#coin-unit); stroke-width: 1.75; }
  .dot { position: absolute; width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; border-radius: 50%; background: var(--ink-2); box-shadow: 0 0 0 2.5px var(--panel); transition: transform var(--t) var(--ease), box-shadow var(--t); }
  .dot.ahead { background: var(--you); }
  .dot.behind { background: var(--rival); }
  .dot.on { transform: scale(1.3); box-shadow: 0 0 0 2px var(--raise), 0 0 0 5px color-mix(in srgb, var(--ink) 16%, transparent); }

  button { position: relative; display: grid; align-content: start; justify-items: center; gap: 5px; padding: 12px 4px 0; min-width: 0; border-radius: var(--r-2); }
  .m { font-size: 12px; font-weight: 500; line-height: 1; color: var(--ink-3); transition: color 0.2s; }
  .p { font-size: 18px; font-weight: 600; line-height: 1.05; letter-spacing: -0.03em; color: var(--ink-2); transition: color 0.2s; }
  button:hover .p, button:hover .m, button[aria-checked="true"] .p { color: var(--ink); }
  button[aria-checked="true"] .m { color: var(--ink-2); }
  @media (max-width: 640px) { .p { font-size: 16px; } .m { font-size: 11px; } }
</style>
