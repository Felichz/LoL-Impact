<script lang="ts" module>
  import type { Role, Side } from "../lib/api";
  export interface Pin { champ: string; role: Role; side: Side; me?: boolean; wc?: boolean }
</script>

<script lang="ts">
  /* Summoner's Rift with the ten champions and, when there is one, the effect of each lane:
     the color of the team it helped, as thick as the win chance it moved, with a lighter sleeve as wide
     as the far end of its margin of error. Not sure: thin, dashed, grey. */
  import { ROLES } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { chance, range } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { fountains } from "../lib/riftData";
  import { LABELS, LABELS_NARROW, PAD, PATHS, pctOf, spot, VB, weight } from "../lib/rift";
  import type { LaneEffect } from "../lib/story";

  let { pins, yourSide, lanes = [], focused = null, hover = $bindable(null), onfocuslane }:
    { pins: Pin[]; yourSide: Side; lanes?: LaneEffect[]; focused?: Role | null; hover?: Role | null; onfocuslane?: (r: Role) => void } = $props();

  const t = $derived(i18n.t);
  let w = $state(612);
  const k = $derived(VB / (w || VB));      // map units per CSS pixel: labels keep their size
  const narrow = $derived(w < 480);
  const spots = $derived(narrow ? LABELS_NARROW : LABELS);
  const yourTop = $derived(yourSide === "red");

  const champAt = (r: Role, mine: boolean) => pins.find((p) => p.role === r && (p.side === yourSide) === mine)?.champ;
  /** "Mid, Vex vs Akali" where it fits, the lane's name where it doesn't */
  function name(r: Role) {
    const lane = t.common.role[r], a = champAt(r, true), b = champAt(r, false);
    if (narrow || !a || !b) return lane;
    const full = t.rift.matchup(lane, champions.name(a), champions.name(b));
    return full.length * 5.7 * k <= spots[r].room ? full : lane;
  }
  const none = (l: LaneEffect) => Math.round(l.pp) === 0;
  const tone = (l: LaneEffect) => (!l.sure || none(l) ? "unsure" : l.pp > 0 ? "you" : "riv");
  const extent = (l: LaneEffect) => none(l) ? t.common.noEffect : l.sure ? range(l.lo, l.hi) : t.common.notSure;
  // mid is drawn last, over the jungle's rings
  const drawn = $derived((["JUNGLE", "TOP", "BOTTOM", "UTILITY", "MIDDLE"] as Role[])
    .flatMap((r) => lanes.find((l) => l.role === r) ?? []));

  function key(e: KeyboardEvent, r: Role) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onfocuslane?.(r);
  }
  // light runs a lane when it's picked or changes hands; the jungle's rings, too
  const run = $derived(focused ? lanes.find((l) => l.role === focused) : undefined);
  const faded = (r: Role) => hover != null && hover !== r;

  const G = 64;
  const grid = Array.from({ length: 9 }, (_, i) => `M${i * G} ${-PAD}V${512 + PAD}M${-PAD} ${i * G}H${512 + PAD}`).join("");
  const E0 = -PAD, E1 = 512 + PAD;
  // a ruler on the four edges, a longer mark every four
  const ruler = Array.from({ length: 31 }, (_, i) => {
    const v = 16 + i * 16, n = i % 4 === 3 ? 7 : 4;
    return `M${v} ${E0}v${n}M${v} ${E1}v${-n}M${E0} ${v}h${n}M${E1} ${v}h${-n}`;
  }).join("");

  /** which way the "You" tag hangs, so it stays on the map */
  const hang = (x: number) => (x > 430 ? "right" : x < 80 ? "left" : "below");
</script>

