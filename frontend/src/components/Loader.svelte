<script lang="ts">
  /* The mark's two bars trading height while something loads. */
  let { label = "", sub = "", progress = null }: { label?: string; sub?: string; progress?: number | null } = $props();
</script>

<div class="loader" role="status">
  <span class="mark" aria-hidden="true"><i></i><i></i></span>
  <p class="l">{label}</p>
  {#if progress != null}<span class="bar"><i style:transform="scaleX({progress})"></i></span>{/if}
  {#if sub}<p class="small">{sub}</p>{/if}
</div>

<style>
  .loader { display: grid; justify-items: start; gap: 12px; max-width: 44ch; }
  .mark { display: flex; gap: 4px; align-items: flex-end; height: 36px; }
  .mark i { width: 12px; height: 36px; background: var(--you); transform-origin: bottom; animation: trade 0.9s var(--ease) infinite alternate; }
  .mark i + i { background: var(--rival); animation-delay: -0.9s; }
  @keyframes trade { from { transform: scaleY(0.35); } }
  .l { font-size: 18px; font-weight: 700; }
  .bar { width: 240px; max-width: 100%; height: 6px; background: var(--rule-2); }
  .bar i { display: block; height: 100%; background: var(--ink); transform-origin: left; transition: transform 0.4s var(--ease); }
</style>
