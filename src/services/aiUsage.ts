import { isAccountCleanupPaused } from './accountStorage';
const KEY = 'chef:ai-usage:v1';
export type AiUsageEvent = {
  at: string; operation: string; durationMs: number; success: boolean;
  inputTokens?: number | null; outputTokens?: number | null; imageCount?: number | null;
  attempts?: number | null; estimatedCostUsd?: number | null; pricingVersion?: string;
  model?: string; serverRecorded?: boolean;
};
const count = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

/** Local diagnostics only. The server ledger is the authoritative account record. */
export function recordAiUsage(event: Omit<AiUsageEvent, 'at'>) {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    const items: AiUsageEvent[] = Array.isArray(raw) ? raw : [];
    // Never persist prompts, recipe content, photographs, email addresses or tokens.
    items.push({ ...event, at: new Date().toISOString() });
    localStorage.setItem(KEY, JSON.stringify(items.slice(-500)));
  } catch { /* Metrics never block the requested operation. */ }
}

export function usageAccount(): string | null {
  try { return localStorage.getItem('alm:active-account'); } catch { return null; }
}

export function recordAiPayload(operation: string, payload: unknown, durationMs: number, success: boolean, account: string | null) {
  // An operation finishing after sign-out must not write into the next account.
  if (account !== usageAccount()) return;
  try { if (isAccountCleanupPaused(account)) return; } catch { return; }
  const data = object(payload), usage = object(data.usage), accounting = object(data.accounting), meta = object(data.meta);
  const model = typeof meta.model === 'string' ? meta.model : typeof data.model === 'string' ? data.model : undefined;
  recordAiUsage({
    operation, durationMs: Math.max(0, Math.round(durationMs)), success,
    inputTokens: count(usage.input_tokens ?? usage.inputTokens ?? usage.prompt_tokens),
    outputTokens: count(usage.output_tokens ?? usage.outputTokens ?? usage.completion_tokens),
    imageCount: success && (typeof data.imageBase64 === 'string' || typeof data.imageUrl === 'string') ? 1 : null,
    attempts: count(accounting.attempts),
    estimatedCostUsd: accounting.costComplete === true ? count(accounting.estimatedCostUsd) : null,
    pricingVersion: typeof accounting.pricingVersion === 'string' ? accounting.pricingVersion.slice(0, 80) : undefined,
    model: model?.slice(0, 100), serverRecorded: accounting.persisted === true
  });
}

export function getAiUsageSummary() {
  let items: AiUsageEvent[] = [];
  try { const raw = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(raw)) items = raw; } catch { /* Empty local diagnostics. */ }
  const result = { calls: 0, durationMs: 0, inputTokens: 0 as number | null, outputTokens: 0 as number | null,
    knownInputTokens: 0, knownOutputTokens: 0, unknownUsageCalls: 0, images: 0, errors: 0,
    estimatedCostUsd: 0 as number | null, knownEstimatedCostUsd: 0, unknownCostCalls: 0, serverRecordedCalls: 0 };
  for (const event of items) {
    if (!event || typeof event !== 'object') continue;
    result.calls++;
    result.durationMs += count(event.durationMs) ?? 0;
    const input = count(event.inputTokens), output = count(event.outputTokens), cost = count(event.estimatedCostUsd);
    result.knownInputTokens += input ?? 0; result.knownOutputTokens += output ?? 0;
    result.knownEstimatedCostUsd += cost ?? 0;
    if (input === null || output === null) result.unknownUsageCalls++;
    if (input === null) result.inputTokens = null;
    else if (result.inputTokens !== null) result.inputTokens += input;
    if (output === null) result.outputTokens = null;
    else if (result.outputTokens !== null) result.outputTokens += output;
    if (cost === null) { result.estimatedCostUsd = null; result.unknownCostCalls++; }
    else if (result.estimatedCostUsd !== null) result.estimatedCostUsd += cost;
    result.images += count(event.imageCount) ?? 0;
    if (!event.success) result.errors++;
    if (event.serverRecorded) result.serverRecordedCalls++;
  }
  return result;
}
