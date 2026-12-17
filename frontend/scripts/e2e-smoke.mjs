/**
 * Browser smoke test for a running PDF Master deployment.
 *
 *   node scripts/e2e-smoke.mjs [path-to-sample.pdf] [base-url]
 *
 * Verifies: homepage renders, all routes load without console errors, a real
 * PDF -> Word conversion completes through the UI, and account registration
 * opens the dashboard. Screenshots are written when E2E_SCREENSHOT_DIR is set.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE_PDF = process.argv[2] || path.resolve(__dirname, "..", "..", "backend", "tests", "fixtures", "sample.pdf");
const BASE = (process.argv[3] || process.env.E2E_BASE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const SHOTS = process.env.E2E_SCREENSHOT_DIR || "";

if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  for (const candidate of candidates) if (fs.existsSync(candidate)) return candidate;
  throw new Error("No Chromium browser found. Set CHROME_PATH.");
}

const problems = [];
const browser = await puppeteer.launch({
  executablePath: findBrowser(),
  headless: true,
  args: ["--no-sandbox", "--disable-gpu", "--window-size=1366,900"],
});

async function shot(page, name) {
  if (!SHOTS) return;
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: false });
}

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 900 });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });

  // 1. Homepage
  await page.goto(`${BASE}/`, { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForSelector("h1");
  const home = await page.evaluate(() => ({
    title: document.title,
    h1: document.querySelector("h1")?.textContent?.replace(/\s+/g, " ").trim(),
    cards: document.querySelectorAll('a[href^="/"] h3').length,
    toolLinks: [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.getAttribute("href")))].filter((href) => /^\/(pdf-to-|word-to-|powerpoint-to-|jpg-to-|merge-pdf|split-pdf|compress-pdf|rotate-pdf|protect-pdf|extract-pdf-pages)/.test(href ?? "")).length,
    canonical: document.querySelector('link[rel="canonical"]')?.href,
  }));
  console.log("home:", JSON.stringify(home));
  if (home.toolLinks !== 12) problems.push(`expected 12 unique tool links on homepage, found ${home.toolLinks}`);
  await shot(page, "01-home");

  // 2. Routes
  const routes = ["/tools", "/pdf-to-powerpoint", "/word-to-pdf", "/powerpoint-to-pdf", "/pdf-to-jpg", "/jpg-to-pdf", "/merge-pdf", "/split-pdf", "/compress-pdf", "/rotate-pdf", "/protect-pdf", "/extract-pdf-pages", "/pricing", "/about", "/contact", "/help", "/blog", "/blog/how-to-convert-pdf-to-word", "/privacy", "/terms", "/cookies", "/this-page-does-not-exist"];
  for (const route of routes) {
    await page.goto(`${BASE}${route}`, { waitUntil: "networkidle2", timeout: 60000 });
    await page.waitForSelector("main h1", { timeout: 15000 });
    const heading = await page.$eval("main h1", (el) => el.textContent.trim());
    if (!heading) problems.push(`empty h1 at ${route}`);
  }
  console.log(`routes ok: ${routes.length}`);
  await page.goto(`${BASE}/tools`, { waitUntil: "networkidle2" });
  await shot(page, "02-tools");

  // 3. Real conversion through the UI
  if (!fs.existsSync(SAMPLE_PDF)) throw new Error(`Sample PDF not found at ${SAMPLE_PDF}`);
  await page.goto(`${BASE}/pdf-to-word`, { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForSelector('input[type="file"]', { timeout: 15000 });
  const input = await page.$('input[type="file"]');
  await input.uploadFile(SAMPLE_PDF);
  await page.waitForFunction(() => document.body.textContent.includes("sample") || !!document.querySelector("#converter ul li"), { timeout: 10000 });
  await page.click('#converter button[type="submit"]');
  await page.waitForFunction(() => document.body.textContent.includes("Conversion complete"), { timeout: 120000 });
  const result = await page.evaluate(() => {
    const link = [...document.querySelectorAll("#converter a[download]")].find((a) => a.textContent.includes("Download"));
    return {
      linkText: link?.textContent?.replace(/\s+/g, " ").trim() ?? null,
      href: link?.getAttribute("href") ?? null,
      hasConvertAnother: document.body.textContent.includes("Convert Another File"),
    };
  });
  console.log("conversion result:", JSON.stringify(result));
  if (!result.href) problems.push("no download link after conversion");
  await shot(page, "03-conversion-result");
  if (result.href) {
    const download = await page.evaluate(async (href) => {
      const response = await fetch(href);
      const blob = await response.blob();
      return { status: response.status, size: blob.size, type: response.headers.get("content-type") };
    }, result.href);
    console.log("download check:", JSON.stringify(download));
    if (download.status !== 200 || download.size < 1000) problems.push("downloaded file looks invalid");
  }

  // 4. Register through the UI and open dashboard
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto(`${BASE}/register`, { waitUntil: "networkidle2" });
  await page.type("#register-name", "E2E Tester");
  await page.type("#register-email", email);
  await page.type("#register-password", "SuperSecret123!");
  await page.type("#register-confirm", "SuperSecret123!");
  await page.click('form button[type="submit"]');
  await page.waitForFunction(() => window.location.pathname === "/dashboard", { timeout: 30000 });
  await page.waitForFunction(() => document.body.textContent.includes("Welcome back"), { timeout: 20000 });
  await page.waitForFunction(
    () => !document.body.textContent.includes("Loading your conversions"),
    { timeout: 20000 },
  );

  // A conversion made while signed in appears in the account history.
  await page.goto(`${BASE}/pdf-to-word`, { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForSelector('input[type="file"]', { timeout: 15000 });
  await (await page.$('input[type="file"]')).uploadFile(SAMPLE_PDF);
  await page.waitForSelector("#converter ul li", { timeout: 10000 });
  await page.click('#converter button[type="submit"]');
  await page.waitForFunction(() => document.body.textContent.includes("Conversion complete"), { timeout: 120000 });
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle2", timeout: 60000 });
  await page.waitForFunction(() => document.body.textContent.includes("pm-e2e.pdf"), { timeout: 20000 });
  const dashboard = await page.evaluate(() => {
    const section = [...document.querySelectorAll("section")].find((el) => el.textContent.includes("Conversion history"));
    return {
      heading: document.querySelector("main h1")?.textContent?.trim(),
      emailShown: document.body.textContent.includes("@example.com"),
      historyItems: section ? section.querySelectorAll("ul > li").length : 0,
      hasDownload: Boolean(section && [...section.querySelectorAll("a")].some((a) => a.textContent.includes("Download"))),
      statsLoaded: !document.body.textContent.includes("Loading your conversions"),
    };
  });
  console.log("dashboard:", JSON.stringify(dashboard));
  if (dashboard.historyItems < 1 || !dashboard.hasDownload) problems.push("history did not show the authenticated conversion");
  await shot(page, "04-dashboard");

  // Sign out and back in
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle2" });
  await page.type("#login-email", email);
  await page.type("#login-password", "SuperSecret123!");
  await page.click('form button[type="submit"]');
  await page.waitForFunction(() => window.location.pathname === "/dashboard", { timeout: 30000 });
  await page.waitForFunction(() => document.body.textContent.includes("pm-e2e.pdf"), { timeout: 20000 });
  console.log("login ok, history persisted");
  await shot(page, "05-dashboard-after-login");
} catch (error) {
  problems.push(`fatal: ${error.message}`);
  console.error(error);
} finally {
  await browser.close().catch(() => {});
}

const relevant = problems.filter((p) => !/fonts\.(googleapis|gstatic)\.com|ERR_NAME_NOT_RESOLVED|net::ERR/.test(p) || !p.includes("fonts."));
if (relevant.length > 0) {
  console.error("PROBLEMS:\n - " + relevant.join("\n - "));
  process.exit(1);
}
console.log("E2E smoke test passed.");
