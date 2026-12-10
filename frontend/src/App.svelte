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

  /** Tells the panel under the pointer where its edge is lit. */
  let frame = 0;
  function light(e: PointerEvent) {
    if (frame || e.pointerType !== "mouse") return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const p = (e.target as Element | null)?.closest?.<HTMLElement>(".panel");
      if (!p) return;
      const r = p.getBoundingClientRect();
      p.style.setProperty("--mx", `${e.clientX - r.left}px`);
      p.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  }
</script>

<svelte:window onpointermove={light} />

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

<footer>
  <p>{i18n.t.footer.modelInfo}</p>
  <p>{i18n.t.footer.disclaimer}</p>
</footer>

<style>
  main {
    width: 100%;
    max-width: 1480px;
    margin: 0 auto;
    padding: 24px var(--gutter) 0;
    min-height: calc(100dvh - 150px);
  }
  footer {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 40px;
    max-width: calc(1480px - 2 * var(--gutter));
    margin: 56px auto 0;
    padding: 22px 0 36px;
    border-top: 1px solid var(--rule);
    font-size: 12px;
    line-height: 1.55;
    color: var(--ink-3);
  }
  @media (max-width: 1480px) { footer { margin-inline: var(--gutter); } }
  @media (max-width: 640px) { footer { grid-template-columns: 1fr; } }
</style>
