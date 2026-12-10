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
  .loader { display: grid; justify-items: start; gap: 12px; max-width: 44ch; animation: late 0.3s 0.18s backwards; }
  .mark { display: flex; gap: 4px; height: 34px; }
  .mark i { width: 8px; height: 22px; border-radius: 2.5px; background-image: linear-gradient(var(--you-2), var(--you)); animation: trade 0.8s var(--ease) infinite alternate; }
  .mark i + i { background-image: linear-gradient(var(--rival-2), var(--rival)); animation-delay: -0.8s; }
  @keyframes trade { to { transform: translateY(12px); } }
  @keyframes late { from { opacity: 0; } }   /* a quick answer shows no loader */
  .l { font-size: 16px; font-weight: 600; letter-spacing: -0.015em; }
  .bar { width: 240px; max-width: 100%; height: 3px; border-radius: 2px; overflow: hidden; background: var(--rule); }
  .bar i { display: block; height: 100%; background: var(--ink); transform-origin: left; transition: transform 0.4s var(--ease); }
</style>
