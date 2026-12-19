import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { r as isTextModel } from "./models-uSRRu7hy.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ask.functions-E8zba2VE.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var ABSENT = "В предоставленных документах эта информация не обнаружена";
var cache = /* @__PURE__ */ new Map();
var SYSTEM = [
	"Ты — помощник по поиску информации в документах.",
	"Отвечай исключительно на основе переданных фрагментов документов.",
	"Не используй внешние знания и не додумывай отсутствующие сведения.",
	"Указывай, на основании какого документа и фрагмента сделан вывод.",
	`Если ответа в переданных фрагментах нет, прямо сообщи: "${ABSENT}".`,
	"Если информация неоднозначна или противоречива, укажи на это.",
	"Не выдавай предположения за факты.",
	"Язык ответа — русский. Ссылки на фрагменты пиши как [n]."
].join("\n");
function readKey(data) {
	if (!data || typeof data !== "object") throw new Error("Некорректный запрос");
	const apiKey = data.apiKey;
	if (typeof apiKey !== "string") throw new Error("Некорректный запрос");
	const trimmed = apiKey.trim();
	if (trimmed.length < 8 || trimmed.length > 300) throw new Error("Некорректный ключ");
	return trimmed;
}
function asInput(data) {
	const apiKey = readKey(data);
	const source = data;
	if (typeof source.model !== "string" || typeof source.query !== "string") throw new Error("Некорректный запрос");
	const model = source.model.trim();
	const query = source.query.trim();
	if (!isTextModel(model)) throw new Error("Некорректная модель");
	if (query.length < 3 || query.length > 500) throw new Error("Слишком короткий или длинный запрос");
	if (!Array.isArray(source.passages) || source.passages.length < 1 || source.passages.length > 4) throw new Error("Нет фрагментов для сверки");
	return {
		apiKey,
		model,
		query,
		passages: source.passages.map((item) => {
			if (!item || typeof item !== "object") throw new Error("Некорректный фрагмент");
			const passage = item;
			if (typeof passage.n !== "number" || typeof passage.file !== "string" || typeof passage.locator !== "string" || typeof passage.text !== "string") throw new Error("Некорректный фрагмент");
			return {
				n: passage.n,
				file: passage.file.slice(0, 180),
				locator: passage.locator.slice(0, 80),
				text: passage.text.slice(0, 1200),
				later: Boolean(passage.later)
			};
		})
	};
}
function cacheKey(input) {
	return `${input.model}|${input.query.toLowerCase()}|${input.passages.map((passage) => `${passage.n}:${passage.text}`).join("|")}`;
}
function remember(key, value) {
	if (cache.size >= 40) {
		const oldest = cache.keys().next().value;
		if (oldest) cache.delete(oldest);
	}
	cache.set(key, value);
}
function readContent(content) {
	if (typeof content === "string") return content.trim();
	if (!Array.isArray(content)) return "";
	return content.map((part) => {
		if (typeof part === "string") return part;
		if (part && typeof part === "object" && typeof part.text === "string") return part.text;
		return "";
	}).join("").trim();
}
function interpret(answer, count) {
	let text = answer.replace(/【(\d+)】/g, "[$1]").replace(/[ \t]+\n/g, "\n").trim();
	text = text.replace(/\[(\d+)\]/g, (match, digit) => {
		const n = Number(digit);
		return n >= 1 && n <= count ? match : "";
	});
	if (/не обнаружена|информация отсутствует/i.test(text)) return {
		abstain: true,
		answer: text.includes(ABSENT) ? text : ABSENT
	};
	return {
		abstain: false,
		answer: text.slice(0, 1600)
	};
}
async function complete(apiKey, model, query, passages) {
	const context = passages.map((passage) => `[${passage.n}] ${passage.file}, ${passage.locator}\n${passage.text}`).join("\n\n");
	const response = await fetch("https://api.x.ai/v1/chat/completions", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${apiKey}`
		},
		signal: AbortSignal.timeout(28e3),
		body: JSON.stringify({
			model,
			temperature: 0,
			max_completion_tokens: 800,
			messages: [{
				role: "system",
				content: SYSTEM
			}, {
				role: "user",
				content: `Вопрос: ${query}\n\nФрагменты:\n${context}`
			}]
		})
	});
	const body = await response.json().catch(() => null);
	return {
		status: response.status,
		body
	};
}
function errorText(body) {
	if (!body || typeof body !== "object") return "";
	const error = body.error;
	if (typeof error === "string") return error;
	if (error && typeof error === "object" && typeof error.message === "string") return error.message;
	return "";
}
function keyRejected(status, message) {
	if (status === 401 || status === 403) return true;
	return status === 400 && /api key|incorrect|unauthorized|invalid/i.test(message);
}
var probeXai_createServerFn_handler = createServerRpc({
	id: "dfc5ef9ec01279605f001bbbbc8607e8c1dc4bb8533736a4444d51f4f11fa779",
	name: "probeXai",
	filename: "src/lib/archive/ask.functions.ts"
}, (opts) => probeXai.__executeServer(opts));
var probeXai = createServerFn({ method: "POST" }).validator((data) => ({ apiKey: readKey(data) })).handler(probeXai_createServerFn_handler, async ({ data }) => {
	try {
		const response = await fetch("https://api.x.ai/v1/models", {
			headers: { Authorization: `Bearer ${data.apiKey}` },
			signal: AbortSignal.timeout(15e3)
		});
		const body = await response.json().catch(() => null);
		if (keyRejected(response.status, errorText(body))) return {
			ok: false,
			error: "Ключ не принят"
		};
		if (response.status === 429) return {
			ok: false,
			error: "xAI ограничил частоту запросов"
		};
		if (!response.ok) return {
			ok: false,
			error: "xAI не ответил на проверку ключа"
		};
		return {
			ok: true,
			models: (body?.data ?? []).map((item) => item.id ?? "").filter((id) => isTextModel(id))
		};
	} catch {
		return {
			ok: false,
			error: "Нет связи с xAI"
		};
	}
});
var askArchive_createServerFn_handler = createServerRpc({
	id: "6592a9274140e8046589cac0825a64afdc3555eb77e3963fa7612fa1f0a5f131",
	name: "askArchive",
	filename: "src/lib/archive/ask.functions.ts"
}, (opts) => askArchive.__executeServer(opts));
var askArchive = createServerFn({ method: "POST" }).validator((data) => asInput(data)).handler(askArchive_createServerFn_handler, async ({ data }) => {
	const key = cacheKey(data);
	const cached = cache.get(key);
	if (cached) return cached;
	try {
		const { status, body } = await complete(data.apiKey, data.model, data.query, data.passages);
		const message = errorText(body);
		if (keyRejected(status, message)) return {
			ok: false,
			error: "Ключ не принят. Проверьте его в окне API-ключа."
		};
		if (status === 429) return {
			ok: false,
			error: "xAI ограничил частоту запросов. Повторите через минуту."
		};
		if (status === 404 || status >= 400 && /model/i.test(message)) return {
			ok: false,
			error: "Эта модель недоступна для ключа. Выберите другую в окне API-ключа."
		};
		if (status >= 400 || !body) return {
			ok: false,
			error: "Запрос к xAI не прошёл. Цитаты справа можно читать отдельно."
		};
		const content = readContent(body.choices?.[0]?.message?.content);
		if (!content) return {
			ok: false,
			error: "Модель не вернула текст ответа."
		};
		const grounded = interpret(content, data.passages.length);
		const result = {
			ok: true,
			abstain: grounded.abstain,
			answer: grounded.answer,
			model: data.model
		};
		remember(key, result);
		return result;
	} catch {
		return {
			ok: false,
			error: "Связь с xAI прервалась. Фрагменты поиска сохранены справа."
		};
	}
});
//#endregion
export { askArchive_createServerFn_handler, probeXai_createServerFn_handler };
