<script lang="ts">
  import { api, ApiError, ROLES, type DraftResult, type MatchDetail, type Role } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { chance, goldAbs, goldK, pct, range, sameName } from "../lib/format";
  import { app } from "../lib/state.svelte";
  import { i18n } from "../lib/i18n.svelte";
  import { isMarksman, lanesFor, stepKey, verdictOf, type WCEntry } from "../lib/story";
  import BigFigure from "./BigFigure.svelte";
  import HeadToHead from "./HeadToHead.svelte";
  import Loader from "./Loader.svelte";
  import MinuteBar from "./MinuteBar.svelte";
  import Rift, { type Pin } from "./Rift.svelte";
  import Timeline from "./Timeline.svelte";
  import WinHead from "./WinHead.svelte";

  let { matchId }: { matchId: string } = $props();

  let data = $state<MatchDetail | null>(null);
  let status = $state<"loading" | "ok" | "error">("loading");
  let error = $state("");
  let selected = $state(0);
  let pre = $state<DraftResult | null>(null);

  const t = $derived(i18n.t);

  $effect(() => {
    const id = matchId;
    const region = app.region;
    status = "loading";
    let alive = true;
    api.match(region, id).then(
      (d) => {
        if (!alive) return;
        data = d;
        status = "ok";
        selected = Math.max(0, d.curve.length - 1);
      },
      (e) => {
        if (!alive) return;
        status = "error";
        error = e instanceof ApiError && e.status === 503 ? i18n.t.matchDetail.noTimeline
          : e instanceof ApiError && e.status === 404 ? i18n.t.matchDetail.notCached
          : e instanceof ApiError ? i18n.server(e.message)
          : e instanceof Error ? e.message : i18n.t.common.unknownError;
      },
    );
    return () => { alive = false; };
  });

  $effect(() => {
    const d = data;
    pre = null;
    if (!d?.curve.length) return;
    const lm = d.curve[0].landmark;
    const picks = { blue: {} as Partial<Record<Role, string>>, red: {} as Partial<Record<Role, string>> };
    for (const p of d.players) if (p.landmark === lm && p.role) picks[p.side][p.role] = p.champ;
    let alive = true;
    api.draft(picks.blue, picks.red).then((r) => { if (alive) pre = r; }, () => {});
    return () => { alive = false; };
  });

  const me = $derived(data?.final.find((p) => sameName(p.name, app.loadedName)) ?? null);
  const side = $derived(me?.side ?? "blue");
  const flip = $derived(side === "red");
  const myRole = $derived(data?.players.find((p) => p.name === me?.name)?.role ?? "");
  const win = $derived(me ? me.win : data?.blue_win == null ? null : !!data.blue_win);

  const points = $derived((data?.curve ?? []).map((c) => ({
    m: c.landmark,
    p: flip ? 1 - c.p_blue : c.p_blue,
    lo: flip ? 1 - c.hi : c.lo,
    hi: flip ? 1 - c.lo : c.hi,
  })));

  const v = $derived(data ? verdictOf(data.curve, side, win, myRole) : null);
  const lanesNow = $derived(lanesFor(data?.curve[selected], side));
  const barMax = $derived(
    Math.ceil(Math.max(4, ...(data?.curve ?? []).flatMap((c) => c.contribs.map((x) => Math.abs(x.pp) + 1.96 * x.se_pp))) / 5) * 5,
  );

  /** The verdict; `lane` is the part drawn in the side's color. */
  const headline = $derived.by((): { pre: string; lane?: string; post?: string } => {
    if (!v) return { pre: "" };
    if (!me || v.win == null) return { pre: t.verdict.blueView };
    // the game turned after the last minute the model reads: say so, don't blame a lane the chart contradicts
    if (!v.win && v.lastP > 0.6) return { pre: t.verdict.lostAhead(v.minute, pct(v.lastP)) };
    if (v.win && v.lastP < 0.4) return { pre: t.verdict.wonBehind(v.minute, pct(v.lastP)) };
    if (v.decisive) {
      const lane = t.verdict.lanePhrase[v.decisive.role];
      const [pre, post] = (v.win ? t.verdict.wonThrough("|") : t.verdict.lostThrough("|")).split("|");
      return { pre, lane, post };
    }
    return { pre: v.win ? t.verdict.wonLate : t.verdict.lostLate };
  });

  interface Fact { fig: string; sub: string; text: string; tone?: "you" | "riv" }
  const side_ = (pp: number) => (pp > 0 ? "you" : "riv") as "you" | "riv";
  const facts = $derived.by(() => {
    if (!v) return [] as Fact[];
    const out: Fact[] = [];
    const d = v.decisive;
    out.push(d
      ? {
          fig: chance(d.pp), sub: range(d.lo, d.hi), tone: side_(d.pp),
          text: t.verdict.laneDetail(t.common.role[d.role], goldAbs(d.goldK), d.goldK > 0, v.minute, chance(d.pp))
            + (d.sure ? "" : ` ${t.verdict.unsure}`),
        }
      : { fig: t.matchDetail.noneClear, sub: "", text: t.verdict.noLane(v.minute) });
    if (v.mine) {
      const lane = t.common.role[v.mine.role];
      out.push(d && d.role === v.mine.role
        ? { fig: lane, sub: t.matchDetail.yourLaneGold(goldK(v.mine.goldK)), text: t.verdict.yoursDecisive }
        : { fig: chance(v.mine.pp), sub: t.matchDetail.yourLane, text: t.verdict.yours(lane, goldK(v.mine.goldK), chance(v.mine.pp)) });
    }
    const s = v.swing;
    if (s && Math.abs(s.delta) >= 1)
      out.push({ fig: chance(s.delta), sub: t.matchDetail.fromTo(pct(s.p0), pct(s.p1)), tone: side_(s.delta), text: t.verdict.swing(s.from, s.to, chance(s.delta)) });
    return out;
  });

  const toWC = (xs: DraftResult["blue"]): WCEntry[] =>
    xs.map((x) => ({ champ: x.champ, role: x.role, tags: x.tags, value: x.pp_por_1000g, se: x.se, sure: x.identificado }));
  const rivalPre = $derived(pre ? toWC(side === "blue" ? pre.red : pre.blue) : []);
  const ownPre = $derived(pre ? toWC(side === "blue" ? pre.blue : pre.red) : []);

  /* the enemy lane that was furthest ahead at the selected minute, by its effect on your win chance */
  const threat = $derived.by(() => {
    const m = data?.curve[selected]?.landmark;
    if (m == null) return "";
    const worst = [...lanesNow].sort((a, b) => a.pp - b.pp)[0];
    if (!worst || worst.pp >= 0 || worst.goldK >= 0) return t.winCon.noThreat(m);
    const enemy = data!.players.find((p) => p.landmark === m && p.role === worst.role && p.side !== side);
    const lane = t.common.role[worst.role];
    return t.winCon.threat(m, enemy ? champions.name(enemy.champ) : lane, lane, goldAbs(worst.goldK), chance(worst.pp));
  });

  const cur = $derived(points[selected]);
  const prev = $derived(selected > 0 ? points[selected - 1] : null);

  /* the ten champions on the map, and the lane being read under it */
  const pins = $derived.by((): Pin[] => {
    const lm = data?.curve[0]?.landmark;
    const wc = new Set(rivalPre.filter(isMarksman).map((x) => x.champ));
    return (data?.players ?? []).filter((p) => p.landmark === lm && ROLES.includes(p.role)).map((p) => ({
      champ: p.champ, role: p.role, side: p.side,
      me: !!me && p.name === me.name, wc: p.side !== side && wc.has(p.champ),
    }));
  });
  let picked = $state<Role | null>(null);
  const focused = $derived(picked ?? v?.decisive?.role ?? ((myRole || "MIDDLE") as Role));
  const read = $derived(lanesNow.find((l) => l.role === focused) ?? null);
  const champAt = (r: Role, mine: boolean) => champions.name(pins.find((p) => p.role === r && (p.side === side) === mine)?.champ ?? "");

  // arrow keys anywhere on the page, when nothing else wants them, move the minute
  function onKey(e: KeyboardEvent) {
    if (e.target !== document.body || e.altKey || e.metaKey || e.ctrlKey || !points.length) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const n = stepKey(e, selected, points.length - 1);
    if (n != null) selected = n;
  }
