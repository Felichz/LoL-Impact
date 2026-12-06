<script lang="ts">
  import { api, ApiError, type DraftResult, type MatchDetail, type Role } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { chance, pct, sameName } from "../lib/format";
  import { app } from "../lib/state.svelte";
  import { i18n } from "../lib/i18n.svelte";
  import { lanesFor, verdictOf, type WCEntry } from "../lib/story";
  import LaneMatrix from "./LaneMatrix.svelte";
  import LaneRank from "./LaneRank.svelte";
  import Legend from "./Legend.svelte";
  import Loader from "./Loader.svelte";
  import PlayersTable from "./PlayersTable.svelte";
  import Timeline from "./Timeline.svelte";
  import WinCondition from "./WinCondition.svelte";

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
    Math.max(4, ...(data?.curve ?? []).flatMap((c) => c.contribs.map((x) => Math.abs(x.pp) + 1.96 * x.se_pp))) * 1.05,
  );

  const headline = $derived.by(() => {
    if (!v) return "";
    if (!me || v.win == null) return t.verdict.blueView;
    // the game turned after the last minute the model reads: say so, don't blame a lane the chart contradicts
    if (!v.win && v.lastP > 0.6) return t.verdict.lostAhead(v.minute, pct(v.lastP));
    if (v.win && v.lastP < 0.4) return t.verdict.wonBehind(v.minute, pct(v.lastP));
    if (v.decisive) {
      const lane = t.verdict.lanePhrase[v.decisive.role];
      return v.win ? t.verdict.wonThrough(lane) : t.verdict.lostThrough(lane);
    }
    return v.win ? t.verdict.wonLate : t.verdict.lostLate;
  });

  const facts = $derived.by(() => {
    if (!v) return [] as string[];
    const out: string[] = [];
    const d = v.decisive;
    if (d) {
      const gold = `${Math.abs(d.goldK).toFixed(1)}k`;
      out.push(t.verdict.laneDetail(t.common.role[d.role], gold, d.goldK > 0, v.minute, chance(d.pp))
        + (d.sure ? "" : ` ${t.verdict.unsure}`));
    } else {
      out.push(t.verdict.noLane(v.minute));
    }
    if (v.mine) {
      out.push(d && d.role === v.mine.role
        ? t.verdict.yoursDecisive
        : t.verdict.yours(t.common.role[v.mine.role], `${v.mine.goldK > 0 ? "+" : v.mine.goldK < 0 ? "−" : ""}${Math.abs(v.mine.goldK).toFixed(1)}k`, chance(v.mine.pp)));
    }
    if (v.swing && Math.abs(v.swing.delta) >= 1) out.push(t.verdict.swing(v.swing.from, v.swing.to, chance(v.swing.delta)));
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
    return t.winCon.threat(m, enemy ? champions.name(enemy.champ) : lane, lane, `${Math.abs(worst.goldK).toFixed(1)}k`, chance(worst.pp));
  });

  const cur = $derived(points[selected]);
  const prev = $derived(selected > 0 ? points[selected - 1] : null);
  const standing = $derived(!cur ? "even" : cur.lo > 0.5 ? "ahead" : cur.hi < 0.5 ? "behind" : "even");
</script>

