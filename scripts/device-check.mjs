#!/usr/bin/env node
// Device check: opens the site on a range of phone, tablet and desktop sizes,
// with normal text, enlarged text and reduced motion, and reports what breaks:
// sideways scrolling, controls too small to tap, tiny text, buttons that wrap
// onto two lines, and console errors. Saves a screenshot of each screen.
//
//   npm run build && npm start        (in another terminal)
//   npm run check:devices             (BASE_URL defaults to http://localhost:3000)
//
// Exits with code 1 when it finds a blocking problem, so CI can stop a merge.

import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const OUT_DIR = process.env.OUT_DIR ?? "device-check";

const DEVICES = [
  { name: "iphone-se-1st", width: 320, height: 568, mobile: true },
  { name: "galaxy-s", width: 360, height: 780, mobile: true },
  { name: "iphone-se", width: 375, height: 667, mobile: true },
  { name: "iphone-15", width: 393, height: 852, mobile: true },
  { name: "pixel", width: 412, height: 915, mobile: true },
  { name: "iphone-pro-max", width: 430, height: 932, mobile: true },
  { name: "phone-landscape", width: 740, height: 360, mobile: true },
  { name: "ipad-mini", width: 768, height: 1024, mobile: true },
  { name: "ipad-landscape", width: 1024, height: 768, mobile: true },
  { name: "laptop", width: 1280, height: 800, mobile: false },
  { name: "desktop", width: 1920, height: 1080, mobile: false },
];

// "large-text" scales the root font size like a phone's text-size setting does
// for rem-based sizes. Text set in px will not grow, which is itself a finding.
const VARIANTS = [
  { name: "default" },
  { name: "large-text", rootFontSize: "150%" },
  { name: "reduced-motion", reducedMotion: true },
];

const MIN_TARGET = 40; // px, the smallest comfortable touch target
const MIN_TEXT = 11; // px

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error("Chrome not found. Set CHROME_PATH to a Chrome or Chromium executable.");
  return found;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Runs in the page: collects problems visible in the current viewport. */
