<script lang="ts">
  import { onMount } from "svelte";
  import { app } from "./lib/state.svelte";
  import { champions } from "./lib/champions.svelte";
  import { i18n } from "./lib/i18n.svelte";
  import Header from "./components/Header.svelte";
  import RiftDefs from "./components/RiftDefs.svelte";
  import Matches from "./views/Matches.svelte";
  import Live from "./views/Live.svelte";
  import Draft from "./views/Draft.svelte";

  $effect(() => { champions.ensure(i18n.lang); });

  onMount(() => {
    app.loadHealth();
    if (app.riotId.trim()) app.loadProfile();
    const t = setInterval(() => app.loadHealth(), 60_000);
    return () => clearInterval(t);
  });
</script>

<RiftDefs />
<Header />

<main>
  {#if app.route.view === "vivo"}
    <Live />
  {:else if app.route.view === "draft"}
    <Draft />
  {:else}
    <Matches />
  {/if}
</main>

<footer class="small">
  <p>{i18n.t.footer.disclaimer}</p>
  <p>{i18n.t.footer.modelInfo}</p>
</footer>

<style>
  main {
    width: 100%;
    max-width: 1520px;
    margin: 0 auto;
    padding: 20px var(--gutter) 0;
    min-height: calc(100dvh - 150px);
  }
  footer {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 28px;
    max-width: calc(1520px - 2 * var(--gutter));
    margin: 48px auto 0;
    padding: 18px 0 32px;
    border-top: 2px solid var(--rule);
  }
  @media (max-width: 1520px) { footer { margin-inline: var(--gutter); } }
  @media (max-width: 640px) { footer { grid-template-columns: 1fr; } }
</style>
