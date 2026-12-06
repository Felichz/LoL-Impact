// Captures the real app, in demo mode, for the film: one full-page screenshot per state, in both
// themes, at 1440 x 900 and device scale 2, with the page rects of everything the film points at.
//
// Needs the app served with no Riot key (the bundled demo), the frontend built:
//   cd frontend && npm run build
//   cd backend && python -m uvicorn app.main:app --port 8010
// then, in video/:  npm run capture   (BASE=http://127.0.0.1:8010/ by default)
import puppeteer from "puppeteer-core";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const BASE = process.env.BASE || "http://127.0.0.1:8010/";
const OUT = new URL("../assets/capture/", import.meta.url);
const CHROME = process.env.CHROME_PATH || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find(existsSync);
if (!CHROME) throw new Error("Chrome not found: set CHROME_PATH.");

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Page rect (document coordinates, CSS px) of the first element matching each selector. */
async function rects(page, map) {
  return page.evaluate((map) => {
    const out = {};
    for (const [k, sel] of Object.entries(map)) {
      let el;
      if (sel.startsWith("text=")) {
        const t = sel.slice(5).toLowerCase();
        el = [...document.querySelectorAll("button, a, summary")].find((b) => b.textContent.trim().toLowerCase() === t);
      } else if (sel.includes("@")) {
        const [s, i] = sel.split("@");
        el = document.querySelectorAll(s)[Number(i)];
      } else el = document.querySelector(sel);
      if (!el) { out[k] = null; continue; }
      const r = el.getBoundingClientRect();
      out[k] = { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
    }
    return out;
  }, map);
}

async function click(page, sel) {
  const r = (await rects(page, { t: sel })).t;
  if (!r) throw new Error(`nothing to click: ${sel}`);
  await page.evaluate((r) => scrollTo(0, Math.max(0, r.y - 300)), r);
  const v = (await rects(page, { t: sel })).t;
  await page.mouse.click(v.x + v.w / 2 - (await page.evaluate(() => scrollX)), v.y + v.h / 2 - (await page.evaluate(() => scrollY)));
  await page.mouse.move(-10, -10); // no hover state left on the screenshot
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--hide-scrollbars"] });
const all = {};
for (const theme of ["dark", "light"]) {
  const dir = new URL(`${theme}/`, OUT);
  mkdirSync(dir, { recursive: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument((th) => {
    try { localStorage.clear(); localStorage.setItem("lolimpact.theme", th); localStorage.setItem("lolimpact.lang", "en"); } catch {}
    // a fixed random draft, the same on every capture
    let s = 7;
    Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  }, theme);
  const states = {};
  const shot = async (name, map) => {
    await page.evaluate(() => scrollTo(0, 0));
    await wait(700);
    await page.screenshot({ path: fileURLToPath(new URL(`${name}.png`, dir)), fullPage: true });
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    states[name] = { height, rects: await rects(page, map) };
    console.log(theme, name, height);
  };

  await page.goto(BASE, { waitUntil: "networkidle0" });
  await wait(1200);
  await shot("s1-landing", { demo: "text=Open the demo", hero: ".onboard h1", sample: ".sample" });

  await click(page, "text=Open the demo");
  await page.waitForSelector(".verdict", { timeout: 20000 });
  await wait(2500);
  // the showcase game, a win decided in mid lane: bring its row into the list's view and click it
  const SHOW = "LA2_1638320841";
  await page.evaluate(() => scrollTo(0, 0));
  const idx = await page.evaluate((id) => {
    const p = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith("lolimpact.profile:")) || "null") || "null");
    return p ? p.matches.findIndex((m) => m.match_id === id) : -1;
  }, SHOW);
  if (idx < 0) throw new Error("showcase game not in the demo profile");
  await page.evaluate((i) => {
    const el = document.querySelectorAll(".rail .item")[i];
    const ol = el.closest("ol");
    ol.scrollTop = el.offsetTop - ol.clientHeight + el.offsetHeight + 8;
  }, idx);
  await wait(400);
  await shot("s2-list", { row: `.rail .item@${idx}`, list: ".rail ol", verdict: ".verdict" });
  await click(page, `.rail .item@${idx}`);
  await wait(2500);
  const profileMap = {
    list: ".split > *:first-child", intro: ".intro.card", verdict: ".verdict", chart: ".chart",
    node0: ".chart .node@0", node1: ".chart .node@1", node2: ".chart .node@2", node3: ".chart .node@3",
    node4: ".chart .node@4", node5: ".chart .node@5", readout: ".readout", lanes: ".chart + *",
    wc: ".wc", wclead: ".wc .lead", draftNav: "text=Draft", liveNav: "text=Live",
  };
  await shot("s2-profile", profileMap);

  // the minute the game turned: min 12 (third node)
  await click(page, ".chart .node@2");
  await wait(900);
  await shot("s3-minute", profileMap);

  await click(page, "text=Draft");
  await wait(1200);
  const draftMap = {
    random: "text=Random draft", teams: ".teams", blue: ".team.ally", red: ".team.enemy",
    wc: ".wc", wclead: ".wc .lead", liveNav: "text=Live", head: ".draft .head",
  };
  await shot("s4-draft", draftMap);

  await click(page, "text=Random draft");
  await page.waitForSelector(".wc", { timeout: 20000 });
  await wait(2500);
  await shot("s5-draft-full", draftMap);

  await click(page, "text=Live");
  await wait(1200);
  const liveMap = { demo: "text=Open the live demo", head: ".live .head", wc: ".wc", wclead: ".wc .lead", all: ".all" };
  await shot("s6-live", liveMap);

  await click(page, "text=Open the live demo");
  await page.waitForSelector(".all", { timeout: 20000 });
  await wait(2500);
  await shot("s7-live-game", liveMap);

  all[theme] = states;
  await page.close();
}
await browser.close();
writeFileSync(new URL("rects.js", OUT), `// generated by tools/capture.mjs
window.RECTS = ${JSON.stringify(all)};
`);
console.log("captured", Object.keys(all.dark).length, "states per theme");
