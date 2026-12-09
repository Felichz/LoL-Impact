// Vectorizes Riot's minimap texture (2dlevelminimap_base_baron1.png, 512 px, from CommunityDragon: game/assets/maps/info/map11; put it beside this file) into SVG paths
// and traces the lane centerlines from it. No packages: tools/png.mjs decodes the PNG.
//   node tools/trace-rift.mjs          -> tools/rift.json (paths + centerlines) and tools/preview/*.svg|png
//
// Method
// 1. Each layer is a continuous field per pixel (0..1), not a hard class, so the anti-aliased edges
//    of the texture give sub-pixel contours:
//      walkable  W = max(R,G,B) / 150           (walls are black)
//      river     min(W, ((B-R)/W - 40) / 96)    (the only saturated blue-green)
//      base      min(W, ((B-R)/W + 8) / 48) without the river, only near the two base corners
//      base tone 2 and 3: the base's G channel above 129 and above 144 (its inner platforms and paths)
//      fountain  hue tests near the corners, fitted as circles
// 2. Each field is blurred lightly (Gaussian, sigma 0.6 px) and contoured at 0.5 with marching squares.
// 3. Contours are simplified (Ramer-Douglas-Peucker, 0.3 px), specks under 6 px^2 dropped, and written
//    as Catmull-Rom curves converted to cubic Beziers; vertices turning more than 50 degrees stay corners.
// 4. Lane centerlines. Top and bot: the map's traced outer edge moved inward by half the lane's measured
//    width (the outer edge of those lanes is the edge of the map). Mid and the river: midpoints of the band
//    in cuts across the diagonal / anti-diagonal, cuts that run into a jungle entrance or a pit (band too
//    wide) dropped and filled in, then smoothed. All four stop where a base begins.
import { readPng, writePng } from "./png.mjs";
import { writeFileSync, mkdirSync } from "node:fs";

const SRC = new URL("./2dlevelminimap_base_baron1.png", import.meta.url);
const OUT = new URL("./rift.json", import.meta.url);
mkdirSync(new URL("./preview/", import.meta.url), { recursive: true });
const { w: N, px } = readPng(SRC);
const at = (x, y, c) => px[(y * N + x) * 4 + c];
const clamp = (v) => Math.max(0, Math.min(1, v));

