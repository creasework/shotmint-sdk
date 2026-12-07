export interface RenderParams {
  url?: string;
  html?: string;
  template_id?: string;
  template_data?: Record<string, any>;
  template_version?: string | number;
  [param: string]: any;
}
export interface RenderResult extends Buffer { credits: number | null; creditsLow: boolean; contentType: string | null; pageStatus: number | null; }
export interface Account { credits: number; low: boolean; created: string; key_id: string; topup_url: string; }
export interface ContentResult { url: string | null; final_url: string | null; status: number | null; title: string | null; description: string | null; byline: string | null; site_name: string | null; published_time: string | null; lang: string | null; main_content: boolean; format: string; words: number; content: string; truncated: boolean; credits: number | null; [field: string]: any; }
export type CheckType = 'ssl' | 'redirects' | 'headers' | 'links' | 'tech' | 'dns' | 'llms' | 'up';
export interface TemplateCreateParams {
  name?: string;
  description?: string;
  content?: string;
  sample_data?: Record<string, any>;
  options?: Record<string, any>;
  gallery?: string;
  publish?: boolean;
  comment?: string;
}
export interface TemplateUpdateParams {
  name?: string;
  description?: string;
  content?: string;
  sample_data?: Record<string, any>;
  options?: Record<string, any>;
}
export class ShotmintError extends Error { status: number; body: any; }
export class Shotmint {
  constructor(key?: string, options?: { baseUrl?: string; timeout?: number });
  screenshot(params: RenderParams): Promise<RenderResult>;
  pdf(params: RenderParams): Promise<RenderResult>;
  content(params: RenderParams): Promise<ContentResult>;
  chart(params: Record<string, any>): Promise<RenderResult>;
  signedChartUrl(params: Record<string, any>): Promise<string>;
  chartPresets(): Promise<{ presets: any[]; count: number; docs: string }>;
  og(params: Record<string, string | number | boolean>): Promise<RenderResult>;
  check(type: CheckType, url: string): Promise<{ type: CheckType; credits_used: 0; [field: string]: any }>;
  account(): Promise<Account>;
  signedScreenshotUrl(params: Record<string, string | number>): Promise<string>;
  templateContract(): Promise<Record<string, any>>;
  templateGallery(params?: { category?: string }): Promise<Record<string, any>>;
  galleryTemplate(slug: string): Promise<Record<string, any>>;
  listTemplates(): Promise<Record<string, any>>;
  getTemplate(id: string, opts?: { version?: string | number }): Promise<Record<string, any>>;
  createTemplate(params: TemplateCreateParams): Promise<Record<string, any>>;
  updateTemplate(id: string, params: TemplateUpdateParams): Promise<Record<string, any>>;
  publishTemplate(id: string, params?: { comment?: string }): Promise<Record<string, any>>;
  discardTemplateDraft(id: string): Promise<Record<string, any>>;
  restoreTemplate(id: string, version: number): Promise<Record<string, any>>;
  duplicateTemplate(id: string, params?: { name?: string }): Promise<Record<string, any>>;
  validateTemplate(params: { content: string; sample_data?: Record<string, any>; options?: Record<string, any> }): Promise<{ valid: boolean; filled_html_bytes: number; next: string }>;
  compareTemplate(id: string, params?: { from?: string | number; to?: string | number }): Promise<Record<string, any>>;
  deleteTemplate(id: string): Promise<{ deleted: boolean; [field: string]: any }>;
  readonly imageTemplates: {
    presets(): Promise<{ presets: any[]; sizes: any[]; categories: any[]; count: number }>;
    list(query?: { folder?: string; tag?: string; search?: string }): Promise<{ templates: any[]; count: number; limit: number }>;
    get(id: string): Promise<any>;
    create(params: Record<string, any>): Promise<any>;
    update(id: string, params: Record<string, any>): Promise<any>;
    delete(id: string): Promise<{ deleted: boolean; id: string }>;
    duplicate(id: string, params?: { name?: string }): Promise<any>;
    versions(id: string): Promise<{ id: string; current_version: number; versions: any[] }>;
    restore(id: string, version: number): Promise<any>;
    render(id: string, params?: Record<string, any>): Promise<Buffer | any>;
    batch(id: string, items: Record<string, any>[], opts?: Record<string, any>): Promise<{ template_id: string; count: number; credits_used: number; results: any[] }>;
    signedUrl(id: string, params?: Record<string, any>): Promise<{ url: string; template_id: string; key_id: string; format: string; cache_ttl: number }>;
    importSvg(svg: string, opts?: { name?: string; save?: boolean; folder?: string }): Promise<any>;
    getBrand(): Promise<{ brand: Record<string, any>; updated: string | null }>;
    putBrand(brand: Record<string, any>): Promise<{ brand: Record<string, any>; updated: string }>;
  };
  pdfMerge(files: Array<{ url?: string; base64?: string }>, opts?: Record<string, any>): Promise<Buffer | any>;
  pdfSplit(params: Record<string, any>): Promise<Buffer | any>;
  pdfCompress(params: Record<string, any>): Promise<Buffer | any>;
  pdfRotate(params: Record<string, any>): Promise<Buffer | any>;
  pdfFormFields(params: Record<string, any>): Promise<{ fields: any[]; count: number }>;
  pdfFillForm(params: Record<string, any>): Promise<Buffer | any>;
  pdfToImages(params: Record<string, any>): Promise<{ pages: any[]; count: number }>;
  pdfExtract(params: Record<string, any>): Promise<{ pages: any[]; markdown: string; text: string; mode: string }>;
  officeToPdf(params: Record<string, any>): Promise<Buffer | any>;
  extractBrand(domain: string, opts?: { apply?: boolean; fresh?: boolean }): Promise<Record<string, any>>;
  diagram(params: Record<string, any>): Promise<Buffer | any>;
  signedDiagramUrl(params: Record<string, any>): Promise<{ url: string; engine: string; format: string; cache_ttl: number }>;
  diagramPresets(): Promise<{ presets: any[]; count: number }>;
  createSlides(params: Record<string, any>): Promise<Buffer | any>;
  slidePresets(): Promise<{ presets: any[]; themes: any[] }>;
  mapSite(params: { url: string; limit?: number; search?: string; include?: string[]; exclude?: string[] }): Promise<{ urls: string[]; count: number }>;
  scrape(params: Record<string, any>): Promise<Record<string, any>>;
  crawl(params: Record<string, any>): Promise<Record<string, any>>;
  createXlsx(params: Record<string, any>): Promise<Buffer | any>;
  parseXlsx(params: Record<string, any>): Promise<Record<string, any>>;
  createDocx(params: Record<string, any>): Promise<Buffer | any>;
  parseDocx(params: Record<string, any>): Promise<Record<string, any>>;
  auditWebpage(params: { url: string; mobile?: boolean; delay?: number }): Promise<Record<string, any>>;
  visualDiff(params: Record<string, any>): Promise<Buffer | Record<string, any>>;
  videoStoryboard(params: Record<string, any>): Promise<Buffer | Record<string, any>>;
  transformImage(params: Record<string, any>): Promise<Buffer | Record<string, any>>;
  barcode(params: Record<string, any>): Promise<Buffer | Record<string, any>>;
  parseEmail(params: { raw?: string; base64?: string }): Promise<Record<string, any>>;
  createInbox(params?: { label?: string; ttl_hours?: number; webhook_url?: string }): Promise<Record<string, any>>;
  listInboxes(): Promise<{ count: number; inboxes: any[] }>;
  deleteInbox(id: string): Promise<{ deleted: boolean; id: string }>;
  inboxMessages(id: string, query?: { limit?: number }): Promise<{ count: number; messages: any[] }>;
  waitForEmail(id: string, params?: { has_otp?: boolean; from_contains?: string; subject_contains?: string; timeout_sec?: number }): Promise<{ matched: boolean; message: any }>;
  createMonitor(params: { name: string; period_sec?: number; grace_sec?: number; alert_webhook?: string; tags?: string[] }): Promise<Record<string, any>>;
  listMonitors(): Promise<{ count: number; monitors: any[] }>;
  deleteMonitor(id: string): Promise<{ deleted: boolean; id: string }>;
  createWebhookBin(params?: { name?: string; status_code?: number; response_body?: string; forward_url?: string; ttl_hours?: number }): Promise<Record<string, any>>;
  listWebhookBins(): Promise<{ count: number; bins: any[] }>;
  deleteWebhookBin(id: string): Promise<{ deleted: boolean; id: string }>;
  webhookEvents(id: string, query?: { limit?: number }): Promise<{ count: number; events: any[] }>;
  waitForWebhook(id: string, params?: { method?: string; contains?: string; timeout_sec?: number }): Promise<{ matched: boolean; event: any }>;
  static freeKey(options?: { baseUrl?: string }): Promise<{ key: string; credits: number }>;
}
export default Shotmint;
