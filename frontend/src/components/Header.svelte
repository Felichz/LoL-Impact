<script lang="ts">
  import { app, type View } from "../lib/state.svelte";
  import { REGIONS } from "../lib/api";
  import { day } from "../lib/format";
  import { i18n, type Lang } from "../lib/i18n.svelte";

  const t = $derived(i18n.t);
  const NAV: View[] = ["partidas", "vivo", "draft"];
  const THEMES = ["dark", "light"] as const;
  const LANGS: Lang[] = ["en", "es"];
  const names: Record<Lang, string> = { en: "English", es: "Español" };

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (app.route.view !== "partidas") app.go("partidas");
    app.loadProfile();
  }
</script>

<header class="top">
  <a class="mark" href="#/partidas" aria-label={t.header.home}>
    <i aria-hidden="true"><b></b><b></b></i><span>LoLImpact</span>
  </a>

  <nav aria-label={t.header.sections}>
    {#each NAV as n}
      <a href="#/{n}" aria-current={app.route.view === n ? "page" : undefined}>{t.header.nav[n]}</a>
    {/each}
  </nav>

  <div class="mid">
    {#if app.healthError}
      <p class="small down" role="status">{t.header.serverDown}</p>
    {:else if app.profile?.demo && app.route.view === "partidas"}
      <p class="small demo"><b>{t.matches.demoTitle}:</b> {t.matches.demoBody(day(app.profile.captured ?? "", i18n.lang))}</p>
    {/if}
  </div>

  <form class="profile" onsubmit={submit} class:hidden={(app.route.view === "partidas" && !app.profile && app.profileStatus !== "loading") || app.health?.claves_vivas === 0}>
    <label class="sr-only" for="rid">{t.header.riotId}</label>
    <input id="rid" class="field rid" placeholder={t.header.riotIdPlaceholder} autocomplete="off" spellcheck="false"
      bind:value={app.riotId} />
    <label class="sr-only" for="reg">{t.header.region}</label>
    <select id="reg" class="field reg" bind:value={app.region}>
      {#each REGIONS as r}<option>{r}</option>{/each}
    </select>
    <button class="btn" type="submit" disabled={!app.riotId.trim() || app.profileStatus === "loading"}>
      {app.profileStatus === "loading" ? t.header.loading : t.header.load}
    </button>
  </form>

  <div class="switch" role="group" aria-label={t.header.langLabel}>
    {#each LANGS as l}
      <button type="button" lang={l} aria-label={names[l]} aria-pressed={i18n.lang === l} onclick={() => i18n.set(l)}>{l.toUpperCase()}</button>
    {/each}
  </div>
  <div class="switch" role="group" aria-label={t.header.themeLabel}>
    {#each THEMES as th}
      <button type="button" aria-pressed={app.theme === th} onclick={() => app.setTheme(th)}>{t.header.theme[th]}</button>
    {/each}
  </div>
</header>

<style>
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 14px;
    min-height: 58px;
    padding-inline: max(var(--gutter), calc((100vw - 1520px) / 2 + var(--gutter)));
    border-bottom: 2px solid var(--rule);
  }
  .mark { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 20px; font-weight: 800; line-height: 1; letter-spacing: -0.02em; text-decoration: none; }
  .mark i { display: flex; gap: 2px; }
  .mark b { width: 6px; height: 18px; background: var(--you); }
  .mark b + b { background: var(--rival); }

  nav { display: flex; align-self: stretch; gap: 4px; margin-left: 18px; }
  nav a {
    display: grid; place-items: center; padding: 3px 14px 0; min-height: 44px; margin-bottom: -2px;
    font-size: 15px; font-weight: 700; color: var(--ink-2); text-decoration: none;
    border-bottom: 4px solid transparent;
  }
  nav a:hover { color: var(--ink); }
  nav a[aria-current] { color: var(--ink); border-bottom-color: var(--ink); }

  .mid { flex: 1 1 0; min-width: 0; display: flex; justify-content: flex-end; }
  .demo { max-width: 540px; text-align: right; font-size: 12.5px; }
  .demo b { font-weight: 700; color: var(--ink); }
  .down { color: var(--rival); font-weight: 700; }

  .profile { display: flex; gap: 6px; padding: 8px 0; }
  .profile.hidden { display: none; }
  .profile .btn { --h: 40px; }
  .rid { width: 190px; }
  .reg { width: 84px; padding-right: 4px; }

  .switch { display: flex; border: 2px solid var(--edge); }
  .switch button { height: 30px; padding: 2px 10px 0; font-family: var(--label); font-size: 13px; font-weight: 600; line-height: 1; color: var(--ink-2); }
  .switch button:hover { color: var(--ink); }
  .switch button[aria-pressed="true"] { background: var(--ink); color: var(--page); }

  @media (max-width: 1179px) {
    .demo { display: none; }
    .profile { order: 5; width: 100%; padding-top: 0; }
    .rid { flex: 0 1 300px; width: auto; }
  }
  @media (max-width: 640px) {
    .top { gap: 0 8px; padding-top: 8px; }
    .mark { font-size: 18px; }
    nav { order: 4; width: 100%; margin: 0; gap: 0; }
    nav a { flex: 1; }
    .profile { padding: 4px 0 12px; }
    .rid { flex: 1; min-width: 0; }
    .switch button { height: 36px; padding-inline: 9px; }
  }
</style>
