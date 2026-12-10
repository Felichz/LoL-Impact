<script lang="ts">
  /* A game's win chance as a tiny line: your color above the coin flip, the rival's below. */
  let { ps, w = 38, h = 16 }: { ps: number[]; w?: number; h?: number } = $props();
  const d = $derived("M" + ps.map((p, i) => `${(i / (ps.length - 1)).toFixed(3)},${(1 - p).toFixed(3)}`).join("L"));
</script>

<svg width={w} height={h} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 .5H1" class="coin" />
  <path {d} class="line" />
</svg>

<style>
  svg { overflow: visible; }
  path { fill: none; vector-effect: non-scaling-stroke; stroke-linejoin: round; stroke-linecap: round; }
  .coin { stroke: var(--edge); stroke-dasharray: 1 3; }
  .line { stroke: url(#coin-unit); stroke-width: 1.5; }
</style>
