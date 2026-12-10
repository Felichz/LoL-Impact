<script lang="ts">
  import { app } from "../lib/state.svelte";
  import { day } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import Landing from "../components/Landing.svelte";
  import Loader from "../components/Loader.svelte";
  import MatchDetail from "../components/MatchDetail.svelte";
  import MatchList from "../components/MatchList.svelte";
  import PatternNote from "../components/PatternNote.svelte";

  const t = $derived(i18n.t);
  // a game from another account in the address falls back to this profile's first game
  const current = $derived(
    app.profile?.matches.some((m) => m.match_id === app.route.matchId) ? app.route.matchId
    : app.profile?.matches[0]?.match_id ?? null);
  const progressText = $derived(
    app.progress ? t.matches.loadingGame(Math.min(app.progress.done + 1, app.progress.total), app.progress.total) : t.matches.findingAccount,
  );
  const progressFrac = $derived(app.progress ? app.progress.done / Math.max(1, app.progress.total) : 0);
  const p = $derived(app.profile);
  const warned = $derived(!!p && (p.demo || p.degradado || app.profileStatus === "loading" || app.profileStatus === "error"));
  const onlyDemo = $derived(!!p?.demo && !p.degradado && app.profileStatus === "ok");
</script>

{#if app.profileStatus === "idle" || (app.profileStatus === "error" && !p)}
  <Landing />
{:else if app.profileStatus === "loading" && !p}
  <div class="center">
    <Loader label={progressText} sub={t.matches.loadingSub} progress={app.progress ? progressFrac : null} />
  </div>
{:else if p}
  {#snippet notices()}
    {#if p.demo}
      <p class="small demo"><b>{t.matches.demoTitle}:</b> {t.matches.demoBody(day(p.captured ?? "", i18n.lang))}</p>
    {/if}
    {#if p.degradado}
      <p class="notice" role="status"><b>{t.matches.offline}:</b> {i18n.server(p.motivo ?? "")}. {t.matches.offlineShowingCached}</p>
    {/if}
    {#if app.profileStatus === "loading"}
      <p class="notice" role="status">{app.progress && p.matches.length < app.progress.total ? progressText : t.matches.refreshing}</p>
    {/if}
    {#if app.profileStatus === "error"}
      <p class="notice" role="alert"><b>{t.matches.updateFailed}:</b> {app.profileError}</p>
    {/if}
  {/snippet}

  {#if p.matches.length === 0}
    <div class="notes">{@render notices()}</div>
    <div class="center"><p class="lede">{t.matches.noRankedGames}</p></div>
  {:else}
    <div class="game">
      {#if warned}<div class="notes" class:only-demo={onlyDemo}>{@render notices()}</div>{/if}
      <aside class="rail">
        <div class="rail-in">
          <MatchList matches={p.matches} {current} onpick={(id) => app.go("partidas", id)} />
          {#if p.patron}
            <div class="pattern"><PatternNote wins={p.patron.wins} losses={p.patron.losses} /></div>
          {/if}
        </div>
      </aside>
      {#if current}
        {#key current}<MatchDetail matchId={current} />{/key}
      {/if}
    </div>
  {/if}
{/if}

<style>
  .center { min-height: 50vh; display: grid; align-content: center; justify-content: center; }
  .notes { display: grid; gap: 10px; }
  .demo b { font-weight: 600; color: var(--ink); }

  /* MatchDetail's sections are placed straight on this grid */
  .game {
    display: grid;
    grid-template-columns: 264px 612px minmax(0, 1fr);
    grid-template-areas: "notes notes notes" "rail center side" "rail wc wc" "replay replay replay" "h2h h2h h2h" "how how how";
    gap: 20px 24px;
  }
  .game:not(:has(.notes)), .game:has(.only-demo) { grid-template-areas: "rail center side" "rail wc wc" "replay replay replay" "h2h h2h h2h" "how how how"; }
  .notes { grid-area: notes; }
  .only-demo { display: none; }   /* the header says it */
  .rail { grid-area: rail; position: relative; min-height: 640px; }
  /* the list is as tall as the game beside it, and scrolls inside */
  .rail-in { position: absolute; inset: 2px 0 0; display: flex; flex-direction: column; gap: 14px; }

  @media (max-width: 1439px) {
    .game { grid-template-columns: 252px minmax(400px, 1fr) minmax(360px, 430px); gap: 20px; }
  }
  @media (max-width: 1179px) {
    .game, .game:not(:has(.notes)), .game:has(.only-demo) {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: "notes" "rail" "side" "center" "wc" "replay" "h2h" "pattern" "how";
    }
    .only-demo { display: grid; }
    .rail, .rail-in { display: contents; }
    .rail-in > :global(.list) { grid-area: rail; min-width: 0; }
    .pattern { grid-area: pattern; margin-top: 8px; }
  }
  @media (max-width: 640px) {
    .game, .game:not(:has(.notes)), .game:has(.only-demo) {
      grid-template-areas: "notes" "rail" "plate" "verdict" "fig" "center" "wc" "replay" "h2h" "pattern" "how";
    }
  }
</style>
