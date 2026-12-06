<script lang="ts">
  import { app, type View } from "../lib/state.svelte";
  import { REGIONS } from "../lib/api";
  import { i18n, type Lang } from "../lib/i18n.svelte";

  const t = $derived(i18n.t);
  const NAV: View[] = ["partidas", "vivo", "draft"];
  const nextTheme = { light: "dark", dark: "light" } as const;
  const nextLang: Record<Lang, Lang> = { en: "es", es: "en" };

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (app.route.view !== "partidas") app.go("partidas");
    app.loadProfile();
  }
</script>

<header class="top">
  <a class="brand" href="#/partidas" aria-label={t.header.home}>
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
      <path d="M9 26 L20 6 M12 6 L23 26" class="cord" />
      <path d="M8 25 L15 11 M17 21 L24 7" class="rod" />
      <circle cx="15" cy="11" r="1.7" class="joint" /><circle cx="17" cy="21" r="1.7" class="joint" />
    </svg>
    <span class="word">LoL<b>Impact</b></span>
  </a>

  <nav aria-label={t.header.sections}>
    {#each NAV as n}
      <a href="#/{n}" class:active={app.route.view === n} aria-current={app.route.view === n ? "page" : undefined}>
        {t.header.nav[n]}
      </a>
    {/each}
  </nav>

  <div class="status" role="status">
    {#if app.healthError}<span class="dot"></span>{t.header.serverDown}{/if}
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

  <button class="lang" type="button" onclick={() => i18n.set(nextLang[i18n.lang])}
    aria-label={t.header.langLabel(t.header.lang[i18n.lang])}>
    <span>{t.header.lang[i18n.lang]}</span>
  </button>

  <button class="theme" type="button" onclick={() => app.setTheme(nextTheme[app.theme])}
    aria-label={t.header.themeLabel(t.header.theme[app.theme])}>
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2" />
      <path d="M8 2 A6 6 0 0 1 8 14 Z" fill="currentColor" />
    </svg>
    <span>{t.header.theme[app.theme]}</span>
  </button>
</header>

<style>
  .top {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 28px;
    padding: 10px var(--gutter);
    background: color-mix(in srgb, var(--ground) 82%, transparent);
    backdrop-filter: blur(12px) saturate(1.2);
    border-bottom: 1px solid var(--rule);
  }
  .brand { display: flex; align-items: center; gap: 10px; text-decoration: none; color: var(--ink); }
  .brand .rod { stroke: var(--ink); stroke-width: 3.6; stroke-linecap: round; fill: none; }
  .brand .cord { stroke: var(--accent); stroke-width: 1.6; fill: none; }
  .brand .joint { fill: var(--ground); }
  .word { font-family: var(--font-sans); font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
  .word b { font-weight: 700; color: var(--accent-ink); }

  nav { display: flex; gap: 2px; padding: 3px; background: var(--paper); border: 1px solid var(--rule); border-radius: 999px; }
  nav a {
    padding: 6px 14px;
    font-size: 14px;
    font-weight: 550;
    color: var(--ink-2);
    text-decoration: none;
    border-radius: 999px;
    transition: color 0.15s, background 0.15s;
  }
  nav a:hover { color: var(--ink); background: var(--paper-2); }
  nav a.active { color: var(--on-accent); background: var(--accent); }

  .status {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--enemy-ink);
    white-space: nowrap;
  }
  .status .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--enemy); }

  .profile { display: flex; gap: 6px; }
  .profile.hidden { display: none; }
  .rid { width: 200px; }
  .reg { width: 80px; padding-right: 6px; }

  .theme, .lang {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 10px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--ink-2);
    border-radius: var(--radius);
  }
  .theme:hover, .lang:hover { color: var(--ink); background: var(--paper-2); }

  @media (max-width: 1180px) {
    .top { flex-wrap: wrap; row-gap: 10px; gap: 18px; }
    .profile { order: 5; width: 100%; justify-content: flex-end; }
    .rid { flex: 0 1 300px; width: auto; }
  }
  @media (max-width: 640px) {
    .top { position: static; gap: 10px 8px; }
    .profile { justify-content: stretch; }
    .rid { flex: 1; min-width: 0; }
    .profile .btn { padding: 0 12px; }
    nav { order: 4; width: 100%; justify-content: space-between; }
    nav a { flex: 1; text-align: center; padding: 10px 14px; }
    .theme, .lang { height: 40px; min-width: 40px; justify-content: center; }
    .theme span { display: none; }
  }
</style>
