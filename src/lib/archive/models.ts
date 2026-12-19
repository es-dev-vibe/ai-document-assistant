/** Text models from https://docs.x.ai/developers/models (fetched 2026-12-16). */
export const DOCUMENTED_TEXT_MODELS = [
  "grok-4.7",
  "grok-4.6",
  "grok-4.5",
  "grok-4.3",
  "grok-4.20-0309-non-reasoning",
  "grok-4.20-0309-reasoning",
] as const;

export const DEFAULT_TEXT_MODEL = DOCUMENTED_TEXT_MODELS[0];

export function isTextModel(id: string): boolean {
  return /^grok-[a-z0-9][a-z0-9._-]{0,64}$/i.test(id) && !/imagine|voice|video|image|tts|speech/i.test(id);
}
