<script lang="ts">
  /* The replay: your team's chance to win across the minutes the model reads, and, past a break in the
     axis, how the game ended. Click, drag or use the arrow keys. */
  import { untrack } from "svelte";
  import { cubicOut } from "svelte/easing";
  import { Tween } from "svelte/motion";
  import { interval, pct, reducedMotion, smooth } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { standing, stepKey, type TPoint } from "../lib/story";

  let { points, selected = $bindable(0), duration, win }:
    { points: TPoint[]; selected?: number; duration: number; win: boolean | null } = $props();

  const t = $derived(i18n.t.timeline);
  let W = $state(900);
  let host: HTMLDivElement | undefined = $state();
  const narrow = $derived(W < 560);
  const H = $derived(narrow ? 230 : 270);
  const PL = $derived(narrow ? 30 : 36);
  const PR = 10, PT = 40, PB = 34;

  const m0 = $derived(points[0].m - 0.5), m1 = $derived(points[points.length - 1].m);
  const end = $derived(win == null ? W - PR - 8 : narrow ? W - PR - 74 : W - PR - Math.max(170, W * 0.16));
  const x = (m: number) => PL + ((m - m0) / (m1 - m0)) * (end - PL);
  const y = (p: number) => PT + (1 - p) * (H - PT - PB);
  const base = $derived(H - PB + 1);

  const path = (pts: [number, number][]) => `${pts[0]}${smooth(pts)}`;
  function band(z: number | null) {
    const at = points.map((p) => [x(p.m), ...(z ? interval(p.lo, p.hi, z) : [p.lo, p.hi])] as const);
    return "M" + path(at.map((a) => [a[0], y(a[2])])) + "L" + path([...at].reverse().map((a) => [a[0], y(a[1])])) + "Z";
  }
  const line = $derived("M" + path(points.map((p) => [x(p.m), y(p.p)])));
  const area = $derived(`${line}L${x(m1)},${y(0.5)}L${x(points[0].m)},${y(0.5)}Z`);
  const sel = $derived(points[selected]);
  // the playhead slides when another minute is picked, never on load or resize
  const head = new Tween(untrack(() => ({ m: points[selected].m, p: points[selected].p })), { duration: 260, easing: cubicOut });
  $effect(() => { head.set({ m: sel.m, p: sel.p }, reducedMotion() ? { duration: 0 } : undefined); });
  const last = $derived(selected === points.length - 1);

  let ghost = $state<number | null>(null);   // the minute under the mouse
  function nearest(e: PointerEvent) {
    const px = e.clientX - host!.getBoundingClientRect().left;
    let best = 0;
    points.forEach((p, i) => { if (Math.abs(x(p.m) - px) < Math.abs(x(points[best].m) - px)) best = i; });
    return best;
  }
  let dragging = false;
  function down(e: PointerEvent) { dragging = true; host!.setPointerCapture(e.pointerId); selected = nearest(e); }
  function move(e: PointerEvent) {
    const n = nearest(e);
    if (dragging) selected = n;
    ghost = e.pointerType === "mouse" ? n : null;
  }
  const label = $derived(t.at(sel.m, pct(sel.p)));
  const lw = $derived(label.length * 6.6 + 18);
  const up = () => (dragging = false);
  function onKey(e: KeyboardEvent) {
    const n = stepKey(e, selected, points.length - 1);
    if (n != null) selected = n;
  }
</script>

