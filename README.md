# Shotmint SDK (Node.js / TypeScript & Python)

Official **zero-dependency** SDKs for **[Shotmint](https://shotmint.creasework.com)** — one key for its MCP tools and deterministic APIs:

- **Screenshots & HTML → PDF** (`/v1/screenshot`, `/v1/pdf`, Handlebars PDF templates, OG cards, charts)
- **Web Map, Scrape & Crawl** (`/v1/web/map`, `/v1/web/scrape` with HTML tables → JSON + JSON-LD, `/v1/web/crawl`, drop-in Firecrawl `/v2/scrape`)
- **PDF Toolkit, OCR, AcroForms & Office → PDF** (`/v1/pdf/merge|split|compress|extract|ocr|form-fields|form-fill|office`, up to 50 MB)
- **Excel (.xlsx) & Word (.docx)** (`/v1/excel/*`, `/v1/word/*`)
- **Frontend QA Audit & Visual Diff** (`/v1/audit/web`, `/v1/diff/visual`)
- **Brand, Diagrams, Slides & Media** (`/v1/brand`, `/v1/diagram` Mermaid/DOT + signed `/d/` URLs, `/v1/slides` `.pptx` & LinkedIn carousels, FFmpeg `/v1/video/storyboard`, `/v1/image/transform|redact`, `/v1/barcode`)
- **Email Parsing & Watchdogs** (`/v1/email/parse` OTP/link parser, dead-man-switch cron watchdogs, webhook capture bins)
- **Scheduled Snapshots & ProofVault RFC 3161** ([`/snapshot-watch`](https://shotmint.creasework.com/snapshot-watch), [`/schedules`](https://shotmint.creasework.com/schedules), [`/compliance-archive`](https://shotmint.creasework.com/compliance-archive) — `POST /v1/schedules`)

## New: Scheduled Snapshots & ProofVault RFC 3161 Web Archiving

- **Scheduled Snapshots** ([`/snapshot-watch`](https://shotmint.creasework.com/snapshot-watch)) — automated hourly/daily/weekly/monthly URL-to-PDF, screenshots, and pixel visual-diff alerts via webhook (`POST /v1/schedules`, dashboard at [`/schedules`](https://shotmint.creasework.com/schedules)).
- **ProofVault Compliance Archiving** ([`/compliance-archive`](https://shotmint.creasework.com/compliance-archive)) — tamper-evident web captures (PNG + A4 PDF + served HTML + rendered DOM + HTTP/TLS headers + SHA-256 `manifest.json` + OpenSSL-verified **RFC 3161 timestamp** from `freetsa.org` + public `/verify/:id` proof page; *technical capture, not a notary or eIDAS-qualified timestamp*).
- **51-Tool Remote MCP Server** ([`/mcp-server`](https://shotmint.creasework.com/mcp-server)) — Streamable HTTP at `https://shotmint.creasework.com/mcp` with **OAuth 2.1** (RFC 9728 / RFC 8414 / RFC 7591 DCR + PKCE S256).

## Pricing (EUR — 2 Months Free on Annual)

| Plan | Monthly *(FOUNDING20 × 3 mo)* | Annual | Credits / mo | Highlights |
| :--- | ---: | ---: | ---: | :--- |
| Free | €0 | €0 | 15 | No signup (`POST /v1/keys/free`) · 1 weekly/monthly schedule |
| Starter | **€12/mo** *(reg. €15)* | €150/yr | 3,000 | All 51 MCP tools & 13 APIs · 3 schedules · 10 monitors |
| Pro *(Most Popular)* | **€31.20/mo** *(reg. €39)* | €390/yr | 15,000 | 30 schedules · visual diffs · **ProofVault RFC 3161 (12-mo)** · 50 monitors |
| Agency | **€103.20/mo** *(reg. €129)* | €1,290/yr | 75,000 | 200 schedules · **ProofVault RFC 3161 (36-mo)** · 200 monitors |

One-off jobs from €3 · one-time prepaid packs remain available if you prefer pay-as-you-go (`€9 / 1,500 cr · €29 / 6,000 cr · €79 / 20,000 cr`, never expire).

**Plans (`FOUNDING20` -20% × 3 mo auto-applied):** [Starter €12/mo](https://shotmint.creasework.com/pricing?ref=github) · [**Pro €31.20/mo**](https://shotmint.creasework.com/pricing?ref=github) · [Pro €390/yr](https://shotmint.creasework.com/pricing?ref=github) · [Agency €103.20/mo](https://shotmint.creasework.com/pricing?ref=github) · [Compare all plans](https://shotmint.creasework.com/pricing?ref=github).

```bash
# Schedule a weekly ProofVault RFC 3161 archive (Pro or Agency plan)
curl -X POST https://shotmint.creasework.com/v1/schedules \
  -H "Authorization: Bearer YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com/terms","mode":"evidence_rfc3161","cadence":"weekly","label":"Terms proof"}'
```

## Node.js / TypeScript (`node/`)

```js
const { Shotmint } = require('./node'); // or require('shotmint') once published to npm
const sm = new Shotmint(process.env.SHOTMINT_KEY);

const shot = await sm.screenshot({ url: 'https://example.com', full_page: true, block_ads: true });
const scraped = await sm.webScrape({ url: 'https://example.com/pricing', include_tables: true });
const audit = await sm.webAudit({ url: 'https://example.com' });
```

## Python (`python/`)

```python
from shotmint import Shotmint  # pip install https://shotmint.creasework.com/sdk/dist/shotmint-0.9.0-py3-none-any.whl

sm = Shotmint("YOUR_KEY")
png = sm.screenshot(url="https://example.com", full_page=True, block_ads=True)
data = sm.web_scrape(url="https://example.com/pricing", include_tables=True)
audit = sm.web_audit(url="https://example.com")
```

## Remote MCP Server (51 Tools, OAuth 2.1, Zero Install)

```json
{
  "mcpServers": {
    "shotmint": {
      "url": "https://shotmint.creasework.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_KEY" }
    }
  }
}
```

- Docs: https://shotmint.creasework.com/docs
- Pricing & Billing Portal: https://shotmint.creasework.com/pricing
- MCP server: https://shotmint.creasework.com/mcp-server
- Scheduled Snapshots: https://shotmint.creasework.com/snapshot-watch · ProofVault: https://shotmint.creasework.com/compliance-archive
- Agent skill: https://github.com/creasework/shotmint-skill
- Support: `hello@creasework.com`
