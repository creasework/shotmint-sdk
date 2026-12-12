"""Shotmint API client. Standard library only, Python 3.8+."""
import json
import os
import urllib.error
import urllib.parse
import urllib.request

__version__ = "0.9.0"
DEFAULT_BASE = "https://shotmint.creasework.com"


class ShotmintError(Exception):
    def __init__(self, message, status=None, body=None):
        super().__init__(message)
        self.status = status
        self.body = body or {}


class Render(bytes):
    """Rendered file bytes, plus .credits, .credits_low, .content_type and .page_status."""
    credits = None
    credits_low = False
    content_type = None
    page_status = None


class Shotmint:
    def __init__(self, key=None, base_url=DEFAULT_BASE, timeout=60):
        self.key = key if key is not None else os.environ.get("SHOTMINT_KEY")
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def _req(self, method, path, body=None, query=None):
        url = self.base_url + path + ("?" + urllib.parse.urlencode(query) if query else "")
        headers = {"User-Agent": "shotmint-python/" + __version__}
        if self.key:
            headers["X-API-Key"] = self.key
        data = None
        if body is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(body).encode()
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            return urllib.request.urlopen(req, timeout=self.timeout)
        except urllib.error.HTTPError as e:
            try:
                err = json.loads(e.read() or b"{}")
            except ValueError:
                err = {}
            raise ShotmintError(err.get("error") or "HTTP %d" % e.code, e.code, err) from None

    def _render(self, kind, params, method="POST"):
        req = self._req("GET", "/v1/" + kind, query=params) if method == "GET" else self._req("POST", "/v1/" + kind, params)
        with req as r:
            out = Render(r.read())
            left = r.headers.get("X-Credits-Remaining")
            out.credits = int(left) if left is not None else None
            out.credits_low = r.headers.get("X-Credits-Low") == "1"
            out.content_type = r.headers.get("Content-Type")
            # The target page's own HTTP status (e.g. 403 from a bot wall), None for html renders.
            ps = r.headers.get("X-Page-Status")
            out.page_status = int(ps) if ps is not None else None
            return out

    def screenshot(self, **params):
        """Screenshot a URL or HTML. Returns bytes (a Render)."""
        return self._render("screenshot", params)

    def pdf(self, **params):
        """Render a URL, HTML, or saved template (template_id + template_data) to PDF. Returns bytes (a Render)."""
        return self._render("pdf", params)

    def content(self, **params):
        """Page content as Markdown (or text/html) plus title, author, date and word count. 1 credit. Returns a dict."""
        with self._req("POST", "/v1/content", params) as r:
            out = json.load(r)
            left = r.headers.get("X-Credits-Remaining")
            out["credits"] = int(left) if left is not None else None
            return out

    def chart(self, **params):
        """Render a chart image (PNG/WebP/JPEG/PDF) from Chart.js JSON, shorthand, preset, or Image-Charts params. Returns bytes (a Render)."""
        return self._render("chart", params)

    def signed_chart_url(self, **params):
        """Free: sign a chart config into a public cached /c/... embed URL for <img>, email, Slack or Markdown."""
        with self._req("POST", "/v1/chart/url", params) as r:
            return json.load(r)["url"]

    def chart_presets(self):
        """Free, no key: list the 10 curated Chart.js business chart presets."""
        with self._req("GET", "/v1/chart/presets") as r:
            return json.load(r)

    def og(self, **params):
        """1200x630 Open Graph card PNG from a template (title, subtitle, theme...). 1 credit; identical repeats within 24h are free."""
        return self._render("og", params, "GET")

    def check(self, type, url):
        """Free site check (no credit used; daily cap per key): type = "ssl", "redirects", "headers", "links" or "up". Returns a dict."""
        with self._req("GET", "/v1/check", query={"type": type, "url": url}) as r:
            return json.load(r)

    def account(self):
        """Credits left, low flag, key id and top-up URL."""
        with self._req("GET", "/v1/account") as r:
            return json.load(r)

    def signed_screenshot_url(self, **params):
        """Signed, cacheable PNG URL for <img src>. The key is never in the URL."""
        with self._req("GET", "/v1/screenshot/url", query=params) as r:
            return json.load(r)["url"]

    def template_contract(self):
        """Free, no key: Handlebars PDF template authoring contract."""
        with self._req("GET", "/v1/templates/contract") as r:
            return json.load(r)

    def template_gallery(self, category=None):
        """Free, no key: list ready-to-use gallery PDF templates."""
        q = {"category": category} if category else None
        with self._req("GET", "/v1/templates/gallery", query=q) as r:
            return json.load(r)

    def gallery_template(self, slug):
        """Free, no key: full gallery template (HTML, sample_data, options)."""
        with self._req("GET", "/v1/templates/gallery/" + urllib.parse.quote(str(slug), safe="")) as r:
            return json.load(r)

    def list_templates(self):
        """Free: list saved PDF templates on this key."""
        with self._req("GET", "/v1/templates") as r:
            return json.load(r)

    def get_template(self, template_id, version=None):
        """Free: fetch a saved template, or one immutable version."""
        tid = urllib.parse.quote(str(template_id), safe="")
        path = f"/v1/templates/{tid}/versions/{urllib.parse.quote(str(version), safe='')}" if version is not None else f"/v1/templates/{tid}"
        with self._req("GET", path) as r:
            return json.load(r)

    def create_template(self, **params):
        """Free: create a new PDF template (from scratch or gallery='invoice-classic')."""
        with self._req("POST", "/v1/templates", params) as r:
            return json.load(r)

    def update_template(self, template_id, **params):
        """Free: update a template's draft without affecting the live published version."""
        tid = urllib.parse.quote(str(template_id), safe="")
        with self._req("PATCH", f"/v1/templates/{tid}", params) as r:
            return json.load(r)

    def publish_template(self, template_id, **params):
        """Free: publish the current draft as the next immutable version."""
        tid = urllib.parse.quote(str(template_id), safe="")
        with self._req("POST", f"/v1/templates/{tid}/publish", params or {}) as r:
            return json.load(r)

    def discard_template_draft(self, template_id):
        """Free: discard draft edits and revert to the latest published version."""
        tid = urllib.parse.quote(str(template_id), safe="")
        with self._req("POST", f"/v1/templates/{tid}/discard") as r:
            return json.load(r)

    def restore_template(self, template_id, version):
        """Free: copy an older published version into the draft (call publish_template to make it current)."""
        tid = urllib.parse.quote(str(template_id), safe="")
        with self._req("POST", f"/v1/templates/{tid}/restore", {"version": version}) as r:
            return json.load(r)

    def duplicate_template(self, template_id, **params):
        """Free: clone a saved template into a new template on the same key."""
        tid = urllib.parse.quote(str(template_id), safe="")
        with self._req("POST", f"/v1/templates/{tid}/duplicate", params or {}) as r:
            return json.load(r)

    def validate_template(self, **params):
        """Free: validate Handlebars template syntax and test-fill with data."""
        with self._req("POST", "/v1/templates/validate", params) as r:
            return json.load(r)

    def compare_template(self, template_id, **params):
        """Free: unified diff between two template versions (from_version/from, to)."""
        tid = urllib.parse.quote(str(template_id), safe="")
        q = {("from" if k == "from_version" else k): v for k, v in params.items() if v is not None} or None
        with self._req("GET", f"/v1/templates/{tid}/compare", query=q) as r:
            return json.load(r)

    def delete_template(self, template_id):
        """Free: permanently delete a template and all its versions."""
        tid = urllib.parse.quote(str(template_id), safe="")
        with self._req("DELETE", f"/v1/templates/{tid}") as r:
            raw = r.read()
            return json.loads(raw) if raw else {"deleted": True}

    @property
    def image_templates(self):
        return _ImageTemplatesClient(self)

    def _bin_or_json(self, path, params):
        with self._req("POST", path, params or {}) as r:
            ct = r.headers.get("content-type", "")
            raw = r.read()
            return json.loads(raw) if "application/json" in ct else raw

    def pdf_merge(self, files, **opts):
        return self._bin_or_json("/v1/pdf/merge", {**opts, "files": files})

    def pdf_split(self, **params):
        return self._bin_or_json("/v1/pdf/split", params)

    def pdf_compress(self, **params):
        return self._bin_or_json("/v1/pdf/compress", params)

    def pdf_rotate(self, **params):
        return self._bin_or_json("/v1/pdf/rotate", params)

    def pdf_form_fields(self, **params):
        with self._req("POST", "/v1/pdf/forms/fields", params) as r:
            return json.load(r)

    def pdf_fill_form(self, **params):
        return self._bin_or_json("/v1/pdf/forms/fill", params)

    def pdf_to_images(self, **params):
        with self._req("POST", "/v1/pdf/to-images", params) as r:
            return json.load(r)

    def pdf_extract(self, **params):
        with self._req("POST", "/v1/pdf/extract", params) as r:
            return json.load(r)

    def office_to_pdf(self, **params):
        return self._bin_or_json("/v1/office/to-pdf", params)

    def extract_brand(self, domain, **opts):
        with self._req("GET", "/v1/brand", query={**opts, "domain": domain}) as r:
            return json.load(r)

    def diagram(self, **params):
        return self._bin_or_json("/v1/diagram", params)

    def signed_diagram_url(self, **params):
        with self._req("POST", "/v1/diagram/url", params) as r:
            return json.load(r)

    def diagram_presets(self):
        with self._req("GET", "/v1/diagram/presets") as r:
            return json.load(r)

    def create_slides(self, **params):
        return self._bin_or_json("/v1/slides", params)

    def slide_presets(self):
        with self._req("GET", "/v1/slides/presets") as r:
            return json.load(r)

    def map_site(self, **params):
        with self._req("POST", "/v1/map", params) as r:
            return json.load(r)

    def scrape(self, **params):
        with self._req("POST", "/v1/scrape", params) as r:
            return json.load(r)

    def crawl(self, **params):
        with self._req("POST", "/v1/crawl", params) as r:
            return json.load(r)

    def create_xlsx(self, **params):
        return self._bin_or_json("/v1/xlsx/create", params)

    def parse_xlsx(self, **params):
        with self._req("POST", "/v1/xlsx/parse", params) as r:
            return json.load(r)

    def create_docx(self, **params):
        return self._bin_or_json("/v1/docx/create", params)

    def parse_docx(self, **params):
        with self._req("POST", "/v1/docx/parse", params) as r:
            return json.load(r)

    def audit_webpage(self, **params):
        with self._req("POST", "/v1/audit", params) as r:
            return json.load(r)

    def visual_diff(self, **params):
        return self._bin_or_json("/v1/diff", params)

    def video_storyboard(self, **params):
        return self._bin_or_json("/v1/video/storyboard", params)

    def transform_image(self, **params):
        return self._bin_or_json("/v1/image/transform", params)

    def barcode(self, **params):
        return self._bin_or_json("/v1/barcode", params)

    def parse_email(self, **params):
        with self._req("POST", "/v1/email/parse", params) as r:
            return json.load(r)

    def create_inbox(self, **params):
        with self._req("POST", "/v1/inboxes", params or {}) as r:
            return json.load(r)

    def list_inboxes(self):
        with self._req("GET", "/v1/inboxes") as r:
            return json.load(r)

    def delete_inbox(self, inbox_id):
        with self._req("DELETE", f"/v1/inboxes/{urllib.parse.quote(str(inbox_id), safe='')}") as r:
            return json.load(r)

    def inbox_messages(self, inbox_id, limit=30):
        with self._req("GET", f"/v1/inboxes/{urllib.parse.quote(str(inbox_id), safe='')}/messages", query={"limit": limit}) as r:
            return json.load(r)

    def wait_for_email(self, inbox_id, **params):
        with self._req("POST", f"/v1/inboxes/{urllib.parse.quote(str(inbox_id), safe='')}/wait", params or {}) as r:
            return json.load(r)

    def create_monitor(self, **params):
        with self._req("POST", "/v1/monitors", params) as r:
            return json.load(r)

    def list_monitors(self):
        with self._req("GET", "/v1/monitors") as r:
            return json.load(r)

    def delete_monitor(self, monitor_id):
        with self._req("DELETE", f"/v1/monitors/{urllib.parse.quote(str(monitor_id), safe='')}") as r:
            return json.load(r)

    def create_webhook_bin(self, **params):
        with self._req("POST", "/v1/webhooks/bins", params or {}) as r:
            return json.load(r)

    def list_webhook_bins(self):
        with self._req("GET", "/v1/webhooks/bins") as r:
            return json.load(r)

    def delete_webhook_bin(self, bin_id):
        with self._req("DELETE", f"/v1/webhooks/bins/{urllib.parse.quote(str(bin_id), safe='')}") as r:
            return json.load(r)

    def webhook_events(self, bin_id, limit=30):
        with self._req("GET", f"/v1/webhooks/bins/{urllib.parse.quote(str(bin_id), safe='')}/events", query={"limit": limit}) as r:
            return json.load(r)

    def wait_for_webhook(self, bin_id, **params):
        with self._req("POST", f"/v1/webhooks/bins/{urllib.parse.quote(str(bin_id), safe='')}/wait", params or {}) as r:
            return json.load(r)

    @staticmethod
    def free_key(base_url=DEFAULT_BASE):
        """Create a free key (free monthly allowance, one key per IP per 24h)."""
        with Shotmint(key="", base_url=base_url)._req("POST", "/v1/keys/free") as r:
            return json.load(r)


