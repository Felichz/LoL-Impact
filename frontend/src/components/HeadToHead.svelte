<script lang="ts">
  /* Lane by lane at one minute, biggest effect first, with the two players who held each lane.
     Picking another minute slides the rows to their new order. */
  import { flip } from "svelte/animate";
  import { cubicOut } from "svelte/easing";
  import type { PlayerAt, Role, Side } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { chance, gold, goldK, range, reducedMotion, sameName, signed } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import type { LaneEffect } from "../lib/story";
  import ChampIcon from "./ChampIcon.svelte";
  import RoleIcon from "./RoleIcon.svelte";
  import RangeBar from "./RangeBar.svelte";

  let { lanes, players, minute, mySide, me, max, focused, hover = $bindable(null), onfocuslane }:
    { lanes: LaneEffect[]; players: PlayerAt[]; minute: number; mySide: Side; me: string; max: number; focused: Role | null; hover?: Role | null; onfocuslane: (r: Role) => void } = $props();

  const t = $derived(i18n.t);
  const ranked = $derived([...lanes].sort((a, b) => Math.abs(b.pp) - Math.abs(a.pp)));
  const at = (r: Role, mine: boolean) => players.find((p) => p.landmark === minute && p.role === r && (p.side === mySide) === mine);
  const none = (l: LaneEffect) => Math.round(l.pp) === 0;
</script>

