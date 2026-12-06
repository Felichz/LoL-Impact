<script lang="ts">
  /* Effect bar. Confirmed = solid, in the team's color; not sure (the interval covers 0) = dashed gray.
     Diverging from the center by default; one-sided (from the left edge) when every value is >= 0. */
  let {
    value,
    se = 0,
    max,
    confirmed,
    height = 26,
    tone = "auto",
    oneSided = false,
  }: {
    value: number; se?: number; max: number; confirmed: boolean; height?: number;
    tone?: "auto" | "ally" | "enemy" | "neutral"; oneSided?: boolean;
  } = $props();

  let w = $state(200);
  const pad = 6;
  const cx = $derived(oneSided ? pad : w / 2);
  const span = $derived(oneSided ? w - pad * 2 : w / 2 - pad);
  const s = $derived((v: number) =>
    cx + (Math.max(oneSided ? 0 : -max, Math.min(max, v)) / max) * span);
  const end = $derived(s(value));
  const mid = $derived(height / 2);
  const lo = $derived(s(value - 1.96 * se));
  const hi = $derived(s(value + 1.96 * se));
  const color = $derived(tone === "auto" ? (value >= 0 ? "ally" : "enemy") : tone);
</script>

<div class="fb {color}" bind:clientWidth={w} style:height="{height}px">
  <svg width={w} {height} aria-hidden="true">
    <rect x={pad} y={mid - 3} width={Math.max(0, w - pad * 2)} height="6" rx="3" class="track" />
    {#if se > 0}
      <line x1={lo} x2={hi} y1={mid} y2={mid} class="whisk" />
      <line x1={lo} x2={lo} y1={mid - 5} y2={mid + 5} class="whisk" />
      <line x1={hi} x2={hi} y1={mid - 5} y2={mid + 5} class="whisk" />
    {/if}
    {#if confirmed}
      <rect x={Math.min(cx, end)} y={mid - 3} width={Math.abs(end - cx)} height="6" rx="3" class="fill" />
      <circle cx={end} cy={mid} r="5" class="node" />
    {:else}
      <line x1={cx} x2={end} y1={mid} y2={mid} class="slack" />
      <circle cx={end} cy={mid} r="4.5" class="hollow" />
    {/if}
    {#if !oneSided}<line x1={cx} x2={cx} y1="2" y2={height - 2} class="axis" />{/if}
  </svg>
</div>

<style>
  .fb { width: 100%; min-width: 60px; --c: var(--ally); }
  .fb.enemy { --c: var(--enemy); }
  .fb.neutral { --c: var(--ink-3); }
  svg { overflow: visible; }
  .track { fill: var(--ash-soft); opacity: 0.6; }
  .axis { stroke: var(--ink-3); stroke-width: 1; }
  .fill { fill: var(--c); }
  .node { fill: var(--c); stroke: var(--paper); stroke-width: 2; }
  .slack { stroke: var(--ash); stroke-width: 2; stroke-dasharray: 3 3; }
  .hollow { fill: var(--paper); stroke: var(--ash); stroke-width: 1.6; }
  .whisk { stroke: var(--ink-2); stroke-width: 1; opacity: 0.55; }
</style>
