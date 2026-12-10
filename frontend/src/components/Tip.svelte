<script lang="ts">
  import type { Snippet } from "svelte";
  import { i18n } from "../lib/i18n.svelte";
  let { text, children, label }: { text: string; children?: Snippet; label?: string } = $props();
  const lbl = $derived(label ?? i18n.t.tip.label);

  let open = $state(false);
  let host: HTMLSpanElement | undefined = $state();
  let pos = $state({ left: 0, top: 0, arrow: 0, below: false });
  /** Out of any blurred or clipped ancestor. */
  function portal(el: HTMLElement) { document.body.append(el); return { destroy: () => el.remove() }; }
  const id = `tip-${Math.random().toString(36).slice(2, 8)}`;
  const W = 300;

  function show() {
    if (!host) return;
    const r = host.getBoundingClientRect();
    const w = Math.min(W, innerWidth * 0.8);
    const cx = r.left + r.width / 2;
    const left = Math.max(8, Math.min(cx - w / 2, innerWidth - w - 8));
    const below = r.top < 140;
    pos = { left, top: below ? r.bottom + 10 : r.top - 10, arrow: cx - left, below };
    open = true;
  }
  const hide = () => (open = false);
</script>

<svelte:window onscroll={hide} />

<span class="tip" bind:this={host} role="presentation" onmouseenter={show} onmouseleave={hide}>
  {#if children}
    <button type="button" class="trigger inline" aria-describedby={id}
      onfocus={show} onblur={hide} onclick={() => (open ? hide() : show())}>{@render children()}</button>
  {:else}
    <button type="button" class="trigger q" aria-label={lbl} aria-describedby={id}
      onfocus={show} onblur={hide} onclick={() => (open ? hide() : show())}>?</button>
  {/if}
  <span {id} use:portal role="tooltip" class="bubble" class:open class:below={pos.below}
    style:left="{pos.left}px" style:top="{pos.top}px" style:--arrow="{pos.arrow}px">{text}</span>
</span>

<style>
  .tip { position: relative; display: inline-flex; vertical-align: middle; }
  .trigger { cursor: help; }
  .q {
    position: relative; display: inline-grid; place-items: center; width: 16px; height: 16px; margin-left: 7px;
    border: 1px solid var(--edge); border-radius: 50%;
    font-size: 10px; font-weight: 600; line-height: 1; color: var(--ink-3); transition: color 0.18s, border-color 0.18s;
  }
  /* invisible hit area around the 16px circle */
  .q::after { content: ""; position: absolute; inset: -12px; }
  .q:hover, .q:focus-visible { border-color: var(--ink-3); color: var(--ink); }
  .inline { text-align: inherit; }
  .bubble {
    position: fixed; z-index: 60; visibility: hidden; width: max-content; max-width: min(300px, 80vw); padding: 10px 13px;
    background: var(--raise); color: var(--ink); border-radius: var(--r-2);
    box-shadow: inset 0 0 0 1px var(--edge), inset 0 1.5px 0 var(--lit), 0 16px 40px -12px rgba(0, 0, 0, 0.6);
    font-size: 12.5px; font-weight: 450; line-height: 1.5; letter-spacing: 0; text-align: left; white-space: normal;
    pointer-events: none; opacity: 0; transform: translateY(calc(-100% + 5px)); transform-origin: var(--arrow) 100%;
    transition: opacity 0.16s, transform 0.22s var(--ease), visibility 0.16s;
  }
  .bubble.below { transform: translateY(-5px); }
  .bubble.open { visibility: visible; opacity: 1; transform: translateY(-100%); }
  .bubble.below.open { transform: none; }
</style>
