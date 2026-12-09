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
  import RangeBar from "./RangeBar.svelte";

  let { lanes, players, minute, mySide, me, max, focused, onfocuslane }:
    { lanes: LaneEffect[]; players: PlayerAt[]; minute: number; mySide: Side; me: string; max: number; focused: Role | null; onfocuslane: (r: Role) => void } = $props();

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

<section class="h2h" aria-labelledby="hh-h">
  <h2 class="sec" id="hh-h">{t.h2h.title(minute)}</h2>
  <p class="lede">{t.h2h.intro}</p>

  <div class="cols small" aria-hidden="true">
    <span><i></i>{t.h2h.yourTeam}</span>
    <span class="dir"><span>{t.h2h.helpedYou}</span><span>{t.h2h.helpedRival}</span></span>
    <span class="rv">{t.h2h.rival}<i></i></span>
  </div>
  <ol>
    {#each ranked as l (l.role)}
      <li class:on={focused === l.role} animate:flip={{ duration: reducedMotion() ? 0 : 260, easing: cubicOut }}>
        {@render player(at(l.role, true), true)}
        <button type="button" class="ln" aria-pressed={focused === l.role} onclick={() => onfocuslane(l.role)}>
          <span class="lr">{t.common.role[l.role]}<small>{Math.abs(l.goldK) < 0.05 ? t.h2h.evenGold : t.h2h.laneGold(goldK(l.goldK))}</small></span>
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
  .h2h { padding-top: 18px; border-top: 2px solid var(--rule); }
  .lede { margin-top: 6px; }
  .cols, li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr) minmax(0, 1fr); column-gap: 28px; }
  .cols { margin-top: 18px; padding-bottom: 8px; border-bottom: 2px solid var(--rule); font-weight: 600; }
  .cols i { display: inline-block; width: 10px; height: 10px; margin-right: 6px; vertical-align: -1px; background: var(--you); }
  .cols .rv { text-align: right; }
  .cols .rv i { margin: 0 0 0 6px; background: var(--rival); }
  .dir { display: flex; justify-content: space-between; gap: 12px; padding: 0 88px 0 82px; }

  li { position: relative; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--rule-2); background: var(--page); }
  li.on { background: var(--raise); box-shadow: -10px 0 0 var(--raise), 10px 0 0 var(--raise); }
  .pl { display: grid; grid-template-columns: 43px minmax(0, 1fr) auto; column-gap: 12px; align-items: center; }
  .pl.r { grid-template-columns: auto minmax(0, 1fr) 43px; text-align: right; }
  .ic { border-left: 3px solid var(--you); }
  .r .ic { order: 3; border-left: 0; border-right: 3px solid var(--rival); }
  .r .pn { order: 2; }
  .r .ps { order: 1; text-align: left; }
  .pn > b { display: block; font-size: 16px; font-weight: 700; line-height: 1.2; }
  .pn .small { display: block; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .nm::after { content: ", "; }
  .ps { font-size: 12px; text-align: right; white-space: nowrap; }
  .ps > span { display: block; }
  .ps b { font-family: var(--voice); font-size: 13px; font-weight: 700; color: var(--ink); }

  .ln { display: grid; grid-template-columns: 70px minmax(0, 1fr) 76px; column-gap: 12px; align-items: center; min-height: 48px; text-align: left; line-height: 1.2; }
  .lr { font-size: 14px; font-weight: 700; }
  .lr small { display: block; font-family: var(--label); font-size: 11px; font-weight: 500; color: var(--ink-3); }
  .ev { text-align: right; }
  .ev b { display: block; font-size: 20px; font-weight: 800; line-height: 1; }
  .ev span { font-family: var(--label); font-size: 11.5px; font-weight: 500; color: var(--ink-2); white-space: nowrap; }
  .ev .no { font-weight: 800; color: var(--ink); }
  .fine { margin-top: 12px; max-width: 100ch; }

  @media (max-width: 1000px) { .ps { display: none; } .pl, .pl.r { grid-template-columns: 43px minmax(0, 1fr); } .pl.r { grid-template-columns: minmax(0, 1fr) 43px; } .dir { padding: 0; } .cols, li { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr); column-gap: 20px; } }
  @media (max-width: 640px) {
    .cols { display: none; }
    ol { margin-top: 14px; border-top: 2px solid var(--rule); }
    li { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px 14px; }
    .ln { grid-column: 1 / -1; grid-row: 1; grid-template-columns: 70px minmax(0, 1fr) 72px; }
    .pl { align-items: start; }
    .ps { display: block; grid-column: 2; font-size: 11.5px; line-height: 1.4; text-align: left; }
    .r .ps { order: 4; grid-column: 1; text-align: right; }
    .ps > span { display: inline; }
    .ps > span:not(:last-child)::after { content: ","; }
    .ps { white-space: normal; }
  }
</style>
