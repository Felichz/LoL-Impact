/* Helpers for the LoLImpact film. Everything is a function of timeline time: no timers, no randomness,
 * and every tween placed after 0 is built with immediateRender:false, so seeking anywhere gives the same frame.
 *
 * The screens are full-page captures of the real app (tools/capture.mjs), 1440 CSS px wide. A "camera" is
 * the part of the page in frame: {x, y, w} in page CSS px; its height follows the 16:10 frame. */
window.LI = (() => {
  const FW = 1920, FH = 1200, PAGE_W = 1440;
  const IR = { immediateRender: false };

  /** The edition: the app's tokens switch on <html data-theme>, from the `theme` variable. */
  function theme() {
    const v = (window.__hyperframes?.getVariables?.() ?? {}).theme ?? (window.__hfVariables ?? {}).theme;
    if (v === 'dark' || v === 'light') document.documentElement.dataset.theme = v;
  }

  /** Rects of a captured state (they are the same in both themes). */
  const rect = (state, key) => {
    const r = window.RECTS.dark[state].rects[key];
    if (!r) throw new Error(`no rect ${state}.${key}`);
    return r;
  };
  const pageH = (state) => window.RECTS.dark[state].height;

  /** A camera framing `r` (a rect) with `pad` CSS px around it, kept inside the page. */
  function frame(state, r, pad = 40, minW = 640, alignTop = false) {
    let w = Math.max(minW, r.w + pad * 2, (r.h + pad * 2) * (FW / FH));
    w = Math.min(w, PAGE_W);
    const h = w * (FH / FW);
    const x = Math.min(Math.max(0, r.x + r.w / 2 - w / 2), PAGE_W - w);
    const y0 = alignTop ? r.y - pad : r.y + r.h / 2 - h / 2;
    const y = Math.min(Math.max(0, y0), Math.max(0, pageH(state) - h));
    return { x, y, w };
  }

  /** GSAP props that put camera `c` in frame for the page element. */
  const props = (c) => {
    const s = FW / c.w;
    return { x: -c.x * s, y: -c.y * s, scale: s };
  };

  function camSet(tl, el, c, t) { tl.set(el, { ...props(c), transformOrigin: '0 0' }, t); }
  function camTo(tl, el, from, to, t, d, ease = 'expo.inOut') {
    tl.fromTo(el, { ...props(from), transformOrigin: '0 0' }, { ...props(to), duration: d, ease, ...IR }, t);
  }

  /** Where a page point lands in the frame under camera c. */
  const toFrame = (c, px, py) => ({ x: (px - c.x) * (FW / c.w), y: (py - c.y) * (FW / c.w) });
  const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  /** The left part of a wide card, `w` px wide: where its text is. */
  const left = (r, w) => ({ x: r.x, y: r.y, w: Math.min(w, r.w), h: r.h });

  /** The pointer glides from a to b (frame px), arriving at t + d. */
  function move(tl, cur, a, b, t, d) {
    tl.fromTo(cur, { x: a.x, y: a.y }, { x: b.x, y: b.y, duration: d, ease: 'power3.inOut', ...IR }, t);
  }
  /** A click at t: the arrow dips and a ring opens where it points. */
  function click(tl, cur, ring, p, t) {
    tl.fromTo(cur, { scale: 1 }, { scale: 0.86, duration: 0.08, ease: 'power2.in', ...IR }, t);
    tl.fromTo(cur, { scale: 0.86 }, { scale: 1, duration: 0.12, ease: 'power2.out', ...IR }, t + 0.08);
    tl.set(ring, { x: p.x, y: p.y }, t);
    tl.fromTo(ring, { opacity: 0.9, scale: 0.4 }, { opacity: 0, scale: 1.6, duration: 0.5, ease: 'power2.out', ...IR }, t);
  }

  /** A layer that appears at t (a cut on the click frame) and stays. */
  function cut(tl, el, t) {
    tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.01, ease: 'none', ...IR }, t);
  }

  /** The caption pill: in at t, out at t + d. */
  function cap(tl, el, t, d) {
    tl.fromTo(el, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', ...IR }, t);
    tl.fromTo(el, { opacity: 1 }, { opacity: 0, duration: 0.3, ease: 'power1.in', ...IR }, t + d - 0.3);
  }

  return { FW, FH, IR, theme, rect, pageH, frame, props, camSet, camTo, toFrame, center, left, move, click, cut, cap };
})();
