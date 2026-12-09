<script lang="ts">
  /* The replay: your team's chance to win across the minutes the model reads, and, past a break in the
     axis, how the game ended. Click, drag or use the arrow keys. */
  import { untrack } from "svelte";
  import { cubicOut } from "svelte/easing";
  import { Tween } from "svelte/motion";
  import { interval, pct, reducedMotion } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { standing, stepKey, type TPoint } from "../lib/story";

  let { points, selected = $bindable(0), duration, win }:
    { points: TPoint[]; selected?: number; duration: number; win: boolean | null } = $props();

  const t = $derived(i18n.t.timeline);
  let W = $state(900);
  let host: HTMLDivElement | undefined = $state();
  const narrow = $derived(W < 560);
  const H = $derived(narrow ? 220 : 250);
  const PL = $derived(narrow ? 34 : 44);
  const PR = 10, PT = 26, PB = 34;

  const m0 = $derived(points[0].m - 0.5), m1 = $derived(points[points.length - 1].m);
  const end = $derived(win == null ? W - PR - 8 : narrow ? W - PR - 74 : W - PR - Math.max(170, W * 0.16));
  const x = (m: number) => PL + ((m - m0) / (m1 - m0)) * (end - PL);
  const y = (p: number) => PT + (1 - p) * (H - PT - PB);
  const base = $derived(H - PB + 1);

  function band(z: number | null) {
    const at = points.map((p) => [x(p.m), ...(z ? interval(p.lo, p.hi, z) : [p.lo, p.hi])] as const);
    return "M" + [...at.map((a) => `${a[0]},${y(a[2])}`), ...[...at].reverse().map((a) => `${a[0]},${y(a[1])}`)].join("L") + "Z";
  }
  const sel = $derived(points[selected]);
  // the playhead slides when another minute is picked, never on load or resize
  const head = new Tween(untrack(() => ({ m: points[selected].m, p: points[selected].p })), { duration: 260, easing: cubicOut });
  $effect(() => { head.set({ m: sel.m, p: sel.p }, reducedMotion() ? { duration: 0 } : undefined); });
  const last = $derived(selected === points.length - 1);

  function nearest(e: PointerEvent) {
    const px = e.clientX - host!.getBoundingClientRect().left;
    let best = 0;
    points.forEach((p, i) => { if (Math.abs(x(p.m) - px) < Math.abs(x(points[best].m) - px)) best = i; });
    selected = best;
  }
  let dragging = false;
  function down(e: PointerEvent) { dragging = true; host!.setPointerCapture(e.pointerId); nearest(e); }
  const up = () => (dragging = false);
  function onKey(e: KeyboardEvent) {
    const n = stepKey(e, selected, points.length - 1);
    if (n != null) selected = n;
  }
</script>

<div class="tl" bind:this={host} bind:clientWidth={W} role="slider" tabindex="0" aria-label={t.aria}
  aria-valuemin={points[0].m} aria-valuemax={m1} aria-valuenow={sel.m} aria-valuetext={t.node(sel.m, pct(sel.p), pct(sel.lo), pct(sel.hi))}
  onpointerdown={down} onpointermove={(e) => dragging && nearest(e)} onpointerup={up} onpointercancel={up} onkeydown={onKey}>
  <svg width={W} height={H} viewBox="0 0 {W} {H}" aria-hidden="true">
    <rect x={PL - 8} y={y(1)} width="4" height={y(0.5) - y(1)} class="you" />
    <rect x={PL - 8} y={y(0.5)} width="4" height={y(0) - y(0.5)} class="riv" />
    {#each [0, 0.25, 0.75, 1] as g}<line x1={PL} x2={W - PR} y1={y(g)} y2={y(g)} class="grid" />{/each}
    {#each [0, 50, 100] as g}<text x={PL - 14} y={y(g / 100) + 4} text-anchor="end">{g}</text>{/each}
    <text x={PL + 6} y={y(1) + 17} class="half you">{t.yourTeamAhead}</text>
    <text x={PL + 6} y={y(0) - 9} class="half riv">{t.rivalAhead}</text>

    <path d={band(null)} class="b95" />
    <path d={band(0.674)} class="b50" />
    <line x1={PL} x2={W - PR} y1={y(0.5)} y2={y(0.5)} class="coin" />
    <path d={"M" + points.map((p) => `${x(p.m)},${y(p.p)}`).join("L")} class="line" />

    <!-- the minutes, then a break in the axis: what comes after isn't read -->
    <line x1={PL} x2={end + 10} y1={base} y2={base} class="axis" />
    {#each points as p}
      <line x1={x(p.m)} x2={x(p.m)} y1={base} y2={base + 5} class="axis" />
      <text x={x(p.m)} y={base + 20} text-anchor="middle" class="m">{p.m}</text>
      <rect x={x(p.m) - 4} y={y(p.p) - 4} width="8" height="8" class="dot" />
    {/each}
    {#if win != null}
      <path d="M{end + 14} {base + 5}l6 -10M{end + 20} {base + 5}l6 -10" class="axis" />
      <line x1={end + 30} x2={W - PR} y1={base} y2={base} class="axis" />
      {#if !narrow}<text x={W - PR} y={y(0.5) - 9} text-anchor="end">{t.until(m1)}</text>{/if}
      <rect x={W - PR - 10} y={y(win ? 1 : 0) - 5} width="10" height="10" class={win ? "you" : "riv"} />
      <text x={W - PR} y={win ? y(1) + 23 : y(0) - 14} text-anchor="end" class="m">{t.resultAt(win, duration)}</text>
      <text x={W - PR} y={base + 20} text-anchor="end">{duration}</text>
    {/if}
    <text x={PL - 14} y={base + 20} text-anchor="end">{i18n.t.common.min}</text>

    <g class="head" transform="translate({x(head.current.m)} 0)">
      <line y1={PT - 4} y2={base + 5} />
      <rect x="-7" y={y(head.current.p) - 7} width="14" height="14" class={standing(sel)} />
      <text x={last ? -10 : 10} y={PT - 10} class="m" text-anchor={last ? "end" : "start"}>{t.at(sel.m, pct(sel.p))}</text>
    </g>
  </svg>
</div>

<style>
  .tl { width: 100%; touch-action: pan-y; cursor: pointer; }
  .tl:focus-visible { outline-offset: 6px; }
  svg { overflow: visible; user-select: none; }
  text { font-family: var(--label); font-size: 12px; font-weight: 500; fill: var(--ink-3); font-variant-numeric: tabular-nums; }
  .m { fill: var(--ink-2); font-weight: 600; }
  .half { font-weight: 600; }
  .you { fill: var(--you); }
  .riv { fill: var(--rival); }
  .grid { stroke: var(--rule-2); }
  .coin { stroke: var(--ink-2); stroke-width: 1.5; stroke-dasharray: 5 4; }
  .axis { stroke: var(--ink-2); stroke-width: 1.5; fill: none; }
  .b95 { fill: var(--band95); }
  .b50 { fill: var(--band50); }
  .line { fill: none; stroke: var(--ink); stroke-width: 2.5; stroke-linejoin: round; }
  .dot { fill: var(--ink); }
  .head line { stroke: var(--ink); stroke-width: 2; }
  .head rect { fill: var(--ink); stroke: var(--page); stroke-width: 2; }
  .head rect.ahead { fill: var(--you); }
  .head rect.behind { fill: var(--rival); }
</style>
