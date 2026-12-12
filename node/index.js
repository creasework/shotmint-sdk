'use strict';
// Shotmint API client for Node 18+. Zero dependencies (uses the built-in fetch).
const DEFAULT_BASE = 'https://shotmint.creasework.com';

class ShotmintError extends Error {
  constructor(message, status, body) { super(message); this.name = 'ShotmintError'; this.status = status; this.body = body; }
}

class Shotmint {
  constructor(key = process.env.SHOTMINT_KEY, { baseUrl = DEFAULT_BASE, timeout = 60000 } = {}) {
    this.key = key; this.baseUrl = baseUrl.replace(/\/+$/, ''); this.timeout = timeout;
  }
  async _req(method, path, body, query) {
    const qs = query ? '?' + new URLSearchParams(query).toString() : '';
    const headers = { 'User-Agent': 'shotmint-node/0.9.0' };
    if (this.key) headers['X-API-Key'] = this.key;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(this.baseUrl + path + qs, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(this.timeout) });
    if (!res.ok) {
      let data = {}; try { data = await res.json(); } catch {}
      throw new ShotmintError(data.error || 'HTTP ' + res.status, res.status, data);
    }
    return res;
  }
  async _render(kind, params, method = 'POST') {
    const res = method === 'GET' ? await this._req('GET', '/v1/' + kind, null, params) : await this._req('POST', '/v1/' + kind, params);
    const buf = Buffer.from(await res.arrayBuffer());
    const left = res.headers.get('x-credits-remaining');
    buf.credits = left == null ? null : Number(left);
    buf.creditsLow = res.headers.get('x-credits-low') === '1';
    buf.contentType = res.headers.get('content-type');
    // The target page's own HTTP status (e.g. 403 from a bot wall), null for html renders.
    const ps = res.headers.get('x-page-status');
    buf.pageStatus = ps == null ? null : Number(ps);
    return buf;
  }
  /** Screenshot a URL or HTML. Returns a Buffer (with .credits, .creditsLow, .contentType, .pageStatus). */
  screenshot(params) { return this._render('screenshot', params); }
  /** Render a URL or HTML to PDF. Returns a Buffer. */
  pdf(params) { return this._render('pdf', params); }
  /** Page content as Markdown (or text/html) plus title, author, date and word count. 1 credit. */
  async content(params) {
    const res = await this._req('POST', '/v1/content', params);
    const data = await res.json();
    const left = res.headers.get('x-credits-remaining');
    data.credits = left == null ? null : Number(left);
    return data;
  }
  /** Render a chart image (PNG/WebP/JPEG/PDF) from Chart.js JSON, shorthand, preset, or Image-Charts params. Returns a Buffer. */
  chart(params) { return this._render('chart', params); }
  /** Free: sign a chart config into a public cached /c/... embed URL for <img>, email, Slack or Markdown. */
  async signedChartUrl(params) { return (await (await this._req('POST', '/v1/chart/url', params)).json()).url; }
  /** Free, no key: list the 10 curated Chart.js business chart presets. */
  async chartPresets() { return (await this._req('GET', '/v1/chart/presets')).json(); }
  /** 1200x630 Open Graph card PNG from a template (title, subtitle, theme...). 1 credit, identical repeats within 24h are free. */
  og(params) { return this._render('og', params, 'GET'); }
  /** Free site check (no credit used; daily cap per key): type = 'ssl' | 'redirects' | 'headers' | 'links' | 'up'. */
  async check(type, url) { return (await this._req('GET', '/v1/check', null, { type, url })).json(); }
  /** Credits left, low flag, key id and top-up URL. */
  async account() { return (await this._req('GET', '/v1/account')).json(); }
  /** Signed, cacheable PNG URL for <img src>. The key is never in the URL. */
  async signedScreenshotUrl(params) { return (await (await this._req('GET', '/v1/screenshot/url', null, params)).json()).url; }
  /** Free, no key: Handlebars PDF template authoring contract (helpers, options, limits). */
  async templateContract() { return (await this._req('GET', '/v1/templates/contract')).json(); }
  /** Free, no key: list ready-to-use PDF templates from the gallery (optional { category }). */
  async templateGallery(params) { return (await this._req('GET', '/v1/templates/gallery', null, params && params.category ? { category: params.category } : null)).json(); }
  /** Free, no key: fetch a single gallery template by slug (HTML, sample_data, options). */
  async galleryTemplate(slug) { return (await this._req('GET', '/v1/templates/gallery/' + encodeURIComponent(slug))).json(); }
  /** Free: list saved PDF templates on this key. */
  async listTemplates() { return (await this._req('GET', '/v1/templates')).json(); }
  /** Free: fetch a saved template (or one version when { version } is passed). */
  async getTemplate(id, opts) {
    const p = opts && opts.version != null ? '/v1/templates/' + encodeURIComponent(id) + '/versions/' + encodeURIComponent(String(opts.version)) : '/v1/templates/' + encodeURIComponent(id);
    return (await this._req('GET', p)).json();
  }
  /** Free: create a new PDF template (from scratch or { gallery: 'invoice-classic', name, publish }). */
  async createTemplate(params) { return (await this._req('POST', '/v1/templates', params)).json(); }
  /** Free: update a template's draft (live published version stays unchanged until published). */
  async updateTemplate(id, params) { return (await this._req('PATCH', '/v1/templates/' + encodeURIComponent(id), params)).json(); }
  /** Free: publish the current draft as the next immutable version. */
  async publishTemplate(id, params = {}) { return (await this._req('POST', '/v1/templates/' + encodeURIComponent(id) + '/publish', params)).json(); }
  /** Free: discard draft edits and revert to the latest published version. */
  async discardTemplateDraft(id) { return (await this._req('POST', '/v1/templates/' + encodeURIComponent(id) + '/discard')).json(); }
  /** Free: copy an older published version into the draft (call publishTemplate to make it current). */
  async restoreTemplate(id, version) { return (await this._req('POST', '/v1/templates/' + encodeURIComponent(id) + '/restore', { version })).json(); }
  /** Free: clone a saved template into a new template on the same key. */
  async duplicateTemplate(id, params = {}) { return (await this._req('POST', '/v1/templates/' + encodeURIComponent(id) + '/duplicate', params)).json(); }
  /** Free: validate Handlebars template syntax and test-fill with data without rendering. */
  async validateTemplate(params) { return (await this._req('POST', '/v1/templates/validate', params)).json(); }
  /** Free: unified diff between two template versions ({ from, to }). */
  async compareTemplate(id, params) { return (await this._req('GET', '/v1/templates/' + encodeURIComponent(id) + '/compare', null, params || null)).json(); }
  /** Free: permanently delete a template and all its versions. */
  async deleteTemplate(id) {
    const res = await this._req('DELETE', '/v1/templates/' + encodeURIComponent(id));
    if (res.status === 204) return { deleted: true };
    const txt = await res.text();
    return txt ? JSON.parse(txt) : { deleted: true };
  }
  /** Dynamic Image Templates API (C3): presets, CRUD, versions, render, batch, signedUrl, importSvg, brand kit. */
  get imageTemplates() {
    const self = this;
    const enc = id => encodeURIComponent(String(id));
    return {
      async presets() { return (await self._req('GET', '/v1/image-templates/presets')).json(); },
      async list(query) { return (await self._req('GET', '/v1/image-templates', null, query || null)).json(); },
      async get(id) { return (await self._req('GET', '/v1/image-templates/' + enc(id))).json(); },
      async create(params) { return (await self._req('POST', '/v1/image-templates', params)).json(); },
      async update(id, params) { return (await self._req('PUT', '/v1/image-templates/' + enc(id), params)).json(); },
      async delete(id) { return (await self._req('DELETE', '/v1/image-templates/' + enc(id))).json(); },
      async duplicate(id, params = {}) { return (await self._req('POST', '/v1/image-templates/' + enc(id) + '/duplicate', params)).json(); },
      async versions(id) { return (await self._req('GET', '/v1/image-templates/' + enc(id) + '/versions')).json(); },
      async restore(id, version) { return (await self._req('POST', '/v1/image-templates/' + enc(id) + '/restore', { version })).json(); },
      async render(id, params = {}) {
        const res = await self._req('POST', '/v1/image-templates/' + enc(id) + '/render', params);
        const ct = res.headers.get('content-type') || '';
        return ct.includes('application/json') ? res.json() : Buffer.from(await res.arrayBuffer());
      },
      async batch(id, items, opts = {}) { return (await self._req('POST', '/v1/image-templates/' + enc(id) + '/batch', { ...opts, items })).json(); },
      async signedUrl(id, params = {}) { return (await self._req('POST', '/v1/image-templates/' + enc(id) + '/url', params)).json(); },
      async importSvg(svg, opts = {}) { return (await self._req('POST', '/v1/image-templates/import-svg', { ...opts, svg })).json(); },
      async getBrand() { return (await self._req('GET', '/v1/image-templates/brand')).json(); },
      async putBrand(brand) { return (await self._req('PUT', '/v1/image-templates/brand', brand)).json(); },
    };
  }
  async _binOrJson(path, params) {
    const res = await this._req('POST', path, params || {});
    const ct = res.headers.get('content-type') || '';
    return ct.includes('application/json') ? res.json() : Buffer.from(await res.arrayBuffer());
  }
  /** C4 PDF Toolkit, AcroForm, OCR & Office->PDF methods */
  async pdfMerge(files, opts = {}) { return this._binOrJson('/v1/pdf/merge', { ...opts, files }); }
  async pdfSplit(params) { return this._binOrJson('/v1/pdf/split', params); }
  async pdfCompress(params) { return this._binOrJson('/v1/pdf/compress', params); }
  async pdfRotate(params) { return this._binOrJson('/v1/pdf/rotate', params); }
  async pdfFormFields(params) { return (await this._req('POST', '/v1/pdf/forms/fields', params)).json(); }
  async pdfFillForm(params) { return this._binOrJson('/v1/pdf/forms/fill', params); }
  async pdfToImages(params) { return (await this._req('POST', '/v1/pdf/to-images', params)).json(); }
  async pdfExtract(params) { return (await this._req('POST', '/v1/pdf/extract', params)).json(); }
  async officeToPdf(params) { return this._binOrJson('/v1/office/to-pdf', params); }
  /** C5 Brand & Design System API */
  async extractBrand(domain, opts = {}) { return (await this._req('GET', '/v1/brand', null, { ...opts, domain })).json(); }
  /** C6 Diagram-as-Code API (Mermaid v11 & GraphViz DOT) */
  async diagram(params) { return this._binOrJson('/v1/diagram', params); }
  async signedDiagramUrl(params) { return (await this._req('POST', '/v1/diagram/url', params)).json(); }
  async diagramPresets() { return (await this._req('GET', '/v1/diagram/presets')).json(); }
  /** C7 Slides (.pptx) & LinkedIn 4:5 Carousel API */
  async createSlides(params) { return this._binOrJson('/v1/slides', params); }
  async slidePresets() { return (await this._req('GET', '/v1/slides/presets')).json(); }
  /** C8 Web Scrape, Site Map & Multi-Page Crawl API */
  async mapSite(params) { return (await this._req('POST', '/v1/map', params)).json(); }
  async scrape(params) { return (await this._req('POST', '/v1/scrape', params)).json(); }
  async crawl(params) { return (await this._req('POST', '/v1/crawl', params)).json(); }
  /** C9 Office Data API (.xlsx & .docx) */
  async createXlsx(params) { return this._binOrJson('/v1/xlsx/create', params); }
  async parseXlsx(params) { return (await this._req('POST', '/v1/xlsx/parse', params)).json(); }
  async createDocx(params) { return this._binOrJson('/v1/docx/create', params); }
  async parseDocx(params) { return (await this._req('POST', '/v1/docx/parse', params)).json(); }
  /** C10 Frontend QA Audit & Pixel Visual Diff API */
  async auditWebpage(params) { return (await this._req('POST', '/v1/audit', params)).json(); }
  async visualDiff(params) { return this._binOrJson('/v1/diff', params); }
  /** C11 Video Storyboard, Image Transform & QR/Barcode API */
  async videoStoryboard(params) { return this._binOrJson('/v1/video/storyboard', params); }
  async transformImage(params) { return this._binOrJson('/v1/image/transform', params); }
  async barcode(params) { return this._binOrJson('/v1/barcode', params); }
  /** C12 Agent Inboxes & Email/OTP Parser API */
  async parseEmail(params) { return (await this._req('POST', '/v1/email/parse', params)).json(); }
  async createInbox(params = {}) { return (await this._req('POST', '/v1/inboxes', params)).json(); }
  async listInboxes() { return (await this._req('GET', '/v1/inboxes')).json(); }
  async deleteInbox(id) { return (await this._req('DELETE', '/v1/inboxes/' + encodeURIComponent(id))).json(); }
  async inboxMessages(id, query) { return (await this._req('GET', '/v1/inboxes/' + encodeURIComponent(id) + '/messages', null, query || null)).json(); }
  async waitForEmail(id, params = {}) { return (await this._req('POST', '/v1/inboxes/' + encodeURIComponent(id) + '/wait', params)).json(); }
  /** C13 Cron Watchdog & Webhook Inspector API */
  async createMonitor(params) { return (await this._req('POST', '/v1/monitors', params)).json(); }
  async listMonitors() { return (await this._req('GET', '/v1/monitors')).json(); }
  async deleteMonitor(id) { return (await this._req('DELETE', '/v1/monitors/' + encodeURIComponent(id))).json(); }
  async createWebhookBin(params = {}) { return (await this._req('POST', '/v1/webhooks/bins', params)).json(); }
  async listWebhookBins() { return (await this._req('GET', '/v1/webhooks/bins')).json(); }
  async deleteWebhookBin(id) { return (await this._req('DELETE', '/v1/webhooks/bins/' + encodeURIComponent(id))).json(); }
  async webhookEvents(id, query) { return (await this._req('GET', '/v1/webhooks/bins/' + encodeURIComponent(id) + '/events', null, query || null)).json(); }
  async waitForWebhook(id, params = {}) { return (await this._req('POST', '/v1/webhooks/bins/' + encodeURIComponent(id) + '/wait', params)).json(); }
  /** Create a free key (free monthly allowance, one key per IP per 24h). */
  static async freeKey({ baseUrl = DEFAULT_BASE } = {}) {
    return (await new Shotmint(null, { baseUrl })._req('POST', '/v1/keys/free')).json();
  }
}

module.exports = Shotmint;
module.exports.Shotmint = Shotmint;
module.exports.ShotmintError = ShotmintError;
module.exports.default = Shotmint;
