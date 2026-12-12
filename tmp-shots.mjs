import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9345;
const BASE = "http://127.0.0.1:5173";
const OUT = tmpdir();
const profile = mkdtempSync(join(tmpdir(), "shots-"));

const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-gpu",
  "--hide-scrollbars",
  "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForChrome() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return res.json();
    } catch { /* not up yet */ }
    await sleep(300);
  }
  throw new Error("chrome did not start");
}

let ws;
let nextId = 1;
const pending = new Map();

function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function connect(wsUrl) {
  ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message));
      else p.resolve(msg.result);
    }
  };
}

async function evaluate(expression) {
  const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return res.result.value;
}

async function goto(url, width, height) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width <= 760 });
  await send("Page.navigate", { url });
  await sleep(3000);
}

const MEASURE = `(() => {
  const b = document.querySelector('.back-btn');
  if (!b) return { missing: true, path: location.pathname };
  const r = b.getBoundingClientRect();
  const nav = document.querySelector('.trip-navbar-wrap');
  const nr = nav ? nav.getBoundingClientRect() : null;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const under = document.elementFromPoint(cx, cy);
  const chain = [];
  let el = under;
  for (let i = 0; el && i < 4; i += 1, el = el.parentElement) {
    chain.push((el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).join('.') : el.tagName).slice(0, 60));
  }
  const s = getComputedStyle(b);
  return {
    path: location.pathname,
    gapBelowNav: nr ? Math.round(r.top - nr.bottom) : 'no navbar',
    top: Math.round(r.top),
    left: Math.round(r.left),
    height: Math.round(r.height),
    tone: s.color,
    bg: s.backgroundColor,
    underButton: chain,
    pageBgAtButton: (() => {
      let p = b.parentElement;
      while (p && getComputedStyle(p).backgroundColor === 'rgba(0, 0, 0, 0)') p = p.parentElement;
      return p ? getComputedStyle(p).backgroundColor : 'none';
    })(),
    scrollX: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

async function shot(name, width, height) {
  const res = await send("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width, height, scale: 1 },
    captureBeyondViewport: false,
  });
  writeFileSync(join(OUT, name), Buffer.from(res.data, "base64"));
}

async function main() {
  await waitForChrome();
  const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
  await connect(tab.webSocketDebuggerUrl);
  await send("Page.enable");
  await send("Runtime.enable");

  await goto(`${BASE}/explore`, 1440, 900);
  const links = await evaluate(`(() => {
    const as = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')).filter(Boolean);
    return { dest: as.find((h) => h.startsWith('/destinations/')), place: as.find((h) => h.startsWith('/place/')) };
  })()`);
  console.log("LINKS", JSON.stringify(links));

  const pages = [
    links.dest || "/destinations/goa",
    links.place,
    "/trip-plan",
    "/trip-options",
    "/create-trip",
    "/booking-summary",
    "/login",
    "/signup",
    "/privacy-policy",
    "/terms-and-conditions",
    "/refund-policy",
  ].filter(Boolean);

  const out = {};
  for (const path of pages) {
    out[path] = {};
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      await goto(BASE + path, width, height);
      await evaluate(`(() => { const a = document.querySelector('div[role="alert"]'); if (a && /Live data/i.test(a.textContent)) a.remove(); })()`);
      await sleep(400);
      out[path][width] = await evaluate(MEASURE);
      const name = `shot${path.replace(/[^a-z0-9]+/gi, "-")}-${width}.png`;
      await shot(name, width, height);
      out[path][width].file = name;
    }
  }
  console.log("RESULTS " + JSON.stringify(out, null, 1));
}

main()
  .catch((err) => { console.error("ERR", err.message); process.exitCode = 1; })
  .finally(async () => {
    try { ws?.close(); } catch { /* ignore */ }
    chrome.kill();
    await sleep(500);
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  });
