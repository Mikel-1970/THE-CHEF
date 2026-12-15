/** The current model remains the default until a paid smoke/quality check is approved. */
const ALLOWED_MODELS = new Set(['gpt-image-2','gpt-image-2.6-flare','gpt-image-2.6-sunburst']);
export function imageGenerationOptions(prompt: string) {
 const model = Deno.env.get('ALM_IMAGE_MODEL')?.trim() || 'gpt-image-2';
 if (!ALLOWED_MODELS.has(model)) throw Error('IMAGE_MODEL_CONFIGURATION_INVALID');
 const options: { model: string; prompt: string; size: string; quality: string; output_format: string; output_compression: number; n: number; complexity?: string } = {
  model, prompt, size: '1024x1024', quality: 'low', output_format: 'webp', output_compression: 78, n: 1
 };
 if (model.startsWith('gpt-image-2.6-')) {
  const complexity = Deno.env.get('ALM_IMAGE_COMPLEXITY')?.trim() || 'high';
  if (!['low','medium','high'].includes(complexity)) throw Error('IMAGE_COMPLEXITY_CONFIGURATION_INVALID');
  options.complexity = complexity;
 }
 return options;
}
