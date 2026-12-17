/**
 * Post-build SEO step: prerenders every public route with a real browser so that
 * crawlers receive fully rendered HTML with page-specific <title>, meta
 * description, canonical URL and JSON-LD structured data. Also writes
 * sitemap.xml and robots.txt.
 *
 * Usage: npm run build:seo   (or: npm run build && node scripts/prerender.mjs)
 *
 * Environment:
 *   VITE_SITE_URL / SITE_URL  canonical site origin (default https://pdfmaster.app)
 *   CHROME_PATH               path to Chrome/Edge if auto-detection fails
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

const SITE_URL = (process.env.VITE_SITE_URL || process.env.SITE_URL || "https://pdfmaster.app").replace(/\/+$/, "");

if (!fs.existsSync(path.join(DIST, "index.html"))) {
  console.error("dist/index.html not found. Run `npm run build` first.");
  process.exit(1);
}

/* ----------------------------- route discovery ---------------------------- */

function extractSlugs(file, key) {
  const source = fs.readFileSync(path.join(ROOT, "src", "data", file), "utf8");
  const regex = new RegExp(`^\\s{4}${key}: "([a-z0-9-]+)",$`, "gm");
  const slugs = [];
  let match;
  while ((match = regex.exec(source)) !== null) slugs.push(match[1]);
  return [...new Set(slugs)];
}

const toolSlugs = extractSlugs("tools.ts", "slug");
const blogSlugs = extractSlugs("blog.ts", "slug");
const toolEndpoints = [...fs.readFileSync(path.join(ROOT, "src", "data", "tools.ts"), "utf8").matchAll(/endpoint: "([^"]+)"/g)].map((m) => m[1]);

if (toolSlugs.length !== 12) {
  console.error(`Expected 12 tools, found ${toolSlugs.length}: ${toolSlugs.join(", ")}`);
  process.exit(1);
}
if (blogSlugs.length !== 10) {
  console.error(`Expected 10 blog posts, found ${blogSlugs.length}: ${blogSlugs.join(", ")}`);
  process.exit(1);
}
if (toolEndpoints.length !== 12) {
  console.error(`Expected 12 tool endpoints, found ${toolEndpoints.length}`);
  process.exit(1);
}

const routes = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/tools", priority: "0.9", changefreq: "weekly" },
  ...toolSlugs.map((slug) => ({ path: `/${slug}`, priority: "0.8", changefreq: "monthly" })),
  { path: "/pricing", priority: "0.7", changefreq: "monthly" },
  { path: "/blog", priority: "0.7", changefreq: "weekly" },
  ...blogSlugs.map((slug) => ({ path: `/blog/${slug}`, priority: "0.6", changefreq: "monthly" })),
  { path: "/about", priority: "0.5", changefreq: "yearly" },
  { path: "/contact", priority: "0.5", changefreq: "yearly" },
  { path: "/help", priority: "0.5", changefreq: "monthly" },
  { path: "/privacy", priority: "0.3", changefreq: "yearly" },
  { path: "/terms", priority: "0.3", changefreq: "yearly" },
  { path: "/cookies", priority: "0.3", changefreq: "yearly" },
];

/* ------------------------------ static server ----------------------------- */

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".map": "application/json",
};

const shell = fs.readFileSync(path.join(DIST, "index.html"));

function sendHtml(res, file) {
  res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
}

/**
 * Minimal static server that mirrors how Vercel serves the build with cleanUrls:
 * real files are served by path, clean URLs map /pdf-to-word -> dist/pdf-to-word.html,
 * and unknown routes fall back to the SPA shell.
 */
