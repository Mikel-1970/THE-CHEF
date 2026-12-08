/** Provider accounting contains counters and identifiers only: never request/output content. */
export const PRICING_VERSION = 'openai-standard-2026-12-03';
type Scope = 'paid' | 'editorial';
type Rpc = (name: string, body: unknown) => Promise<unknown>;
type Context = { requestId: string; scope: Scope; recipeId?: string; stepNumber?: number };
type Counter = number | null;
export type ProviderMetadata = {
 status: 'succeeded' | 'incomplete' | 'failed' | 'unknown';
 model: string | null; provider_request_id: string | null; provider_response_id: string | null;
 http_status: number | null; duration_ms: number; service_tier: string | null;
 input_tokens: Counter; output_tokens: Counter; total_tokens: Counter; cached_input_tokens: Counter;
 cache_write_tokens: Counter; cache_write_30m_tokens: Counter; cache_write_12h_tokens: Counter;
 input_text_tokens: Counter; input_image_tokens: Counter; input_audio_tokens: Counter; output_reasoning_tokens: Counter;
 audio_seconds: Counter; image_count: Counter; estimated_cost_usd: Counter; pricing_version: string;
};
const count = (value: unknown): Counter => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
const seconds = (value: unknown): Counter => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
const identifier = (value: unknown): string | null => typeof value === 'string' && /^[a-zA-Z0-9._:-]{1,200}$/.test(value) ? value : null;

/** A dated list-price estimate, not the provider invoice. Missing billing inputs stay null. */
export function estimateCostUsd(model: string, endpoint: string, m: ProviderMetadata): Counter {
 if (model === 'gpt-transcribe') return m.audio_seconds === null ? null : rounded(m.audio_seconds / 60 * 0.0045);
 if (endpoint === 'images/generations' && /^gpt-image-2(?:-2026-04-21|\.6-(?:flare|sunburst))?$/.test(model)) {
  if (m.input_text_tokens === null || m.input_image_tokens === null || m.output_tokens === null) return null;
  if (m.input_tokens !== null && m.input_text_tokens + m.input_image_tokens !== m.input_tokens) return null;
  // Image API calls in this app contain text only. GPT-Image-2 has no direct-API cache discount.
  // 2.6 estimates use uncached list rates until its cache breakdown is independently verified.
  return rounded((m.input_text_tokens * 5 + m.input_image_tokens * 8 + m.output_tokens * 30) / 1e6);
 }
 const rate = model === 'gpt-5.6-luna' ? [0.2, 0.02, 1.2] : model === 'gpt-5.6-terra' ? [2, 0.2, 12] : null;
 if (!rate || !['default', 'standard', null].includes(m.service_tier)) return null;
 const { input_tokens: input, output_tokens: output, cached_input_tokens: cached, cache_write_tokens: writes } = m;
 if (input === null || output === null || cached === null || writes === null || cached + writes > input) return null;
 const write30 = writes === 0 ? 0 : m.cache_write_30m_tokens;
 const write12 = writes === 0 ? 0 : m.cache_write_12h_tokens;
 if (write30 === null || write12 === null || write30 + write12 !== writes) return null;
 const long = input > 272000;
 const inputRate = rate[0] * (long ? 2 : 1), cachedRate = rate[1] * (long ? 2 : 1), outputRate = rate[2] * (long ? 1.5 : 1);
 return rounded(((input - cached - writes) * inputRate + cached * cachedRate + write30 * inputRate * 1.25 + write12 * inputRate * 2.5 + output * outputRate) / 1e6);
}
const rounded = (value: number) => Math.round(value * 1e9) / 1e9;

export function extractProviderMetadata(raw: any, response: Response | null, requestedModel: string, endpoint: string, durationMs: number): ProviderMetadata {
 const usage = raw?.usage, input = count(usage?.input_tokens), output = count(usage?.output_tokens);
 const details = usage?.input_tokens_details ?? usage?.input_token_details;
 const image = endpoint === 'images/generations';
 const imageInput = count(details?.image_tokens) ?? (image && input !== null ? count(input - (count(details?.text_tokens) ?? input)) : null);
 const textInput = count(details?.text_tokens) ?? (image && input !== null && imageInput !== null ? count(input - imageInput) : null);
 const metadata: ProviderMetadata = {
  status: response === null || raw === null ? 'unknown' : !response.ok || raw?.status === 'failed' ? 'failed' : raw?.status === 'incomplete' ? 'incomplete' : 'succeeded',
  model: identifier(raw?.model) ?? requestedModel,
  provider_request_id: identifier(response?.headers.get('x-request-id')), provider_response_id: identifier(raw?.id),
  http_status: response?.status ?? null, duration_ms: Math.max(0, Math.round(durationMs)), service_tier: identifier(raw?.service_tier),
  input_tokens: input, output_tokens: output, total_tokens: count(usage?.total_tokens) ?? (input !== null && output !== null ? input + output : null),
  cached_input_tokens: count(details?.cached_tokens ?? usage?.cached_tokens), cache_write_tokens: count(details?.cache_write_tokens),
  cache_write_30m_tokens: count(details?.cache_write_tokens_details?.ttl_30m_tokens), cache_write_12h_tokens: count(details?.cache_write_tokens_details?.ttl_12h_tokens),
  input_text_tokens: textInput, input_image_tokens: imageInput,
  input_audio_tokens: count(details?.audio_tokens), output_reasoning_tokens: count(usage?.output_tokens_details?.reasoning_tokens),
  audio_seconds: usage?.type === 'duration' ? seconds(usage.seconds) : null,
  image_count: image && response?.ok && Array.isArray(raw?.data) ? raw.data.filter((item: any) => typeof item?.b64_json === 'string' || typeof item?.url === 'string').length : null,
  estimated_cost_usd: null, pricing_version: PRICING_VERSION
 };
 metadata.estimated_cost_usd = estimateCostUsd(metadata.model ?? requestedModel, endpoint, metadata);
 return metadata;
}

