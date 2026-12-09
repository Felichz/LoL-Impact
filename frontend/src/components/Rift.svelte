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

  let { pins, yourSide, lanes = [], focused = null, onfocuslane }:
    { pins: Pin[]; yourSide: Side; lanes?: LaneEffect[]; focused?: Role | null; onfocuslane?: (r: Role) => void } = $props();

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
  /** which way the "You" tag hangs, so it stays on the map */
  const hang = (x: number) => (x > 430 ? "right" : x < 80 ? "left" : "below");
</script>

<div class="rift" bind:clientWidth={w} class:narrow>
  <svg viewBox="{-PAD} {-PAD} {VB} {VB}" role="group" aria-label={t.rift.aria}>
    <!-- an explicit size: a symbol would otherwise stretch to the padded box -->
    <use href="#rift" x="0" y="0" width="512" height="512" />
    <use href="#rift-bases" clip-path="url(#rift-tr)" class="tint" class:riv={!yourTop} />
    <use href="#rift-bases" clip-path="url(#rift-bl)" class="tint" class:riv={yourTop} />
    {#each [["red", yourTop], ["blue", !yourTop]] as const as [f, mine]}
      {@const c = fountains[f]}
      <circle cx={c.cx} cy={c.cy} r={c.ring} class="plat" />
      <circle cx={c.cx} cy={c.cy} r={c.ring} class="tint" class:riv={!mine} />
      <circle cx={c.cx} cy={c.cy} r={c.r + 2.5} class="pad" />
      <circle cx={c.cx} cy={c.cy} r={c.r * 0.5} class="fount" class:riv={!mine} />
    {/each}

    {#each drawn as l (l.role)}
      {@const focus = focused === l.role}
      <g class="lane {tone(l)}">
        <path d={PATHS[l.role]} class="sleeve" style:stroke-width={l.sure ? Math.max(weight(l.lo), weight(l.hi)) : 0} />
        <path d={PATHS[l.role]} class="core" style:stroke-width={l.sure ? weight(l.pp) : 1.4} />
        {#if onfocuslane}
          <path d={PATHS[l.role]} class="hit" role="button" tabindex="0" aria-pressed={focus}
            aria-label={t.rift.lane(t.common.role[l.role], chance(l.pp), chance(l.lo), chance(l.hi), l.sure)}
            onclick={() => onfocuslane?.(l.role)} onkeydown={(e) => key(e, l.role)} />
        {/if}
      </g>
    {/each}

    <g class="labels" style:stroke-width="{3.2 * k}px" aria-hidden="true">
      <text x="452" y="2" class="base" class:riv={!yourTop} text-anchor="end" style:font-size="{12 * k}px">{yourTop ? t.rift.yourBase("red") : t.rift.theirBase("red")}</text>
      <text x="60" y="518" class="base" class:riv={yourTop} style:font-size="{12 * k}px">{yourTop ? t.rift.theirBase("blue") : t.rift.yourBase("blue")}</text>
      <text x="128" y="102" class="water" text-anchor="middle" transform="rotate(38 128 102)" style:font-size="{11.5 * k}px">{t.rift.river}</text>
      {#each drawn as l (l.role)}
        {@const s = spots[l.role]}
        <text x={s.x} y={s.y} text-anchor={s.anchor} class="val {tone(l)}">
          <tspan class="n" style:font-size="{11 * k}px">{name(l.role)}</tspan>
          <tspan class="v" x={s.x} dy={20 * k} style:font-size="{21 * k}px">{chance(l.pp)}</tspan>
          <tspan class="r" x={s.x} dy={15 * k} style:font-size="{11 * k}px">{extent(l)}</tspan>
        </text>
      {/each}
    </g>
  </svg>

  <div class="pins">
    {#each pins as p (p.side + p.role)}
      {@const [x, y] = spot(p.role, p.side)}
      {@const mine = p.side === yourSide}
      <div class="pin" class:riv={!mine} class:me={p.me} class:wc={p.wc} style:left="{pctOf(x)}%" style:top="{pctOf(y)}%">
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
  svg { width: 100%; height: 100%; overflow: visible; }

  .tint { fill: var(--you); opacity: var(--tint); }
  .tint.riv, .fount.riv { fill: var(--rival); }
  .plat { fill: var(--b1); }
  .pad { fill: var(--b3); }
  .fount { fill: var(--you); }

  .lane { --c: var(--you); }
  .lane.riv { --c: var(--rival); }
  .lane.unsure { --c: var(--ink-3); }
  .lane path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .core, .sleeve { stroke: var(--c); transition: stroke-width var(--t) var(--ease), stroke var(--t) var(--ease); }
  .sleeve { opacity: var(--sleeve); }
  .unsure .core { stroke-dasharray: 4 3; }
  .unsure .sleeve { opacity: 0; }
  .hit { stroke: transparent; stroke-width: 22; pointer-events: stroke; cursor: pointer; }
  .hit:hover { stroke: var(--ink); stroke-opacity: 0.1; }
  .hit:focus-visible { outline: none; stroke: var(--ink); stroke-opacity: 0.3; }

  /* the halo is the wall's own tone: a cartographer's knockout, so text holds over any terrain */
  .labels { pointer-events: none; }
  .labels text { font-family: var(--label); font-weight: 600; fill: var(--ink-2); letter-spacing: 0.03em; paint-order: stroke; stroke: var(--wall); stroke-linejoin: round; }
  .base { fill: var(--you) !important; font-weight: 700 !important; }
  .base.riv { fill: var(--rival) !important; }
  .water { font-style: italic; font-weight: 500 !important; }
  .v { font-family: var(--voice); font-weight: 800; letter-spacing: -0.01em; font-variant-numeric: tabular-nums; fill: var(--you); }
  .riv .v { fill: var(--rival); }
  .unsure .v { fill: var(--ink-2); }
  .r { font-weight: 500; font-variant-numeric: tabular-nums; }
  .unsure .r { font-weight: 700; }

  .pins { position: absolute; inset: 0; pointer-events: none; }
  .pin {
    --s: 30px;
    position: absolute; width: var(--s); height: var(--s); margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2);
    border: 2px solid var(--you); border-radius: 50%; background: var(--page);
  }
  .narrow .pin { --s: 24px; }
  .pin.riv { border-color: var(--rival); }
  .pin img { width: 100%; height: 100%; border-radius: 50%; }
  .pin.me { --s: 36px; border: 3px solid var(--ink); z-index: 1; }
  .narrow .pin.me { --s: 30px; }
  .pin.wc::before { content: ""; position: absolute; inset: -7px; border: 2px dashed var(--rival); border-radius: 50%; }
  .tag {
    position: absolute; padding: 3px 5px 2px;
    font-family: var(--label); font-size: 11px; font-weight: 800; line-height: 1; white-space: nowrap;
    color: var(--page); background: var(--ink);
  }
  .tag.below { left: 50%; top: calc(100% + 3px); transform: translateX(-50%); }
  .tag.right { left: calc(100% + 4px); top: 50%; transform: translateY(-50%); }
  .tag.left { right: calc(100% + 4px); top: 50%; transform: translateY(-50%); }
</style>