<div class="tl" bind:this={host} bind:clientWidth={W} role="slider" tabindex="0" aria-label={t.aria}
  aria-valuemin={points[0].m} aria-valuemax={m1} aria-valuenow={sel.m} aria-valuetext={t.node(sel.m, pct(sel.p), pct(sel.lo), pct(sel.hi))}
  onpointerdown={down} onpointermove={move} onpointerleave={() => (ghost = null)} onpointerup={up} onpointercancel={up} onkeydown={onKey}>
  <svg width={W} height={H} viewBox="0 0 {W} {H}" aria-hidden="true">
    <defs>
      <linearGradient id="tl-line" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y(0.7)} y2={y(0.3)}><stop offset="0" class="sy" /><stop offset="0.5" class="sm" /><stop offset="1" class="sr" /></linearGradient>
      <linearGradient id="tl-area" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y(1)} y2={y(0)}><stop offset="0" class="sy" stop-opacity="0.34" /><stop offset="0.5" class="sy" stop-opacity="0" /><stop offset="0.5" class="sr" stop-opacity="0" /><stop offset="1" class="sr" stop-opacity="0.34" /></linearGradient>
      <pattern id="tl-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" class="hatch" /></pattern>
    </defs>
    {#each [0, 0.25, 0.75, 1] as g}<line x1={PL} x2={W - PR} y1={y(g)} y2={y(g)} class="grid" />{/each}
    {#each [0, 50, 100] as g}<text x={PL - 10} y={y(g / 100) + 4} text-anchor="end" class="num">{g}</text>{/each}
    {#if win != null}<rect x={end + 12} y={y(1)} width={W - PR - end - 12} height={y(0) - y(1)} fill="url(#tl-hatch)" />{/if}

    <path d={area} fill="url(#tl-area)" />
    <path d={band(null)} class="b95" />
    <path d={band(0.674)} class="b50" />
    <line x1={PL} x2={W - PR} y1={y(0.5)} y2={y(0.5)} class="coin" />
    <path d={line} class="line" />
    <text x={PL + 8} y={y(1) + 18} class="half you">{t.yourTeamAhead}</text>
    <text x={PL + 8} y={y(0) - 10} class="half riv">{t.rivalAhead}</text>

    <!-- the minutes, then a break in the axis: what comes after isn't read -->
    <line x1={PL} x2={end + 6} y1={base} y2={base} class="axis" />
    {#each points as p, i}
      <line x1={x(p.m)} x2={x(p.m)} y1={base} y2={base + 5} class="axis" />
      <text x={x(p.m)} y={base + 21} text-anchor="middle" class="num m" class:on={i === selected}>{p.m}</text>
      <circle cx={x(p.m)} cy={y(p.p)} r="3.500" class="dot {standing(p)}" />
    {/each}
    {#if win != null}
      <path d="M{end + 9} {base + 4}l4 -8M{end + 14} {base + 4}l4 -8" class="axis" />
      <line x1={end + 20} x2={W - PR} y1={base} y2={base} class="axis" />
      {#if !narrow}<text x={W - PR - 10} y={y(0.5) - 10} text-anchor="end" class="halo">{t.until(m1)}</text>{/if}
      <circle cx={W - PR - 1} cy={y(win ? 1 : 0)} r="9" class="end {win ? 'you' : 'riv'}" />
      <circle cx={W - PR - 1} cy={y(win ? 1 : 0)} r="4" class={win ? "you" : "riv"} />
      <text x={W - PR - 14} y={win ? y(1) + 18 : y(0) - 10} text-anchor="end" class="m halo">{t.resultAt(win, duration)}</text>
      <text x={W - PR} y={base + 21} text-anchor="end" class="num">{duration}</text>
    {/if}
    <text x={PL - 10} y={base + 21} text-anchor="end">{i18n.t.common.min}</text>

    {#if ghost != null && ghost !== selected}
      <g class="ghost" transform="translate({x(points[ghost].m)} 0)">
        <line y1={PT - 8} y2={base} />
        <circle cy={y(points[ghost].p)} r="6" />
        <text y={PT - 14} text-anchor="middle" class="num m">{pct(points[ghost].p)}</text>
      </g>
    {/if}
    <g class="head {standing(sel)}" transform="translate({x(head.current.m)} 0)">
      <line y1={PT - 10} y2={base + 5} />
      <circle cy={y(head.current.p)} r="11" class="halo2" />
      <circle cy={y(head.current.p)} r="5.500" class="pt" />
      <g transform="translate({last && narrow ? -lw / 2 + 12 : 0} 0)">
        <rect x={-lw / 2} y="4" width={lw} height="24" rx="12" class="flag" />
        <text y="20" text-anchor="middle" class="flagt">{label}</text>
      </g>
    </g>
  </svg>
</div>

<style>
  .tl { width: 100%; touch-action: pan-y; cursor: pointer; border-radius: var(--r-2); }
  .tl:focus-visible { outline-offset: 6px; }
  svg { overflow: visible; user-select: none; }
  text { font-size: 12px; font-weight: 500; fill: var(--ink-3); }
  .num { font-family: var(--mono); font-size: 11px; }
  .m { fill: var(--ink-2); }
  .on { fill: var(--ink); font-weight: 600; }
  .halo { paint-order: stroke; stroke: var(--panel); stroke-width: 5px; stroke-linejoin: round; }
  .you { fill: var(--you); }
  .riv { fill: var(--rival); }
  .end { opacity: 0.2; }
  .sy { stop-color: var(--you); }
  .sm { stop-color: var(--ink); }
  .sr { stop-color: var(--rival); }
  .hatch { stroke: var(--rule-2); stroke-width: 2; }
  .grid { stroke: var(--rule-2); }
  .coin { stroke: var(--edge); stroke-dasharray: 2 4; }
  .axis { stroke: var(--edge); fill: none; }
  .b95 { fill: var(--ink); opacity: 0.06; }
  .b50 { fill: var(--ink); opacity: 0.1; }
  .line { fill: none; stroke: url(#tl-line); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
  .dot { fill: var(--panel); stroke: var(--ink-2); stroke-width: 1.75; }
  .dot.ahead, .head.ahead { --c: var(--you); stroke: var(--c); }
  .dot.behind, .head.behind { --c: var(--rival); stroke: var(--c); }
  .ghost line { stroke: var(--edge); stroke-dasharray: 2 3; }
  .ghost circle { fill: none; stroke: var(--ink-3); }
  .head { --c: var(--ink); }
  .head line { stroke: var(--ink); stroke-opacity: 0.55; }
  .head .pt { fill: var(--c); stroke: var(--panel); stroke-width: 2.5; }
  .head .halo2 { fill: var(--c); stroke: none; opacity: 0.18; }
  .flag { fill: var(--ink); stroke: none; }
  .flagt { fill: var(--page); stroke: none; font-size: 11.5px; font-weight: 600; }
</style>
