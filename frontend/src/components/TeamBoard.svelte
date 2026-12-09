<script lang="ts" module>
  import type { Role } from "../lib/api";
  export interface PickRow { key: string; role: Role; champ: string; tags?: string[]; value?: number; se?: number; sure?: boolean }
</script>

<script lang="ts">
  /* One team as a pick-and-ban graphic: portrait, name, and what its gold is worth with its 95% range.
     The rival's board is mirrored, so the two teams face each other. */
  import type { Snippet } from "svelte";
  import { champions } from "../lib/champions.svelte";
  import { chance, range } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { classes, isMarksman } from "../lib/story";
  import RangeBar from "./RangeBar.svelte";
  import Tip from "./Tip.svelte";

  let { title, unit, tone, rows, max = 25, action, name }: {
    title: string; unit: string; tone: "you" | "riv"; rows: PickRow[]; max?: number;
    action?: Snippet; name?: Snippet<[PickRow]>;
  } = $props();

  const t = $derived(i18n.t);
  const MIN = -5;
  const x = (v: number) => ((v - MIN) / (max - MIN)) * 100;
</script>

<section class="board {tone}" aria-label={title}>
  <header>
    <h2 class="sec"><i></i>{title}</h2>
    {@render action?.()}
  </header>
  <div class="scale small" aria-hidden="true">
    <span class="u">{unit}</span>
    <span class="sx">{#each [0, 10, 20, 30].filter((v) => v < max) as v}<b style:left="{x(v)}%">{v}</b>{/each}</span>
  </div>
  {#each rows as r (r.key)}
    {@const role = t.common.role[r.role] ?? r.role}
    {@const has = r.champ && r.value != null}
    {@const cl = classes(r.tags ?? [], role)}
    <div class="pick" class:empty={!r.champ}>
      <div class="por" class:wc={tone === "riv" && isMarksman({ tags: r.tags ?? [] })}>
        {#if r.champ}<img src={champions.tile(r.champ)} alt="" loading="lazy" />{/if}
        <span>{role}</span>
      </div>
      <div class="mid">
        {#if name}{@render name(r)}{:else}<b class="nm">{champions.name(r.champ)}</b>{/if}
        {#if has}
          <span class="small cl">{cl.join(", ") || t.draftView.noClass}{#if tone === "riv" && isMarksman({ tags: r.tags ?? [] })}, {t.winCon.confirmed}{/if}</span>
          <RangeBar v={r.value!} lo={r.value! - 1.96 * r.se!} hi={r.value! + 1.96 * r.se!} sure={!!r.sure} min={MIN} {max} {tone}
            label={t.winCon.aria(chance(r.value!, 1), chance(r.value! - 1.96 * r.se!, 1), chance(r.value! + 1.96 * r.se!, 1), !!r.sure)} />
        {/if}
      </div>
      <div class="vv">
        {#if has}
          <b class={r.sure ? `${tone}-c` : ""}>{chance(r.value!, 1)}</b>
          <span class="small">{range(r.value! - 1.96 * r.se!, r.value! + 1.96 * r.se!)}</span>
          {#if !r.sure}<span class="small no">{t.common.notSure}<Tip text={t.common.notSureTip} /></span>{/if}
        {/if}
      </div>
    </div>
  {/each}
</section>

<style>
  .board { min-width: 0; }
  header { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 42px; padding-bottom: 8px; border-bottom: 2px solid var(--rule); }
  .riv header { flex-direction: row-reverse; }
  h2 { display: flex; align-items: center; gap: 10px; }
  h2 i { width: 12px; height: 12px; background: var(--you); }
  .riv h2 i { background: var(--rival); }

  .scale, .pick { display: grid; grid-template-columns: 150px minmax(0, 1fr) 104px; column-gap: 16px; }
  .riv .scale, .riv .pick { grid-template-columns: 104px minmax(0, 1fr) 150px; }
  .scale { padding: 8px 0 4px; font-size: 11.5px; align-items: end; }
  .u { grid-column: 1 / -1; margin-bottom: 6px; }
  .riv .u { text-align: right; }
  .sx { grid-column: 2; position: relative; height: 12px; line-height: 1; color: var(--ink-3); }
  .sx b { position: absolute; transform: translateX(-50%); font-weight: 500; }

  .pick { align-items: center; min-height: 85px; padding: 8px 0; border-top: 1px solid var(--rule-2); }
  .por { position: relative; height: 68px; overflow: hidden; background: var(--raise); }
  .por img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 28%; }
  .por.wc { outline: 2px dashed var(--rival); outline-offset: -2px; }
  .empty .por { background: none; border: 2px dashed var(--rule-2); }
  .por span { position: absolute; left: 0; bottom: 0; padding: 4px 6px 3px; font-family: var(--label); font-size: 11px; font-weight: 700; line-height: 1; background: var(--page); }
  .riv .por { order: 3; }
  .riv .por span { left: auto; right: 0; }
  .riv .mid { order: 2; }
  .riv .vv { order: 1; text-align: left; }
  .nm { font-size: 16px; font-weight: 700; line-height: 1.15; }
  .mid { display: grid; gap: 3px; min-width: 0; }
  .cl { font-size: 12px; }
  .riv .mid { text-align: right; justify-items: end; }
  .riv .mid :global(.cp) { width: 100%; text-align: left; }
  .riv .mid :global(.chosen) { justify-content: flex-end; }
  .vv { text-align: right; }
  .vv b { display: block; font-size: 22px; font-weight: 800; line-height: 1; }
  .vv .small { display: block; margin-top: 2px; font-size: 11.5px; white-space: nowrap; }
  .vv .no { font-weight: 800; color: var(--ink); }

  @media (max-width: 640px) {
    .riv header { flex-direction: row; }
    .scale, .pick, .riv .scale, .riv .pick { grid-template-columns: 88px minmax(0, 1fr) 80px; column-gap: 12px; }
    .riv .u { text-align: left; }
    .por { height: 56px; }
    .riv .por, .riv .mid, .riv .vv { order: 0; }
    .riv .por span { right: auto; left: 0; }
    .riv .mid { text-align: left; justify-items: start; }
    .riv .mid :global(.chosen) { justify-content: flex-start; }
    .riv .vv { text-align: right; }
    .empty .mid { grid-column: 2 / -1; }
    .empty .vv { display: none; }
  }
</style>
