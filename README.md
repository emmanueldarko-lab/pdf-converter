# PDF Master

**Master Your Documents.**

PDF Master is a production-ready, full-stack online PDF conversion and document management platform. It ships twelve real document tools, an optional account system with a dashboard, freemium limits, a Stripe-ready billing flow, and a heavily optimised SEO frontend with prerendered landing pages, sitemap, structured data and ten original guides.

Everything works for real: uploads are validated, conversions run on server-side engines, progress is polled from the backend, and downloads are served through signed, time-limited links. Nothing is mocked or simulated.

---

## Table of contents

1. [Features](#features)
2. [The 12 tools](#the-12-tools)
3. [Tech stack](#tech-stack)
4. [Project structure](#project-structure)
5. [Run it locally (Windows PowerShell)](#run-it-locally-windows-powershell)
6. [Configuration](#configuration)
7. [Optional system dependencies](#optional-system-dependencies)
8. [API overview](#api-overview)
9. [Testing](#testing)
10. [SEO guide & Google Search Console](#seo-guide--google-search-console)
11. [Deployment](#deployment)
12. [Security model](#security-model)
13. [Troubleshooting](#troubleshooting)

---

## Features

- **12 working tools** — PDF ↔ Word/PowerPoint/JPG and PDF organisation: merge, split, compress, rotate, protect, extract pages.
- **Universal converter UI** — upload (drag & drop or browse, multiple files and reordering where relevant) → configure tool-specific options → convert with real server progress → download → convert another.
- **Real engines** — PyMuPDF, pypdf, pdf2docx, python-docx, python-pptx, Pillow, ReportLab, Tesseract OCR (optional), LibreOffice headless (optional, with documented fallbacks when absent).
- **Optional accounts** — JWT auth, registration, login, email verification, password reset, profile and password change. All tools work anonymously too.
- **Dashboard** — usage statistics, conversions by tool, conversion history with pagination, signed downloads, delete conversion and files, account settings.
- **Freemium limits** — 25 MB uploads, 20 conversions/day, 500 PDF pages on Free; 100 MB and 500/day on Pro; per-IP rate limiting and daily quotas enforced server-side.
- **Stripe-ready billing** — plans endpoint, checkout session endpoint and webhook handler. Until Stripe keys are configured, checkout returns a clear `503` error instead of a fake payment page.
- **Security** — extension + MIME + magic-byte/signature validation, encrypted PDF rejection, random UUID storage keys, HMAC-signed download tokens, owner-restricted jobs, security headers, CORS allow-list, automatic cleanup of expired files.
- **Freemium + production deployment** — SQLite & local storage for zero-config local development; PostgreSQL, Redis, Celery and S3-compatible storage for production; Docker Compose, Render/Railway backend, Vercel frontend.
- **SEO** — unique titles/H1s/meta descriptions for all 12 tools, 10 original guides, per-page canonical, Open Graph and Twitter tags, JSON-LD (WebApplication, SoftwareApplication, FAQPage, BreadcrumbList, Article, Blog), `sitemap.xml`, `robots.txt`, prerendered HTML for all 32 public routes, and Search Console instructions below.
- **Brand** — logo, favicon (SVG + ICO), Apple touch icon, PWA icons and a 1200×630 Open Graph image, in a professional blue / white / light-blue / charcoal palette.
- **Tests** — pytest suite covering every tool, invalid files, security, auth, downloads and cleanup, plus a browser E2E smoke test.

---

## The 12 tools

| Tool | Route | Output |
| --- | --- | --- |
| PDF to Word | `/pdf-to-word` | DOCX via pdf2docx (fallback: text-preserving DOCX), OCR mode for scans |
| PDF to PowerPoint | `/pdf-to-powerpoint` | PPTX, image-based or editable slides |
| Word to PDF | `/word-to-pdf` | PDF via LibreOffice or built-in renderer |
| PowerPoint to PDF | `/powerpoint-to-pdf` | PDF via LibreOffice or built-in renderer |
| PDF to JPG | `/pdf-to-jpg` | JPG per page + ZIP archive |
| JPG to PDF | `/jpg-to-pdf` | PDF from JPG/PNG/WebP images |
| Merge PDF | `/merge-pdf` | One merged PDF |
| Split PDF | `/split-pdf` | Separate PDFs + ZIP archive |
| Compress PDF | `/compress-pdf` | Smaller PDF, or original unchanged with honest 0 % result |
| Rotate PDF | `/rotate-pdf` | Rotated PDF (90/180/270°, all or selected pages) |
| Protect PDF | `/protect-pdf` | Password-encrypted PDF (AES-256 via PyMuPDF) |
| Extract PDF Pages | `/extract-pdf-pages` | New PDF with selected pages |

---

## Tech stack

**Frontend** (`frontend/`): React 19, Vite 8, TypeScript, Tailwind CSS v4, React Router, lucide-react. Zero runtime dependencies beyond those — no chart library, no state library. Fonts: Inter via Google Fonts with system fallbacks.

**Backend** (`backend/`): Python 3.11, FastAPI, Pydantic v2 / pydantic-settings, SQLAlchemy 2, Alembic, PyJWT, bcrypt, PyMuPDF, pypdf, pdf2docx, python-docx, python-pptx, Pillow, ReportLab, pytesseract, Celery + Redis (optional), boto3 (S3, optional), pytest + httpx.

**Infrastructure**: PostgreSQL 16, Redis 7, S3-compatible object storage, Docker / Docker Compose, Render or Railway (API + worker), Vercel (frontend).

---

## Project structure

```
pdf-master/
├── backend/
│   ├── app/
│   │   ├── api/v1/          # health, auth, convert, tools, jobs, billing routers
│   │   ├── converters/      # 12 real conversion engines + registry
│   │   ├── core/            # config, database, security
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # Pydantic request/response models
│   │   ├── services/        # job pipeline, cleanup, usage, email, billing, serializers
│   │   ├── storage/         # local filesystem and S3 backends
│   │   ├── utils/           # validation, file helpers, time utils
│   │   ├── workers/         # thread executor + Celery app/tasks
│   │   └── main.py          # FastAPI app, middleware, lifespan, static frontend serving
│   ├── alembic/             # migrations (initial schema included)
│   ├── tests/               # pytest suite
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── railway.json         # Railway Docker build + start command
│   ├── pytest.ini
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # layout, converter, common UI (Seo, Breadcrumbs, …)
│   │   ├── contexts/        # AuthContext
│   │   ├── data/            # tools.ts (12 tools + SEO copy), blog.ts (10 articles)
│   │   ├── pages/           # Home, Tools, Tool, Pricing, Blog, Auth, Dashboard, legal…
│   │   ├── services/        # API client, file hand-off
│   │   └── utils/
│   ├── public/              # favicon.svg/ico, icons, og-image.png, logo.png, robots.txt
│   ├── scripts/
│   │   ├── generate-assets.mjs   # renders brand PNG/ICO assets with a local browser
│   │   ├── prerender.mjs         # prerenders public routes, writes sitemap.xml + robots.txt
│   │   └── e2e-smoke.mjs         # browser E2E smoke test against a running server
│   ├── vercel.json
│   └── .env.example
├── docker-compose.yml       # postgres + redis + api + celery worker
├── render.yaml              # Render Blueprint: quick single-service API deploy
├── render.production.yaml   # Render Blueprint: API + worker + PostgreSQL + Redis + S3
├── .env.example             # variables for docker-compose
└── README.md
```

---

## Run it locally (Windows PowerShell)

Prerequisites: **Python 3.11** (use `py -3.11`; newer experimental versions may lack wheels), **Node.js 20+**, npm. Optional: [uv](https://docs.astral.sh/uv/) for fast installs, LibreOffice, Tesseract.

### 1. Backend (FastAPI on port 8000)

```powershell
cd "D:\Deepseek AI\pdf-master\backend"

# Create the virtual environment (choose one)
py -3.11 -m venv .venv
# or, if you have uv:
# uv venv --python 3.11 .venv

# Activate it
.\.venv\Scripts\Activate.ps1

# Install dependencies (choose one)
python -m pip install --upgrade pip
pip install -r requirements.txt
# or with uv (works even when pip is missing):
# uv pip install --python .\.venv\Scripts\python.exe -r requirements.txt

# Create your local configuration (defaults are fine for development)
Copy-Item .env.example .env

# Run the API with auto-reload (python -m avoids picking up a different global uvicorn)
python -m uvicorn app.main:app --reload --port 8000
```

- API root: http://localhost:8000/api/v1
- Health check: http://localhost:8000/api/v1/health
- Swagger docs: http://localhost:8000/api/docs
- ReDoc: http://localhost:8000/api/redoc

On first start the app creates `backend/pdfmaster.db` (SQLite) and `backend/storage/`, and seeds the Free and Pro plans. No configuration is required for local use.

> **This workspace is already set up.** The venv at `backend\.venv`, the database and the built frontend (`frontend\dist`) exist, so from `backend` you can simply run `python -m uvicorn app.main:app --reload --port 8000` (after activating the venv) and open http://localhost:8000 — the backend serves the built frontend directly.

### 2. Frontend (Vite dev server on port 5173)

In a second PowerShell window:

```powershell
cd "D:\Deepseek AI\pdf-master\frontend"
npm install
Copy-Item .env.example .env.local   # optional; defaults already work
npm run dev
```

Open http://localhost:5173. The Vite dev server proxies `/api` to `http://localhost:8000`, so there are no CORS issues and no API URL needs to be configured.

### 3. Or run everything from one URL

The backend serves `frontend/dist` when it exists (including the prerendered route HTML):

```powershell
cd "D:\Deepseek AI\pdf-master\frontend"
npm run build:seo      # type-check, build, prerender all routes, write sitemap.xml + robots.txt

cd "..\backend"
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --port 8000
```

Open http://localhost:8000.

### Frontend scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with `/api` proxy |
| `npm run typecheck` | TypeScript project check |
| `npm run build` | Type-check and produce `dist/` |
| `npm run build:seo` | `build` + prerender public routes + `sitemap.xml` + `robots.txt` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Vitest unit tests |
| `node scripts/generate-assets.mjs` | Regenerate favicon/ICO/icons/OG image/logo PNGs |
| `node scripts/e2e-smoke.mjs <sample.pdf> <base-url>` | Browser smoke test against a running instance |

---

## Configuration

Backend settings are read from environment variables or `backend/.env`. Everything has a sensible default; the important ones:

| Variable | Default | Notes |
| --- | --- | --- |
| `ENVIRONMENT` | `development` | Set `production` in production (enables stricter behaviour where applicable) |
| `DEBUG` | `true` | Must be `false` in production. When true, password reset / verification links are returned as `dev_token` and logged if SMTP is not configured |
| `SECRET_KEY` | dev placeholder | **Required in production.** Long random string; used to sign JWTs and download tokens |
| `FRONTEND_URL` | `http://localhost:5173` | Used to build links in emails |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed origins (needed only when the frontend is on another origin) |
| `DATABASE_URL` | SQLite `backend/pdfmaster.db` | e.g. `postgresql+psycopg://user:pass@host:5432/pdfmaster` |
| `AUTO_CREATE_TABLES` | `true` | `create_all` on startup. With Alembic in production you may keep it or disable after migrating |
| `STORAGE_BACKEND` | `local` | `local` or `s3` |
| `STORAGE_DIR` | `backend/storage` | Local storage path |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | — | S3-compatible storage (AWS, R2, B2, MinIO) |
| `MAX_UPLOAD_SIZE_MB` / `PREMIUM_MAX_UPLOAD_SIZE_MB` | `25` / `100` | Per-file limits by plan |
| `MAX_FILES_PER_REQUEST` | `20` | For merge / JPG to PDF |
| `MAX_PDF_PAGES` | `500` | Page limit for PDF inputs |
| `FILE_TTL_MINUTES` | `60` | Auto-delete uploaded + converted files after this many minutes |
| `HISTORY_RETENTION_DAYS` | `30` | Cleanup horizon for old job history rows |
| `CONVERSION_TIMEOUT_SECONDS` | `300` | Per-job timeout in the worker |
| `RATE_LIMIT_PER_MINUTE` | `30` | Upload / API requests per IP per minute |
| `AUTH_RATE_LIMIT_PER_MINUTE` | `15` | Auth requests per IP per minute |
| `DAILY_FREE_CONVERSIONS` / `DAILY_PREMIUM_CONVERSIONS` | `20` / `500` | Daily quota by plan (Free = anonymous or Free account) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `10080` (7 days) | JWT lifetime |
| `DOWNLOAD_TOKEN_EXPIRE_MINUTES` | `120` | Signed download link lifetime |
| `WORKER_MODE` | `thread` | `thread` (in-process ThreadPoolExecutor) or `celery` |
| `WORKER_CONCURRENCY` | `2` | Thread pool size |
| `REDIS_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND` | — | Required for `WORKER_MODE=celery` |
| `LIBREOFFICE_PATH` / `TESSERACT_PATH` | auto-detect | Override binary location |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_USE_TLS` | — | Email delivery. If unset, emails are logged instead of sent |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO_MONTHLY` | — | Billing. If unset, checkout returns `503 Billing is not configured…` |

Frontend settings (`frontend/.env.local`):

| Variable | Default | Notes |
| --- | --- | --- |
| `VITE_API_URL` | empty | Empty = same-origin `/api/v1` (dev proxy, Vercel rewrite or backend-served build). Set only if the API is on another origin |
| `VITE_SITE_URL` | `https://pdfmaster.app` | Public site origin used for canonical URLs, OG tags, JSON-LD and sitemap |

---

## Optional system dependencies

PDF Master detects these tools at startup (see `features` in `GET /api/v1/health`) and degrades honestly when they are missing:

| Tool | Used for | When missing |
| --- | --- | --- |
| **LibreOffice** (headless) | Word → PDF, PowerPoint → PDF with high fidelity | A built-in ReportLab renderer preserves text, tables and images and reports `engine: "fallback-renderer"` with a note |
| **Tesseract OCR** (+ language packs) | OCR mode in PDF to Word | Choosing OCR mode fails with `ocr_unavailable` and a clear message; standard conversion still works |

Windows install hints (optional, via winget):

```powershell
winget install TheDocumentFoundation.LibreOffice
winget install UB-Mannheim.TesseractOCR
```

Restart the backend afterwards. On Linux/Debian: `sudo apt install libreoffice-writer libreoffice-impress tesseract-ocr tesseract-ocr-eng` (the bundled Dockerfile already does this).

`pdf2docx` is the primary PDF → Word engine. If it is not installed, PDF Master falls back to a text-preserving DOCX writer rather than failing.

---

## API overview

Base URL: `/api/v1`. Interactive docs: `/api/docs` (Swagger) and `/api/redoc`. Errors are always JSON: `{ "detail": "Human-readable message" }` with appropriate status codes (`400` validation, `401` auth, `403` bad download token, `404` not found, `409` conflict, `410` expired file, `413` too large, `422` schema, `429` rate/usage limit, `503` unconfigured billing).

### System & plans

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Status, DB/storage checks, feature detection, limits |
| `GET` | `/plans` | Available plans (Free, Pro) |

### Conversions & tools

All 12 tool endpoints accept `multipart/form-data` with one or more `files` parts and an `options` JSON string part. They validate the uploads, create a job and return `202 Accepted` with the job object.

| Method | Path | Options (all optional) |
| --- | --- | --- |
| `POST` | `/convert/pdf-to-word` | `mode`: `text` \| `ocr`; `pages`: e.g. `1-3,5`; `ocr_language`: `eng`, `deu`, … |
| `POST` | `/convert/pdf-to-powerpoint` | `mode`: `image` \| `editable`; `slide_size`: `auto` \| `16:9` \| `4:3` \| `a4`; `pages`; `dpi`: `150`/`200`/`300` |
| `POST` | `/convert/word-to-pdf` | — (`.docx` only) |
| `POST` | `/convert/powerpoint-to-pdf` | — (`.pptx` only) |
| `POST` | `/convert/pdf-to-jpg` | `pages`; `dpi`: `72`/`150`/`300`; `quality`: `60`–`95` |
| `POST` | `/convert/jpg-to-pdf` | `page_size`: `a4` \| `letter` \| `fit`; `orientation`: `auto` \| `portrait` \| `landscape`; `margin`: 0–50 (mm) |
| `POST` | `/tools/merge-pdf` | file order = upload order (2–20 PDFs) |
| `POST` | `/tools/split-pdf` | `mode`: `ranges` \| `all`; `ranges`: e.g. `1-3,4-8,9` |
| `POST` | `/tools/compress-pdf` | `level`: `low` \| `medium` \| `high` |
| `POST` | `/tools/rotate-pdf` | `angle`: `90` \| `180` \| `270`; `pages` |
| `POST` | `/tools/protect-pdf` | `password` (min 6 chars; optional `owner_password`) |
| `POST` | `/tools/extract-pages` | `pages` (required), e.g. `2,5-7` |

### Jobs, downloads & statistics

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/jobs/{job_id}` | Poll a job. Anonymous jobs are accessible by their unguessable UUID; jobs created while signed in require the owner's bearer token |
| `GET` | `/jobs?page=1&page_size=10` | Signed-in user's history (auth required) |
| `DELETE` | `/jobs/{job_id}` | Delete conversion and its files (owner only) |
| `GET` | `/download/{file_id}?token=…` | Signed, time-limited download of a generated file |
| `DELETE` | `/files/{file_id}?token=…` | Delete a generated file early using its signed token |
| `GET` | `/stats` | Dashboard statistics (auth required) |

Job response fields: `id`, `tool`, `status` (`queued` | `processing` | `completed` | `failed`), `progress` (0–100), `message`, `error`, `input_filename`, `input_size`, `input_count`, `output_size`, `engine`, `note`, `created_at`, `completed_at`, `expires_at`, `outputs[]` (`id`, `filename`, `size`, `content_type`, `label`, `download_url`, `expires_at`), `download_url`.

### Authentication

| Method | Path | Body |
| --- | --- | --- |
| `POST` | `/auth/register` | `{ email, password (min 8), full_name? }` → `{ access_token, token_type, expires_in, user }` |
| `POST` | `/auth/login` | `{ email, password }` → token response |
| `GET` | `/auth/me` | — (auth) |
| `PATCH` | `/auth/me` | `{ full_name }` (auth) |
| `POST` | `/auth/change-password` | `{ current_password, new_password }` (auth) |
| `POST` | `/auth/forgot-password` | `{ email }` → `{ message, dev_token? }` (`dev_token` only when `DEBUG=true` and not production) |
| `POST` | `/auth/reset-password` | `{ token, new_password }` |
| `POST` | `/auth/verify-email` | `{ token }` |
| `POST` | `/auth/resend-verification` | — (auth) → `{ message, dev_token? }` |

Send the JWT as `Authorization: Bearer <access_token>`. When you convert while signed in, the job is attached to your account and appears in the dashboard; polling it requires the same token (the web app does this automatically).

### Billing (Stripe-ready)

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/billing/checkout` | `{ plan_code: "pro" }` (auth). Returns `{ checkout_url }` when Stripe is configured, otherwise `503` with a clear message |
| `POST` | `/billing/webhook` | Stripe webhook endpoint (signature verified with `STRIPE_WEBHOOK_SECRET`); activates/updates the plan on `checkout.session.completed` and related events |

### Example: convert a PDF and download the result (PowerShell)

```powershell
$pdf = "C:\path\to\document.pdf"
$job = Invoke-RestMethod -Method Post -Uri "http://localhost:8000/api/v1/convert/pdf-to-word" `
  -Form @{ files = Get-Item $pdf; options = '{"mode":"text"}' }

do {
  Start-Sleep -Milliseconds 700
  $job = Invoke-RestMethod -Uri "http://localhost:8000/api/v1/jobs/$($job.id)"
} while ($job.status -in @("queued", "processing"))

if ($job.status -eq "completed") {
  $job | ConvertTo-Json -Depth 5
  Invoke-WebRequest -Uri "http://localhost:8000$($job.outputs[0].download_url)" -OutFile "document.docx"
}
```

---

## Testing

### Backend (pytest)

```powershell
cd "D:\Deepseek AI\pdf-master\backend"
.\.venv\Scripts\Activate.ps1
pytest -q
```

The suite (44 tests) uses an isolated temporary SQLite database and storage directory and runs all 12 tools for real, plus:

- `tests/test_health.py` — health, plans, OpenAPI schema
- `tests/test_conversions.py` — each conversion tool, options, output validation
- `tests/test_tools.py` — merge/split/compress/rotate/protect/extract behaviour
- `tests/test_auth.py` — registration, login, verification, reset, history ownership
- `tests/test_security.py` — invalid/corrupt/renamed files, limits, signed downloads, access control
- `tests/test_cleanup.py` — expiry cleanup and history retention

### Frontend (Vitest)

```powershell
cd "D:\Deepseek AI\pdf-master\frontend"
npm test
```

### Browser E2E smoke test

Start the backend (with `frontend/dist` built), then:

```powershell
cd "D:\Deepseek AI\pdf-master\frontend"
node scripts/e2e-smoke.mjs "C:\path\to\sample.pdf" "http://127.0.0.1:8000"
```

It checks the homepage and all 22 routes, performs a real PDF → Word conversion through the UI, downloads the DOCX, registers an account, verifies the authenticated conversion appears in the dashboard history, signs out and back in. Screenshots can be saved by setting `E2E_SCREENSHOT_DIR`. It uses your installed Edge/Chrome automatically (override with `CHROME_PATH`).

---

## SEO guide & Google Search Console

### What is implemented

- **Per-tool landing pages**: each of the 12 tools has a unique H1, SEO title, meta description, intro copy, explanatory sections, five FAQs, related tools and related guides (see `frontend/src/data/tools.ts`).
- **Metadata** (`src/components/common/Seo.tsx`): per-route `<title>`, meta description, `robots`, canonical URL, Open Graph (`og:title`, `og:description`, `og:image`, `og:url`, `og:type`, `og:site_name`), Twitter card tags and JSON-LD.
- **Structured data**: `WebApplication` + `FAQPage` on the homepage, `FAQPage` + `BreadcrumbList` + `SoftwareApplication` on tool pages, `FAQPage` + `BreadcrumbList` on pricing, `Blog` + `BreadcrumbList` on the blog, `Article` + `BreadcrumbList` on articles, `CollectionPage`/`ItemList` on the tools index. JSON-LD script tags are managed with a `data-seo-jsonld` marker so they update cleanly on client-side navigation.
- **Prerendered HTML**: `npm run build:seo` opens every public route in a real browser after building, waits for React and the `Seo` effects, validates that `title`, `description`, `canonical` and `h1` are present, and writes the fully rendered HTML to flat files (`dist/<route>.html`, e.g. `dist/pdf-to-word.html`). This matches Vercel's `cleanUrls` layout so `/pdf-to-word` is served as static HTML without redirects. Crawlers and social scrapers receive complete head tags and body content without executing JavaScript.
- **`sitemap.xml`**: 32 URLs (home, tools index, 12 tools, pricing, blog, 10 articles, about, contact, help, privacy, terms, cookies) with `lastmod`, `changefreq` and priority. Written into `dist/` by the prerender script.
- **`robots.txt`**: allows public pages, disallows `/api/`, `/dashboard` and auth routes, and points to the sitemap.
- **Canonical domain**: `VITE_SITE_URL` (default `https://pdfmaster.app`) drives canonical URLs, OG URLs, JSON-LD and sitemap. Set it to your real domain for production builds.
- **10 original guides** in `frontend/src/data/blog.ts` targeting practical long-tail queries, each linking to its tool and to related guides.
- **Performance**: single CSS file, font `display=swap`, no render-blocking third-party scripts and `noindex` on private/auth pages.

### If you change content

1. Edit `frontend/src/data/tools.ts` or `frontend/src/data/blog.ts`.
2. Rebuild with `npm run build:seo` so new routes are prerendered and the sitemap is regenerated.

### Google Search Console — step by step

1. **Deploy the site** to your final domain (e.g. `https://pdfmaster.app`) and make sure `VITE_SITE_URL` matched that domain during `npm run build:seo`. Verify `https://yourdomain.com/sitemap.xml` and `https://yourdomain.com/robots.txt` load in a browser.
2. **Add your property**: go to [Google Search Console](https://search.google.com/search-console) → *Add property*. Prefer a **Domain** property (covers all subdomains and protocols) if you can edit DNS; otherwise use a **URL prefix** property (`https://yourdomain.com`).
3. **Verify ownership** (choose one):
   - *Domain name (DNS)*: add the TXT record Google gives you at your DNS provider (Vercel: Project → Settings → Domains → DNS records; Cloudflare: DNS → Records).
   - *URL prefix → HTML tag*: copy the `<meta name="google-site-verification" ...>` tag into `frontend/index.html` `<head>`, rebuild and redeploy. The prerender script preserves it because it reads the built `index.html`.
   - *URL prefix → HTML file*: place the downloaded file in `frontend/public/` and redeploy.
   - Vercel users can alternatively verify through the Vercel dashboard integration.
4. **Submit the sitemap**: in Search Console open *Indexing → Sitemaps*, enter `sitemap.xml` (full URL `https://yourdomain.com/sitemap.xml`) and submit. It should report 32 discovered URLs.
5. **Request indexing for key pages**: use *URL Inspection* → paste `https://yourdomain.com/pdf-to-word` (and the other tool pages) → *Test live URL* → *Request indexing*. Do this for your most valuable tool pages first.
6. **Check indexing**: *Pages* report should list your public pages as indexed. Private pages (`/dashboard`, `/login`, etc.) are `noindex` and blocked by `robots.txt` and should not appear.
7. **Validate structured data**: run key URLs through [Rich Results Test](https://search.google.com/test/rich-results) or the Schema Markup Validator; FAQ and Breadcrumb rich results should be detected.
8. **Monitor**: review *Performance* (queries, CTR, impressions per tool page), *Core Web Vitals*, and *Page indexing* regularly. If you move domains or change URLs, add 301 redirects and update `VITE_SITE_URL`.
9. **Bing/others**: import your site from Google Search Console in Bing Webmaster Tools and submit the same sitemap.

For the Vercel frontend, keep `vercel.json`'s `/api` rewrite pointed at your backend host so the site stays same-origin.

> **Prerender note:** prerendering needs a Chromium browser. Locally the script auto-detects Edge, Chrome, `CHROME_PATH` or a Puppeteer/Playwright cache. On build containers without a system browser (such as Vercel) it falls back to `@sparticuz/chromium`, which is already listed in `frontend/package.json` devDependencies, so prerendering works there automatically. If no browser can be launched at all, the script prints a warning and the build still succeeds with the SPA shell, `sitemap.xml` and `robots.txt` (Vercel then falls back to serving `/` for every route).

---

## Deployment

### Option A — Docker Compose (PostgreSQL + Redis + API + Celery worker)

```powershell
cd "D:\Deepseek AI\pdf-master"
Copy-Item .env.example .env
# edit .env: set SECRET_KEY and a strong POSTGRES_PASSWORD
docker compose up --build -d
```

This starts:
- `db` — PostgreSQL 16 (data in the `pgdata` volume)
- `redis` — Redis 7 (broker/result backend for Celery)
- `api` — FastAPI on port 8000; runs `alembic upgrade head` before starting Uvicorn with 2 workers
- `worker` — Celery worker (`WORKER_MODE=celery`) sharing the storage volume

The image installs LibreOffice, Tesseract OCR and fonts for full-fidelity conversions. Check `curl http://localhost:8000/api/v1/health`.

Deploy the frontend separately (Vercel) or extend the API image to include `frontend/dist`.

### Option B — GitHub → Vercel (frontend) + Render (backend API)

Vercel hosts the static React frontend. The conversion backend is a long-running FastAPI service (background jobs, LibreOffice/Tesseract, file storage), so it runs on Render/Railway and Vercel proxies `/api/*` to it. With the `/api` rewrite your site stays same-origin — no CORS setup is required, and Vercel's 4.5 MB serverless body limit does not apply to external rewrites, so 25 MB uploads pass through.

Repository used by this project: **`https://github.com/emmanueldarko-lab/pdf-converter`** (branch `main`). The repository root is this project's root (`frontend/`, `backend/`, `render.yaml`, …).

#### 1. Deploy the backend on Render

1. Sign in at [dashboard.render.com](https://dashboard.render.com) → **New → Blueprint** → connect GitHub and select the repository.
2. Render reads `render.yaml` and proposes one Docker web service named **`pdf-master-api`**, built from `backend/Dockerfile` (installs LibreOffice + Tesseract OCR, runs `alembic upgrade head` on start, binds to `$PORT`).
3. Click **Apply / Deploy**. The first build takes a few minutes. When it is live, note its URL — usually `https://pdf-master-api.onrender.com`. If that name is already taken, Render appends a suffix; copy the real URL from the dashboard.
4. Check `https://<your-api>.onrender.com/api/v1/health` — it should return `{"status":"ok", ...}`.
5. **Free plan notes:** `render.yaml` uses `plan: free`, one service, `WORKER_MODE=thread` (in-process background jobs), SQLite and local storage — no database, Redis or S3 account is needed. Free instances sleep after ~15 minutes of inactivity (the next request can take 30–60 s to wake) and their SQLite data (accounts + history) resets when the instance restarts or redeploys; conversions themselves always work. For persistent accounts, attach a Render PostgreSQL database and point `DATABASE_URL` at it (the app switches `postgres://`/`postgresql://` URLs to psycopg 3 automatically), or upgrade to Starter. For the full production stack (PostgreSQL + Redis + Celery worker + S3), follow the same steps with `render.production.yaml`.
6. Optional: later set `FRONTEND_URL` and `CORS_ORIGINS` in the Render service's Environment tab to your Vercel URL (only needed for email links or if you call the API directly).

#### 2. Point the frontend at your backend

Edit `frontend/vercel.json` so the first rewrite points at your real Render URL:

```json
{ "source": "/api/:path*", "destination": "https://<your-api>.onrender.com/api/:path*" }
```

Commit and push (Vercel redeploys automatically once it is connected).

#### 3. Deploy the frontend on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → select `emmanueldarko-lab/pdf-converter` (authorise Vercel for the repo if prompted).
2. On the configuration screen:
   - **Root Directory**: click *Edit* and choose `frontend` (important — the repo root also contains the Python backend).
   - **Framework Preset**: Vite (auto-detected).
   - **Build Command**: `npm run build:seo` (also declared in `frontend/vercel.json`).
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
   - **Environment Variable**: `VITE_SITE_URL` = `https://<your-project>.vercel.app` (or your custom domain). Leave `VITE_API_URL` unset — the `/api` rewrite handles API calls same-origin.
3. Click **Deploy**. Vercel installs dependencies (including `@sparticuz/chromium`, so the prerender step runs inside Vercel's Linux build container), builds the app, prerenders all 32 public routes into flat `dist/<route>.html` files, and writes `sitemap.xml` + `robots.txt`.
4. Open the deployment URL and verify:
   - `https://<your-project>.vercel.app/api/v1/health` returns the JSON health payload (the `/api` rewrite reaches Render).
   - `curl -s https://<your-project>.vercel.app/pdf-to-word | grep -o "<h1[^>]*>[^<]*"` prints the prerendered heading (static HTML, no JavaScript needed).
   - Uploading a PDF on `/pdf-to-word` completes a real conversion and downloads the DOCX.

#### 4. After the first deploy

- If you add a custom domain in **Vercel → Project → Settings → Domains**, update `VITE_SITE_URL` to that domain and redeploy (**Deployments → ⋯ → Redeploy**).
- If the Render service URL changes, update the destination in `frontend/vercel.json` and push.
- Vercel preview deployments reuse the same `/api` rewrite, so previews talk to the same backend.

**How the Vercel config works**

- `cleanUrls: true` + flat prerendered files: `/pdf-to-word` is served directly from `dist/pdf-to-word.html` — complete HTML with title, meta description, canonical, JSON-LD and content for crawlers and social scrapers.
- The catch-all rewrite `"/((?!api/|assets/|.*\\.[A-Za-z0-9]+$).*)"` → `"/"` serves the SPA shell for any non-prerendered route (for example `/dashboard` or unknown URLs) without swallowing API calls or missing static files. Do not change its destination to `/index.html`: with `cleanUrls: true` Vercel redirects `/index.html` to `/`, which makes such a rewrite return 404.
- `headers` adds immutable caching for hashed `/assets/*` files and basic security headers everywhere.
- `frontend/package.json` pins Node `24.x` via `engines` (required by `@sparticuz/chromium`).

**Alternative: call the API directly instead of proxying.** Set `VITE_API_URL=https://<your-api>.onrender.com` in Vercel and add your Vercel domain(s) to `CORS_ORIGINS` on Render (and `FRONTEND_URL` for email links). The app then calls the backend origin directly and the `/api` rewrite is unused.

**Backend on Railway instead of Render**

- Create a service from the repository with root directory `backend`; `backend/railway.json` selects the Dockerfile builder, runs `alembic upgrade head` before Uvicorn on `$PORT` and configures the health check.
- Add the PostgreSQL and Redis plugins, a second service with start command `celery -A app.workers.celery_app.celery_app worker --loglevel=info --concurrency=2`, and set `ENVIRONMENT=production`, `DEBUG=false`, `SECRET_KEY=<long random>`, `DATABASE_URL`, `REDIS_URL`, `WORKER_MODE=celery`, `CORS_ORIGINS`, plus S3 variables (`STORAGE_BACKEND=s3`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`). For a quick single-service trial on Railway, use `WORKER_MODE=thread` and `STORAGE_BACKEND=local` with a volume mounted at `/app/storage` and `/app/data`.
- Put the Railway public URL into `frontend/vercel.json` → rewrites[0].destination.

**Single-origin alternative:** deploy the backend container with `frontend/dist` present next to `backend/` (a custom Dockerfile that copies the built frontend) and build with `VITE_API_URL=` — the backend then serves the prerendered frontend itself, and you do not need Vercel at all.

### Stripe setup (optional)

1. Create a monthly recurring product/price for Pro (e.g. $9/month) → copy the price ID to `STRIPE_PRICE_PRO_MONTHLY`.
2. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
3. Add a webhook endpoint `https://your-api/api/v1/billing/webhook` for `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted`.
4. Until these variables are configured, `/pricing` clearly tells users that online payment is not enabled and never asks for card details.

### Email setup (optional)

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_USE_TLS` to send verification and password-reset emails. Without SMTP, messages are logged to the backend console and (in development) the reset/verification link is shown in the UI so you can still test the flow.

---

## Security model

- **Validation**: extension allow-list per tool, size limits, count limits, magic-byte signature checks for PDF (`%PDF-`), DOCX/PPTX (ZIP with `[Content_Types].xml` and `word/` or `ppt/` entries), and image type verification. Encrypted PDFs are rejected with a clear message. PDF page count is checked against `MAX_PDF_PAGES`.
- **Storage**: files are stored under random UUID keys in per-job directories, with sanitised download filenames. Path traversal is prevented in both the storage layer and static file serving.
- **Downloads**: generated files are only served through `/api/v1/download/{file_id}?token=…` where the token is an HMAC signature with an expiry (`DOWNLOAD_TOKEN_EXPIRE_MINUTES`). Deleting a file requires the same token.
- **Job access**: anonymous jobs are reachable only through their unguessable UUID; jobs created by a signed-in user require that user's JWT, and other users receive `404`. History, stats, job deletion and profile endpoints require auth.
- **Auth**: bcrypt password hashing, JWT with expiry, opaque hashed one-time tokens for email verification (24 h) and password reset (60 min), rate-limited auth endpoints, password reset invalidates older reset tokens.
- **Rate limiting & quotas**: sliding-window per-IP limits for API/auth requests and daily conversion quotas per user/IP (Free vs Pro), enforced in the backend and recorded in `usage_records`.
- **Headers / CORS**: CORS restricted to configured origins; `X-Content-Type-Options: nosniff` on downloads; no secrets are exposed to the frontend (only `VITE_*` variables are embedded, which are public by design).
- **Automatic cleanup**: a background task deletes expired files and old job history according to `FILE_TTL_MINUTES` and `HISTORY_RETENTION_DAYS`.
- **Secrets**: never commit `.env`. Set a strong random `SECRET_KEY` in production and switch `DEBUG=false`.

---

## Troubleshooting

- **Blank white page in the browser** — usually `frontend/src` is missing or the build is stale. Run `npm run build:seo` in `frontend/` and reload the backend-served page, or use `npm run dev` and open http://localhost:5173. Check the browser console for errors.
- **"Cannot reach the PDF Master server"** — the API is not running or `VITE_API_URL` points to the wrong origin. With the default setup, the dev server proxies `/api` and no `VITE_API_URL` is needed.
- **CORS errors** — when the frontend and API are on different origins, add the frontend origin to `CORS_ORIGINS` and restart the backend, or leave `VITE_API_URL` empty and use the same-origin rewrite/proxy.
- **OCR unavailable** — install Tesseract and language data; restart the backend and check `features.tesseract_ocr` in `/api/v1/health`.
- **Word/PowerPoint to PDF looks simpler than expected** — LibreOffice is not installed, so the built-in fallback renderer was used (the job `engine`/`note` says so). Install LibreOffice for high-fidelity output.
- **Compression says 0 %** — the PDF was already optimised or text-only. PDF Master returns the original file unchanged rather than faking a reduction.
- **Passwords / verification emails not arriving** — SMTP is not configured. In development, open the reset/verification link shown on the page or in the backend logs; in production configure the SMTP variables.
- **Checkout button shows "Billing is not configured"** — Stripe keys are not set. Configure the Stripe variables to enable real payments; no fake payment flow is provided.
- **Slow first request on Windows** — the first import of PyMuPDF/OpenCV can take a few seconds; subsequent requests are fast.

---

## License

This project is provided as-is for your own deployment. Third-party libraries and tools (PyMuPDF, LibreOffice, Tesseract, etc.) are governed by their respective licenses — review them before commercial use.