</script>

<svelte:window onkeydown={onKey} />

{#if status === "loading"}
  <div class="state"><Loader label={t.matchDetail.loading} /></div>
{:else if status === "error"}
  <div class="state" role="alert">
    <h2 class="sec">{t.matchDetail.loadFailedTitle}</h2>
    <p class="lede">{error}</p>
  </div>
{:else if data && v}
  {#if cur}
    <div class="center">
      <MinuteBar {points} bind:selected />
      <div class="map"><Rift {pins} yourSide={side} lanes={lanesNow} {focused} onfocuslane={(r) => (picked = r)} /></div>
      {#if read}
        <p class="readout" aria-live="polite">
          <b>{t.rift.readoutTitle(t.common.role[read.role], cur.m, champAt(read.role, true), champAt(read.role, false))}</b>
          {t.rift.readout(goldAbs(read.goldK), Math.abs(read.goldK) < 0.05 ? null : read.goldK > 0, chance(read.pp), chance(read.lo), chance(read.hi))}
          {#if !read.sure}{t.rift.unsure}{/if}
          <span class="hint">{t.rift.pick}</span>
        </p>
      {/if}
      <p class="small key">{t.rift.caption}{#if pins.some((p) => p.wc)}{" "}{t.rift.dashed}{/if}</p>
    </div>
  {/if}

  <div class="side">
    <header class="plate" class:bare={!me}>
      <div class="words">
        <h1>{#if me}{t.matchDetail.yourChamp(champions.name(me.champ))}{:else}{t.matchDetail.matchFallback(data.match_id)}{/if}</h1>
        <dl>
          {#if me}
            <div><dt>{t.matchDetail.facts.result}</dt><dd><i class:w={me.win}></i>{t.common[me.win ? "win" : "loss"]}</dd></div>
            <div><dt>{t.matchDetail.facts.lane}</dt><dd>{t.common.role[myRole] ?? ""}</dd></div>
            <div><dt>{t.matchDetail.facts.kda}</dt><dd>{me.kda.join(" / ")}</dd></div>
          {/if}
          <div><dt>{t.matchDetail.facts.length}</dt><dd>{data.duration_min} {t.common.min}</dd></div>
          {#if me}<div class="opt"><dt>{t.matchDetail.facts.side}</dt><dd>{t.matchDetail.side[side]}</dd></div>{/if}
          <div class="opt"><dt>{t.matchDetail.facts.patch}</dt><dd>{data.patch}</dd></div>
        </dl>
      </div>
      {#if me}<img class="art" src={champions.splash(me.champ)} alt="" />{/if}
    </header>

    <section class="verdict" aria-label={t.matchDetail.verdict}>
      <h2>{headline.pre}{#if headline.lane}<span class={win ? "you-c" : "riv-c"}>{headline.lane}</span>{headline.post}{/if}</h2>
      {#if !me}<p class="lede">{t.matchDetail.notFoundNote}</p>{/if}
      <ul>
        {#each facts as f}
          <li><span><b class="tab {f.tone ? `${f.tone}-c` : ''}">{f.fig}</b><span class="small tab">{f.sub}</span></span><p>{f.text}</p></li>
        {/each}
      </ul>
    </section>

    {#if cur}
      <div class="figbox">
        <BigFigure point={cur}>
          {prev ? t.matchDetail.change(chance((cur.p - prev.p) * 100), prev.m) : t.matchDetail.firstMin}
          {t.matchDetail.accuracy(cur.m, pct(data.curve[selected].confidence))}
        </BigFigure>
      </div>
    {/if}
  </div>

  {#if pre}
    <section class="wc" aria-labelledby="wc-h">
      <h2 id="wc-h">{t.winCon.titleMatch}</h2>
      <WinHead rival={rivalPre} own={ownPre} early split>
        {#snippet more()}<p class="threat">{threat}</p>{/snippet}
      </WinHead>
    </section>
  {/if}

  {#if cur}
    <section class="replay" aria-labelledby="rp-h">
      <h2 class="sec" id="rp-h">{t.matchDetail.chartTitle}</h2>
      <p class="lede">{t.matchDetail.chartHint}</p>
      <Timeline {points} bind:selected duration={data.duration_min} {win} />
      <p class="small">{t.matchDetail.chartKeys}</p>
    </section>

    <div class="table">
      <HeadToHead lanes={lanesNow} players={data.players} minute={cur.m} mySide={side} me={app.loadedName} max={barMax}
        {focused} onfocuslane={(r) => (picked = r)} />
    </div>
  {/if}

  <section class="how" aria-labelledby="how-h">
    <h2 id="how-h">{t.how.title}</h2>
    {#each t.how.items as it}<div><h3>{it.h}</h3><p>{it.p}</p></div>{/each}
  </section>
{/if}

<style>
  /* every section sits on the grid in views/Matches.svelte */
  .state { grid-area: side; padding: 40px 0; display: grid; align-content: start; gap: 12px; }
  .center { grid-area: center; min-width: 0; }
  .side { grid-area: side; min-width: 0; }
  .replay { grid-area: replay; }
  .table { grid-area: h2h; }
  .how { grid-area: how; }

  .map { margin-top: 12px; }
  .readout { min-height: 44px; margin-top: 12px; font-size: 15px; color: var(--ink-2); text-wrap: pretty; }
  .readout b { font-weight: 700; color: var(--ink); }
  .key { margin-top: 8px; font-size: 12.5px; color: var(--ink-3); }

  .plate { display: grid; grid-template-columns: minmax(0, 1fr) 40%; min-height: 168px; background: var(--raise); }
  :global([data-theme="light"]) .plate { border-top: 4px solid var(--ink); }
  .plate.bare { grid-template-columns: 1fr; }
  .words { display: flex; flex-direction: column; justify-content: space-between; gap: 14px; padding: 16px 18px 14px; min-width: 0; }
  h1 { font-size: 38px; font-weight: 900; line-height: 1; letter-spacing: -0.035em; overflow-wrap: anywhere; }
  .bare h1 { font-size: 26px; }
  dl { display: grid; grid-template-columns: repeat(3, auto); justify-content: start; gap: 9px 22px; }
  dt { font-family: var(--label); font-size: 11.5px; font-weight: 500; line-height: 1; color: var(--ink-2); }
  dd { display: flex; align-items: center; gap: 6px; margin-top: 3px; font-size: 16px; font-weight: 700; line-height: 1.1; white-space: nowrap; }
  dd i { width: 10px; height: 10px; background: var(--rival); }
  dd i.w { background: var(--you); }
  /* the splash, cropped on the face */
  .art { width: 100%; height: 100%; min-height: 0; object-fit: cover; object-position: 74% 24%; position: relative; contain: size; }

  .verdict { margin-top: 22px; }
  .verdict h2 { font-size: 46px; font-weight: 800; line-height: 1.02; letter-spacing: -0.035em; text-wrap: balance; }
  .verdict ul { margin-top: 16px; border-top: 2px solid var(--rule); }
  .verdict li { display: grid; grid-template-columns: 84px minmax(0, 1fr); column-gap: 14px; padding: 9px 0; }
  .verdict li + li { border-top: 1px solid var(--rule-2); }
  .verdict li b { display: block; font-size: 21px; font-weight: 800; line-height: 1; letter-spacing: -0.01em; overflow-wrap: anywhere; }
  .verdict li .small { display: block; margin-top: 4px; font-size: 11.5px; line-height: 1.2; }
  .verdict li p { font-size: 15px; line-height: 1.4; text-wrap: pretty; }

  .figbox { margin-top: 14px; }
  .wc { grid-area: wc; margin-top: 28px; padding-top: 14px; border-top: 2px solid var(--rule); }
  .wc h2 { margin-bottom: 8px; font-size: 15px; font-weight: 800; line-height: 1.2; color: var(--ink-2); }
  .threat { color: var(--ink-2); }

  .replay { margin-top: 44px; padding-top: 18px; border-top: 2px solid var(--rule); }
  .replay .lede { margin: 6px 0 12px; }
  .replay .small { margin-top: 8px; color: var(--ink-3); }
  .table { margin-top: 44px; min-width: 0; }

  .how { display: grid; grid-template-columns: 220px repeat(3, minmax(0, 1fr)); gap: 16px 28px; margin-top: 44px; padding-top: 18px; border-top: 2px solid var(--rule); }
  .how h2 { font-size: 18px; font-weight: 800; line-height: 1.2; }
  .how h3 { font-size: 15px; font-weight: 700; }
  .how p { margin-top: 4px; font-size: 14px; color: var(--ink-2); }

  @media (max-width: 1439px) { .verdict h2 { font-size: 40px; } dl { column-gap: 16px; } }
  @media (max-width: 1179px) {
    .side { margin-top: 20px; }
    .center { margin-top: 32px; }
    .map { max-width: 760px; margin-inline: auto; }
    .how { grid-template-columns: 1fr 1fr; }
    .state { grid-area: side; }
  }
  @media (max-width: 640px) {
    .side { display: contents; }
    .plate { grid-area: plate; min-height: 124px; margin-top: 14px; }
    .verdict { grid-area: verdict; }
    .figbox { grid-area: fig; }
    .state { grid-area: plate; }
    .words { padding: 12px 12px 10px; }
    h1 { font-size: 30px; }
    dl { gap: 8px 12px; }
    dd { font-size: 14px; }
    .opt { display: none; }
    .verdict h2 { font-size: 34px; }
    .verdict li { grid-template-columns: 74px minmax(0, 1fr); }
    .center { margin-top: 24px; }
    .readout .hint { display: none; }
    .how { grid-template-columns: 1fr; }
  }
</style>