{#snippet player(p: PlayerAt | undefined, mine: boolean)}
  <div class="pl" class:r={!mine}>
    {#if p}
      <span class="ic"><ChampIcon id={p.champ} size={40} /></span>
      <span class="pn">
        <b>{champions.name(p.champ)}{#if sameName(p.name, me)}<span class="chip-you">{t.rift.you}</span>{/if}</b>
        <span class="small">{#if p.name}<span class="nm">{p.name}</span>{/if}<span class="tab">{p.kills} / {p.deaths}</span></span>
      </span>
      <span class="ps small">
        <span><b>{gold(p.gold_adv)}</b> {t.h2h.gold}</span>
        <span><b>{signed(p.cs_adv)}</b> {t.h2h.cs}</span>
        {#if p.pct != null}<span>{t.h2h.vsLane} <b>{Math.round(p.pct)}</b></span>{/if}
      </span>
    {/if}
  </div>
{/snippet}

<section class="h2h panel" aria-labelledby="hh-h">
  <div class="hd"><h2 class="sec" id="hh-h">{t.h2h.title(minute)}</h2>
  <p class="lede">{t.h2h.intro}</p></div>

  <div class="cols small" aria-hidden="true">
    <span><i></i>{t.h2h.yourTeam}</span>
    <span class="dir"><span>{t.h2h.helpedYou}</span><span>{t.h2h.helpedRival}</span></span>
    <span class="rv">{t.h2h.rival}<i></i></span>
  </div>
  <ol>
    {#each ranked as l (l.role)}
      <li class:on={focused === l.role} class:hov={hover === l.role} onpointerenter={() => (hover = l.role)} onpointerleave={() => (hover = null)} animate:flip={{ duration: reducedMotion() ? 0 : 260, easing: cubicOut }}>
        {@render player(at(l.role, true), true)}
        <button type="button" class="ln" aria-pressed={focused === l.role} onclick={() => onfocuslane(l.role)}>
          <span class="lr"><RoleIcon role={l.role} /><span>{t.common.role[l.role]}<small>{Math.abs(l.goldK) < 0.05 ? t.h2h.evenGold : t.h2h.laneGold(goldK(l.goldK))}</small></span></span>
          <RangeBar v={l.pp} lo={l.lo} hi={l.hi} sure={l.sure} min={-max} {max} flip tone={l.pp > 0 ? "you" : "riv"}
            label={t.rift.lane(t.common.role[l.role], chance(l.pp), chance(l.lo), chance(l.hi), l.sure)} />
          <span class="ev tab">
            <b class={!l.sure || none(l) ? "" : l.pp > 0 ? "you-c" : "riv-c"}>{chance(l.pp)}</b>
            <span class:no={!l.sure}>{none(l) ? t.common.noEffect : l.sure ? range(l.lo, l.hi) : t.common.notSure}</span>
          </span>
        </button>
        {@render player(at(l.role, false), false)}
      </li>
    {/each}
  </ol>
  <p class="small fine">{t.h2h.fine}</p>
</section>

<style>
  .h2h { padding: 22px 0 18px; --pad: 24px; }
  .hd, .fine { padding-inline: var(--pad); }
  .lede { margin-top: 4px; font-size: 14px; }
  .cols, li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr) minmax(0, 1fr); column-gap: 32px; padding-inline: var(--pad); }
  .cols { margin-top: 20px; padding-bottom: 10px; border-bottom: 1px solid var(--rule); font-size: 12px; color: var(--ink-3); }
  .cols i { display: inline-block; width: 7px; height: 7px; margin-right: 8px; border-radius: 50%; vertical-align: 1px; background: var(--you); }
  .cols .rv { text-align: right; }
  .cols .rv i { margin: 0 0 0 8px; background: var(--rival); }
  .dir { display: flex; justify-content: space-between; gap: 12px; padding: 0 92px 0 100px; }

  li { position: relative; align-items: center; padding-block: 11px; border-bottom: 1px solid var(--rule-2); margin-inline: 1px; background: var(--panel); transition: background-color 0.2s; }
  li:last-child { border-bottom-color: var(--rule); }
  li.hov { background: color-mix(in srgb, var(--raise) 55%, var(--panel)); }
  li.on { background: var(--raise); }
  li::before { content: ""; position: absolute; left: 0; top: 10px; bottom: 10px; width: 2px; border-radius: 2px; background: var(--ink); opacity: 0; transform: scaleY(0.3); transition: opacity 0.2s, transform var(--t) var(--ease); }
  li.on::before { opacity: 1; transform: none; }
  .pl { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; column-gap: 12px; align-items: center; }
  .pl.r { grid-template-columns: auto minmax(0, 1fr) 40px; text-align: right; }
  .r .ic { order: 3; }
  .r .pn { order: 2; }
  .r .ps { order: 1; text-align: left; }
  .pn > b { display: block; font-size: 14.5px; font-weight: 600; line-height: 1.3; letter-spacing: -0.01em; }
  .pn .small { display: block; font-size: 12px; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .nm::after { content: ", "; }
  .ps { font-size: 11.5px; line-height: 1.4; text-align: right; white-space: nowrap; color: var(--ink-3); }
  .ps > span { display: block; }
  .ps b { font-weight: 550; color: var(--ink-2); }

  .ln { display: grid; grid-template-columns: 88px minmax(0, 1fr) 80px; column-gap: 12px; align-items: center; min-height: 48px; text-align: left; line-height: 1.2; border-radius: var(--r-3); }
  .lr { display: flex; gap: 10px; align-items: center; font-size: 13.5px; font-weight: 600; white-space: nowrap; }
  .lr :global(svg) { flex: none; color: var(--ink-3); }
  .on .lr :global(svg), .hov .lr :global(svg) { color: var(--ink); }
  .lr small { display: block; margin-top: 2px; font-size: 11.5px; font-weight: 450; color: var(--ink-3); }
  .ev { text-align: right; }
  .ev b { display: block; font-size: 18px; font-weight: 600; line-height: 1.1; letter-spacing: -0.02em; }
  .ev span { font-size: 11.5px; font-weight: 450; color: var(--ink-3); white-space: nowrap; }
  .ev .no { font-weight: 600; color: var(--ink-2); }
  .fine { margin-top: 14px; font-size: 12px; color: var(--ink-3); max-width: 120ch; }

  @media (max-width: 1000px) { .ps { display: none; } .pl, .pl.r { grid-template-columns: 40px minmax(0, 1fr); } .pl.r { grid-template-columns: minmax(0, 1fr) 40px; } .dir { padding: 0; } .cols, li { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr); column-gap: 20px; } }
  @media (max-width: 640px) {
    .h2h { --pad: 16px; padding-top: 18px; }
    .cols { display: none; }
    ol { margin-top: 14px; border-top: 1px solid var(--rule); }
    li { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px 14px; padding-block: 14px; }
    .ln { grid-column: 1 / -1; grid-row: 1; grid-template-columns: 92px minmax(0, 1fr) 72px; }
    .pl { align-items: start; }
    .ps { display: block; grid-column: 2; text-align: left; white-space: normal; }
    .r .ps { order: 4; grid-column: 1; text-align: right; }
    .ps > span { display: inline; }
    .ps > span:not(:last-child)::after { content: ","; }
  }
</style>
