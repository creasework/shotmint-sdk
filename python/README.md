# Shotmint SDK (Node.js / TypeScript & Python)

Official **zero-dependency** SDKs for **[Shotmint](https://shotmint.creasework.com)** — one key for its MCP tools and deterministic APIs:

- **Screenshots & HTML → PDF** (`/v1/screenshot`, `/v1/pdf`, Handlebars PDF templates, OG cards, charts)
- **Web Map, Scrape & Crawl** (`/v1/web/map`, `/v1/web/scrape` with HTML tables → JSON + JSON-LD, `/v1/web/crawl`, drop-in Firecrawl `/v2/scrape`)
- **PDF Toolkit, OCR, AcroForms & Office → PDF** (`/v1/pdf/merge|split|compress|extract|ocr|form-fields|form-fill|office`, up to 50 MB)
- **Excel (.xlsx) & Word (.docx)** (`/v1/excel/*`, `/v1/word/*`)
- **Frontend QA Audit & Visual Diff** (`/v1/audit/web`, `/v1/diff/visual`)
- **Brand, Diagrams, Slides & Media** (`/v1/brand`, `/v1/diagram` Mermaid/DOT + signed `/d/` URLs, `/v1/slides` `.pptx` & LinkedIn carousels, FFmpeg `/v1/video/storyboard`, `/v1/image/transform|redact`, `/v1/barcode`)
- **Agent Inboxes & Watchdogs** (`/v1/email/parse` OTP/link parser, free agent inboxes, free dead-man-switch cron watchdogs, free webhook capture bins)

## Pricing

- **Free key (zero signup, no card):** `curl -X POST https://shotmint.creasework.com/v1/keys/free`, with a free monthly allowance
- **Prepaid packs:** one-time payments, no subscription, credits never expire
- Current allowance, packs and prices: **[shotmint.creasework.com/pricing](https://shotmint.creasework.com/pricing)**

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

## Remote MCP Server (54 Tools, Zero Install)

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
- MCP server: https://shotmint.creasework.com/mcp-server
- Agent skill: https://github.com/creasework/shotmint-skill
