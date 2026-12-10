<script lang="ts">
  import { champions } from "../lib/champions.svelte";
  let { id, size = 32 }: { id: string; size?: number } = $props();
  let broken = $state(false);
  const src = $derived(champions.icon(id));
</script>

<span class="ci" style:width="{size}px" style:height="{size}px">
  {#if src && !broken}
    <img {src} alt="" width={size} height={size} loading="lazy" onerror={() => (broken = true)} />
  {:else}
    <span>{id.slice(0, 2)}</span>
  {/if}
</span>

<style>
  .ci { position: relative; flex: none; display: grid; place-items: center; overflow: hidden; border-radius: 27%; background: var(--raise); font-size: 12px; font-weight: 600; color: var(--ink-3); }
  .ci::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14); }
  /* Data Dragon icons carry their own dark border: crop it */
  img { width: 100%; height: 100%; object-fit: cover; transform: scale(1.14); }
</style>