/* ---------- 1. fields ---------- */
const F = (fn) => { const f = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) f[y * N + x] = fn(x, y); return f; };
const W0 = F((x, y) => clamp(Math.max(at(x, y, 0), at(x, y, 1), at(x, y, 2)) / 150));
// Riot's texture hangs a small decorative tab (with a hole) off the frame at the top-left and bottom-right
// corners. It is not terrain: where the traced frame edge runs around a tab, the edge is bridged with a
// cubic Hermite curve that continues the edge's direction on both sides, and the tab's hole is dropped.
const TABS = [[50, 59], [462, 453]], TAB_R = 31;
function bridgeTabs(loop) {
  let out = loop;
  for (const t of TABS) {
    const n = out.length, inZ = out.map((p) => Math.hypot(p[0] - t[0], p[1] - t[1]) < TAB_R);
    if (!inZ.some(Boolean) || inZ.every(Boolean)) continue;
    let s0 = inZ.findIndex((v, i) => v && !inZ[(i - 1 + n) % n]); // first index of the in-zone run
    let len = 0; while (inZ[(s0 + len) % n]) len++;
    const P = out[(s0 - 1 + n) % n], Q = out[(s0 + len) % n];
    const Pb = out[(s0 - 6 + n) % n], Qa = out[(s0 + len + 5) % n];
    const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    const unit = (v) => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l]; };
    const m0 = unit([P[0] - Pb[0], P[1] - Pb[1]]).map((v) => v * L), m1 = unit([Qa[0] - Q[0], Qa[1] - Q[1]]).map((v) => v * L);
    const k = Math.max(4, Math.round(L)), br = [];
    for (let i = 1; i < k; i++) {
      const u = i / k, h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
      br.push([h00 * P[0] + h10 * m0[0] + h01 * Q[0] + h11 * m1[0], h00 * P[1] + h10 * m0[1] + h01 * Q[1] + h11 * m1[1]]);
    }
    const rot = [...out.slice((s0 + len) % n), ...out.slice(0, (s0 + len) % n)]; // starts at Q
    out = [...rot.filter((_, i) => i < n - len), ...br];
  }
  return out;
}
const isTabHole = (l) => { const c = [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length]; return TABS.some((t) => Math.hypot(c[0] - t[0], c[1] - t[1]) < 12); };
const W = W0;
const BR = (x, y) => (at(x, y, 2) - at(x, y, 0)) / Math.max(W[y * N + x], 0.15);
const river = F((x, y) => Math.min(W[y * N + x], clamp((BR(x, y) - 40) / 96)));
// for drawing, the river is extended 4 px under the walls and clipped by the ground path, so its edge against
// a wall is exactly the ground's edge and only its edge against the lanes (the fade) comes from the river field
const riverOpen = (() => {
  const core = F((x, y) => (W[y * N + x] > 0.35 ? clamp((BR(x, y) - 40) / 96) : 0));
  let f = core;
  for (let k = 0; k < 4; k++) f = F((x, y) => (W[y * N + x] > 0.35 ? core[y * N + x] : Math.max(f[y * N + x], x > 0 ? f[y * N + x - 1] : 0, x < N - 1 ? f[y * N + x + 1] : 0, y > 0 ? f[(y - 1) * N + x] : 0, y < N - 1 ? f[(y + 1) * N + x] : 0)));
  return f;
})();
// the bases sit in the two corners: bottom-left (blue side) and top-right (red side)
const nearBase = (x, y) => Math.hypot(x, N - y) < 215 || Math.hypot(N - x, y) < 215;
const fountainRed = (x, y) => at(x, y, 0) > at(x, y, 1) + 12 && Math.hypot(N - x, y) < 70;
const fountainBlue = (x, y) => { const br = at(x, y, 2) - at(x, y, 0); return br > 48 && at(x, y, 1) < 120 && Math.hypot(x, N - y) < 70 && Math.hypot(x - 22, N - 22 - y) < 30; };
const base = F((x, y) => (nearBase(x, y) ? Math.min(W[y * N + x], clamp((BR(x, y) + 8) / 48), 1 - river[y * N + x] * 1.5) : 0));
const baseG = (lo) => F((x, y) => (base[y * N + x] > 0.5 ? clamp((at(x, y, 1) - lo) / 8 + 0.5) : 0) * (nearBase(x, y) ? 1 : 0));
const base2 = baseG(129), base3 = baseG(144);

function blur(f, s = 0.6) {
  const r = Math.ceil(s * 3), k = []; let sum = 0;
  for (let i = -r; i <= r; i++) { const v = Math.exp(-(i * i) / (2 * s * s)); k.push(v); sum += v; }
  k.forEach((_, i) => (k[i] /= sum));
  const t = new Float32Array(N * N), o = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0; for (let i = -r; i <= r; i++) a += k[i + r] * f[y * N + Math.min(N - 1, Math.max(0, x + i))]; t[y * N + x] = a; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0; for (let i = -r; i <= r; i++) a += k[i + r] * t[Math.min(N - 1, Math.max(0, y + i)) * N + x]; o[y * N + x] = a; }
  return o;
}

