//#region node_modules/.nitro/vite/services/ssr/assets/models-uSRRu7hy.js
/** Text models from https://docs.x.ai/developers/models (fetched 2026-12-16). */
var DOCUMENTED_TEXT_MODELS = [
	"grok-4.7",
	"grok-4.6",
	"grok-4.5",
	"grok-4.3",
	"grok-4.20-0309-non-reasoning",
	"grok-4.20-0309-reasoning"
];
var DEFAULT_TEXT_MODEL = DOCUMENTED_TEXT_MODELS[0];
function isTextModel(id) {
	return /^grok-[a-z0-9][a-z0-9._-]{0,64}$/i.test(id) && !/imagine|voice|video|image|tts|speech/i.test(id);
}
//#endregion
export { DOCUMENTED_TEXT_MODELS as n, isTextModel as r, DEFAULT_TEXT_MODEL as t };