function serveStatic(req, res) {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const pathname = decodeURIComponent(url.pathname);
  const safe = path.normalize(pathname).replace(/^([/\\])+/, "");
  const candidate = path.join(DIST, safe);
  const isFileRequest = /\.[a-z0-9]{1,8}$/i.test(pathname);
  const inside = candidate.startsWith(DIST + path.sep) || candidate === DIST;

  // 1. Real files requested by their literal path (assets, icons, sitemap.xml, .html files).
  if (inside && isFileRequest && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(candidate).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": "no-store",
    });
    fs.createReadStream(candidate).pipe(res);
    return;
  }

  // 2. Clean URLs: /pdf-to-word -> dist/pdf-to-word.html (flat files written by this script).
  if (inside && !isFileRequest && pathname !== "/") {
    const cleanFile = `${candidate}.html`;
    if (fs.existsSync(cleanFile) && fs.statSync(cleanFile).isFile()) {
      sendHtml(res, cleanFile);
      return;
    }
    const nestedIndex = path.join(candidate, "index.html");
    if (fs.existsSync(nestedIndex) && fs.statSync(nestedIndex).isFile()) {
      sendHtml(res, nestedIndex);
      return;
    }
  }

  // 3. Everything else gets the fresh SPA shell so React renders the route from scratch.
  res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" });
  res.end(shell);
}

const server = http.createServer((req, res) => {
  try {
    serveStatic(req, res);
  } catch (error) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end(String(error));
  }
});

function findLocalBrowser() {
  const home = process.env.HOME || process.env.USERPROFILE || "";
  const cacheCandidates = [];
  // Puppeteer / Playwright browser caches (Chrome for Testing layout).
  for (const base of [
    path.join(home, ".cache", "puppeteer", "chrome"),
    path.join(home, ".cache", "ms-playwright"),
    path.join(home, "AppData", "Local", "ms-playwright"),
  ]) {
    try {
      if (!fs.existsSync(base)) continue;
      for (const entry of fs.readdirSync(base)) {
        for (const rel of [
          ["chrome-linux64", "chrome"],
          ["chrome-linux", "chrome"],
          ["chrome-headless-shell-linux64", "chrome-headless-shell"],
          ["chrome-win64", "chrome.exe"],
          ["chrome-win", "chrome.exe"],
          ["chrome-mac-arm64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"],
          ["chrome-mac-x64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"],
        ]) {
          cacheCandidates.push(path.join(base, entry, ...rel));
        }
      }
    } catch {
      /* ignore unreadable cache dirs */
    }
  }

  const candidates = [
    process.env.CHROME_PATH,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ...cacheCandidates,
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

const VIEWPORT = { width: 1280, height: 900, deviceScaleFactor: 1 };

/**
 * Launch a browser for prerendering:
 * 1. a browser already installed on the machine (Edge, Chrome, Puppeteer/Playwright cache, CHROME_PATH);
 * 2. @sparticuz/chromium, the Chromium build packaged for serverless build containers such as
 *    Vercel, where the system libraries full Chrome expects are not installed.
 */
async function launchBrowser() {
  const problems = [];
  const localPath = findLocalBrowser();
  if (localPath) {
    try {
      return await puppeteer.launch({
        executablePath: localPath,
        headless: true,
        args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
      });
    } catch (error) {
      problems.push(`local browser (${localPath}): ${error.message}`);
    }
  }

  try {
    const { default: chromium } = await import("@sparticuz/chromium");
    return await puppeteer.launch({
      args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
      defaultViewport: VIEWPORT,
      executablePath: await chromium.executablePath(),
      headless: "shell",
    });
  } catch (error) {
    problems.push(`@sparticuz/chromium: ${error.message}`);
  }

  throw new Error(problems.join(" | "));
}

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const ORIGIN = `http://127.0.0.1:${port}`;

const failures = [];
let ok = 0;
let skippedReason = null;
let browser = null;

try {
  browser = await launchBrowser();
} catch (error) {
  skippedReason = `No usable browser for prerendering (${error.message}). Set CHROME_PATH or install Chrome/Edge to enable HTML prerendering.`;
  console.warn(`\nWARNING: ${skippedReason}\nThe build still contains the SPA shell, sitemap.xml and robots.txt.\n`);
}

if (!browser) {
  server.closeAllConnections?.();
  server.close();
} else {
  try {
    const page = await browser.newPage();
    await page.setViewport(VIEWPORT);
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const url = request.url();
      if (url.startsWith(ORIGIN) || url.startsWith("data:") || url.startsWith("blob:")) {
        request.continue().catch(() => {});
      } else {
        // Do not depend on external resources (fonts, analytics) during prerender.
        request.abort().catch(() => {});
      }
    });
    page.on("pageerror", (error) => console.warn("  [page error]", error.message));

    for (const route of routes) {
      const url = `${ORIGIN}${route.path}`;
      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
        await page.waitForSelector("main", { timeout: 15000 });
        await page.waitForFunction(
          () => {
            const heading = document.querySelector("main h1");
            return Boolean(heading && heading.textContent && heading.textContent.trim().length > 0);
          },
          { timeout: 15000 },
        );
        // Let React effects (Seo head updates) flush.
        await new Promise((resolve) => setTimeout(resolve, 200));

        const html = await page.content();
        const info = await page.evaluate(() => ({
          title: document.title,
          description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
          canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
          h1: document.querySelector("main h1")?.textContent?.trim() ?? "",
          jsonLd: document.querySelectorAll('script[type="application/ld+json"]').length,
        }));

        const expectedCanonical = `${SITE_URL}${route.path === "/" ? "/" : route.path}`;
        if (!info.title || !info.description || info.canonical !== expectedCanonical || !info.h1) {
          throw new Error(
            `SEO validation failed: title="${info.title}" canonical="${info.canonical}" (expected "${expectedCanonical}") h1="${info.h1}"`,
          );
        }

        // Flat files match Vercel's cleanUrls layout: /pdf-to-word -> dist/pdf-to-word.html.
        const outFile =
          route.path === "/"
            ? path.join(DIST, "index.html")
            : path.join(DIST, `${route.path.replace(/^\//, "")}.html`);
        fs.mkdirSync(path.dirname(outFile), { recursive: true });
        fs.writeFileSync(outFile, html, "utf8");
        ok += 1;
        console.log(`prerendered ${route.path.padEnd(34)} h1="${info.h1.slice(0, 48)}" jsonld=${info.jsonLd}`);
      } catch (error) {
        failures.push({ route: route.path, error: error.message });
        console.error(`FAILED ${route.path}: ${error.message}`);
      }
    }
  } finally {
    await browser.close().catch(() => {});
    server.closeAllConnections?.();
    server.close();
  }
}