/* ---------- 2. marching squares (linear interpolation, closed loops) ---------- */
function contours(f, iso = 0.5) {
  const M = N + 2, g = (x, y) => (x < 1 || y < 1 || x > N || y > N ? 0 : f[(y - 1) * N + (x - 1)]); // padded with 0
  const segs = new Map(); // edge key -> [edge key, point]
  const ek = (x, y, d) => `${x},${y},${d}`; // d: 0 = horizontal edge from (x,y) to (x+1,y), 1 = vertical to (x,y+1)
  const pt = (x, y, d) => {
    const a = g(x, y), b = d ? g(x, y + 1) : g(x + 1, y), t = (iso - a) / (b - a);
    return d ? [x - 1 + 0.5, y - 1 + t + 0.5] : [x - 1 + t + 0.5, y - 1 + 0.5]; // pixel centres at +0.5
  };
  const link = [];
  for (let y = 0; y < M - 1; y++) for (let x = 0; x < M - 1; x++) {
    const tl = g(x, y) > iso, tr = g(x + 1, y) > iso, br = g(x + 1, y + 1) > iso, bl = g(x, y + 1) > iso;
    const c = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
    if (c === 0 || c === 15) continue;
    const T = ek(x, y, 0), R = ek(x + 1, y, 1), B = ek(x, y + 1, 0), L = ek(x, y, 1);
    const centre = (g(x, y) + g(x + 1, y) + g(x + 1, y + 1) + g(x, y + 1)) / 4 > iso;
    // segments oriented so the inside (above iso) is on the left
    const table = { 1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[R, T]], 6: [[B, T]], 7: [[L, T]], 8: [[T, L]], 9: [[T, B]], 11: [[T, R]], 12: [[R, L]], 13: [[R, B]], 14: [[B, L]],
      5: centre ? [[T, R], [B, L]] : [[T, L], [B, R]], 10: centre ? [[L, T], [R, B]] : [[R, T], [L, B]] };
    for (const [a, b] of table[c]) link.push([a, b]);
  }
  const coord = (k) => { const [x, y, d] = k.split(",").map(Number); return pt(x, y, d); };
  for (const [a, b] of link) segs.set(a, b);
  const loops = [], seen = new Set();
  for (const start of segs.keys()) {
    if (seen.has(start)) continue;
    const loop = []; let k = start;
    while (k && !seen.has(k)) { seen.add(k); loop.push(coord(k)); k = segs.get(k); }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}

/* ---------- 3. simplify and smooth ---------- */
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = 0, dmax = 0;
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len > 1e-9 ? Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
    if (d > dmax) { dmax = d; idx = i; }
  }
  if (dmax <= eps) return [a, b];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}
