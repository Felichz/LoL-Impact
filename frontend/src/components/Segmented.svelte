<script lang="ts" generics="T extends string">
  /* A few options in a row; a thumb slides under the chosen one. */
  import { onMount } from "svelte";

  let { items, value, onpick, href, label, as = "group" }: {
    items: { id: T; text: string; title?: string; lang?: string }[]; value: T; label: string;
    onpick?: (id: T) => void; href?: (id: T) => string; as?: "group" | "nav";
  } = $props();

  let host: HTMLElement | undefined = $state();
  let box = $state({ x: 0, w: 0 });
  let ready = $state(false);

  function place() {
    const el = host?.querySelector<HTMLElement>(".on");
    if (el) box = { x: el.offsetLeft, w: el.offsetWidth };
  }
  $effect(() => { void value; void items; place(); });
  onMount(() => {
    const ro = new ResizeObserver(place);   // fonts and languages change the widths
    for (const el of host!.children) ro.observe(el);
    const id = requestAnimationFrame(() => requestAnimationFrame(() => (ready = true)));
    return () => { ro.disconnect(); cancelAnimationFrame(id); };
  });
</script>

<svelte:element this={as === "nav" ? "nav" : "div"} class="seg {as}" class:ready bind:this={host} role={as === "nav" ? undefined : "group"} aria-label={label}>
  <i style:transform="translateX({box.x}px)" style:width="{box.w}px"></i>
  {#each items as it (it.id)}
    {#if href}
      <a href={href(it.id)} class:on={it.id === value} aria-current={it.id === value ? "page" : undefined}>{it.text}</a>
    {:else}
      <button type="button" lang={it.lang} aria-label={it.title} class:on={it.id === value} aria-pressed={it.id === value} onclick={() => onpick?.(it.id)}>{it.text}</button>
    {/if}
  {/each}
</svelte:element>

<style>
  .seg { position: relative; display: flex; padding: 3px; border-radius: var(--r-2); background: var(--well); box-shadow: inset 0 0 0 1px var(--rule); }
  i { position: absolute; left: 0; top: 3px; bottom: 3px; border-radius: var(--r-3); background: var(--raise); box-shadow: inset 0 0 0 1px var(--edge), inset 0 1.5px 0 var(--lit); }
  .ready i { transition: transform var(--t) var(--ease), width var(--t) var(--ease); }
  a, button {
    position: relative; display: grid; place-items: center; height: 28px; padding: 0 10px;
    font-size: 12.5px; font-weight: 550; line-height: 1; color: var(--ink-3); text-decoration: none; border-radius: var(--r-3); transition: color 0.18s;
  }
  a::after, button::after { content: ""; position: absolute; inset: -8px 0; }
  a:hover, button:hover, .on { color: var(--ink); }
  .nav a { height: 32px; padding: 0 16px; font-size: 14px; }
  @media (max-width: 640px) { .nav a { flex: 1; } button { height: 32px; } }
</style>
