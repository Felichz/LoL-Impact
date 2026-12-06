<script lang="ts">
  import { api, ROLES, type DraftEntry, type DraftResult, type Role } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { randomTeam } from "../lib/draftPool";
  import { cap, chance } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import ChampPicker from "../components/ChampPicker.svelte";
  import ForceBar from "../components/ForceBar.svelte";
  import RoleGlyph from "../components/RoleGlyph.svelte";
  import Tip from "../components/Tip.svelte";
  import WinCondition from "../components/WinCondition.svelte";
  import type { WCEntry } from "../lib/story";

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
  const MAX = 30;

  const sides = $derived([
    { key: "blue" as const, title: t.yourTeam },
    { key: "red" as const, title: t.rival },
  ]);

  const toWC = (xs: DraftEntry[] | undefined): WCEntry[] =>
    (xs ?? []).map((x) => ({ champ: x.champ, role: x.role, tags: x.tags, value: x.pp_por_1000g, se: x.se, sure: x.identificado }));
</script>

<section class="draft">
  <header class="head">
    <div class="intro">
      <p class="label kicker">{t.kicker}</p>
      <h1 class="display">{t.title}</h1>
      <p class="prose">{t.intro}</p>
    </div>
    <div class="actions">
      <button class="btn" type="button" onclick={() => randomize("both")}>{t.randomDraft}</button>
      <button class="btn ghost" type="button" onclick={() => { blue = empty(); red = empty(); }} disabled={!taken.length}>{t.clearDraft}</button>
    </div>
  </header>

  <div class="teams">
    {#each sides as s}
      {@const picks = s.key === "blue" ? blue : red}
      <div class="team card {s.key === 'blue' ? 'ally' : 'enemy'}">
        <div class="team-head">
          <div>
            <h2 class="team-name">{s.title}</h2>
            <p class="unit">{t.unitLine}</p>
          </div>
          <button class="btn ghost small" type="button" onclick={() => randomize(s.key)}>{t.randomTeam}</button>
        </div>
        <div class="slots">
          {#each ROLES as role}
            {@const e = picks[role] ? find(result?.[s.key], role, picks[role]) : undefined}
            <div class="slot" class:filled={!!picks[role]}
              style:--splash={picks[role] ? `url(${champions.splash(picks[role])})` : "none"}>
              <RoleGlyph {role} label />
              {#if s.key === "blue"}
                <ChampPicker bind:value={blue[role]} label="{s.title}, {role}" {taken} />
              {:else}
                <ChampPicker bind:value={red[role]} label="{s.title}, {role}" {taken} />
              {/if}
              <div class="val">
                {#if e}
                  <ForceBar value={e.pp_por_1000g} se={e.se} max={MAX} confirmed={e.identificado}
                    tone={s.key === "blue" ? "ally" : "enemy"} oneSided />
                  <span class="num v" class:slack={!e.identificado}>{chance(e.pp_por_1000g)}</span>
                  <span class="cls">{e.tags.join(" · ") || t.noClass}{#if !e.identificado}{" · "}{i18n.t.common.notSure}<Tip text={i18n.t.common.notSureTip} />{/if}</span>
                {:else if picks[role]}
                  <span class="cls">{busy ? t.evaluating : ""}</span>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      </div>
    {/each}
  </div>

  {#if error}<p class="err" role="alert">{error}</p>{/if}

  {#if result && result.red.length}
    <WinCondition title={i18n.t.winCon.titleDraft} rival={toWC(result.red)} own={toWC(result.blue)} unit={i18n.t.winCon.perGold} />
  {:else if !taken.length}
    <button class="empty card" type="button" onclick={() => randomize("both")}>
      <span class="sec-title">{t.emptyTitle}</span>
      <span class="prose">{t.emptyBody}</span>
    </button>
  {:else if !Object.values(red).some(Boolean)}
    <p class="fine">{t.needRival}</p>
  {/if}

  {#if result}<p class="fine">{cap(i18n.server(result.nota))}.</p>{/if}
</section>

<style>
  .draft { display: grid; grid-template-columns: minmax(0, 1fr); gap: 28px; }
  .head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 18px 40px; }
  .intro { display: grid; gap: 10px; max-width: 70ch; }
  .kicker { color: var(--accent-ink); }
  .head h1 { font-size: clamp(40px, 5vw, 64px); }
  .head .prose { font-size: 15px; }
  .actions { display: flex; gap: 10px; flex-wrap: wrap; }

  .teams { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .team { --c: var(--ally); --c-ink: var(--ally-ink); --c-wash: var(--ally-wash); overflow: hidden; display: grid; align-content: start; }
  .team.enemy { --c: var(--enemy); --c-ink: var(--enemy-ink); --c-wash: var(--enemy-wash); }
  .team-head {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 16px 18px;
    background: linear-gradient(90deg, var(--c-wash), transparent 80%);
    border-top: 3px solid var(--c);
    border-bottom: 1px solid var(--rule);
  }
  .team-name { font-size: 17px; font-weight: 700; letter-spacing: 0.02em; text-transform: uppercase; color: var(--c-ink); }
  .unit { font-size: 12px; color: var(--ink-3); }
  .small { --h: 32px; font-size: 12px; padding: 0 12px; }

  .slots { display: grid; }
  .slot {
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template-columns: 92px minmax(150px, 1fr) minmax(150px, 1.1fr);
    gap: 14px;
    align-items: center;
    padding: 10px 18px;
    min-height: 66px;
    border-bottom: 1px solid var(--rule);
  }
  .slot:last-child { border-bottom: 0; }
  /* the champion's art, faded behind the row */
  .slot.filled::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--splash) 70% 22% / max(100%, 560px) auto no-repeat;
    opacity: 0.14;
    /* art between the name and the figures, fading to paper under both */
    -webkit-mask-image: linear-gradient(90deg, transparent 20%, #000 50%, transparent 92%), linear-gradient(180deg, transparent, #000 30%, #000 70%, transparent);
    -webkit-mask-composite: source-in;
    mask-image: linear-gradient(90deg, transparent 20%, #000 50%, transparent 92%), linear-gradient(180deg, transparent, #000 30%, #000 70%, transparent);
    mask-composite: intersect;
  }
  :global([data-theme="light"]) .slot.filled::before { opacity: 0.09; filter: saturate(0.6);
  }
  .val { display: grid; grid-template-columns: 1fr 56px; align-items: center; column-gap: 10px; row-gap: 0; }
  .slot.filled .val { padding-top: 14px; }
  .v { font-size: 18px; font-weight: 500; text-align: right; color: var(--c-ink); }
  .v.slack { color: var(--ink-3); }
  .cls { grid-column: 1 / -1; display: inline-flex; align-items: center; font-size: 12px; color: var(--ink-3); }

  .empty {
    display: grid; gap: 8px; justify-items: start; text-align: left; padding: 22px 24px;
    border-style: dashed; box-shadow: none; background: transparent; transition: border-color 0.2s, background 0.2s;
  }
  .empty:hover { border-color: var(--accent); background: var(--accent-wash); }
  .err { color: var(--enemy-ink); font-size: 14px; }
  .fine { font-size: 12.5px; color: var(--ink-3); }

  @media (max-width: 1100px) {
    .teams { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 640px) {
    .slot { grid-template-columns: 1fr; gap: 8px; padding: 12px 14px; }
    .team-head { padding: 14px; }
  }
</style>