/* --------------------------- sitemap + robots.txt -------------------------- */

const today = new Date().toISOString().slice(0, 10);
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (route) => `  <url>
    <loc>${SITE_URL}${route.path === "/" ? "/" : route.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(DIST, "sitemap.xml"), sitemapXml, "utf8");

const robotsTxt = `# robots.txt for PDF Master
User-agent: *
Allow: /
Disallow: /api/
Disallow: /dashboard
Disallow: /login
Disallow: /register
Disallow: /forgot-password
Disallow: /reset-password
Disallow: /verify-email

Sitemap: ${SITE_URL}/sitemap.xml
`;
fs.writeFileSync(path.join(DIST, "robots.txt"), robotsTxt, "utf8");

/* --------------------------------- report --------------------------------- */

fs.writeFileSync(
  path.join(DIST, "prerender-report.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      siteUrl: SITE_URL,
      total: routes.length,
      prerendered: ok,
      skippedReason,
      failures,
    },
    null,
    2,
  ),
);

if (skippedReason) {
  console.log(`Prerendering skipped. sitemap.xml written with ${routes.length} URLs.`);
} else {
  console.log(`\nPrerender finished: ${ok}/${routes.length} routes, sitemap.xml with ${routes.length} URLs.`);
}
if (failures.length > 0) {
  console.error("Some routes failed to prerender.");
  process.exit(1);
}