{#if status === "loading"}
  <div class="state"><Loader label={t.matchDetail.loading} /></div>
{:else if status === "error"}
  <div class="state err" role="alert">
    <h2 class="sec-title">{t.matchDetail.loadFailedTitle}</h2>
    <p class="prose">{error}</p>
  </div>
{:else if data && v}
  <article class="detail">
    <header class="intro card" class:won={win === true} class:lost={win === false}
      style:--splash={me ? `url(${champions.splash(me.champ)})` : "none"}>
      <h1 class="display title">
        {#if me}{t.matchDetail.yourChamp(champions.name(me.champ))}{:else}{t.matchDetail.matchFallback(data.match_id)}{/if}
      </h1>
      <p class="meta label">
        {#if me}<span class="res" class:w={me.win}>{t.common[me.win ? "win" : "loss"]}</span>
          <span>{t.common.role[myRole] ?? ""}</span><span class="num kda">{me.kda.join(" / ")}</span>{/if}
        <span>{data.duration_min} {t.matchDetail.minSuffix}</span><span>{t.matchDetail.patch} {data.patch}</span>
      </p>
      {#if !me}<p class="note">{t.matchDetail.notFoundNote}</p>{/if}
    </header>

    <section class="verdict card" class:won={win === true} class:lost={win === false} aria-live="polite">
      <p class="headline">{headline}</p>
      <ul class="facts">
        {#each facts as f}<li>{f}</li>{/each}
      </ul>
    </section>

    <section class="chart card" aria-labelledby="ch-h">
      <header>
        <h2 id="ch-h" class="sec-title">{t.matchDetail.chartTitle}</h2>
        <p class="hint">{t.matchDetail.chartHint}</p>
      </header>
      <Timeline {points} bind:selected duration={data.duration_min} {win} />
      {#if cur}
        <div class="readout">
          <span class="chip" class:even={standing === "even"} class:behind={standing === "behind"}>{t.matchDetail.state[standing]}</span>
          <p>
            <b>{t.matchDetail.readout(cur.m, pct(cur.p))}</b>
            <span class="sub">({t.matchDetail.range(pct(cur.lo), pct(cur.hi))}){#if prev}{" · "}<span class="nw">{t.matchDetail.change(chance((cur.p - prev.p) * 100), prev.m)}</span>{/if}</span>
          </p>
          <p class="threat">{threat}</p>
          <div class="nav">
            <button class="btn ghost" type="button" disabled={selected === 0} onclick={() => selected--}>{t.matchDetail.prevMin}</button>
            <button class="btn ghost" type="button" disabled={selected === points.length - 1} onclick={() => selected++}>{t.matchDetail.nextMin}</button>
          </div>
        </div>
      {/if}
    </section>

    <LaneRank lanes={lanesNow} minute={cur?.m ?? 0} {myRole} max={barMax} />

    {#if pre}
      <WinCondition title={t.winCon.titleMatch} rival={rivalPre} own={ownPre} unit={t.winCon.perGold} />
    {/if}

    <details class="more card">
      <summary>
        <span class="sec-title">{t.matchDetail.details}</span>
        <span class="sub">{t.matchDetail.detailsSub}</span>
      </summary>
      <div class="more-body">
        {#if cur}<p class="accuracy">{t.matchDetail.accuracy(cur.m, pct(data.curve[selected].confidence))}</p>{/if}
        <LaneMatrix curve={data.curve} bind:selected {side} max={barMax} />
        <PlayersTable players={data.players} minute={cur?.m ?? 0} mySide={side} me={app.loadedName} />
        <Legend />
      </div>
    </details>
  </article>
{/if}

<style>
  .state { padding: 64px 0; display: grid; place-items: center; gap: 12px; text-align: center; }
  .state.err { place-items: start; text-align: left; }
  .detail { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; max-width: 1000px; }
  .detail > :global(*) { min-width: 0; }

  /* hero: the champion's art behind the title */
  .intro {
    --c: var(--ink-3);
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: grid;
    gap: 12px;
    align-content: end;
    min-height: 220px;
    padding: 28px;
    border-top: 3px solid var(--c);
  }
  .intro.won { --c: var(--ally); }
  .intro.lost { --c: var(--enemy); }
  .intro::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -2;
    background: var(--splash) 70% 18% / cover no-repeat;
  }
  .intro::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(90deg, var(--paper) 22%, color-mix(in srgb, var(--paper) 55%, transparent) 60%, transparent),
                linear-gradient(0deg, var(--paper), transparent 60%);
  }
  .title { font-size: clamp(36px, 4.6vw, 58px); }
  .meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; font-size: 12px; color: var(--ink-2); }
  .meta .kda { font-size: 13px; color: var(--ink); text-transform: none; letter-spacing: 0; }
  .res {
    display: inline-grid; place-items: center; height: 24px; padding: 0 10px;
    font-family: var(--font-sans); font-weight: 700; letter-spacing: 0.06em;
    color: #fff; background: var(--enemy); border-radius: 4px;
  }
  .res.w { background: var(--ally); }
  .note { font-size: 13px; color: var(--ink-3); }

  .verdict {
    --c: var(--accent);
    display: grid; gap: 14px; padding: 24px 26px;
    border-left: 3px solid var(--c);
    background: linear-gradient(90deg, color-mix(in srgb, var(--c) 10%, transparent), transparent 60%), var(--paper);
  }
  .verdict.won { --c: var(--ally); }
  .verdict.lost { --c: var(--enemy); }
  .headline { font-size: clamp(22px, 2.6vw, 30px); line-height: 1.2; font-weight: 700; letter-spacing: -0.02em; color: var(--ink); text-wrap: balance; }
  .facts { list-style: none; padding: 0; display: grid; gap: 8px; }
  .facts li { position: relative; padding-left: 20px; font-size: 15px; line-height: 1.5; color: var(--ink-2); max-width: 68ch; }
  .facts li::before { content: ""; position: absolute; left: 3px; top: 9px; width: 7px; height: 7px; border-radius: 50%; background: var(--c); }

  .chart { display: grid; gap: 14px; padding: 22px 24px; }
  .chart header { display: grid; gap: 6px; }
  .hint { font-size: 13.5px; color: var(--ink-3); }
  .readout { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; padding-top: 14px; border-top: 1px solid var(--rule); }
  .readout p { flex: 1 1 280px; font-size: 14.5px; color: var(--ink-2); min-width: 0; }
  .readout b { color: var(--ink); font-weight: 600; }
  .readout .sub { color: var(--ink-3); }
  .readout .nw { white-space: nowrap; }
  .chip {
    display: inline-flex; align-items: center; height: 26px; padding: 0 10px;
    font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
    color: var(--ally-ink); background: var(--ally-wash); border-radius: 4px;
  }
  .chip.behind { color: var(--enemy-ink); background: var(--enemy-wash); }
  .chip.even { color: var(--ink-2); background: var(--paper-2); }
  .threat { flex: 1 1 100%; order: 3; font-size: 14px; color: var(--ink-2); padding-left: 12px; box-shadow: inset 2px 0 0 var(--enemy); }
  .nav { display: flex; gap: 8px; }
  .nav .btn { --h: 34px; font-size: 12px; padding: 0 12px; }

  .more { padding: 18px 24px; }
  .more summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 14px; cursor: pointer; list-style: none; }
  .more summary::-webkit-details-marker { display: none; }
  .more summary .sec-title::after { content: "+"; margin-left: 10px; color: var(--accent-ink); }
  .more[open] summary .sec-title::after { content: "−"; }
  .more summary .sub { font-size: 13.5px; color: var(--ink-3); }
  .more summary:hover .sec-title { color: var(--accent-ink); }
  .more-body { display: grid; grid-template-columns: minmax(0, 1fr); gap: 36px; padding-top: 24px; }
  .accuracy { font-size: 14px; color: var(--ink-2); }

  @media (max-width: 640px) {
    .intro { padding: 20px 18px; min-height: 180px; }
    .verdict { padding: 18px 16px; }
    .chart { padding: 16px; }
    .more { padding: 14px 16px; }
    .nav { width: 100%; }
    .nav .btn { flex: 1; justify-content: center; }
  }
</style>