class _ImageTemplatesClient:
    def __init__(self, client):
        self._c = client

    def _enc(self, tid):
        return urllib.parse.quote(str(tid), safe="")

    def presets(self):
        with self._c._req("GET", "/v1/image-templates/presets") as r:
            return json.load(r)

    def list(self, **query):
        q = {k: v for k, v in query.items() if v is not None} or None
        with self._c._req("GET", "/v1/image-templates", query=q) as r:
            return json.load(r)

    def get(self, template_id):
        with self._c._req("GET", f"/v1/image-templates/{self._enc(template_id)}") as r:
            return json.load(r)

    def create(self, **params):
        with self._c._req("POST", "/v1/image-templates", params) as r:
            return json.load(r)

    def update(self, template_id, **params):
        with self._c._req("PUT", f"/v1/image-templates/{self._enc(template_id)}", params) as r:
            return json.load(r)

    def delete(self, template_id):
        with self._c._req("DELETE", f"/v1/image-templates/{self._enc(template_id)}") as r:
            return json.load(r)

    def duplicate(self, template_id, **params):
        with self._c._req("POST", f"/v1/image-templates/{self._enc(template_id)}/duplicate", params or {}) as r:
            return json.load(r)

    def versions(self, template_id):
        with self._c._req("GET", f"/v1/image-templates/{self._enc(template_id)}/versions") as r:
            return json.load(r)

    def restore(self, template_id, version):
        with self._c._req("POST", f"/v1/image-templates/{self._enc(template_id)}/restore", {"version": version}) as r:
            return json.load(r)

    def render(self, template_id, **params):
        with self._c._req("POST", f"/v1/image-templates/{self._enc(template_id)}/render", params) as r:
            ct = r.headers.get("content-type", "")
            raw = r.read()
            return json.loads(raw) if "application/json" in ct else raw

    def batch(self, template_id, items, **opts):
        with self._c._req("POST", f"/v1/image-templates/{self._enc(template_id)}/batch", {**opts, "items": items}) as r:
            return json.load(r)

    def signed_url(self, template_id, **params):
        with self._c._req("POST", f"/v1/image-templates/{self._enc(template_id)}/url", params) as r:
            return json.load(r)

    def import_svg(self, svg, **opts):
        with self._c._req("POST", "/v1/image-templates/import-svg", {**opts, "svg": svg}) as r:
            return json.load(r)

    def get_brand(self):
        with self._c._req("GET", "/v1/image-templates/brand") as r:
            return json.load(r)

    def put_brand(self, **brand):
        with self._c._req("PUT", "/v1/image-templates/brand", brand) as r:
            return json.load(r)