<div class="rift" bind:clientWidth={w} class:narrow>
  <svg class="ground" viewBox="{-PAD} {-PAD} {VB} {VB}" aria-hidden="true">
    <defs>
      <radialGradient id="rift-fade"><stop offset="0.45" stop-color="#fff" /><stop offset="1" stop-color="#000" /></radialGradient>
      <mask id="rift-vig" maskUnits="userSpaceOnUse" x={-PAD} y={-PAD} width={VB} height={VB}><rect x={-PAD} y={-PAD} width={VB} height={VB} fill="url(#rift-fade)" /></mask>
    </defs>
    <g class="grid" mask="url(#rift-vig)" style:stroke-width="{k}px"><path d={grid} style:stroke-width="{k}px" /></g>
    <path class="ruler" d={ruler} style:stroke-width="{k}px" />
    <!-- an explicit size: a symbol would otherwise stretch to the padded box -->
    <use href="#rift" x="0" y="0" width="512" height="512" />
    <use href="#rift-bases" clip-path="url(#rift-tr)" class="tint" class:riv={!yourTop} />
    <use href="#rift-bases" clip-path="url(#rift-bl)" class="tint" class:riv={yourTop} />
    {#each [["red", yourTop], ["blue", !yourTop]] as const as [f, mine]}
      {@const c = fountains[f]}
      <circle cx={c.cx} cy={c.cy} r={c.ring} class="plat" />
      <circle cx={c.cx} cy={c.cy} r={c.ring} class="tint" class:riv={!mine} />
      <circle cx={c.cx} cy={c.cy} r={c.ring} class="ring o" class:riv={!mine} />
      <circle cx={c.cx} cy={c.cy} r={c.r * 0.82} class="ring" class:riv={!mine} />
      <circle cx={c.cx} cy={c.cy} r={c.r * 0.3} class="fount" class:riv={!mine} />
    {/each}
  </svg>

  <svg viewBox="{-PAD} {-PAD} {VB} {VB}" role="group" aria-label={t.rift.aria}>
    {#each drawn as l (l.role)}
      {@const focus = focused === l.role}
      {@const wd = l.sure ? weight(l.pp) : 1.4}
      <g class="lane {tone(l)}" class:dim={faded(l.role)}>
        <path d={PATHS[l.role]} class="sleeve" style:stroke-width={l.sure ? Math.max(weight(l.lo), weight(l.hi)) : 0} />
        <path d={PATHS[l.role]} class="core" style:stroke-width={wd} />
        <path d={PATHS[l.role]} class="shine" style:stroke-width={wd > 2.5 ? Math.min(1.6, wd * 0.16) : 0} />
        {#if onfocuslane}
          <path d={PATHS[l.role]} class="hit" role="button" tabindex="0" aria-pressed={focus}
            aria-label={t.rift.lane(t.common.role[l.role], chance(l.pp), chance(l.lo), chance(l.hi), l.sure)}
            onpointerenter={() => (hover = l.role)} onpointerleave={() => (hover = null)}
            onclick={() => onfocuslane?.(l.role)} onkeydown={(e) => key(e, l.role)} />
        {/if}
      </g>
    {/each}
    {#if run && run.sure && !none(run)}
      {#key `${run.role}${run.pp}`}
        <path d={PATHS[run.role]} pathLength="100" class="pulse" class:back={(run.pp > 0) === yourTop}
          fill="none" stroke-linecap="round" style:stroke-width={Math.max(1.6, weight(run.pp) * 0.32)} />
      {/key}
    {/if}

    <g class="labels" style:stroke-width="{3.2 * k}px" aria-hidden="true">
      <text x="452" y="2" class="base" class:riv={!yourTop} text-anchor="end" style:font-size="{12 * k}px">{yourTop ? t.rift.yourBase("red") : t.rift.theirBase("red")}</text>
      <text x="60" y="518" class="base" class:riv={yourTop} style:font-size="{12 * k}px">{yourTop ? t.rift.theirBase("blue") : t.rift.yourBase("blue")}</text>
      <text x="128" y="102" class="water" text-anchor="middle" transform="rotate(38 128 102)" style:font-size="{11.5 * k}px">{t.rift.river}</text>
      {#each drawn as l (l.role)}
        {@const s = spots[l.role]}
        <text x={s.x} y={s.y} text-anchor={s.anchor} class="val {tone(l)}" style:opacity={faded(l.role) ? 0.25 : 1}>
          <tspan class="n" style:font-size="{11.5 * k}px">{name(l.role)}</tspan>
          <tspan class="v" x={s.x} dy={21 * k} style:font-size="{22 * k}px">{chance(l.pp)}</tspan>
          <tspan class="r" x={s.x} dy={15 * k} style:font-size="{11 * k}px">{extent(l)}</tspan>
        </text>
      {/each}
    </g>
  </svg>

  <div class="pins">
    {#each pins as p (p.side + p.role)}
      {@const [x, y] = spot(p.role, p.side)}
      {@const mine = p.side === yourSide}
      <div class="pin" class:riv={!mine} class:me={p.me} class:wc={p.wc} class:dim={faded(p.role)} style:left="{pctOf(x)}%" style:top="{pctOf(y)}%">
        {#if champions.icon(p.champ)}
          <img src={champions.icon(p.champ)} width="36" height="36" alt={t.rift.pin(champions.name(p.champ), t.common.role[p.role], mine)} />
        {/if}
        {#if p.me}<span class="tag {hang(x)}" aria-hidden="true">{t.rift.you}</span>{/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .rift { position: relative; aspect-ratio: 1; width: 100%; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .ground { will-change: transform; }   /* its own layer: the strokes above repaint without it */

  .grid path { stroke: var(--rule-2); fill: none; }
  .ruler { fill: none; stroke: var(--edge); }
  .crop { fill: none; stroke: var(--ink-3); stroke-width: 1; }
  .tint { fill: var(--you); opacity: var(--tint); }
  .tint.riv, .fount.riv { fill: var(--rival); }
  .ring { fill: none; stroke: var(--you); opacity: 0.4; }
  .ring.o { opacity: 0.16; }
  .ring.riv { stroke: var(--rival); }
  .plat { fill: var(--b1); }
  .fount { fill: var(--you); }

  .lane { --c: var(--you); --c2: var(--you-2); transition: opacity 0.25s; }
  .lane.riv { --c: var(--rival); --c2: var(--rival-2); }
  .lane.unsure { --c: var(--ink-3); --c2: var(--ink-3); }
  .dim { opacity: 0.22; }
  .lane path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .core, .sleeve { stroke: var(--c); transition: stroke-width var(--t) var(--ease), stroke var(--t) var(--ease); }
  .sleeve { opacity: var(--sleeve); }
  .shine { stroke: var(--c2); opacity: 0.55; transition: stroke-width var(--t) var(--ease), stroke var(--t) var(--ease); }
  .unsure .core { stroke-dasharray: 3 4; }
  .unsure .sleeve, .unsure .shine { opacity: 0; }
  /* one pulse of light runs the lane being read, toward the base it pushed */
  .pulse { stroke: #fff; opacity: 0; stroke-dasharray: 9 200; animation: run 1.3s cubic-bezier(0.5, 0, 0.3, 1) 0.15s; }
  .pulse.back { animation-direction: reverse; }
  @keyframes run { 0% { stroke-dashoffset: 9; opacity: 0; } 15%, 80% { opacity: 0.85; } 100% { stroke-dashoffset: -100; opacity: 0; } }
  .hit { stroke: transparent; stroke-width: 24; pointer-events: stroke; cursor: pointer; }
  .hit:focus-visible { outline: none; stroke: var(--ink); stroke-opacity: 0.22; }

  /* the halo is the wall's own tone, so text holds over any terrain */
  .labels { pointer-events: none; }
  .labels text { font-weight: 500; fill: var(--ink-2); paint-order: stroke; stroke: var(--wall); stroke-linejoin: round; transition: opacity 0.25s; }
  .base { fill: var(--ink-3) !important; }
  .water { fill: var(--ink-3) !important; letter-spacing: 0.04em; }
  .v { font-weight: 620; letter-spacing: -0.02em; fill: var(--you); }
  .riv .v { fill: var(--rival); }
  .unsure .v { fill: var(--ink-2); }
  .r { fill: var(--ink-3); }

  .pins { position: absolute; inset: 0; pointer-events: none; }
  .pin {
    --s: 28px; --c: var(--you);
    position: absolute; width: var(--s); height: var(--s); margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2);
    border-radius: 50%; background: var(--panel);
    box-shadow: 0 0 0 2px var(--panel), 0 0 0 3.5px var(--c), 0 4px 12px rgba(0, 0, 0, 0.45);
    transition: opacity 0.25s;
  }
  .pin.dim { opacity: 0.35; }
  .narrow .pin { --s: 21px; }
  .pin.riv { --c: var(--rival); }
  .pin img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
  .pin.me { --s: 34px; --c: var(--ink); z-index: 1; }
  .narrow .pin.me { --s: 26px; }
  .pin.wc::before { content: ""; position: absolute; inset: -8px; border: 1.5px dashed var(--rival); border-radius: 50%; opacity: 0.9; }
  .tag {
    position: absolute; padding: 3px 6px; border-radius: 99px;
    font-size: 10.5px; font-weight: 650; line-height: 1; white-space: nowrap;
    color: var(--page); background: var(--ink);
  }
  .tag.below { left: 50%; top: calc(100% + 6px); transform: translateX(-50%); }
  .tag.right { left: calc(100% + 7px); top: 50%; transform: translateY(-50%); }
  .tag.left { right: calc(100% + 7px); top: 50%; transform: translateY(-50%); }
</style>