function inspect({ MIN_TARGET, MIN_TEXT }) {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const label = (el) =>
    (el.getAttribute("aria-label") || el.textContent || el.getAttribute("name") || el.id || el.tagName)
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 40);
  const visible = (el) => {
    if (el.closest('[inert], [aria-hidden="true"]')) return false;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh;
  };
  // Is the element's overflow hidden by an ancestor that clips?
  const clipped = (el) => {
    // Horizontal sliders mark themselves: their off-screen cards are intentional.
    if (el.closest("[data-scroll-track]")) return true;
    // A clipping ancestor that fits the screen (the page itself counts: html and
    // body hide sideways overflow, which is what keeps the sliders off screen).
    for (let p = el.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (/(hidden|clip|auto|scroll)/.test(s.overflowX)) {
        if (p === document.body || p === document.documentElement) return true;
        const pr = p.getBoundingClientRect();
        if (pr.right <= vw + 1 && pr.left >= -1) return true;
      }
      if (s.position === "fixed") break;
    }
    return false;
  };

  const out = { overflow: [], smallTargets: [], tinyText: [], wrappedButtons: [] };

  if (document.documentElement.scrollWidth > vw + 1) {
    out.pageScrollsSideways = document.documentElement.scrollWidth - vw;
  }
  for (const el of document.body.querySelectorAll("*")) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !clipped(el) && getComputedStyle(el).position !== "fixed") {
      out.overflow.push(`${el.tagName.toLowerCase()} "${label(el)}" ${Math.round(r.left)}→${Math.round(r.right)} of ${vw}px`);
    }
  }
  const controls = document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"]');
  for (const el of controls) {
    if (!visible(el) || el.tabIndex < 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < MIN_TARGET || r.height < MIN_TARGET) {
      out.smallTargets.push(`"${label(el)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    if (el.matches("button, a.rounded-full, a[class*='rounded-full']") && el.textContent.trim()) {
      // Count text lines: text-node boxes whose tops differ by more than half a line.
      const lineHeight = parseFloat(getComputedStyle(el).fontSize) * 1.2;
      const tops = [];
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = tw.nextNode(); t; t = tw.nextNode()) {
        if (!/[A-Za-z0-9]/.test(t.textContent)) continue; // skip emoji and symbols
        const range = document.createRange();
        range.selectNodeContents(t);
        for (const q of range.getClientRects()) {
          if (q.width > 1 && !tops.some((top) => Math.abs(top - q.top) < lineHeight / 2)) tops.push(q.top);
        }
      }
      if (tops.length > 1) out.wrappedButtons.push(`"${label(el)}" wraps onto ${tops.length} lines`);
    }
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || seen.has(el) || !n.textContent.trim() || !visible(el)) continue;
    seen.add(el);
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px < MIN_TEXT) out.tinyText.push(`${px}px "${label(el)}"`);
  }
  return out;
}

async function checkScreen(browser, device, variant) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message ?? e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setViewport({
    width: device.width,
    height: device.height,
    isMobile: device.mobile,
    hasTouch: device.mobile,
    deviceScaleFactor: 1,
  });
  if (variant.reducedMotion) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  // Skip the intro splash: it is tested separately and would only add waiting.
  await page.evaluateOnNewDocument((size) => {
    try {
      sessionStorage.setItem("eb-preloader-seen", "1");
    } catch {}
    if (size) document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = size));
  }, variant.rootFontSize ?? null);

  await page.goto(BASE_URL, { waitUntil: "load", timeout: 60_000 });
  await sleep(1200);

  const problems = { overflow: new Set(), smallTargets: new Set(), tinyText: new Set(), wrappedButtons: new Set() };
  let sideways = 0;
  const shots = [];
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const stops = 8;
  for (let i = 0; i <= stops; i++) {
    const y = Math.round(((total - device.height) * i) / stops);
    // Scroll in small steps so scroll-driven animations play as they would for a visitor.
    await page.evaluate(async (target) => {
      const step = (target - window.scrollY) / 6;
      for (let k = 0; k < 6; k++) {
        window.scrollBy(0, step);
        await new Promise((r) => setTimeout(r, 60));
      }
    }, y);
    // Long enough for scroll-triggered reveals to finish.
    await sleep(1500);
    const found = await page.evaluate(inspect, { MIN_TARGET, MIN_TEXT });
    sideways = Math.max(sideways, found.pageScrollsSideways ?? 0);
    for (const k of Object.keys(problems)) found[k].forEach((v) => problems[k].add(v));
    if (i % 2 === 0) {
      const file = `${OUT_DIR}/${device.name}--${variant.name}--${i / 2}.jpg`;
      await page.screenshot({ path: file, type: "jpeg", quality: 60 });
      shots.push(file);
    }
  }
  await page.close();
  return {
    device: device.name,
    size: `${device.width}×${device.height}`,
    variant: variant.name,
    sideways,
    errors: [...new Set(errors)],
    overflow: [...problems.overflow],
    smallTargets: [...problems.smallTargets],
    tinyText: [...problems.tinyText],
    wrappedButtons: [...problems.wrappedButtons],
    shots,
  };
}

const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: true,
  // Several pages run at once; keep background pages animating like a front tab.
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-renderer-backgrounding",
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
  ],
});
await mkdir(OUT_DIR, { recursive: true });

const only = process.env.DEVICES?.split(",");
const queue = DEVICES.filter((d) => !only || only.includes(d.name)).flatMap((device) =>
  VARIANTS.map((variant) => ({ device, variant })),
);
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 4);
const results = [];
async function worker() {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const r = await checkScreen(browser, job.device, job.variant);
    results.push(r);
    const blockers = (r.sideways ? 1 : 0) + r.errors.length + r.overflow.length;
    console.log(
      `${blockers ? "✗" : "✓"} ${r.device.padEnd(16)} ${r.variant.padEnd(15)}` +
        ` sideways:${r.sideways} errors:${r.errors.length} overflow:${r.overflow.length}` +
        ` small-targets:${r.smallTargets.length} tiny-text:${r.tinyText.length} wrapped:${r.wrappedButtons.length}`,
    );
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
await browser.close();
const order = (r) => DEVICES.findIndex((d) => d.name === r.device) * 10 + VARIANTS.findIndex((v) => v.name === r.variant);
results.sort((a, b) => order(a) - order(b));

// Markdown summary (also used as the CI job summary).
const lines = ["# Device check", "", `Site: ${BASE_URL}`, ""];
for (const r of results) {
  const items = [
    r.sideways && `Page scrolls sideways by ${r.sideways}px`,
    ...r.errors.map((e) => `Console error: ${e}`),
    ...r.overflow.map((e) => `Overflows the screen: ${e}`),
    ...r.smallTargets.map((e) => `Too small to tap: ${e}`),
    ...r.wrappedButtons.map((e) => `Button text wraps: ${e}`),
    ...r.tinyText.map((e) => `Tiny text: ${e}`),
  ].filter(Boolean);
  if (!items.length) continue;
  lines.push(`## ${r.device} (${r.size}), ${r.variant}`, "", ...items.map((i) => `- ${i}`), "");
}
if (lines.length === 4) lines.push("No problems found on any screen.");
await writeFile(`${OUT_DIR}/report.md`, lines.join("\n"));
await writeFile(`${OUT_DIR}/report.json`, JSON.stringify(results, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) await writeFile(process.env.GITHUB_STEP_SUMMARY, lines.join("\n"), { flag: "a" });

const failed = results.filter((r) => r.sideways || r.errors.length || r.overflow.length);
console.log(`\n${results.length} screens checked, ${failed.length} with blocking problems. Report: ${OUT_DIR}/report.md`);
process.exit(failed.length ? 1 : 0);
