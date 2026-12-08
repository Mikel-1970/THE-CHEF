import type { ProviderMeter } from "../_shared/provider-metering.ts";
import { imageGenerationOptions } from "../_shared/image-model.ts";
import { paidAccess } from "../_shared/paid-access.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'npm:@supabase/supabase-js@2.116.0';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY")?.trim();
const TRANSCRIBE_MODEL = "gpt-transcribe";
const VISION_MODEL = "gpt-5.6-luna";
const ALLOWED_PUBLIC_KEYS = new Set([
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ydG1lcHluemN6ZmRkZGR2b2hoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgzODI0MTEsImV4cCI6MjEwMzk1ODQxMX0.tk_MBFTR-DTFBIlX51raW5Ow-S5DgVZ58L_2yF20dWY",
  "sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8"
]);

async function handleRequest(req: Request, meter: ProviderMeter): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);

  const suppliedKey = req.headers.get("apikey")?.trim();
  if (!suppliedKey || !ALLOWED_PUBLIC_KEYS.has(suppliedKey)) return json({ error: "AUTH_ERROR" }, 401);
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'AUTH_REQUIRED' }, 401);
  try {
    const client = createClient(Deno.env.get('SUPABASE_URL') ?? '', suppliedKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error } = await client.auth.getUser(token);
    if (error || !user || user.is_anonymous) return json({ error: 'AUTH_REQUIRED' }, 401);
  } catch { return json({ error: 'AUTH_UNAVAILABLE' }, 503); }
  if (!OPENAI_API_KEY) return json({ error: "OPENAI_NOT_CONFIGURED" }, 503);

  const path = new URL(req.url).pathname;
  try {
    const limit = path.endsWith('/transcribe') ? 25 * 1024 * 1024 : 10 * 1024 * 1024;
    const bounded = await boundedRequest(req, limit);
    if (!bounded) return json({ error: 'REQUEST_TOO_LARGE' }, 413);
    req = bounded;
    if (path.endsWith("/image")) return await generateImage(req, meter);
    if (path.endsWith("/transcribe")) return await transcribe(req, meter);
    if (path.endsWith("/evaluate-dish")) return await evaluateDish(req, meter);
    return json({ error: "UNKNOWN_OPERATION" }, 404);
  } catch (error) {
    console.error("chef-media failed", { operation: path.split('/').pop(), kind: error instanceof Error ? error.name : 'unknown' });
    return json({ error: "MEDIA_FAILED" }, 502);
  }
}

async function generateImage(req: Request, meter: ProviderMeter) {
  const body = await req.json().catch(() => ({}));
  const recipe = body?.recipe ?? {};
  const title = clean(recipe.title) || "plato gastronómico";
  const description = clean(recipe.description);
  const cuisine = clean(recipe.cuisine);
  const style = clean(recipe.style);
  const ingredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients.slice(0, 10).map((item: any) => clean(item?.name)).filter(Boolean).join(", ")
    : "";

  const prompt = [
    `Fotografía gastronómica realista del plato completo: ${title}.`,
    `El protagonista visual debe ser inequívocamente el ingrediente o producto principal del nombre del plato. Si el título contiene un pescado, carne, marisco, pasta, arroz u otro producto principal, ese producto debe ocupar el centro del emplatado y ser lo primero que se perciba.`,
    `No conviertas una guarnición, salsa, tomate, hierba, falso caviar, decoración o ingrediente secundario en el sujeto principal salvo que el propio título indique claramente que ese es el plato principal.`,
    description ? `Descripción: ${description}.` : "",
    cuisine ? `Cocina: ${cuisine}.` : "",
    style ? `Estilo culinario: ${style}.` : "",
    ingredients ? `Ingredientes visibles coherentes: ${ingredients}.` : "",
    "Representa el plato ya cocinado y emplatado, no ingredientes sueltos ni una naturaleza muerta. Emplatado apetecible y reproducible, aspecto natural, luz cálida, fondo discreto, plano tres cuartos.",
    "Sin texto, sin letras, sin logotipos, sin manos, sin utensilios imposibles ni ingredientes ajenos a la receta."
  ].filter(Boolean).join(" ");

  const imageOptions = imageGenerationOptions(prompt), IMAGE_MODEL = imageOptions.model;
  const { response, raw } = await meter.call("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { "Authorization": `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(imageOptions),
    signal: AbortSignal.timeout(120_000)
  });
  if (!response.ok) throw new Error(raw?.error?.message || `OpenAI image error ${response.status}`);
  const item = Array.isArray(raw?.data) ? raw.data[0] : undefined;
  if (typeof item?.b64_json === "string" && item.b64_json) return json({ imageBase64: item.b64_json, mimeType: "image/webp", model: IMAGE_MODEL });
  if (typeof item?.url === "string" && item.url) return json({ imageUrl: item.url, model: IMAGE_MODEL });
  throw new Error("La API de imagen no devolvió una imagen utilizable.");
}