function rdpClosed(loop, eps) {
  // split at the point farthest from the first so both halves are open polylines
  let far = 0, fd = 0;
  loop.forEach((p, i) => { const d = Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]); if (d > fd) { fd = d; far = i; } });
  const a = rdp(loop.slice(0, far + 1), eps), b = rdp([...loop.slice(far), loop[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const r1 = (v) => Math.round(v * 10) / 10;
function smoothPath(loop, corner = 50) {
  const n = loop.length, P = (i) => loop[(i + n) % n];
  const ang = (i) => {
    const a = P(i - 1), b = P(i), c = P(i + 1);
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) * 180 / Math.PI;
  };
  const isC = loop.map((_, i) => ang(i) > corner);
  const tan = (i) => { if (isC[(i + n) % n]) return [0, 0]; const a = P(i - 1), c = P(i + 1); return [(c[0] - a[0]) / 6, (c[1] - a[1]) / 6]; };
  let d = `M${r1(P(0)[0])} ${r1(P(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = P(i), p1 = P(i + 1), t0 = tan(i), t1 = tan(i + 1);
    const seg = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    if (seg < 1.2 || (!t0[0] && !t0[1] && !t1[0] && !t1[1])) d += `L${r1(p1[0])} ${r1(p1[1])}`;
    else d += `C${r1(p0[0] + t0[0])} ${r1(p0[1] + t0[1])} ${r1(p1[0] - t1[0])} ${r1(p1[1] - t1[1])} ${r1(p1[0])} ${r1(p1[1])}`;
  }
  return d + "Z";
}
function layer(f, { minArea = 6, eps = 0.3, keep = () => true, tabs = false } = {}) {
  const loops = contours(blur(f)).filter((l) => !tabs || !isTabHole(l)).map((l) => (tabs ? bridgeTabs(l) : l)).map((l) => rdpClosed(l, eps)).filter((l) => l.length > 2 && Math.abs(area(l)) >= minArea && keep(l));
  return { d: loops.map((l) => smoothPath(l)).join(""), loops };
}
const centroid = (l) => [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length];

const ground = layer(W, { tabs: true });
// the map's outline: the outer boundary of all walkable ground, its holes (the walls) filled
const outer = ground.loops.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a));
const riverL = layer(riverOpen, { minArea: 30 });
const baseL = layer(base, { minArea: 40 });
const base2L = layer(base2, { minArea: 8 });
const base3L = layer(base3, { minArea: 8 });
// The texture crops both fountains and their platform rings at its own edge. Each is fitted as a full
// circle (Kasa least squares) to its visible boundary, edge pixels of the texture excluded, so the map can
// draw them whole.
function kasa(pts) {
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sxz = 0, syz = 0, sz = 0; const n = pts.length;
  for (const [x, y] of pts) { const z = x * x + y * y; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sxz += x * z; syz += y * z; sz += z; }
  const A = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]], v = [sxz, syz, sz];
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A), q = [0, 1, 2].map((k) => det(A.map((row, i) => row.map((val, j) => (j === k ? v[i] : val)))) / D);
  const cx = q[0] / 2, cy = q[1] / 2; return { cx: r1(cx), cy: r1(cy), r: r1(Math.sqrt(q[2] + cx * cx + cy * cy)) };
}
function fitBoundary(inside, near) {
  const pts = [];
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    if (!near(x, y) || !inside(x, y)) continue;
    if (x <= 2 || y <= 2 || x >= N - 3 || y >= N - 3) continue; // the texture's own edge is not the circle's
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) pts.push([x + 0.5, y + 0.5]);
  }
  return kasa(pts);
}
const nearCorner = (cx, cy, rr) => (x, y) => Math.hypot(x - cx, y - cy) < rr;
const fountains = { red: fitBoundary(fountainRed, nearCorner(N, 0, 60)), blue: fitBoundary(fountainBlue, nearCorner(0, N, 60)) };
// the platform ring: the base silhouette's outer arc around each fountain (base or fountain pixels, boundary
// points between r + 2 and r + 16 from the fountain's centre), fitted with the fountain's centre fixed
for (const [k, f] of Object.entries(fountains)) {
  const inside = (x, y) => W[y * N + x] > 0.5;
  const ds = [];
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const d = Math.hypot(x + 0.5 - f.cx, y + 0.5 - f.cy);
    if (d < f.r + 2 || d > f.r + 16 || x <= 2 || y <= 2 || x >= N - 3 || y >= N - 3 || !inside(x, y)) continue;
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) ds.push(d);
  }
  f.ring = r1([...ds].sort((p, q) => p - q)[ds.length >> 1]); f.n = ds.length;
}
/* ---------- 4. centerlines ---------- */
const Wb = blur(W, 1), Gb = blur(F((x, y) => Math.min(W[y * N + x], 1 - river[y * N + x], 1 - base[y * N + x] * 1.2)), 1), Rb = blur(river, 1);
const Bb = blur(base, 1);
const sample = (f, x, y) => { // bilinear, pixel centres at +0.5
  x -= 0.5; y -= 0.5; const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const v = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? 0 : f[j * N + i]);
  return v(x0, y0) * (1 - fx) * (1 - fy) + v(x0 + 1, y0) * fx * (1 - fy) + v(x0, y0 + 1) * (1 - fx) * fy + v(x0 + 1, y0 + 1) * fx * fy;
};
// walk along a line from p in direction u; returns the band [t0, t1] where field > 0.5 that contains/starts nearest t=0
function band(f, p, u, tMin, tMax, step = 0.25) {
  const runs = []; let inside = false, s = 0;
  for (let t = tMin; t <= tMax; t += step) {
    const v = sample(f, p[0] + u[0] * t, p[1] + u[1] * t) > 0.5;
    if (v && !inside) { inside = true; s = t; } else if (!v && inside) { inside = false; runs.push([s, t]); }
  }
  if (inside) runs.push([s, tMax]);
  return runs;
}
function fill(pts) { // fill nulls by linear interpolation along the index
  const idx = pts.map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
  return pts.map((p, i) => {
    if (p) return p;
    const a = idx.filter((j) => j < i).pop(), b = idx.find((j) => j > i);
    if (a == null) return pts[b]; if (b == null) return pts[a];
    const k = (i - a) / (b - a); return [pts[a][0] + (pts[b][0] - pts[a][0]) * k, pts[a][1] + (pts[b][1] - pts[a][1]) * k];
  });
}
function smoothLine(pts, win = 7, passes = 3) {
  let p = pts;
  for (let k = 0; k < passes; k++) p = p.map((q, i) => {
    if (i === 0 || i === p.length - 1) return q;
    const r = Math.min(win, i, p.length - 1 - i); let sx = 0, sy = 0;
    for (let j = -r; j <= r; j++) { sx += p[i + j][0]; sy += p[i + j][1]; }
    return [sx / (2 * r + 1), sy / (2 * r + 1)];
  });
  return p;
}
function resample(pts, step = 3) { // even spacing by arc length
  const out = [pts[0]]; let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = step - carry;
    while (t <= L) { out.push([a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L]); t += step; }
    carry = L - (t - step);
  }
  const last = pts[pts.length - 1]; if (Math.hypot(last[0] - out.at(-1)[0], last[1] - out.at(-1)[1]) > step / 3) out.push(last);
  return out;
}
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const C = [N / 2, N / 2];

// Outer lanes: the lane's outer edge is the map's own edge, so the centerline is that traced edge moved
// inward by half the lane's measured width (perpendicular cuts on the straight stretches, median).
function laneWidth() {
  const ws = [];
  for (let y = 150; y <= 330; y += 2) { const r = band(Wb, [0, y], [1, 0], 0, 120).filter(([s, e]) => e - s >= 10)[0]; if (r) ws.push(r[1] - r[0]); }
  for (let x = 182; x <= 362; x += 2) { const r = band(Wb, [x, N], [0, -1], 0, 120).filter(([s, e]) => e - s >= 10)[0]; if (r) ws.push(r[1] - r[0]); }
  return median(ws);
}
const LANE_W = laneWidth();
function outerLanes() {
  const edge = bridgeTabs(contours(blur(W, 1)).reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a)));
  let e = resample(smoothLine([...edge, edge[0]], 8, 4), 1.5);
  const sgn = Math.sign(area(e)); // marching squares keeps the inside on one side; area's sign says which
  const off = e.map((p, i) => {
    const a = e[(i - 2 + e.length) % e.length], c = e[(i + 2) % e.length];
    let t = [c[0] - a[0], c[1] - a[1]]; const l = Math.hypot(...t); t = [t[0] / l, t[1] / l];
    const n = [-t[1] * sgn, t[0] * sgn]; // inward
    return [p[0] + n[0] * LANE_W / 2, p[1] + n[1] * LANE_W / 2];
  });
  // inward or outward? the offset must land on ground: flip if most points don't
  const onGround = off.filter((p) => sample(Wb, p[0], p[1]) > 0.5).length / off.length;
  const pts = onGround > 0.5 ? off : e.map((p, i) => [2 * p[0] - off[i][0], 2 * p[1] - off[i][1]]);
  // keep what lies off the bases, by side of the BL-TR diagonal; trim 4 px where the lane meets a base
  const free = pts.map((p) => sample(Bb, p[0], p[1]) < 0.3);
  const runs = []; let cur = null;
  pts.forEach((p, i) => { if (free[i]) { (cur ??= []).push(p); } else if (cur) { runs.push(cur); cur = null; } });
  if (cur) { if (free[0] && runs.length) runs[0] = [...cur, ...runs[0]]; else runs.push(cur); }
  const long = runs.filter((r) => r.length > 100).map((r) => r.slice(3, -3));
  const pick = (test) => long.find((r) => test(r[Math.floor(r.length / 2)]));
  let top = pick(([x, y]) => x + y < N), bot = pick(([x, y]) => x + y > N);
  const fromBlue = (r) => (Math.hypot(r[0][0], N - r[0][1]) < Math.hypot(r.at(-1)[0], N - r.at(-1)[1]) ? r : [...r].reverse());
  return { top: fromBlue(top), bot: fromBlue(bot) };
}
// Cuts across a straight axis from A to B; field f; pick the band nearest the axis point.
function axisLane(f, A, B, reach, maxW) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-d[1], d[0]];
  const pts = [], ws = [];
  for (let t = 0; t <= L; t += 1) {
    const p = [A[0] + d[0] * t, A[1] + d[1] * t];
    const runs = band(f, p, n, -reach, reach);
    if (!runs.length) { pts.push(null); ws.push(null); continue; }
    const r = runs.reduce((a, b) => (Math.abs((a[0] + a[1]) / 2) < Math.abs((b[0] + b[1]) / 2) ? a : b));
    const m = (r[0] + r[1]) / 2; pts.push([p[0] + n[0] * m, p[1] + n[1] * m]); ws.push(r[1] - r[0]);
  }
  const ok = pts.map((p, i) => (p && ws[i] < maxW ? p : null));
  const first = ok.findIndex(Boolean), last = ok.length - 1 - [...ok].reverse().findIndex(Boolean);
  return fill(ok.slice(first, last + 1));
}
const toLine = (pts, win = 6) => resample(smoothLine(pts.filter(Boolean), win, 4), 2).map(([x, y]) => [r1(x), r1(y)]);

const outerL = outerLanes();
const top = toLine(outerL.top, 3), bot = toLine(outerL.bot, 3);
// mid: ground without river, cut across the diagonal, stopped at the bases
const midRaw = axisLane(Gb, [70, N - 70], [N - 70, 70], 40, 40);
const mid = toLine(midRaw.filter((p) => sample(Bb, p[0], p[1]) < 0.3), 10);
// the river, cut across the anti-diagonal; where mid crosses it (no water) the gap is filled in
const riv = toLine(axisLane(Rb, [40, 40], [N - 40, N - 40], 70, 46), 16);

const out = {
  source: "2dlevelminimap_base_baron1.png (Riot Games, Summoner's Rift minimap texture, 512 px), via CommunityDragon",
  size: N,
  outline: smoothPath(outer),
  ground: ground.d, river: riverL.d, base: baseL.d, base2: base2L.d, base3: base3L.d, fountains,
  lanes: { top, mid, bot, river: riv },
};
writeFileSync(OUT, JSON.stringify(out));

/* ---------- previews ---------- */
const pl = (pts) => "M" + pts.map((p) => p.join(" ")).join("L");
const OVER = process.argv.includes("--overlay");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1024" height="1024">
<image href="../../assets/2dlevelminimap_base_baron1.png" width="512" height="512" opacity="${OVER ? 1 : 0}"/>
<g opacity="${OVER ? 0.55 : 1}">
<path d="${out.outline}" fill="#101915"/>
<path d="${out.ground}" fill="#2b3a33" fill-rule="evenodd"/>
<path d="${out.base}" fill="#33453e" fill-rule="evenodd"/><path d="${out.base2}" fill="#3a4e47" fill-rule="evenodd"/><path d="${out.base3}" fill="#445a52" fill-rule="evenodd"/>
<clipPath id="walk"><path d="${out.ground}" clip-rule="evenodd"/></clipPath><path d="${out.river}" fill="#24504c" fill-rule="evenodd" clip-path="url(#walk)"/>
<circle cx="${fountains.red.cx}" cy="${fountains.red.cy}" r="${fountains.red.r}" fill="#f08473"/><circle cx="${fountains.blue.cx}" cy="${fountains.blue.cy}" r="${fountains.blue.r}" fill="#86c3ec"/>
</g>
${["top", "mid", "bot", "river"].map((k) => `<path d="${pl(out.lanes[k])}" fill="none" stroke="#fff" stroke-width="1.5"/>`).join("")}
</svg>`;
writeFileSync(new URL("./preview/rift.svg", import.meta.url), svg);
const kb = (s) => (s.length / 1024).toFixed(1) + " KB";
console.log("ground", kb(out.ground), "river", kb(out.river), "base", kb(out.base + out.base2 + out.base3), "outline", kb(out.outline));
console.log("lane width", LANE_W.toFixed(1), "px");
console.log("lanes", Object.fromEntries(Object.entries(out.lanes).map(([k, v]) => [k, v.length])), "fountains", JSON.stringify(fountains));
