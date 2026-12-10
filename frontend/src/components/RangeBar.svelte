<script lang="ts">
  /* A value with its 95% range: a soft bar that brightens toward its far end, an ink tick for the value,
     a zero line. Not sure: the bar is hatched. `flip` grows positive values to the left, toward your team. */
  let { v, lo, hi, sure, min, max, tone, flip = false, label }:
    { v: number; lo: number; hi: number; sure: boolean; min: number; max: number; tone: "you" | "riv" | "ink"; flip?: boolean; label: string } = $props();
  const x = (n: number) => {
    const p = ((Math.min(Math.max(n, min), max) - min) / (max - min)) * 100;
    return flip ? 100 - p : p;
  };
  const a = $derived(Math.min(x(lo), x(hi)));
  const b = $derived(Math.max(x(lo), x(hi)));
  const right = $derived(x(v) >= x(0));
</script>

<div class="bar" role="img" aria-label={label}>
  <i class="ax"></i>
  <i class="stem {sure ? tone : 'unsure'}" style:left="{Math.min(x(0), a)}%" style:width="{Math.max(0, Math.max(x(0), b) - Math.min(x(0), a))}%"></i>
  <i class="iv {sure ? tone : 'unsure'}" class:right style:left="{a}%" style:width="{b - a}%"></i>
  <i class="zero" style:left="{x(0)}%"></i>
  <i class="pt" style:left="{x(v)}%"></i>
</div>

<style>
  .bar { position: relative; height: 24px; width: 100%; }
  i { position: absolute; transition: left var(--t) var(--ease), width var(--t) var(--ease); }
  .ax { left: 0; right: 0; top: 11.5px; height: 1px; background-image: repeating-linear-gradient(90deg, var(--edge) 0 1px, transparent 1px 6px); }
  .zero { top: 3px; bottom: 3px; width: 1px; background: var(--ink-3); }
  .stem { top: 11px; height: 2px; opacity: 0.5; background: var(--c); }
  .stem.unsure { opacity: 0; }
  .iv { top: 8px; height: 8px; border-radius: 4px; background-image: linear-gradient(270deg, color-mix(in srgb, var(--c) 45%, transparent), var(--c)); }
  .iv.right { background-image: linear-gradient(90deg, color-mix(in srgb, var(--c) 45%, transparent), var(--c)); }
  .you { --c: var(--you); }
  .riv { --c: var(--rival); }
  .ink { --c: var(--ink-3); }
  .iv.unsure { background-image: repeating-linear-gradient(120deg, var(--ink-3) 0 1px, transparent 1px 5px); box-shadow: inset 0 0 0 1px var(--edge); }
  .pt { top: 4px; width: 3px; height: 16px; margin-left: -1.5px; border-radius: 2px; background: var(--ink); box-shadow: 0 0 0 2px var(--panel); }
</style>
