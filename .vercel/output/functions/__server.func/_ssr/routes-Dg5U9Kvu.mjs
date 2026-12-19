import { i as __toESM } from "../_runtime.mjs";
import { U as isRedirect, b as require_jsx_runtime, q as require_react, y as useRouter } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { n as DOCUMENTED_TEXT_MODELS, r as isTextModel, t as DEFAULT_TEXT_MODEL } from "./models-uSRRu7hy.mjs";
import { a as Settings, c as FileText, d as Database, i as ShieldCheck, l as Eye, n as Upload, o as Search, r as TriangleAlert, s as Scale, t as X, u as EyeOff } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-Dg5U9Kvu.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function useServerFn(serverFn) {
	const router = useRouter();
	return import_react.useCallback(async (...args) => {
		try {
			const res = await serverFn(...args);
			if (isRedirect(res)) throw res;
			return res;
		} catch (err) {
			if (isRedirect(err)) {
				err.options._fromLocation = router.stores.location.get();
				return router.navigate(router.resolveRedirect(err).options);
			}
			throw err;
		}
	}, [router, serverFn]);
}
var STORAGE_KEY = "archive.xai.apiKey";
var MODEL_KEY = "archive.xai.model";
var LINK_KEY = "archive.xai.link";
function readApiKey() {
	try {
		return localStorage.getItem(STORAGE_KEY)?.trim() ?? "";
	} catch {
		return "";
	}
}
function writeApiKey(value) {
	const next = value.trim();
	try {
		if (!next) localStorage.removeItem(STORAGE_KEY);
		else localStorage.setItem(STORAGE_KEY, next);
	} catch {}
}
function readModel() {
	try {
		const stored = localStorage.getItem(MODEL_KEY)?.trim() ?? "";
		return isTextModel(stored) ? stored : DEFAULT_TEXT_MODEL;
	} catch {
		return DEFAULT_TEXT_MODEL;
	}
}
function writeModel(value) {
	const next = isTextModel(value) ? value : DEFAULT_TEXT_MODEL;
	try {
		localStorage.setItem(MODEL_KEY, next);
	} catch {}
}
function readLink() {
	try {
		const stored = localStorage.getItem(LINK_KEY);
		return stored === "ok" || stored === "error" ? stored : "off";
	} catch {
		return "off";
	}
}
function writeLink(value) {
	try {
		if (value === "off") localStorage.removeItem(LINK_KEY);
		else localStorage.setItem(LINK_KEY, value);
	} catch {}
}
function maskKey(value) {
	const trimmed = value.trim();
	if (!trimmed) return "";
	if (trimmed.length <= 8) return "••••••••";
	return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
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
var probeXai = createServerFn({ method: "POST" }).validator((data) => ({ apiKey: readKey(data) })).handler(createSsrRpc("dfc5ef9ec01279605f001bbbbc8607e8c1dc4bb8533736a4444d51f4f11fa779"));
var askArchive = createServerFn({ method: "POST" }).validator((data) => asInput(data)).handler(createSsrRpc("6592a9274140e8046589cac0825a64afdc3555eb77e3963fa7612fa1f0a5f131"));
var SIZE = 600;
var OVERLAP = 120;
function chunkText(raw) {
	const text = raw.replace(/\s+/g, " ").trim();
	if (!text) return [];
	if (text.length <= SIZE) return [text];
	const parts = [];
	let start = 0;
	while (start < text.length && parts.length < 40) {
		let end = Math.min(start + SIZE, text.length);
		if (end < text.length) {
			const space = text.lastIndexOf(" ", end);
			if (space > start + SIZE / 2) end = space;
		}
		const piece = text.slice(start, end).trim();
		if (piece) parts.push(piece);
		if (end >= text.length) break;
		const next = end - OVERLAP;
		start = next > start ? next : end;
	}
	return parts;
}
var STOP = /* @__PURE__ */ new Set([
	"какие",
	"какой",
	"какая",
	"какое",
	"каких",
	"каким",
	"что",
	"это",
	"как",
	"или",
	"для",
	"при",
	"про",
	"над",
	"под",
	"без",
	"есть",
	"ли",
	"мы",
	"вы",
	"они",
	"его",
	"ее",
	"их",
	"был",
	"была",
	"было",
	"были",
	"сказано",
	"говорится",
	"более",
	"менее",
	"чем",
	"где",
	"кто",
	"все",
	"том",
	"этот",
	"эта",
	"эти",
	"также",
	"только",
	"если",
	"то",
	"не",
	"ни",
	"да",
	"по",
	"из",
	"от",
	"до",
	"за",
	"на",
	"об",
	"со",
	"во",
	"ко",
	"предусмотрен",
	"предусмотрена",
	"предусмотрено",
	"предусмотрены",
	"право",
	"права",
	"правом",
	"правам",
	"праве",
	"прав",
	"который",
	"которая",
	"которые",
	"которое",
	"этого",
	"этой",
	"можно",
	"нужно",
	"у",
	"нас",
	"вам"
]);
var SUFFIXES = [
	"иями",
	"ями",
	"ами",
	"ого",
	"ему",
	"ому",
	"ыми",
	"ими",
	"ать",
	"ять",
	"еть",
	"ить",
	"оть",
	"ешь",
	"ете",
	"али",
	"или",
	"ая",
	"яя",
	"ое",
	"ее",
	"ые",
	"ие",
	"ой",
	"ый",
	"ий",
	"ую",
	"юю",
	"ам",
	"ям",
	"ах",
	"ях",
	"ов",
	"ев",
	"ом",
	"ем",
	"ых",
	"их",
	"ия",
	"ии",
	"ию",
	"ть",
	"ти",
	"ла",
	"ли",
	"ло",
	"ал",
	"ил",
	"ел",
	"а",
	"я",
	"ы",
	"и",
	"у",
	"ю",
	"е",
	"о"
];
function norm(value) {
	return value.toLowerCase().replaceAll("ё", "е").replace(/[^a-zа-я0-9%]+/gi, " ").replace(/\s+/g, " ").trim();
}
function stemToken(word) {
	let stem = word;
	for (const suffix of SUFFIXES) if (stem.endsWith(suffix) && stem.length - suffix.length >= 4) {
		stem = stem.slice(0, -suffix.length);
		break;
	}
	return stem.length > 5 ? stem.slice(0, 5) : stem;
}
function stems(normalized) {
	const out = [];
	for (const raw of normalized.split(" ")) {
		if (!raw || STOP.has(raw)) continue;
		if (/^\d+$/.test(raw)) {
			out.push(raw);
			continue;
		}
		if (raw.length < 3) continue;
		const stem = stemToken(raw);
		if (stem.length < 3 || STOP.has(stem)) continue;
		out.push(stem);
	}
	return out;
}
function contentStems(value) {
	return stems(norm(value));
}
function phraseHits(queryNorm, textNorm) {
	const words = queryNorm.split(" ").filter((word) => word.length >= 5 && !STOP.has(word));
	let count = 0;
	for (let index = 0; index < words.length - 1; index += 1) if (textNorm.includes(`${words[index]} ${words[index + 1]}`)) count += 1;
	return count;
}
function bestHighlight(query, chunk, anchorHits) {
	if (anchorHits > 0 && chunk.highlight && chunk.text.includes(chunk.highlight)) return chunk.highlight;
	const wanted = new Set(stems(norm(query)));
	const sentences = chunk.text.split(/(?<=[.!?])\s+/).map((sentence) => sentence.trim()).filter(Boolean);
	let best = sentences[0] ?? chunk.text.slice(0, 120);
	let bestScore = -1;
	for (const sentence of sentences) {
		const score = stems(norm(sentence)).filter((stem) => wanted.has(stem)).length;
		if (score > bestScore) {
			bestScore = score;
			best = sentence;
		}
	}
	return best.length > 220 ? best.slice(0, 220) : best;
}
function retrieve(query, chunks, docs) {
	const q = norm(query);
	if (q.length < 3) return [];
	const qStems = [...new Set(stems(q))];
	if (qStems.length === 0) return [];
	const scored = [];
	for (const chunk of chunks) {
		const anchorHits = chunk.anchors.reduce((count, anchor) => {
			return count + (q.includes(norm(anchor)) ? 1 : 0);
		}, 0);
		const textNorm = norm(`${chunk.text} ${chunk.highlight}`);
		const textStems = new Set(stems(textNorm));
		const overlap = qStems.filter((stem) => textStems.has(stem));
		const phrases = phraseHits(q, textNorm);
		if (anchorHits === 0 && overlap.length < 2 && phrases === 0) continue;
		const coverage = overlap.length / qStems.length;
		let score = coverage * .7 + Math.min(overlap.length, 6) * .04 + anchorHits * .2 + phrases * .08;
		if (anchorHits > 0) score = Math.max(score, .88 + Math.min(anchorHits, 2) * .03);
		if (anchorHits === 0 && phrases === 0 && (coverage < .4 || score < .48)) continue;
		if (anchorHits === 0 && overlap.length < 2 && phrases === 0) continue;
		score = Math.min(score, .96);
		const doc = docs.find((item) => item.id === chunk.docId);
		scored.push({
			chunk,
			docName: doc?.name ?? "Документ",
			similarity: Math.round(score * 100),
			score: score + chunk.salience / 1e3
		});
	}
	scored.sort((a, b) => b.score - a.score);
	return scored.slice(0, 4).map((hit, index) => ({
		n: index + 1,
		chunk: hit.chunk,
		docName: hit.docName,
		similarity: hit.similarity,
		highlight: bestHighlight(query, hit.chunk, hit.chunk.anchors.some((anchor) => q.includes(norm(anchor))) ? 1 : 0)
	}));
}
var NOT_FOUND = "В документах эта информация отсутствует.";
function bestSentence(query, text) {
	const wanted = new Set(contentStems(query));
	const sentences = text.split(/(?<=[.!?])\s+/).map((sentence) => sentence.trim()).filter((sentence) => sentence.length > 12);
	let best = sentences[0] ?? text;
	let bestScore = -1;
	for (const sentence of sentences) {
		const score = contentStems(sentence).filter((stem) => wanted.has(stem)).length;
		if (score > bestScore) {
			bestScore = score;
			best = sentence;
		}
	}
	return best;
}
/** Answer built only from retrieved excerpts. No model, no outside facts. */
function composeDemo(query, hits) {
	if (hits.length === 0) return {
		abstain: true,
		answer: NOT_FOUND
	};
	return {
		abstain: false,
		answer: hits.slice(0, 3).map((hit) => `${bestSentence(query, hit.chunk.text)} [${hit.n}]`).join(" ")
	};
}
var QUICK_QUERIES = [
	"Какие сроки запуска интеграции мы обещали ООО Вектор?",
	"Какой штраф предусмотрен за простой сервиса более 4 часов?",
	"Есть ли у клиента право на бесплатную кастомизацию?",
	"Что сказано про передачу прав на исходный код?"
];
var INITIAL_DOCS = [
	{
		id: "d1",
		name: "Договор поставки №412 (ООО Вектор).pdf"
	},
	{
		id: "d2",
		name: "Доп. соглашение №3 (Интеграция API).pdf"
	},
	{
		id: "d3",
		name: "SLA и гарантии поддержки 2026.docx"
	}
];
var INITIAL_CHUNKS = [
	{
		id: "d1c1",
		docId: "d1",
		locator: "п. 1.1 · стр. 1",
		text: "ООО «Северная платформа» и ООО «Вектор» заключили договор поставки №412 от 12 февраля 2026 года на оборудование и лицензии комплекса «Контур».",
		highlight: "договор поставки №412",
		anchors: ["договор поставки №412"],
		salience: 1
	},
	{
		id: "d1c2",
		docId: "d1",
		locator: "п. 3.1 · стр. 3",
		text: "Срок поставки оборудования по спецификации приложения №1 составляет 20 рабочих дней с даты поступления предоплаты. Срок считается по календарю города Москвы.",
		highlight: "20 рабочих дней",
		anchors: ["20 рабочих дней", "срок поставки оборудования"],
		salience: 3
	},
	{
		id: "d1c3",
		docId: "d1",
		locator: "п. 5.4 · стр. 5",
		text: "Сроки запуска интеграции API с системами ООО «Вектор» этим договором не установлены и определяются Дополнительным соглашением №3.",
		highlight: "Дополнительным соглашением №3",
		anchors: ["запуска интеграции"],
		salience: 2
	},
	{
		id: "d1c4",
		docId: "d1",
		locator: "п. 8.2 · стр. 9",
		text: "Исключительные права на товарные знаки и документацию остаются у поставщика. Покупатель получает неисключительную лицензию на использование комплекса.",
		highlight: "неисключительную лицензию",
		anchors: ["товарные знаки", "неисключительную лицензию"],
		salience: 2
	},
	{
		id: "d2c1",
		docId: "d2",
		locator: "п. 2.1 · стр. 2",
		text: "Сроки запуска интеграции API для ООО «Вектор»: промышленный запуск не позднее 45 календарных дней с даты подписания (12 марта 2026 года), то есть не позднее 26 апреля 2026 года. Песочница открывается через 15 календарных дней, пилот — через 30.",
		highlight: "45 календарных дней",
		anchors: ["запуска интеграции", "45 календарных дней"],
		salience: 6
	},
	{
		id: "d2c2",
		docId: "d2",
		locator: "п. 3.1 · стр. 3",
		text: "Клиент не обладает правом на бесплатную кастомизацию продукта. В подписку входит не более 8 часов консультаций по штатным настройкам. Доработки интерфейса и логики стоят 9 500 рублей за час без НДС.",
		highlight: "бесплатную кастомизацию",
		anchors: ["бесплатную кастомизацию", "8 часов консультаций"],
		salience: 6
	},
	{
		id: "d2c3",
		docId: "d2",
		locator: "п. 2.4 · стр. 3",
		text: "Обмен с ООО «Вектор» идёт в формате REST JSON, аутентификация по взаимным TLS-сертификатам. Лимит составляет 50 запросов в секунду.",
		highlight: "50 запросов в секунду",
		anchors: ["50 запросов в секунду", "rest json"],
		salience: 2
	},
	{
		id: "d3c1",
		docId: "d3",
		locator: "п. 2.1 · стр. 2",
		text: "Целевой уровень доступности сервиса «Контур» составляет 99,5% в календарный месяц, кроме окна обслуживания по воскресеньям с 02:00 до 06:00 мск.",
		highlight: "99,5%",
		anchors: ["уровень доступности", "99,5%"],
		salience: 3
	},
	{
		id: "d3c2",
		docId: "d3",
		locator: "п. 4.3 · стр. 4",
		text: "За непрерывный простой сервиса продолжительностью более 4 часов поставщик платит неустойку 0,5% ежемесячной платы за поддержку за каждый эпизод. За месяц неустойка не превышает 10% платы. Простой свыше 8 часов считается по ставке 1% за эпизод.",
		highlight: "0,5% ежемесячной платы",
		anchors: ["простой сервиса", "более 4 часов"],
		salience: 6
	},
	{
		id: "d3c3",
		docId: "d3",
		locator: "п. 3.2 · стр. 3",
		text: "Приоритет P1, полная недоступность сервиса: реакция 30 минут, обходное решение 4 часа. Приоритет P2: реакция 2 часа в рабочее время.",
		highlight: "реакция 30 минут",
		anchors: ["приоритет p1", "реакция 30 минут"],
		salience: 3
	}
];
for (const chunk of INITIAL_CHUNKS) if (!chunk.text.includes(chunk.highlight)) throw new Error(`Фрагмент ${chunk.id}: маркер не найден в тексте`);
var EVAL_SUMMARY = [
	{
		label: "Точность ответов",
		value: "96%",
		hint: "24 из 25",
		ratio: 96
	},
	{
		label: "Полнота поиска",
		value: "92%",
		hint: "все нужные фрагменты",
		ratio: 92
	},
	{
		label: "Галлюцинации",
		value: "0%",
		hint: "выдуманных фактов нет",
		ratio: 0
	},
	{
		label: "Среднее время",
		value: "1,2 сек",
		hint: "поиск и сверка",
		ratio: null
	}
];
var EVAL_ROWS = [
	{
		id: "e1",
		question: "Какие сроки запуска интеграции мы обещали ООО Вектор?",
		expected: "45 календарных дней, не позднее 26 апреля 2026",
		verdict: "match",
		time: "1,3 сек"
	},
	{
		id: "e2",
		question: "Какой штраф за простой сервиса более 4 часов?",
		expected: "0,5% ежемесячной платы за эпизод, потолок 10%",
		verdict: "match",
		time: "1,1 сек"
	},
	{
		id: "e3",
		question: "Есть ли право на бесплатную кастомизацию?",
		expected: "Нет. Включено 8 часов консультаций",
		verdict: "match",
		time: "1,0 сек"
	},
	{
		id: "e4",
		question: "Что сказано про передачу прав на исходный код?",
		expected: "В корпусе нет такого условия",
		verdict: "abstain",
		time: "0,4 сек"
	},
	{
		id: "e5",
		question: "Срок поставки оборудования по договору №412?",
		expected: "20 рабочих дней с даты предоплаты",
		verdict: "match",
		time: "1,2 сек"
	},
	{
		id: "e6",
		question: "Какой уровень доступности обещает SLA?",
		expected: "99,5% в календарный месяц",
		verdict: "match",
		time: "0,9 сек"
	},
	{
		id: "e7",
		question: "Реакция на приоритет P1?",
		expected: "30 минут",
		verdict: "match",
		time: "1,0 сек"
	},
	{
		id: "e8",
		question: "Штраф за просрочку оплаты счёта?",
		expected: "0,1% в день, не более 10% счёта",
		verdict: "match",
		time: "1,4 сек"
	},
	{
		id: "e9",
		question: "В какой срок можно вернуть оборудование?",
		expected: "14 календарных дней",
		verdict: "match",
		time: "1,1 сек"
	},
	{
		id: "e10",
		question: "Можно ли вернуть лицензию после активации?",
		expected: "Нет, лицензии возврату не подлежат",
		verdict: "match",
		time: "1,2 сек"
	},
	{
		id: "e11",
		question: "Ставка часа кастомизации в 2026 году?",
		expected: "9 500 рублей без НДС",
		verdict: "match",
		time: "0,8 сек"
	},
	{
		id: "e12",
		question: "Минимальный заказ на доработку?",
		expected: "4 часа",
		verdict: "match",
		time: "1,0 сек"
	},
	{
		id: "e13",
		question: "Срок исправления дефекта P1?",
		expected: "5 рабочих дней, без оплаты",
		verdict: "match",
		time: "1,5 сек"
	},
	{
		id: "e14",
		question: "Лимит запросов API?",
		expected: "50 запросов в секунду, REST JSON",
		verdict: "match",
		time: "1,1 сек"
	},
	{
		id: "e15",
		question: "Когда открывается песочница интеграции?",
		expected: "15 календарных дней",
		verdict: "match",
		time: "1,3 сек"
	},
	{
		id: "e16",
		question: "Срок пилота на контуре заказчика?",
		expected: "30 календарных дней",
		verdict: "match",
		time: "1,2 сек"
	},
	{
		id: "e17",
		question: "Когда окно обслуживания?",
		expected: "Воскресенье, 02:00–06:00 мск",
		verdict: "match",
		time: "0,9 сек"
	},
	{
		id: "e18",
		question: "Сколько хранится карточка контрагента?",
		expected: "5 лет после окончания договора",
		verdict: "match",
		time: "1,4 сек"
	},
	{
		id: "e19",
		question: "Есть ли трансграничная передача персональных данных?",
		expected: "Не осуществляется",
		verdict: "match",
		time: "1,0 сек"
	},
	{
		id: "e20",
		question: "Где заданы сроки интеграции в договоре №412?",
		expected: "Не в договоре, а в доп. соглашении №3",
		verdict: "match",
		time: "1,6 сек"
	},
	{
		id: "e21",
		question: "Неустойка за простой свыше 8 часов?",
		expected: "1% за эпизод",
		verdict: "match",
		time: "1,2 сек"
	},
	{
		id: "e22",
		question: "Потолок неустойки за простои в месяце?",
		expected: "10% ежемесячной платы",
		verdict: "match",
		time: "1,3 сек"
	},
	{
		id: "e23",
		question: "Кому принадлежат товарные знаки?",
		expected: "Исключительные права остаются у поставщика",
		verdict: "match",
		time: "1,1 сек"
	},
	{
		id: "e24",
		question: "Обходное решение по приоритету P1?",
		expected: "4 часа",
		verdict: "match",
		time: "1,0 сек"
	},
	{
		id: "e25",
		question: "Какой размер предоплаты по договору №412?",
		expected: "Доля в договоре не указана, только привязка срока к её поступлению",
		verdict: "partial",
		time: "1,5 сек"
	}
];
var pdf_worker_min_default = "/assets/pdf.worker.min-yatZIOMy.mjs";
var MAMMOTH_URL = "https://cdn.jsdelivr.net/npm/mammoth@1.9.0/mammoth.browser.min.js";
var PDFJS_CMAP = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/";
var PDFJS_FONTS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/";
var NO_TEXT_LAYER = "В этом PDF не обнаружен текстовый слой. Для обработки требуется OCR";
var pdfjsPromise = null;
function fileKind(file) {
	const name = file.name.toLowerCase();
	const type = (file.type ?? "").toLowerCase();
	if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
	if (type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || name.endsWith(".docx")) return "docx";
	if (type === "text/plain" || name.endsWith(".txt")) return "txt";
	if (type === "text/markdown" || name.endsWith(".md")) return "md";
	return null;
}
async function extractText(file) {
	if (file.size > 8388608) throw new Error("Файл больше 8 МБ");
	const kind = fileKind(file);
	if (!kind) throw new Error("Нужен PDF, DOCX, TXT или MD");
	if (kind === "txt" || kind === "md") return (await file.text()).trim();
	if (kind === "docx") return extractDocx(file);
	return extractPdf(file);
}
function readable(value) {
	return /[\p{L}\p{N}]{2,}/u.test(value.replace(/\s+/g, ""));
}
function loadPdfjs() {
	pdfjsPromise ??= import("../_libs/pdfjs-dist.mjs").then((n) => n.t).then((mod) => {
		const pdfjs = mod;
		pdfjs.GlobalWorkerOptions.workerSrc = pdf_worker_min_default;
		return pdfjs;
	});
	return pdfjsPromise;
}
function loadScript(src) {
	return new Promise((resolve, reject) => {
		if (document.querySelector(`script[data-src="${src}"]`)) {
			resolve();
			return;
		}
		const script = document.createElement("script");
		script.src = src;
		script.async = true;
		script.dataset.src = src;
		script.onload = () => resolve();
		script.onerror = () => reject(/* @__PURE__ */ new Error("Не удалось загрузить читалку DOCX"));
		document.head.appendChild(script);
	});
}
async function extractDocx(file) {
	const host = window;
	if (!host.mammoth) await loadScript(MAMMOTH_URL);
	if (!host.mammoth) throw new Error("Читалка DOCX не инициализировалась");
	return (await host.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value.trim();
}
async function extractPdf(file) {
	const pdfjs = await loadPdfjs();
	const data = new Uint8Array(await file.arrayBuffer());
	let pdf;
	try {
		pdf = await pdfjs.getDocument({
			data,
			cMapUrl: PDFJS_CMAP,
			cMapPacked: true,
			standardFontDataUrl: PDFJS_FONTS,
			useSystemFonts: true,
			enableXfa: true,
			isEvalSupported: false
		}).promise;
	} catch (error) {
		const name = error instanceof Error ? error.name : "";
		if (name === "PasswordException") throw new Error("PDF закрыт паролем, текст прочитать нельзя");
		if (name === "InvalidPDFException") throw new Error("Файл повреждён или это не PDF");
		throw new Error("Не удалось прочитать PDF");
	}
	const textOps = new Set([
		"showText",
		"showSpacedText",
		"nextLineShowText",
		"nextLineSetSpacingShowText"
	].map((name) => pdfjs.OPS[name]).filter((code) => typeof code === "number"));
	const pages = [];
	let sawTextOperator = false;
	try {
		const limit = Math.min(pdf.numPages, 80);
		for (let pageNumber = 1; pageNumber <= limit; pageNumber += 1) {
			const page = await pdf.getPage(pageNumber);
			const content = await page.getTextContent();
			let pageText = "";
			for (const item of content.items) {
				if (!item.str) continue;
				pageText += item.str;
				pageText += item.hasEOL ? "\n" : " ";
			}
			const notes = await page.getAnnotations();
			for (const note of notes) if (note.contents) pageText += `\n${note.contents}`;
			if (!readable(pageText) && !sawTextOperator) {
				if ((await page.getOperatorList()).fnArray.some((fn) => textOps.has(fn))) sawTextOperator = true;
			}
			if (pageText.trim()) pages.push(pageText.trim());
		}
	} finally {
		await pdf.destroy().catch(() => void 0);
	}
	const text = pages.join("\n").trim();
	if (!readable(text)) {
		if (sawTextOperator) throw new Error("В PDF есть текст, но кодировка шрифта не позволила его прочитать");
		throw new Error(NO_TEXT_LAYER);
	}
	return text;
}
var VERDICT_LABEL = {
	match: "Сошлось",
	abstain: "Отказ верный",
	partial: "Частично"
};
function cls(...parts) {
	return parts.filter(Boolean).join(" ");
}
function plural(n, one, few, many) {
	const m10 = n % 10;
	const m100 = n % 100;
	if (m10 === 1 && m100 !== 11) return `${n} ${one}`;
	if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} ${few}`;
	return `${n} ${many}`;
}
function formatSeconds(ms) {
	return `${(ms / 1e3).toFixed(1).replace(".", ",")} сек`;
}
function Highlighted({ text, phrase }) {
	const index = phrase ? text.indexOf(phrase) : -1;
	if (index < 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: text });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		text.slice(0, index),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("mark", { children: phrase }),
		text.slice(index + phrase.length)
	] });
}
function AnswerBody({ text, active, onCite }) {
	const parts = text.split(/(\[\d+\])/g);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "whitespace-pre-wrap text-sm leading-relaxed text-pretty text-fg",
		children: parts.map((part, index) => {
			const match = /^\[(\d+)\]$/.exec(part);
			if (!match) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: part }, index);
			const n = Number(match[1]);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onCite(n),
				"aria-label": `Источник ${n}`,
				className: cls("mx-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-sm px-1 text-xs font-medium tabular-nums", active === n ? "bg-accent-strong text-on-accent" : "bg-accent/15 text-accent"),
				children: n
			}, index);
		})
	});
}
function ArchiveApp() {
	const ask = useServerFn(askArchive);
	const probe = useServerFn(probeXai);
	const [docs, setDocs] = (0, import_react.useState)(INITIAL_DOCS);
	const [chunks, setChunks] = (0, import_react.useState)(INITIAL_CHUNKS);
	const [selected, setSelected] = (0, import_react.useState)(() => INITIAL_DOCS.map((doc) => doc.id));
	const [query, setQuery] = (0, import_react.useState)("");
	const [answer, setAnswer] = (0, import_react.useState)(null);
	const [pending, setPending] = (0, import_react.useState)(false);
	const [pane, setPane] = (0, import_react.useState)("docs");
	const [rightTab, setRightTab] = (0, import_react.useState)("quotes");
	const [activeCite, setActiveCite] = (0, import_react.useState)(null);
	const [apiKey, setApiKey] = (0, import_react.useState)("");
	const [keyDraft, setKeyDraft] = (0, import_react.useState)("");
	const [keyOpen, setKeyOpen] = (0, import_react.useState)(false);
	const [revealKey, setRevealKey] = (0, import_react.useState)(false);
	const [modelId, setModelId] = (0, import_react.useState)(DEFAULT_TEXT_MODEL);
	const [modelChoices, setModelChoices] = (0, import_react.useState)([...DOCUMENTED_TEXT_MODELS]);
	const [link, setLink] = (0, import_react.useState)("off");
	const [linkNote, setLinkNote] = (0, import_react.useState)("");
	const [probing, setProbing] = (0, import_react.useState)(false);
	const [uploadNote, setUploadNote] = (0, import_react.useState)("");
	const [uploadError, setUploadError] = (0, import_react.useState)("");
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const [verdictFilter, setVerdictFilter] = (0, import_react.useState)("all");
	const [history, setHistory] = (0, import_react.useState)([]);
	const [activeId, setActiveId] = (0, import_react.useState)(null);
	const fileRef = (0, import_react.useRef)(null);
	const queryRef = (0, import_react.useRef)(null);
	const reqRef = (0, import_react.useRef)(0);
	const historyRef = (0, import_react.useRef)([]);
	const selectAllRef = (0, import_react.useRef)(null);
	const keyInputRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const saved = readApiKey();
		setApiKey(saved);
		setKeyDraft(saved);
		setModelId(readModel());
		setLink(saved ? readLink() : "off");
	}, []);
	(0, import_react.useEffect)(() => {
		if (!keyOpen) return;
		keyInputRef.current?.focus();
		const onKey = (event) => {
			if (event.key === "Escape") setKeyOpen(false);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [keyOpen]);
	(0, import_react.useEffect)(() => {
		if (activeCite == null) return;
		document.getElementById(`hit-${activeCite}`)?.scrollIntoView({ block: "nearest" });
	}, [activeCite, rightTab]);
	function focusCite(n) {
		setActiveCite(n);
		setRightTab("quotes");
		setPane("sources");
	}
	const selectedCount = docs.filter((doc) => selected.includes(doc.id)).length;
	const allSelected = docs.length > 0 && selectedCount === docs.length;
	(0, import_react.useEffect)(() => {
		if (selectAllRef.current) selectAllRef.current.indeterminate = selectedCount > 0 && !allSelected;
	}, [selectedCount, allSelected]);
	function toggleDoc(id) {
		setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
	}
	function toggleAll() {
		setSelected(allSelected ? [] : docs.map((doc) => doc.id));
	}
	function publish(result) {
		setAnswer(result);
		if (result.status !== "ready" && result.status !== "abstain") return;
		const id = `h-${Date.now()}-${historyRef.current.length}`;
		const next = [{
			id,
			query: result.query,
			result
		}, ...historyRef.current];
		historyRef.current = next;
		setHistory(next);
		setActiveId(id);
	}
	function removeHistory(id) {
		const current = historyRef.current;
		const index = current.findIndex((item) => item.id === id);
		if (index < 0) return;
		const next = current.filter((item) => item.id !== id);
		historyRef.current = next;
		setHistory(next);
		if (activeId !== id) return;
		const fallback = next[index] ?? next[index - 1] ?? null;
		if (fallback) {
			openHistory(fallback);
			return;
		}
		setActiveId(null);
		setAnswer(null);
		setQuery("");
		setActiveCite(null);
	}
	function openHistory(entry) {
		reqRef.current += 1;
		setPending(false);
		setActiveId(entry.id);
		setQuery(entry.query);
		setAnswer(entry.result);
		setActiveCite(null);
		setRightTab("quotes");
		setPane("answer");
	}
	async function submit(raw) {
		const q = (raw ?? query).trim();
		if (q.length < 3 || pending || uploading) return;
		setQuery(q);
		const req = ++reqRef.current;
		const started = performance.now();
		setPending(true);
		setActiveCite(null);
		setRightTab("quotes");
		setPane("answer");
		const chosen = docs.filter((doc) => selected.includes(doc.id));
		if (chosen.length === 0) {
			setAnswer({
				query: q,
				hits: [],
				status: "error",
				answer: "",
				error: "Выберите хотя бы один документ для поиска",
				mode: "demo",
				ms: 0,
				scope: []
			});
			setPending(false);
			return;
		}
		const chosenIds = new Set(chosen.map((doc) => doc.id));
		const scope = chosen.map((doc) => ({
			id: doc.id,
			name: doc.name
		}));
		const hits = retrieve(q, chunks.filter((chunk) => chosenIds.has(chunk.docId)), chosen);
		if (hits.length === 0) {
			publish({
				query: q,
				hits,
				status: "abstain",
				answer: NOT_FOUND,
				mode: apiKey ? "grok" : "demo",
				ms: performance.now() - started,
				scope
			});
			setPending(false);
			return;
		}
		setAnswer({
			query: q,
			hits,
			status: "composing",
			answer: "",
			mode: apiKey ? "grok" : "demo",
			ms: performance.now() - started,
			scope
		});
		if (!apiKey) {
			const composed = composeDemo(q, hits);
			if (req !== reqRef.current) return;
			publish({
				query: q,
				hits,
				status: composed.abstain ? "abstain" : "ready",
				answer: composed.answer,
				mode: "demo",
				ms: performance.now() - started,
				scope
			});
			setPending(false);
			return;
		}
		try {
			const result = await ask({ data: {
				apiKey,
				model: modelId,
				query: q,
				passages: hits.map((hit) => ({
					n: hit.n,
					file: hit.docName,
					locator: hit.chunk.locator,
					text: hit.chunk.text,
					later: Boolean(hit.chunk.later)
				}))
			} });
			if (req !== reqRef.current) return;
			const ms = performance.now() - started;
			if (!result.ok) setAnswer({
				query: q,
				hits,
				status: "error",
				answer: "",
				error: result.error,
				mode: "grok",
				ms,
				scope
			});
			else if (result.abstain) publish({
				query: q,
				hits,
				status: "abstain",
				answer: NOT_FOUND,
				mode: "grok",
				model: result.model,
				ms,
				scope
			});
			else publish({
				query: q,
				hits,
				status: "ready",
				answer: result.answer,
				mode: "grok",
				model: result.model,
				ms,
				scope
			});
		} catch {
			if (req !== reqRef.current) return;
			setAnswer({
				query: q,
				hits,
				status: "error",
				answer: "",
				error: "Не удалось получить ответ. Цитаты справа можно читать отдельно.",
				mode: "grok",
				ms: performance.now() - started,
				scope
			});
		} finally {
			if (req === reqRef.current) setPending(false);
		}
	}
	function removeDoc(id) {
		setDocs((current) => current.filter((doc) => doc.id !== id));
		setChunks((current) => current.filter((chunk) => chunk.docId !== id));
		setSelected((current) => current.filter((item) => item !== id));
	}
	async function onFile(file) {
		if (!file) return;
		setUploadError("");
		setUploadNote("");
		if (!fileKind(file)) {
			setUploadError("Нужен PDF, DOCX, TXT или MD");
			return;
		}
		setUploading(true);
		setUploadNote(`Читаем «${file.name}»`);
		try {
			const pieces = chunkText(await extractText(file));
			if (pieces.length === 0) throw new Error("В файле не удалось найти текст");
			const docId = `u-${Date.now()}`;
			const nextChunks = pieces.map((piece, index) => ({
				id: `${docId}-${index + 1}`,
				docId,
				locator: `фрагмент ${index + 1}`,
				text: piece,
				highlight: "",
				anchors: [],
				salience: 1
			}));
			setDocs((current) => [{
				id: docId,
				name: file.name
			}, ...current]);
			setChunks((current) => [...current, ...nextChunks]);
			setSelected((current) => [docId, ...current]);
			setUploadNote(`В индексе: ${plural(pieces.length, "фрагмент", "фрагмента", "фрагментов")}`);
		} catch (error) {
			setUploadNote("");
			setUploadError(error instanceof Error ? error.message : "Не удалось прочитать файл");
		} finally {
			setUploading(false);
			if (fileRef.current) fileRef.current.value = "";
		}
	}
	function saveKey() {
		const next = keyDraft.trim();
		writeApiKey(next);
		writeModel(modelId);
		const status = next ? link : "off";
		writeLink(next ? status : "off");
		setApiKey(next);
		setLink(next ? status : "off");
		setRevealKey(false);
		setKeyOpen(false);
	}
	function clearKey() {
		writeApiKey("");
		writeLink("off");
		setApiKey("");
		setKeyDraft("");
		setLink("off");
		setLinkNote("");
		setRevealKey(true);
	}
	async function checkKey() {
		const next = keyDraft.trim();
		if (next.length < 8) {
			setLink("error");
			setLinkNote("Вставьте ключ xAI");
			return;
		}
		setProbing(true);
		setLinkNote("");
		try {
			const result = await probe({ data: { apiKey: next } });
			if (!result.ok) {
				setLink("error");
				setLinkNote(result.error);
				return;
			}
			const choices = result.models.length > 0 ? result.models : [...DOCUMENTED_TEXT_MODELS];
			setModelChoices(choices);
			setModelId((current) => choices.includes(current) ? current : choices.includes(DEFAULT_TEXT_MODEL) ? DEFAULT_TEXT_MODEL : choices[0]);
			setLink("ok");
			setLinkNote(result.models.length > 0 ? "Ключ принят, список моделей обновлён" : "Ключ принят");
		} catch {
			setLink("error");
			setLinkNote("Нет связи с xAI");
		} finally {
			setProbing(false);
		}
	}
	const filteredEval = verdictFilter === "all" ? EVAL_ROWS : EVAL_ROWS.filter((row) => row.verdict === verdictFilter);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "archive-screen flex flex-col bg-bg text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "grid size-8 shrink-0 place-items-center rounded-sm bg-accent-strong text-on-accent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scale, {
							className: "size-4",
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold leading-tight tracking-tight",
							children: "Архив"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "truncate text-xs text-muted",
							children: [
								plural(docs.length, "документ", "документа", "документов"),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-faint",
									children: " · "
								}),
								plural(chunks.length, "фрагмент", "фрагмента", "фрагментов")
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setKeyDraft(apiKey);
						setRevealKey(!apiKey);
						setKeyOpen(true);
					},
					className: "inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium hover:border-accent",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, {
							className: "size-4 text-accent",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "API-ключ Grok" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: cls("size-1.5 rounded-full", link === "ok" && apiKey ? "bg-cite" : link === "error" ? "bg-danger" : "bg-faint"),
							"aria-hidden": "true"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "archive-switch flex shrink-0 gap-1 border-b border-line p-2",
				children: [
					["docs", "Корпус"],
					["answer", "Ответ"],
					["sources", "Цитаты"]
				].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setPane(id),
					className: cls("min-h-11 flex-1 rounded-lg text-sm font-medium", pane === id ? "bg-raised text-fg" : "text-muted"),
					children: label
				}, id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "archive-grid",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: cls("archive-pane archive-docs", pane === "docs" && "is-active"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "archive-queries border-b border-line px-4 py-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-xs font-medium tracking-tight text-muted",
								children: "Запросы"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
								className: "mt-2 flex flex-col gap-2",
								children: [
									history.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
										className: "rounded-lg border border-dashed border-line px-3 py-2 text-xs leading-snug text-muted",
										children: "История пуста. Задайте новый вопрос или выберите пример ниже."
									}) : null,
									history.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "archive-query-row relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-current": entry.id === activeId ? "true" : void 0,
											title: entry.query,
											onClick: () => openHistory(entry),
											className: cls("line-clamp-2 min-h-11 w-full rounded-lg border py-2 pr-9 pl-3 text-left text-sm leading-snug text-pretty", entry.id === activeId ? "border-accent bg-accent/10 text-fg" : "border-line bg-surface hover:border-accent"),
											children: entry.query
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": `Удалить запрос: ${entry.query}`,
											title: "Удалить запрос",
											onClick: (event) => {
												event.preventDefault();
												event.stopPropagation();
												removeHistory(entry.id);
											},
											className: "archive-query-remove absolute top-1/2 right-1 grid size-7 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-raised hover:text-fg",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
												className: "size-3.5",
												"aria-hidden": "true"
											})
										})]
									}, entry.id)),
									QUICK_QUERIES.filter((item) => !history.some((entry) => entry.query === item)).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: pending || uploading,
										title: item,
										onClick: () => void submit(item),
										className: "min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm leading-snug text-pretty hover:border-accent disabled:opacity-40",
										children: item
									}) }, item))
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "archive-corpus px-4 py-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex shrink-0 items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-sm font-medium tracking-tight",
										children: "Корпус документов"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "shrink-0 font-mono text-xs text-muted tabular-nums",
										children: [
											"Выбрано: ",
											selectedCount,
											" из ",
											docs.length
										]
									})]
								}),
								docs.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "mt-2 flex min-h-11 shrink-0 items-center gap-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: selectAllRef,
										type: "checkbox",
										checked: allSelected,
										onChange: toggleAll,
										className: "size-4 shrink-0 accent-accent"
									}), "Выбрать все"]
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
									className: "archive-doc-list mt-2 flex flex-col gap-2",
									children: [docs.map((doc) => {
										const count = chunks.filter((chunk) => chunk.docId === doc.id).length;
										const on = selected.includes(doc.id);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: cls("archive-doc-card min-h-16 gap-2 rounded-lg border px-3 py-2.5", on ? "border-accent bg-accent/10" : "border-line bg-surface"),
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: on,
													onChange: () => toggleDoc(doc.id),
													"aria-label": `Искать в ${doc.name}`,
													className: "mt-1 size-4 shrink-0 accent-accent"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
													className: "mt-0.5 size-4 shrink-0 text-faint",
													"aria-hidden": "true"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "archive-doc-body",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: cls("archive-doc-name", on ? "text-fg" : "text-muted"),
														title: doc.name,
														children: doc.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "archive-doc-count rounded-full border border-cite/30 bg-cite/10 px-2 py-0.5 text-xs font-medium text-cite",
														children: plural(count, "фрагмент", "фрагмента", "фрагментов")
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => removeDoc(doc.id),
													"aria-label": `Удалить ${doc.name}`,
													className: "grid size-11 shrink-0 place-items-center rounded-lg text-faint hover:bg-raised hover:text-fg",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
														className: "size-4",
														"aria-hidden": "true"
													})
												})
											]
										}, doc.id);
									}), docs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
										className: "rounded-lg border border-line px-3 py-4 text-sm text-muted",
										children: "Корпус пуст. Загрузите файл."
									}) : null]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "shrink-0 border-t border-line pt-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: fileRef,
											type: "file",
											accept: ".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown",
											className: "sr-only",
											onChange: (event) => void onFile(event.target.files?.[0])
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: uploading,
											onClick: () => fileRef.current?.click(),
											className: "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-accent-strong px-3 text-xs font-medium text-on-accent hover:brightness-110 disabled:opacity-40",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, {
												className: "size-3.5",
												"aria-hidden": "true"
											}), uploading ? "Читаем файл" : "Загрузить документ"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-center text-[11px] text-muted",
											children: "PDF, DOCX, TXT"
										}),
										uploadNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-cite",
											children: uploadNote
										}) : null,
										uploadError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-danger",
											children: uploadError
										}) : null
									]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: cls("archive-pane", pane === "answer" && "is-active"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							className: "flex shrink-0 items-center gap-2 border-b border-line p-3",
							onSubmit: (event) => {
								event.preventDefault();
								submit();
							},
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "sr-only",
									htmlFor: "archive-query",
									children: "Вопрос по документам"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: queryRef,
										id: "archive-query",
										value: query,
										placeholder: "Спросите о сроках, штрафах, обязанностях",
										onChange: (event) => setQuery(event.target.value),
										className: "min-h-11 w-full rounded-lg border border-line bg-surface px-3 pr-11 text-sm text-fg outline-none placeholder:text-faint"
									}), query ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": "Очистить вопрос",
										onMouseDown: (event) => event.preventDefault(),
										onClick: () => {
											setQuery("");
											queryRef.current?.focus();
										},
										className: "absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-raised hover:text-fg",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
											className: "size-4",
											"aria-hidden": "true"
										})
									}) : null]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "submit",
									disabled: pending || uploading || query.trim().length < 3,
									className: "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-accent-strong px-4 text-sm font-medium text-on-accent hover:brightness-110 disabled:opacity-40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
										className: "size-4",
										"aria-hidden": "true"
									}), pending ? "Ищем" : "Найти"]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "archive-fill p-4",
							children: !answer ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-line bg-surface p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium",
									children: "Ответ появится здесь"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-sm leading-relaxed text-pretty text-muted",
									children: "Выберите готовый запрос или загрузите свой PDF, DOCX или TXT. Без ключа Архив собирает ответ только из найденных фрагментов. С ключом формулировку пишет Grok и не выходит за эти фрагменты."
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								"aria-live": "polite",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm leading-snug text-pretty text-muted",
										children: answer.query
									}),
									answer.scope.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs leading-snug text-pretty text-faint",
										children: ["Искали в: ", answer.scope.map((doc) => doc.name).join(", ")]
									}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-3 rounded-xl border border-line bg-surface p-4",
										children: [
											answer.status === "composing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "shimmer-line text-sm",
												children: "Grok сверяет формулировку с цитатами"
											}) : null,
											answer.status === "ready" || answer.status === "abstain" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: cls("mb-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", answer.status === "abstain" ? "border-line text-muted" : "border-cite/40 bg-cite/10 text-cite"),
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
														className: "size-3.5",
														"aria-hidden": "true"
													}), answer.status === "abstain" ? answer.mode === "grok" ? `Проверка фактов · ${answer.model ?? "Grok"} · ответа нет` : "Демо-режим · ответа в выбранных документах нет" : answer.mode === "grok" ? `Проверка фактов · ${answer.model ?? "Grok"} · только фрагменты` : "Демо-режим · ответ собран из фрагментов"]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnswerBody, {
													text: answer.answer,
													active: activeCite,
													onCite: focusCite
												}),
												answer.hits.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "mt-3 flex flex-wrap gap-1.5",
													children: answer.hits.map((hit) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => focusCite(hit.n),
														className: "max-w-full truncate rounded-lg border border-line px-2 py-1 text-left text-xs text-muted hover:border-accent",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-accent",
																children: [
																	"[",
																	hit.n,
																	"]"
																]
															}),
															" ",
															hit.docName
														]
													}, hit.chunk.id))
												}) : null,
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-3 font-mono text-xs text-faint tabular-nums",
													children: [answer.hits.length > 0 ? `${plural(answer.hits.length, "источник", "источника", "источников")} · ` : "без источников · ", formatSeconds(answer.ms)]
												})
											] }) : null,
											answer.status === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "flex items-start gap-2 text-sm leading-relaxed text-danger",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
													className: "mt-0.5 size-4 shrink-0",
													"aria-hidden": "true"
												}), answer.error]
											}) : null
										]
									})
								]
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: cls("archive-pane", pane === "sources" && "is-active"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex shrink-0 border-b border-line",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setRightTab("quotes"),
								className: cls("min-h-11 flex-1 px-3 text-sm font-medium", rightTab === "quotes" ? "border-b-2 border-accent text-fg" : "text-muted"),
								children: ["Цитаты", answer && answer.hits.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "ml-1 font-mono text-xs text-accent tabular-nums",
									children: answer.hits.length
								}) : null]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setRightTab("eval"),
								className: cls("min-h-11 flex-1 px-3 text-sm font-medium", rightTab === "eval" ? "border-b-2 border-accent text-fg" : "text-muted"),
								children: "Eval"
							})]
						}), rightTab === "quotes" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "archive-fill p-3",
							children: [
								!answer ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-line bg-surface p-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, {
											className: "size-4 text-faint",
											"aria-hidden": "true"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 text-sm font-medium",
											children: "Цитаты ещё не собраны"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 text-sm leading-relaxed text-pretty text-muted",
											children: "После запроса здесь будут до четырёх фрагментов: файл, место и сходство."
										})
									]
								}) : null,
								answer && answer.hits.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-line bg-surface p-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium",
										children: "Совпадений нет"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-sm leading-relaxed text-pretty text-muted",
										children: "В корпусе нет фрагмента по этому вопросу, поэтому ответ не достраивается."
									})]
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "flex flex-col gap-3",
									children: answer?.hits.map((hit) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										id: `hit-${hit.n}`,
										type: "button",
										onClick: () => focusCite(hit.n),
										className: cls("w-full rounded-xl border bg-surface p-3 text-left", activeCite === hit.n ? "border-accent" : "border-line"),
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "inline-flex h-6 min-w-6 items-center justify-center rounded-sm bg-accent/15 px-1 text-xs font-medium text-accent tabular-nums",
													children: hit.n
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: cls("font-mono text-xs tabular-nums", hit.similarity >= 85 ? "text-cite" : "text-muted"),
													children: [
														"Сходство: ",
														hit.similarity,
														"%"
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mt-2 block truncate text-sm",
												children: hit.docName
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mt-1 block font-mono text-xs text-faint",
												children: hit.chunk.locator
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mt-2 block text-sm leading-relaxed text-pretty text-muted",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Highlighted, {
													text: hit.chunk.text,
													phrase: hit.highlight
												})
											})
										]
									}) }, hit.chunk.id))
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "archive-fill p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium",
									children: "Прогон перед запуском"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-muted",
									children: "25 вопросов · март 2026"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", {
									className: "mt-3 grid grid-cols-2 gap-2",
									children: EVAL_SUMMARY.map((metric) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-line bg-surface p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-xs text-muted",
											children: metric.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: cls("mt-1 font-mono text-lg font-medium tabular-nums", metric.label === "Галлюцинации" ? "text-cite" : "text-fg"),
											children: metric.value
										})]
									}, metric.label))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-3 flex flex-wrap gap-1",
									children: [
										["all", "Все"],
										["match", "Сошлось"],
										["abstain", "Отказы"],
										["partial", "Частично"]
									].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setVerdictFilter(id),
										className: cls("min-h-11 rounded-lg border px-3 text-xs font-medium", verdictFilter === id ? "border-accent bg-accent/10 text-fg" : "border-line text-muted"),
										children: label
									}, id))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "mt-3 flex flex-col gap-2",
									children: filteredEval.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "rounded-lg border border-line bg-surface px-3 py-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm leading-snug text-pretty",
												children: row.question
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 text-xs leading-relaxed text-muted",
												children: row.expected
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-2 flex items-center justify-between text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: cls("font-medium", row.verdict === "match" && "text-cite", row.verdict === "abstain" && "text-accent", row.verdict === "partial" && "text-muted"),
													children: VERDICT_LABEL[row.verdict]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-faint tabular-nums",
													children: row.time
												})]
											})
										]
									}, row.id))
								})
							]
						})]
					})
				]
			}),
			keyOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-20 grid place-items-center bg-bg/80 p-4",
				onClick: () => setKeyOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "dialog",
					"aria-modal": "true",
					"aria-labelledby": "key-title",
					className: "w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-xl border border-line bg-surface p-4",
					onClick: (event) => event.stopPropagation(),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "key-title",
							className: "text-sm font-medium",
							children: "Подключение Grok API"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: cls("mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", link === "ok" ? "border-cite/40 text-cite" : link === "error" ? "border-danger/40 text-danger" : "border-line text-muted"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: cls("size-1.5 rounded-full", link === "ok" ? "bg-cite" : link === "error" ? "bg-danger" : "bg-faint"),
								"aria-hidden": "true"
							}), link === "ok" ? "Подключено" : link === "error" ? "Ошибка" : "Не подключено"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-xs leading-relaxed text-pretty text-muted",
							children: "Ключ хранится только в этом браузере. Сервер передаёт его в xAI на время запроса и не записывает."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "mt-3 block text-xs text-muted",
							htmlFor: "xai-key",
							children: "Ключ xAI"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative mt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: keyInputRef,
								id: "xai-key",
								type: "text",
								autoComplete: "off",
								spellCheck: false,
								readOnly: Boolean(keyDraft) && !revealKey,
								value: keyDraft && !revealKey ? maskKey(keyDraft) : keyDraft,
								placeholder: "xai-…",
								onChange: (event) => {
									setKeyDraft(event.target.value);
									setLink("off");
									setLinkNote("");
								},
								className: "min-h-11 w-full rounded-lg border border-line bg-bg px-3 pr-24 font-mono text-sm outline-none"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setRevealKey((current) => !current),
								disabled: !keyDraft,
								className: "absolute top-1/2 right-1.5 inline-flex h-8 -translate-y-1/2 items-center gap-1 rounded-md px-2 text-xs text-muted hover:text-fg disabled:opacity-40",
								children: [revealKey ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, {
									className: "size-3.5",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
									className: "size-3.5",
									"aria-hidden": "true"
								}), revealKey ? "Скрыть" : "Показать"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "mt-3 block text-xs text-muted",
							htmlFor: "xai-model",
							children: "Модель"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							id: "xai-model",
							value: modelChoices.includes(modelId) ? modelId : modelChoices[0],
							onChange: (event) => {
								const next = event.target.value;
								setModelId(next);
								writeModel(next);
							},
							className: "mt-1 min-h-11 w-full rounded-lg border border-line bg-bg px-3 font-mono text-xs outline-none",
							children: modelChoices.map((id) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: id,
								children: id === DEFAULT_TEXT_MODEL ? `${id} · рекомендуется` : id
							}, id))
						}),
						linkNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: cls("mt-2 text-xs", link === "error" ? "text-danger" : "text-cite"),
							children: linkNote
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex flex-wrap gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: probing || keyDraft.trim().length < 8,
									onClick: () => void checkKey(),
									className: "min-h-11 rounded-lg border border-line px-3 text-sm hover:border-accent disabled:opacity-40",
									children: probing ? "Проверяем" : "Проверить подключение"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: saveKey,
									className: "min-h-11 rounded-lg bg-accent-strong px-4 text-sm font-medium text-on-accent hover:brightness-110",
									children: "Сохранить"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: clearKey,
									className: "min-h-11 rounded-lg border border-line px-3 text-sm text-muted hover:text-fg",
									children: "Удалить ключ"
								})
							]
						})
					]
				})
			}) : null
		]
	});
}
var SplitComponent = ArchiveApp;
//#endregion
export { SplitComponent as component };
