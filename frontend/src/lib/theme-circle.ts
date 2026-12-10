import { flushSync } from "svelte";

const DURATION = 520;
const FRAMES = 90;

/** The switch under way: a newer one takes over the page's mark from it. */
let current: ViewTransition | undefined;

/**
 * The circle moves by transforms alone (base.css): its clip scales up from the button while the new
 * page inside it scales down by as much, so the page stays still and nothing is painted again.
 * Between two keyframes each scale moves in a straight line and their product drifts off 1; spaced
 * by the square of their place, the drift stays under half a pixel.
 */
function spread() {
  const scales = Array.from({ length: FRAMES + 1 }, (_, i) => ({ at: (i / FRAMES) ** 2, k: Math.max((i / FRAMES) ** 2, 1e-5) }));
  const run = (pseudoElement: string, value: (k: number) => number) =>
    document.documentElement.animate(
      scales.map(({ at, k }) => ({ offset: at, transform: `scale(${value(k)})` })),
      { pseudoElement, duration: DURATION, easing: "cubic-bezier(0.5, 0, 0.1, 1)", fill: "both" },
    );
  return [run("::view-transition-group(theme-new)", (k) => k), run("::view-transition-new(theme-new)", (k) => 1 / k)];
}

/** Applies a change of theme, which opens as a circle from the middle of `from`. */
export function themeCircle(from: Element, apply: () => void) {
  const root = document.documentElement;
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty("--vt-x", `${x}px`);
  root.style.setProperty("--vt-y", `${y}px`);
  root.style.setProperty("--vt-r", `${Math.ceil(far) + 1}px`);

  // Off for the old page's picture, also when the button is used again before the circle ends.
  delete root.dataset.vtNew;
  const vt = document.startViewTransition(() => { root.dataset.vtNew = ""; apply(); flushSync(); });
  current = vt;
  let circle: Animation[] = [];
  vt.ready.then(() => { circle = spread(); }, () => {});
  vt.finished.finally(() => {
    for (const a of circle) a.cancel();
    if (current === vt) delete root.dataset.vtNew;
  });
}
