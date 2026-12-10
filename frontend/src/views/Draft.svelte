<script lang="ts">
  import { api, ROLES, type DraftResult, type Role } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { randomTeam } from "../lib/draftPool";
  import { i18n } from "../lib/i18n.svelte";
  import ChampPicker from "../components/ChampPicker.svelte";
  import LaneSwings from "../components/LaneSwings.svelte";
  import MinuteBar from "../components/MinuteBar.svelte";
  import Rift, { type Pin } from "../components/Rift.svelte";
  import TeamBoard, { type PickRow } from "../components/TeamBoard.svelte";
  import WinHead from "../components/WinHead.svelte";
  import { laneNote, readFor, watched } from "../lib/story";

  type Picks = Record<Role, string>;
  const empty = (): Picks => ({ TOP: "", JUNGLE: "", MIDDLE: "", BOTTOM: "", UTILITY: "" });
  let blue = $state<Picks>(empty());
  let red = $state<Picks>(empty());
  let result = $state<DraftResult | null>(null);
  let sel = $state(3);   // minute 15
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

  const reads = $derived((result?.reading ?? []).map((d) => readFor(d, "blue")));
  const read = $derived(reads[sel]);
  const points = $derived(reads.flatMap((r) => r.even ?? []));
  const watch = $derived(new Set(read ? watched(read).map((l) => l.theirs) : []));

  const rowsOf = (side: "blue" | "red"): PickRow[] => ROLES.map((role) => {
    const champ = (side === "blue" ? blue : red)[role];
    const e = champ ? result?.[side].find((x) => x.role === role && x.champ === champ) : undefined;
    const c = e && read?.[side === "blue" ? "mine" : "theirs"].find((x) => x.role === role);
    return { key: role, role, champ, tags: e?.tags, value: c?.pp, lo: c?.lo, hi: c?.hi, sure: c?.identificado,
      watch: side === "red" && watch.has(champ), note: laneNote(c, i18n.t.swings) };
  });
  const pins = $derived((["blue", "red"] as const).flatMap((side) => rowsOf(side).filter((r) => r.champ).map((r): Pin =>
    ({ champ: r.champ, role: r.role, side, wc: !!r.watch }))));
</script>

<section class="draft">
  <div class="top">
    <div class="say">
      <div class="title">
        <h1>{t.title}</h1>
        <button class="btn" type="button" onclick={() => randomize("both")}>{t.randomDraft}</button>
        <button class="btn ghost" type="button" onclick={() => { blue = empty(); red = empty(); }} disabled={!taken.length}>{t.clearDraft}</button>
      </div>
      {#if read?.lanes.length}
        <WinHead {read} big />
      {:else if !taken.length}
        <p class="huge">{t.emptyTitle}</p>
        <p class="lede">{t.emptyBody}</p>
      {:else if result}
        <p class="lede">{t.needRival}</p>
      {/if}
      <p class="lede">{t.intro}</p>
      {#if error}<p class="notice" role="alert">{error}</p>{/if}
    </div>
    <figure class="map panel">
      {#if points.length}<div class="mins"><MinuteBar {points} bind:selected={sel} /></div>{/if}
      <Rift {pins} yourSide="blue" />
      <figcaption class="small">{#if points.length}{i18n.t.swings.evenCaption}{" "}{/if}{i18n.t.rift.captionPins} {t.mapCaption}{#if pins.some((p) => p.wc)}{" "}{i18n.t.rift.dashed}{/if}</figcaption>
    </figure>
  </div>

  {#if read?.lanes.length}<LaneSwings {read} />{/if}

  <div class="boards">
    <TeamBoard title={t.yourTeam} unit={t.unitLine(read?.m ?? 15)} tone="you" rows={rowsOf("blue")}>
      {#snippet action()}<button class="btn ghost" type="button" onclick={() => randomize("blue")}>{t.randomTeam}</button>{/snippet}
      {#snippet name(r)}
        <ChampPicker bind:value={blue[r.role]} label="{t.yourTeam}, {i18n.t.common.role[r.role]}" {taken} />
        {#if r.champ && r.value == null && busy}<span class="small">{t.evaluating}</span>{/if}
      {/snippet}
    </TeamBoard>
    <TeamBoard title={t.rival} unit={t.unitLine(read?.m ?? 15)} tone="riv" rows={rowsOf("red")}>
      {#snippet action()}<button class="btn ghost" type="button" onclick={() => randomize("red")}>{t.randomTeam}</button>{/snippet}
      {#snippet name(r)}
        <ChampPicker bind:value={red[r.role]} label="{t.rival}, {i18n.t.common.role[r.role]}" {taken} />
        {#if r.champ && r.value == null && busy}<span class="small">{t.evaluating}</span>{/if}
      {/snippet}
    </TeamBoard>
  </div>

  {#if result}<p class="small fine">{i18n.t.swings.boardFine}</p>{/if}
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
  .mins { padding: 8px; border-bottom: 1px solid var(--rule); }
  figure.map > :global(.rift) { margin: 10px 14px; width: auto; }
  figure.map figcaption { padding: 12px 18px 14px; border-top: 1px solid var(--rule); font-size: 12px; color: var(--ink-3); }
  .boards { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; }
  .fine { max-width: 100ch; padding-inline: 4px; font-size: 12px; color: var(--ink-3); }
  @media (max-width: 1000px) {
    .top, .boards { grid-template-columns: minmax(0, 1fr); }
    figure.map { max-width: 460px; }
  }
</style>
