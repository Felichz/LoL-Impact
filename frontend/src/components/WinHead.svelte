<script lang="ts">
  /* The rival's win condition in words: the one class whose gold the model confirms converts better. */
  import type { Snippet } from "svelte";
  import { champions } from "../lib/champions.svelte";
  import { listed } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { isMarksman, type WCEntry } from "../lib/story";

  let { rival, own = [], big = false, early = false, split = false, more }:
    { rival: WCEntry[]; own?: WCEntry[]; big?: boolean; early?: boolean; split?: boolean; more?: Snippet } = $props();
  const t = $derived(i18n.t.winCon);
  const mk = $derived(rival.filter(isMarksman));
  const ownMk = $derived(own.filter(isMarksman));
  const who = $derived(listed(mk.map((x) => `${champions.name(x.champ)} (${i18n.t.common.role[x.role] ?? x.role})`)));
</script>

<div class="wh" class:big class:split>
  <p class="head">
    {#if mk.length}{t.marksmanPre(mk.length)}<span class="riv-c">{who}</span>{t.marksmanPost(mk.length)}{:else}{t.noMarksman}{/if}
  </p>
  <div><p>{mk.length ? t.marksmanWhy(mk.length) : t.noMarksmanWhy}
    {#if ownMk.length}{t.ownMarksman(listed(ownMk.map((x) => champions.name(x.champ))), ownMk.length)}{/if}
    {#if early}{t.earlyRule}{/if}</p>{@render more?.()}</div>
</div>

<style>
  .wh { display: grid; gap: 8px; }
  p { font-size: 14px; line-height: 1.55; color: var(--ink-2); max-width: 66ch; text-wrap: pretty; }
  .head { font-size: 22px; font-weight: 600; line-height: 1.2; letter-spacing: -0.02em; word-spacing: 0.04em; color: var(--ink); text-wrap: balance; }
  div > div { display: grid; gap: 8px; max-width: 66ch; }
  .big { gap: 16px; }
  .split { grid-template-columns: 5fr 6fr; gap: 8px 32px; }
  .big p { font-size: 16px; }
  .big .head { font-size: clamp(32px, 3.5vw, 48px); line-height: 1.06; letter-spacing: -0.034em; max-width: 20ch; }
  @media (max-width: 640px) { .split { grid-template-columns: 1fr; } }
</style>