async function transcribe(req: Request, meter: ProviderMeter) {
  const input = await req.formData();
  const audio = input.get("audio");
  if (!(audio instanceof File)) return json({ error: "MISSING_AUDIO" }, 400);
  if (!audio.size || audio.size > 20 * 1024 * 1024 || !audio.type.startsWith('audio/')) return json({ error: 'INVALID_AUDIO' }, 400);
  const form = new FormData();
  form.append("file", audio, audio.name || "dictado.webm");
  form.append("model", TRANSCRIBE_MODEL);
  form.append("language", languageOf(input.get('language')));
  form.append("prompt", "Dictado para una aplicación de cocina. Conserva nombres de ingredientes, cantidades y unidades. Separa claramente listas de ingredientes cuando proceda.");
  const { response, raw } = await meter.call("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` }, body: form, signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(raw?.error?.message || `OpenAI transcription error ${response.status}`);
  const text = typeof raw?.text === "string" ? raw.text.trim() : "";
  if (!text) throw new Error("La transcripción llegó vacía.");
  return json({ text, model: TRANSCRIBE_MODEL });
}

async function evaluateDish(req: Request, meter: ProviderMeter) {
  const body = await req.json().catch(() => ({}));
  const imageBase64 = typeof body?.imageBase64 === "string" ? body.imageBase64 : "";
  const mimeType = typeof body?.mimeType === "string" ? body.mimeType : "image/jpeg";
  const recipe = body?.recipe ?? {};
  if (!imageBase64) return json({ error: "MISSING_IMAGE" }, 400);
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType) || imageBase64.length > 8 * 1024 * 1024 || !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) return json({ error: 'INVALID_IMAGE' }, 400);
  const recipeSummary = { title: clean(recipe.title), description: clean(recipe.description), style: clean(recipe.style), cuisine: clean(recipe.cuisine), criticalPoints: Array.isArray(recipe.criticalPoints) ? recipe.criticalPoints.slice(0, 8).map(clean).filter(Boolean) : [], steps: Array.isArray(recipe.steps) ? recipe.steps.slice(0, 12).map((step: any) => ({ instruction: clean(step?.instruction), cue: clean(step?.cue) })) : [] };
  const schema = { type: "object", properties: { score: { type: "number", minimum: 0, maximum: 10 }, verdict: { type: "string", enum: ["excelente", "muy_bien", "bien", "mejorable"] }, summary: { type: "string" }, strengths: { type: "array", items: { type: "string" }, maxItems: 3 }, improvements: { type: "array", items: { type: "string" }, maxItems: 3 } }, required: ["score", "verdict", "summary", "strengths", "improvements"], additionalProperties: false };
  const prompt = "Evalúa la foto final de un plato cocinado por un usuario. Compara lo visible con el resultado razonablemente esperable para la receta. Valora presentación, color, cocción aparente, textura visible y coherencia con el plato. No inventes sabores ni aspectos que no puedan verse. Sé positivo pero útil: si algo es mejorable, da indicaciones concretas y breves. Si el resultado es excelente, celébralo sin exagerar.";
  const { response, raw } = await meter.call("https://api.openai.com/v1/responses", { method: "POST", headers: { "Authorization": `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: VISION_MODEL, store: false, reasoning: { effort: "none" }, input: [{ role: "user", content: [{ type: "input_text", text: `${prompt} Responde en el idioma ${languageOf(body.language)} conservando los enums del esquema.\n\nReceta: ${JSON.stringify(recipeSummary)}` }, { type: "input_image", image_url: `data:${mimeType};base64,${imageBase64}` }] }], text: { format: { type: "json_schema", name: "dish_evaluation", strict: true, schema } }, max_output_tokens: 700 }), signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(raw?.error?.message || `OpenAI vision error ${response.status}`);
  const outputText = extractOutputText(raw);
  if (!outputText) throw new Error("La evaluación visual llegó vacía.");
  return json({ evaluation: JSON.parse(outputText), model: VISION_MODEL });
}

function extractOutputText(raw: any): string { if (typeof raw?.output_text === "string" && raw.output_text.trim()) return raw.output_text.trim(); if (!Array.isArray(raw?.output)) return ""; for (const item of raw.output) for (const content of item?.content ?? []) if (content?.type === "output_text" && typeof content?.text === "string") return content.text.trim(); return ""; }
function languageOf(value: unknown): string { return typeof value === 'string' && ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh'].includes(value) ? value : 'es'; }
async function boundedRequest(req: Request, limit: number): Promise<Request | undefined> {
  if (Number(req.headers.get('content-length')) > limit) return undefined;
  const reader = req.body?.getReader();
  if (!reader) return req;
  const parts: Uint8Array[] = []; let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); return undefined; }
    parts.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  return new Request(req.url, { method: req.method, headers: req.headers, body: bytes });
}
function clean(value: unknown): string { return typeof value === "string" ? value.trim().slice(0, 500) : ""; }
function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }); }


Deno.serve((request: Request) => paidAccess(request, handleRequest));
