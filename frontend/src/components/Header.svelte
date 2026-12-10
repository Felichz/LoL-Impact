<script lang="ts">
  import { flushSync } from "svelte";
  import { app, type View } from "../lib/state.svelte";
  import { REGIONS } from "../lib/api";
  import { day, reducedMotion } from "../lib/format";
  import { i18n, type Lang } from "../lib/i18n.svelte";
  import Segmented from "./Segmented.svelte";
  import Tip from "./Tip.svelte";

  const t = $derived(i18n.t);
  const NAV: View[] = ["partidas", "vivo", "draft"];
  const LANGS: { id: Lang; text: string; title: string; lang: Lang }[] = [
    { id: "en", text: "EN", title: "English", lang: "en" }, { id: "es", text: "ES", title: "Español", lang: "es" },
  ];
  const demo = $derived(app.profile?.demo && app.route.view === "partidas" ? day(app.profile.captured ?? "", i18n.lang) : "");
  const other = $derived(app.theme === "dark" ? "light" : "dark");

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (app.route.view !== "partidas") app.go("partidas");
    app.loadProfile();
  }

  /** The other theme opens as a circle from the button. */
  function flip(e: MouseEvent) {
    const to = other;
    if (!document.startViewTransition || reducedMotion()) return app.setTheme(to);
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => { app.setTheme(to); flushSync(); });
    vt.ready.then(() => document.documentElement.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 520, easing: "cubic-bezier(0.5, 0, 0.1, 1)", pseudoElement: "::view-transition-new(root)" },
    )).catch(() => {});
  }
</script>

<header class="top">
  <div class="in">
    <a class="mark" href="#/partidas" aria-label={t.header.home}>
      <i aria-hidden="true"><b></b><b></b></i><span>LoLImpact</span>
    </a>

    <div class="nav">
      <Segmented as="nav" label={t.header.sections} value={app.route.view} href={(v) => `#/${v}`}
        items={NAV.map((n) => ({ id: n, text: t.header.nav[n] }))} />
    </div>

    <div class="mid">
      {#if app.healthError}
        <p class="pill down" role="status"><i></i>{t.header.serverDown}</p>
      {:else if demo}
        <div class="pill"><i></i><Tip text="{t.matches.demoTitle}: {t.matches.demoBody(demo)}"><span class="dm">{t.matches.demoTitle}<span>{demo}</span></span></Tip></div>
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

    <Segmented label={t.header.langLabel} items={LANGS} value={i18n.lang} onpick={(l) => i18n.set(l)} />
    <button type="button" class="theme {app.theme}" onclick={flip} aria-label="{t.header.themeLabel}: {t.header.theme[other]}" title="{t.header.themeLabel}: {t.header.theme[other]}">
      <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
        <defs><mask id="moon"><rect width="20" height="20" fill="#fff" /><circle class="bite" cx="13" cy="7" r="5" fill="#000" /></mask></defs>
        <circle class="disc" cx="10" cy="10" r="4" fill="currentColor" stroke="none" mask="url(#moon)" />
        <g class="rays">{#each [0, 45, 90, 135, 180, 225, 270, 315] as a}<path d="M10 2.2v1.6" transform="rotate({a} 10 10)" />{/each}</g>
      </svg>
    </button>
  </div>
</header>

<style>
  .top {
    position: sticky; top: 0; z-index: 40;
    background-color: color-mix(in srgb, var(--page) 74%, transparent);
    backdrop-filter: blur(14px) saturate(1.4);
    border-bottom: 1px solid var(--rule);
  }
  .in { display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px; max-width: 1480px; min-height: 60px; margin: 0 auto; padding-inline: var(--gutter); }
  .mark { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 16px; font-weight: 650; line-height: 1; letter-spacing: -0.025em; text-decoration: none; }
  .mark i { display: flex; gap: 2.5px; height: 18px; }
  .mark b { width: 5px; height: 12px; border-radius: 1.5px; background-image: linear-gradient(var(--you-2), var(--you)); transition: transform var(--t) var(--ease); }
  .mark b + b { transform: translateY(6px); background-image: linear-gradient(var(--rival-2), var(--rival)); }
  .mark:hover b { transform: translateY(6px); }
  .mark:hover b + b { transform: none; }
  .nav { margin-left: 16px; }

  .mid { flex: 1 1 0; min-width: 0; display: flex; justify-content: flex-end; }
  .pill { display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 12px 0 10px; border-radius: 99px; font-size: 12.5px; font-weight: 550; line-height: 1; color: var(--ink-2); box-shadow: inset 0 0 0 1px var(--rule); }
  .pill > i { width: 6px; height: 6px; border-radius: 50%; background: var(--you); box-shadow: 0 0 0 3px color-mix(in srgb, var(--you) 20%, transparent); }
  .pill.down { color: var(--rival); }
  .pill.down > i { background: var(--rival); }
  .dm { color: var(--ink); }
  .dm span { margin-left: 7px; color: var(--ink-3); font-weight: 450; }

  .profile { display: flex; gap: 6px; padding: 8px 0; }
  .profile.hidden { display: none; }
  .profile .field, .profile .btn { --h: 34px; height: 34px; }
  .rid { width: 180px; }
  .reg { width: 80px; padding-right: 4px; }

  .theme { display: grid; place-items: center; width: 34px; height: 34px; border-radius: var(--r-2); color: var(--ink-2); box-shadow: inset 0 0 0 1px var(--rule); transition: color 0.18s, background-color 0.18s; }
  .theme:hover { color: var(--ink); background: var(--raise); }
  .disc, .bite, .rays { transition: transform 0.5s var(--ease), opacity 0.3s; transform-origin: 10px 10px; }
  .bite { transform: translate(12px, -12px); }
  .dark .disc { transform: scale(1.75); }
  .dark .bite { transform: none; }
  .dark .rays { transform: rotate(60deg) scale(0.4); opacity: 0; }

  @media (max-width: 1179px) {
    .mid .pill:not(.down) { display: none; }
    .profile { order: 5; width: 100%; padding-top: 0; }
    .rid { flex: 0 1 300px; width: auto; }
  }
  @media (max-width: 640px) {
    .in { gap: 8px; padding-block: 8px 10px; }
    .nav { order: 4; width: 100%; margin: 0; }
    .theme { width: 38px; height: 38px; }
    .profile { padding: 0; }
    .rid { flex: 1; min-width: 0; }
  }
</style>
