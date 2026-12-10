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
  import RoleIcon from "./RoleIcon.svelte";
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

<section class="board panel {tone}" aria-label={title}>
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
      </div>
      <div class="mid">
        <span class="rl"><RoleIcon role={r.role} size={11} />{role}</span>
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
  .board { min-width: 0; padding: 16px 0 6px; --pad: 20px; --c: var(--you); }
  .board.riv { --c: var(--rival); }
  header { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 40px; padding: 0 var(--pad) 14px; }
  .riv header { flex-direction: row-reverse; }
  h2 { display: flex; align-items: center; gap: 11px; }
  .riv h2 { flex-direction: row-reverse; }
  h2 i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--c) 20%, transparent); }

  .scale, .pick { display: grid; grid-template-columns: 72px minmax(0, 1fr) 92px; column-gap: 16px; padding-inline: var(--pad); }
  .riv .scale, .riv .pick { grid-template-columns: 92px minmax(0, 1fr) 72px; }
  .scale { padding-block: 10px 6px; border-top: 1px solid var(--rule); font-size: 11.5px; align-items: end; color: var(--ink-3); }
  .u { grid-column: 1 / -1; margin-bottom: 6px; }
  .riv .u { text-align: right; }
  .sx { grid-column: 2; position: relative; height: 12px; line-height: 1; }
  .sx b { position: absolute; transform: translateX(-50%); font-family: var(--mono); font-size: 10.5px; font-weight: 400; }

  .pick { position: relative; align-items: center; min-height: 98px; padding-block: 12px; border-top: 1px solid var(--rule-2); transition: background-color 0.2s; }
  .pick:hover, .pick:focus-within { background: color-mix(in srgb, var(--raise) 50%, transparent); }
  .pick:focus-within { z-index: 2; }
  .por { position: relative; height: 72px; overflow: hidden; border-radius: 12px; background: var(--raise); }
  .por::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14); }
  .por img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 28%; transform: scale(1.06); transition: transform 0.9s var(--ease); }
  .pick:hover .por img { transform: scale(1.14); }
  .por.wc { overflow: visible; }
  .por.wc img { border-radius: inherit; transform: none; }
  .por.wc::after { inset: -4px; border-radius: 15px; box-shadow: none; border: 1.5px dashed var(--rival); }
  .empty .por { background: var(--well); }
  .empty .por::after { box-shadow: none; border: 1px dashed var(--edge); }
  .empty .por::before { content: "+"; position: absolute; inset: 0; display: grid; place-items: center; font-size: 20px; font-weight: 300; color: var(--ink-3); }
  .riv .por { order: 3; }
  .riv .mid { order: 2; }
  .riv .vv { order: 1; text-align: left; }
  .rl { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; line-height: 1; color: var(--ink-3); }
  .nm { font-size: 15px; font-weight: 600; line-height: 1.25; letter-spacing: -0.015em; }
  .mid { display: grid; gap: 3px; min-width: 0; }
  .empty .mid { gap: 8px; }
  .cl { font-size: 12px; color: var(--ink-3); }
  .riv .mid { text-align: right; justify-items: end; }
  .riv .mid :global(.cp) { width: 100%; text-align: left; }
  .riv .mid :global(.chosen) { justify-content: flex-end; }
  .vv { text-align: right; }
  .vv b { display: block; font-size: 21px; font-weight: 600; line-height: 1.1; letter-spacing: -0.02em; }
  .vv .small { display: block; margin-top: 2px; font-size: 11.5px; color: var(--ink-3); white-space: nowrap; }
  .vv .no { font-weight: 600; color: var(--ink-2); }

  @media (max-width: 640px) {
    .board { --pad: 16px; }
    .riv header, .riv h2 { flex-direction: row; }
    .scale, .pick, .riv .scale, .riv .pick { grid-template-columns: 60px minmax(0, 1fr) 76px; column-gap: 12px; }
    .riv .u { text-align: left; }
    .por { height: 60px; }
    .riv .por, .riv .mid, .riv .vv { order: 0; }
    .riv .mid { text-align: left; justify-items: start; }
    .riv .mid :global(.chosen) { justify-content: flex-start; }
    .riv .vv { text-align: right; }
    .empty .mid { grid-column: 2 / -1; }
    .empty .vv { display: none; }
    .vv b { font-size: 18px; }
  }
</style>