async function defaultRpc(name: string, body: unknown) {
 const base = Deno.env.get('SUPABASE_URL'), key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if (!base || !key) throw Error('AI_ACCOUNTING_UNAVAILABLE');
 const response = await fetch(`${base}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
 if (!response.ok) throw Error('AI_ACCOUNTING_UNAVAILABLE');
 return response.status === 204 ? null : response.json();
}

export class ProviderMeter {
 private attempts: ProviderMetadata[] = [];
 private nextAttempt = 0;
 private persisted: boolean;
 private persistenceEnabled: boolean;
 private context: Context;
 private rpc: Rpc;
 constructor(context: Context, rpc: Rpc = defaultRpc) {
  this.context = context; this.rpc = rpc;
  // Deploy safely before the additive migration exists. Enable only after SQL verification.
  this.persistenceEnabled = Deno.env.get('ALM_PROVIDER_TELEMETRY') === 'true';
  this.persisted = this.persistenceEnabled;
 }
 async call(url: string, init: RequestInit): Promise<{ response: Response; raw: any }> {
  const target = new URL(url), endpoint = target.pathname.replace(/^\/v1\//, '');
  if (target.origin !== 'https://api.openai.com' || !['responses','images/generations','audio/transcriptions'].includes(endpoint)) throw Error('UNMETERED_PROVIDER_ENDPOINT');
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : null;
  const model = identifier(body?.model ?? (init.body instanceof FormData ? init.body.get('model') : null));
  if (!model) throw Error('INVALID_PROVIDER_MODEL');
  // Defense in depth: no Responses call can silently regain the default storage behavior.
  if (endpoint === 'responses') init = { ...init, body: JSON.stringify({ ...body, store: false }) };
  const attempt = ++this.nextAttempt, { requestId, scope, recipeId, stepNumber } = this.context;
  if (this.persistenceEnabled) await this.rpc('start_provider_attempt', { p_request: requestId, p_attempt: attempt, p_scope: scope, p_endpoint: endpoint, p_model: model, p_recipe: recipeId ?? null, p_step: stepNumber ?? null });
  const started = Date.now(); let response: Response | null = null, raw: any = null;
  try {
   response = await fetch(url, init);
   raw = await response.json().catch(() => null);
  } catch (error) {
   await this.record(attempt, extractProviderMetadata(null, null, model, endpoint, Date.now() - started));
   throw error;
  }
  await this.record(attempt, extractProviderMetadata(raw, response, model, endpoint, Date.now() - started));
  return { response, raw: raw ?? {} };
 }
 private async record(attempt: number, metadata: ProviderMetadata) {
  this.attempts.push(metadata);
  if (!this.persistenceEnabled) return;
  const body = { p_request: this.context.requestId, p_attempt: attempt, p_scope: this.context.scope, p_metadata: metadata };
  // Only retry the metadata write. Never repeat a paid provider call on a telemetry error.
  try { await this.rpc('finish_provider_attempt', body); }
  catch { try { await this.rpc('finish_provider_attempt', body); } catch { this.persisted = false; console.error('ai_accounting_finalize_failed', this.context.requestId, attempt); } }
 }
 summary() {
  const sum = (key: keyof ProviderMetadata): Counter => this.attempts.length && this.attempts.every(a => typeof a[key] === 'number') ? rounded(this.attempts.reduce((n, a) => n + (a[key] as number), 0)) : null;
  const input = sum('input_tokens'), output = sum('output_tokens'), audio = sum('audio_seconds'), cost = sum('estimated_cost_usd');
  return {
   usage: { input_tokens: input, output_tokens: output, total_tokens: sum('total_tokens'), cached_tokens: sum('cached_input_tokens'), seconds: audio, inputTokens: input, outputTokens: output, imageCount: sum('image_count') },
   accounting: { attempts: this.attempts.length, usageComplete: this.attempts.length > 0 && this.attempts.every(a => (a.input_tokens !== null && a.output_tokens !== null) || a.audio_seconds !== null), costComplete: cost !== null, estimatedCostUsd: cost, currency: 'USD', pricingVersion: PRICING_VERSION, persistenceEnabled: this.persistenceEnabled, persisted: this.persisted }
  };
 }
 async decorate(response: Response): Promise<Response> {
  if (!response.headers.get('content-type')?.includes('application/json')) return response;
  const payload = await response.json();
  return Response.json({ ...payload, ...this.summary() }, { status: response.status, headers: response.headers });
 }
}
