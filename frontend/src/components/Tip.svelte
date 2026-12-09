<script lang="ts">
  import type { Snippet } from "svelte";
  import { i18n } from "../lib/i18n.svelte";
  let { text, children, label }: { text: string; children?: Snippet; label?: string } = $props();
  const lbl = $derived(label ?? i18n.t.tip.label);

  let open = $state(false);
  let host: HTMLSpanElement | undefined = $state();
  let pos = $state({ left: 0, top: 0, arrow: 0, below: false });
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
  <span {id} role="tooltip" class="bubble" class:open class:below={pos.below}
    style:left="{pos.left}px" style:top="{pos.top}px" style:--arrow="{pos.arrow}px">{text}</span>
</span>

<style>
  .tip { position: relative; display: inline-flex; vertical-align: middle; }
  .trigger { cursor: help; }
  .q {
    position: relative; display: inline-grid; place-items: center; width: 16px; height: 16px; margin-left: 6px;
    border: 1px solid var(--edge); border-radius: 50%;
    font-family: var(--label); font-size: 11px; font-weight: 700; line-height: 1; padding-top: 1px; color: var(--ink-2);
  }
  /* invisible hit area around the 16px circle */
  .q::after { content: ""; position: absolute; inset: -12px; }
  .q:hover, .q:focus-visible { border-color: var(--ink); color: var(--ink); }
  .inline { text-align: inherit; text-decoration: underline dotted var(--edge); text-underline-offset: 3px; }
  .bubble {
    position: fixed; z-index: 60; display: none; width: max-content; max-width: min(300px, 80vw); padding: 10px 12px;
    background: var(--ink); color: var(--page);
    font-family: var(--voice); font-size: 13px; font-weight: 400; line-height: 1.45; letter-spacing: 0; text-align: left; white-space: normal;
    pointer-events: none; transform: translateY(-100%);
  }
  .bubble.below { transform: none; }
  .bubble.open { display: block; }
  .bubble::after { content: ""; position: absolute; left: var(--arrow); top: 100%; width: 2px; height: 8px; background: var(--ink); }
  .bubble.below::after { top: auto; bottom: 100%; }
</style>
