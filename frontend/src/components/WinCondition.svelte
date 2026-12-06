<script lang="ts">
  /* What the model can say before a game: the confirmed win condition (marksmen),
     the early-gold rule, and every enemy's conversion without a false ranking. */
  import { ROLES } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { chance } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { classes, isMarksman, type WCEntry } from "../lib/story";
  import ChampIcon from "./ChampIcon.svelte";
  import ForceBar from "./ForceBar.svelte";
  import Tip from "./Tip.svelte";

  let { title, rival, own = [], unit, max = 30 }:
    { title: string; rival: WCEntry[]; own?: WCEntry[]; unit: string; max?: number } = $props();

  const cls = (e: WCEntry) => classes(e.tags, tc.role[e.role] ?? e.role);

  const t = $derived(i18n.t.winCon);
  const tc = $derived(i18n.t.common);
  const rivalMk = $derived(rival.filter(isMarksman));
  const ownMk = $derived(own.filter(isMarksman));
  const ordered = $derived([...rival].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role)));
  const list = (xs: string[]) => xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${t.and} ${xs[xs.length - 1]}`;
  const withLane = (xs: WCEntry[]) => list(xs.map((x) => `${champions.name(x.champ)} (${tc.role[x.role] ?? x.role})`));
  const names = (xs: WCEntry[]) => list(xs.map((x) => champions.name(x.champ)));
</script>

<section class="wc">
  <h2 class="sec-title">{title}</h2>

  <div class="lead">
    <p class="head">
      {#if rivalMk.length}{t.marksman(withLane(rivalMk), rivalMk.length)}{:else}{t.noMarksman}{/if}
    </p>
    <ul class="facts">
      <li>{t.earlyRule}</li>
      {#if ownMk.length}<li>{t.ownMarksman(names(ownMk), ownMk.length)}</li>{/if}
    </ul>
  </div>

  {#if ordered.length}
    <h3 class="label">{t.listTitle}</h3>
    <ul class="list">
      {#each ordered as e}
        {@const mk = isMarksman(e)}
        <li class:mk>
          <ChampIcon id={e.champ} size={40} />
          <span class="who">
            <span class="nm">{champions.name(e.champ)}{#if mk}<span class="tag-you">{t.confirmed}</span>{/if}</span>
            <span class="cls">{tc.role[e.role] ?? e.role}{#if cls(e).length}{" · "}{cls(e).join(" · ")}{/if}</span>
          </span>
          <ForceBar value={e.value} se={e.se} {max} confirmed={e.sure} tone="enemy" oneSided />
          <span class="vals">
            <span class="num v" class:slack={!e.sure}>{chance(e.value)}</span>
            <span class="sub">{t.range(chance(e.value - 1.96 * e.se), chance(e.value + 1.96 * e.se))}{#if !e.sure}{" · "}{tc.notSure}<Tip text={tc.notSureTip} />{/if}</span>
          </span>
        </li>
      {/each}
    </ul>
    <p class="fine">{t.valuesAre} {unit}. {t.rest}</p>
  {/if}
</section>

<style>
  .wc { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .lead {
    display: grid; gap: 10px; padding: 20px 24px;
    background: linear-gradient(90deg, var(--enemy-wash), transparent 70%), var(--paper);
    border: 1px solid var(--rule); border-left: 3px solid var(--enemy);
    border-radius: var(--radius-lg); box-shadow: var(--shadow);
  }
  .head { font-size: 17px; line-height: 1.45; font-weight: 600; color: var(--ink); max-width: 72ch; text-wrap: pretty; }
  .facts { list-style: none; padding: 0; display: grid; gap: 6px; }
  .facts li { position: relative; padding-left: 18px; font-size: 14px; color: var(--ink-2); }
  .facts li::before { content: ""; position: absolute; left: 2px; top: 9px; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
  h3 { margin-top: 4px; }
  .list { list-style: none; padding: 6px 18px; background: var(--paper); border: 1px solid var(--rule); border-radius: var(--radius-lg); box-shadow: var(--shadow); }
  .list li {
    display: grid; grid-template-columns: 40px minmax(150px, 220px) minmax(140px, 1fr) 210px;
    gap: 16px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--rule);
  }
  .list li:last-child { border-bottom: 0; }
  .list li.mk { background: var(--enemy-wash); margin: 0 -18px; padding-left: 18px; padding-right: 18px; }
  .who { display: grid; min-width: 0; line-height: 1.3; }
  .nm { display: flex; align-items: center; font-weight: 600; white-space: nowrap; min-width: 0; }
  .cls { font-size: 12px; color: var(--ink-3); }
  .vals { display: grid; justify-items: end; text-align: right; line-height: 1.3; }
  .v { font-size: 18px; font-weight: 500; }
  .v.slack { color: var(--ink-3); }
  .sub { display: inline-flex; align-items: center; font-size: 12px; color: var(--ink-3); white-space: nowrap; }
  .fine { font-size: 12.5px; color: var(--ink-3); max-width: 90ch; }

  @media (max-width: 640px) {
    .lead { padding: 16px; }
    .list { padding: 4px 12px; }
    .list li { grid-template-columns: 40px minmax(0, 1fr) auto; }
    .sub { white-space: normal; flex-wrap: wrap; justify-content: flex-end; }
    .nm { white-space: normal; flex-wrap: wrap; }
    .list li.mk { margin: 0 -12px; padding-left: 12px; padding-right: 12px; }
    .list li :global(.fb) { grid-column: 2 / -1; grid-row: 2; }
  }
</style>
