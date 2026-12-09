<script lang="ts">
  /* A value with its 95% range: a thick interval, an ink tick for the value, a zero line.
     Not sure: the interval is hatched. `flip` grows positive values to the left, toward your team's side. */
  let { v, lo, hi, sure, min, max, tone, flip = false, label }:
    { v: number; lo: number; hi: number; sure: boolean; min: number; max: number; tone: "you" | "riv"; flip?: boolean; label: string } = $props();
  const x = (n: number) => {
    const p = ((Math.min(Math.max(n, min), max) - min) / (max - min)) * 100;
    return flip ? 100 - p : p;
  };
  const a = $derived(Math.min(x(lo), x(hi)));
  const b = $derived(Math.max(x(lo), x(hi)));
</script>

<div class="bar" role="img" aria-label={label}>
  <i class="ax"></i>
  <i class="iv {sure ? tone : 'unsure'}" style:left="{a}%" style:width="{b - a}%"></i>
  <i class="zero" style:left="{x(0)}%"></i>
  <i class="pt" style:left="{x(v)}%"></i>
</div>

<style>
  .bar { position: relative; height: 22px; width: 100%; }
  i { position: absolute; }
  .ax { left: 0; right: 0; top: 10.5px; height: 1px; background: var(--rule-2); }
  .zero { top: 0; bottom: 0; width: 2px; margin-left: -1px; background: var(--ink-2); }
  .iv { top: 5px; height: 12px; }
  .you { background: var(--you); }
  .riv { background: var(--rival); }
  .unsure { background: repeating-linear-gradient(135deg, var(--ink-3) 0 2px, transparent 2px 5px); }
  .pt { top: 2px; width: 4px; height: 18px; margin-left: -2px; background: var(--ink); }
</style>
