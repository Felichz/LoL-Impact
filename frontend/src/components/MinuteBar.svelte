<script lang="ts">
  /* The minutes the model reads, as buttons: each one's chance to win and a tiny 95% range. */
  import { pct } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import { standing, stepKey, type TPoint } from "../lib/story";

  let { points, selected = $bindable(0) }: { points: TPoint[]; selected?: number } = $props();
  const t = $derived(i18n.t);
  let host: HTMLDivElement | undefined = $state();

  function onKey(e: KeyboardEvent) {
    const n = stepKey(e, selected, points.length - 1);
    if (n == null) return;
    selected = n;
    (host?.children[n] as HTMLElement | undefined)?.focus();
  }
</script>

<!-- svelte-ignore a11y_interactive_supports_focus -->
<div class="mins" role="radiogroup" aria-label={t.matchDetail.minutes} bind:this={host} onkeydown={onKey} style:--n={points.length}>
  {#each points as p, i}
    {@const st = standing(p)}
    <button type="button" role="radio" aria-checked={i === selected} tabindex={i === selected ? 0 : -1}
      aria-label={t.timeline.node(p.m, pct(p.p), pct(p.lo), pct(p.hi))} onclick={() => (selected = i)}>
      <span class="m">{t.matchDetail.min(p.m)}</span>
      <span class="p tab">{pct(p.p)}</span>
      <span class="r {st}" aria-hidden="true"><i class="half"></i><i class="iv" style:left="{p.lo * 100}%" style:width="{(p.hi - p.lo) * 100}%"></i></span>
    </button>
  {/each}
</div>

<style>
  .mins { display: grid; grid-template-columns: repeat(var(--n), 1fr); border: 2px solid var(--rule); }
  button { position: relative; padding: 8px 10px 9px; text-align: left; border-left: 1px solid var(--rule-2); min-width: 0; }
  button:first-child { border-left: 0; }
  button:hover { background: var(--raise); }
  .m { display: block; font-family: var(--label); font-size: 12px; font-weight: 500; line-height: 1; color: var(--ink-2); }
  .p { display: block; margin-top: 4px; font-size: 21px; font-weight: 800; line-height: 1.05; letter-spacing: -0.01em; }
  .r { position: relative; display: block; height: 6px; margin-top: 6px; }
  .r::before { content: ""; position: absolute; inset: 2.5px 0; background: var(--ink-3); opacity: 0.55; }
  .half { position: absolute; left: 50%; top: 0; width: 1px; height: 6px; background: var(--ink-2); }
  .iv { position: absolute; top: 1px; height: 4px; background: var(--ink-3); }
  .ahead .iv { background: var(--you); }
  .behind .iv { background: var(--rival); }
  button[aria-checked="true"] { background: var(--ink); color: var(--page); }
  button[aria-checked="true"] .m { color: var(--page); opacity: 0.8; }
  button[aria-checked="true"] .r::before, button[aria-checked="true"] .half { background: var(--page); }
  button:focus-visible { outline-offset: 2px; z-index: 1; }
  @media (max-width: 640px) {
    .mins { grid-template-columns: repeat(3, 1fr); }
    button:nth-child(3n + 1) { border-left: 0; }
    button:nth-child(n + 4) { border-top: 1px solid var(--rule-2); }
    .p { font-size: 19px; }
  }
</style>
