<script lang="ts">
  import { api, ROLES, type DraftEntry, type DraftResult, type Role } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { randomTeam } from "../lib/draftPool";
  import { cap } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import ChampPicker from "../components/ChampPicker.svelte";
  import Rift, { type Pin } from "../components/Rift.svelte";
  import TeamBoard, { type PickRow } from "../components/TeamBoard.svelte";
  import WinHead from "../components/WinHead.svelte";
  import { isMarksman, type WCEntry } from "../lib/story";

  type Picks = Record<Role, string>;
  const empty = (): Picks => ({ TOP: "", JUNGLE: "", MIDDLE: "", BOTTOM: "", UTILITY: "" });
  let blue = $state<Picks>(empty());
  let red = $state<Picks>(empty());
  let result = $state<DraftResult | null>(null);
  let busy = $state(false);
  let error = $state("");

  const t = $derived(i18n.t.draftView);
  const taken = $derived([...Object.values(blue), ...Object.values(red)].filter(Boolean));
  const clean = (p: Picks) => Object.fromEntries(Object.entries(p).filter(([, v]) => v)) as Partial<Picks>;

  // automatic evaluation, with a short debounce so it doesn't fire on every keystroke
  // only the latest board's answer is shown: an older one arriving late (or after Clear) is dropped
  let timer: ReturnType<typeof setTimeout>;
  let seq = 0;
  $effect(() => {
    const b = clean(blue), r = clean(red);
    clearTimeout(timer);
    const my = ++seq;
    if (!Object.keys(b).length && !Object.keys(r).length) { result = null; error = ""; busy = false; return; }
    timer = setTimeout(async () => {
      busy = true;
      try { const res = await api.draft(b, r); if (my === seq) { result = res; error = ""; } }
      catch (e) { if (my === seq) result = null; if (my === seq) error = e instanceof Error ? i18n.server(e.message) : i18n.t.common.unknownError; }
      finally { if (my === seq) busy = false; }
    }, 180);
  });

  // quick test: fill a team (or both) with common picks for each role
  const known = () => new Set(champions.list.map((c) => c.id));
  function randomize(side: "blue" | "red" | "both") {
    if (side === "both") {
      const used = new Set<string>();
      blue = randomTeam(used, known());
      red = randomTeam(used, known());
    } else {
      const other = side === "blue" ? red : blue;
      const team = randomTeam(new Set(Object.values(other).filter(Boolean)), known());
      if (side === "blue") blue = team; else red = team;
    }
  }

  const find = (list: DraftEntry[] | undefined, role: Role, champ: string) =>
    list?.find((x) => x.role === role && x.champ === champ);

  const rowsOf = (side: "blue" | "red"): PickRow[] => ROLES.map((role) => {
    const champ = (side === "blue" ? blue : red)[role];
    const e = champ ? find(result?.[side], role, champ) : undefined;
    return { key: role, role, champ, tags: e?.tags, value: e?.pp_por_1000g, se: e?.se, sure: e?.identificado };
  });
  const pins = $derived((["blue", "red"] as const).flatMap((side) => rowsOf(side).filter((r) => r.champ).map((r): Pin =>
    ({ champ: r.champ, role: r.role, side, wc: side === "red" && isMarksman({ tags: r.tags ?? [] }) }))));

  const toWC = (xs: DraftEntry[] | undefined): WCEntry[] =>
    (xs ?? []).map((x) => ({ champ: x.champ, role: x.role, tags: x.tags, value: x.pp_por_1000g, se: x.se, sure: x.identificado }));
</script>

<section class="draft">
  <div class="top">
    <div class="say">
      <div class="title">
        <h1>{t.title}</h1>
        <button class="btn" type="button" onclick={() => randomize("both")}>{t.randomDraft}</button>
        <button class="btn ghost" type="button" onclick={() => { blue = empty(); red = empty(); }} disabled={!taken.length}>{t.clearDraft}</button>
      </div>
      {#if result && result.red.length}
        <WinHead rival={toWC(result.red)} own={toWC(result.blue)} big early />
      {:else if !taken.length}
        <p class="huge">{t.emptyTitle}</p>
        <p class="lede">{t.emptyBody}</p>
      {:else if !Object.values(red).some(Boolean)}
        <p class="lede">{t.needRival}</p>
      {/if}
      <p class="lede">{t.intro}</p>
      {#if error}<p class="notice" role="alert">{error}</p>{/if}
    </div>
    <figure class="map panel">
      <Rift {pins} yourSide="blue" />
      <figcaption class="small">{i18n.t.rift.captionPins} {t.mapCaption}{#if pins.some((p) => p.wc)}{" "}{i18n.t.rift.dashed}{/if}</figcaption>
    </figure>
  </div>

  <div class="boards">
    <TeamBoard title={t.yourTeam} unit={t.unitLine} tone="you" rows={rowsOf("blue")}>
      {#snippet action()}<button class="btn ghost" type="button" onclick={() => randomize("blue")}>{t.randomTeam}</button>{/snippet}
      {#snippet name(r)}
        <ChampPicker bind:value={blue[r.role]} label="{t.yourTeam}, {i18n.t.common.role[r.role]}" {taken} />
        {#if r.champ && r.value == null && busy}<span class="small">{t.evaluating}</span>{/if}
      {/snippet}
    </TeamBoard>
    <TeamBoard title={t.rival} unit={t.unitLine} tone="riv" rows={rowsOf("red")}>
      {#snippet action()}<button class="btn ghost" type="button" onclick={() => randomize("red")}>{t.randomTeam}</button>{/snippet}
      {#snippet name(r)}
        <ChampPicker bind:value={red[r.role]} label="{t.rival}, {i18n.t.common.role[r.role]}" {taken} />
        {#if r.champ && r.value == null && busy}<span class="small">{t.evaluating}</span>{/if}
      {/snippet}
    </TeamBoard>
  </div>

  {#if result}<p class="small fine">{i18n.t.winCon.rest} {cap(i18n.server(result.nota))}.</p>{/if}
</section>

<style>
  .draft { display: grid; gap: 28px; }
  .huge { max-width: 18ch; font-size: clamp(32px, 3.5vw, 48px); line-height: 1.06; }

  .top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 420px); gap: 28px 48px; align-items: center; }
  .say { display: grid; gap: 22px; align-content: start; }
  .title { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-height: 40px; }
  h1 { margin-right: 8px; font-size: 15px; font-weight: 600; line-height: 1; letter-spacing: -0.015em; color: var(--ink-3); }
  .say > .lede:last-of-type { max-width: 70ch; padding-top: 18px; border-top: 1px solid var(--rule); font-size: 14px; }
  figure.map { overflow: clip; }
  figure.map > :global(.rift) { margin: 10px 14px; width: auto; }
  figure.map figcaption { padding: 12px 18px 14px; border-top: 1px solid var(--rule); font-size: 12px; color: var(--ink-3); }
  .boards { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; }
  .fine { max-width: 100ch; padding-inline: 4px; font-size: 12px; color: var(--ink-3); }
  @media (max-width: 1000px) {
    .top, .boards { grid-template-columns: minmax(0, 1fr); }
    figure.map { max-width: 460px; }
  }
</style>
