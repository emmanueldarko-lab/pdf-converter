/**
 * Generates raster brand assets (favicon.ico, apple-touch-icon.png, PWA icons and
 * the Open Graph / Twitter card image) from inline SVG using a local Chromium
 * browser (Edge or Chrome) through puppeteer-core.
 *
 * Usage: node scripts/generate-assets.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error("No Chromium browser found. Set CHROME_PATH to Chrome or Edge.");
}

const iconSvg = (size) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#2563eb"/>
  <path d="M21 12h15.5L47 22.5V50a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4Z" fill="#ffffff"/>
  <path d="M36.5 12v7.5a3 3 0 0 0 3 3H47" fill="#bfdbfe"/>
  <path d="m25 36.5 5 5 9.5-10" fill="none" stroke="#2563eb" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const ogHtml = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1200px; height: 630px; overflow: hidden; font-family: "Segoe UI", Arial, sans-serif;
    background: linear-gradient(135deg, #eff6ff 0%, #ffffff 45%, #dbeafe 100%); color: #0f172a; position: relative; }
  .blob { position: absolute; border-radius: 50%; filter: blur(70px); opacity: .65; }
  .b1 { width: 420px; height: 420px; background: #bfdbfe; top: -160px; right: -80px; }
  .b2 { width: 380px; height: 380px; background: #93c5fd; bottom: -200px; left: -100px; opacity: .45; }
  .wrap { position: relative; padding: 70px 80px; height: 100%; display: flex; flex-direction: column; }
  .brand { display: flex; align-items: center; gap: 22px; }
  .brand svg { width: 92px; height: 92px; }
  .brand .name { font-size: 46px; font-weight: 800; letter-spacing: -1px; }
  .brand .name span { color: #2563eb; }
  h1 { margin-top: 56px; font-size: 72px; line-height: 1.05; letter-spacing: -2.5px; font-weight: 800; max-width: 900px; }
  h1 em { font-style: normal; color: #2563eb; }
  p { margin-top: 26px; font-size: 28px; color: #475569; max-width: 860px; line-height: 1.35; }
  .chips { margin-top: auto; display: flex; gap: 14px; flex-wrap: wrap; }
  .chip { background: #ffffff; border: 2px solid #dbeafe; color: #1d4ed8; font-size: 22px; font-weight: 600;
    padding: 11px 22px; border-radius: 999px; }
  .footer { margin-top: 26px; display: flex; justify-content: space-between; align-items: center; font-size: 22px; color: #64748b; }
</style></head>
<body>
  <div class="blob b1"></div><div class="blob b2"></div>
  <div class="wrap">
    <div class="brand">
      ${iconSvg(92)}
      <div class="name"><span>PDF</span> Master</div>
    </div>
    <h1>Every PDF tool.<br/><em>One clean workspace.</em></h1>
    <p>Convert, merge, split, compress, rotate, protect and extract — free in your browser.</p>
    <div class="chips">
      <span class="chip">PDF to Word</span><span class="chip">PDF to PowerPoint</span><span class="chip">Merge PDF</span>
      <span class="chip">Compress PDF</span><span class="chip">+ 8 more tools</span>
    </div>
    <div class="footer"><span>pdfmaster.app</span><span>Master Your Documents.</span></div>
  </div>
</body></html>`;

function pngToIco(pngBuffers) {
  // ICO container with embedded PNG images (supported by all modern browsers and Windows Vista+).
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  const entries = [];
  let offset = 6 + count * 16;
  for (const { size, data } of pngBuffers) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...pngBuffers.map((item) => item.data)]);
}

async function renderSquare(page, size) {
  const html = `<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body>${iconSvg(size)}</body></html>`;
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: "load" });
  return page.screenshot({ type: "png", omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}

const browser = await puppeteer.launch({
  executablePath: findBrowser(),
  headless: true,
  args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"],
});

try {
  const page = await browser.newPage();

  const icon16 = await renderSquare(page, 16);
  const icon32 = await renderSquare(page, 32);
  const icon48 = await renderSquare(page, 48);
  fs.writeFileSync(path.join(PUBLIC_DIR, "favicon.ico"), pngToIco([
    { size: 16, data: icon16 },
    { size: 32, data: icon32 },
    { size: 48, data: icon48 },
  ]));
  console.log("wrote favicon.ico");

  fs.writeFileSync(path.join(PUBLIC_DIR, "apple-touch-icon.png"), await renderSquare(page, 180));
  console.log("wrote apple-touch-icon.png");

  for (const size of [192, 512]) {
    fs.writeFileSync(path.join(PUBLIC_DIR, `icon-${size}.png`), await renderSquare(page, size));
    console.log(`wrote icon-${size}.png`);
  }

  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  await page.setContent(ogHtml, { waitUntil: "load" });
  fs.writeFileSync(path.join(PUBLIC_DIR, "og-image.png"), await page.screenshot({ type: "png" }));
  console.log("wrote og-image.png");

  // Site logo (raster) used by external listings and structured data.
  const logoHtml = `<!doctype html><html><head><style>
    html,body{margin:0;background:#fff;font-family:"Segoe UI",Arial,sans-serif}
    .wrap{display:flex;align-items:center;gap:18px;padding:28px 40px;width:560px;height:140px;box-sizing:border-box}
    .name{font-size:48px;font-weight:800;letter-spacing:-1px;color:#0f172a}
    .name span{color:#2563eb}
  </style></head><body><div class="wrap">${iconSvg(84)}<div class="name"><span>PDF</span> Master</div></div></body></html>`;
  await page.setViewport({ width: 560, height: 140, deviceScaleFactor: 1 });
  await page.setContent(logoHtml, { waitUntil: "load" });
  fs.writeFileSync(path.join(PUBLIC_DIR, "logo.png"), await page.screenshot({ type: "png" }));
  console.log("wrote logo.png");
} finally {
  await browser.close();
}
