import { createServerFn } from "@tanstack/react-start";
import { isTextModel } from "@/lib/archive/models";
import { type AskPassage, type AskResult } from "@/lib/archive/types";

type AskInput = { apiKey: string; model: string; query: string; passages: AskPassage[] };

const ABSENT = "В предоставленных документах эта информация не обнаружена";
const cache = new Map<string, AskResult>();

const SYSTEM = [
  "Ты — помощник по поиску информации в документах.",
  "Отвечай исключительно на основе переданных фрагментов документов.",
  "Не используй внешние знания и не додумывай отсутствующие сведения.",
  "Указывай, на основании какого документа и фрагмента сделан вывод.",
  `Если ответа в переданных фрагментах нет, прямо сообщи: "${ABSENT}".`,
  "Если информация неоднозначна или противоречива, укажи на это.",
  "Не выдавай предположения за факты.",
  "Язык ответа — русский. Ссылки на фрагменты пиши как [n].",
].join("\n");

export type ProbeResult = { ok: true; models: string[] } | { ok: false; error: string };

function readKey(data: unknown): string {
  if (!data || typeof data !== "object") throw new Error("Некорректный запрос");
  const apiKey = (data as Record<string, unknown>).apiKey;
  if (typeof apiKey !== "string") throw new Error("Некорректный запрос");
  const trimmed = apiKey.trim();
  if (trimmed.length < 8 || trimmed.length > 300) throw new Error("Некорректный ключ");
  return trimmed;
}

function asInput(data: unknown): AskInput {
  const apiKey = readKey(data);
  const source = data as Record<string, unknown>;
  if (typeof source.model !== "string" || typeof source.query !== "string") throw new Error("Некорректный запрос");
  const model = source.model.trim();
  const query = source.query.trim();
  if (!isTextModel(model)) throw new Error("Некорректная модель");
  if (query.length < 3 || query.length > 500) throw new Error("Слишком короткий или длинный запрос");
  if (!Array.isArray(source.passages) || source.passages.length < 1 || source.passages.length > 4) {
    throw new Error("Нет фрагментов для сверки");
  }
  const passages = source.passages.map((item) => {
    if (!item || typeof item !== "object") throw new Error("Некорректный фрагмент");
    const passage = item as Record<string, unknown>;
    if (
      typeof passage.n !== "number" ||
      typeof passage.file !== "string" ||
      typeof passage.locator !== "string" ||
      typeof passage.text !== "string"
    ) {
      throw new Error("Некорректный фрагмент");
    }
    return {
      n: passage.n,
      file: passage.file.slice(0, 180),
      locator: passage.locator.slice(0, 80),
      text: passage.text.slice(0, 1200),
      later: Boolean(passage.later),
    };
  });
  return { apiKey, model, query, passages };
}

function cacheKey(input: AskInput): string {
  return `${input.model}|${input.query.toLowerCase()}|${input.passages.map((passage) => `${passage.n}:${passage.text}`).join("|")}`;
}

function remember(key: string, value: AskResult) {
  if (cache.size >= 40) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, value);
}

function readContent(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => {
      if (typeof part === "string") return part;
      if (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string") {
        return (part as { text: string }).text;
      }
      return "";
    })
    .join("")
    .trim();
}

function interpret(answer: string, count: number): { abstain: boolean; answer: string } {
  let text = answer.replace(/【(\d+)】/g, "[$1]").replace(/[ \t]+\n/g, "\n").trim();
  text = text.replace(/\[(\d+)\]/g, (match, digit: string) => {
    const n = Number(digit);
    return n >= 1 && n <= count ? match : "";
  });
  const absent = /не обнаружена|информация отсутствует/i.test(text);
  if (absent) return { abstain: true, answer: text.includes(ABSENT) ? text : ABSENT };
  return { abstain: false, answer: text.slice(0, 1600) };
}

async function complete(apiKey: string, model: string, query: string, passages: AskPassage[]) {
  const context = passages
    .map((passage) => `[${passage.n}] ${passage.file}, ${passage.locator}\n${passage.text}`)
    .join("\n\n");
  const response = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(28000),
    body: JSON.stringify({
      model,
      temperature: 0,
      max_completion_tokens: 800,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: `Вопрос: ${query}\n\nФрагменты:\n${context}` },
      ],
    }),
  });
  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
    choices?: { message?: { content?: unknown } }[];
  } | null;
  return { status: response.status, body };
}

function errorText(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const error = (body as { error?: unknown }).error;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && typeof (error as { message?: unknown }).message === "string") {
    return (error as { message: string }).message;
  }
  return "";
}

function keyRejected(status: number, message: string): boolean {
  if (status === 401 || status === 403) return true;
  return status === 400 && /api key|incorrect|unauthorized|invalid/i.test(message);
}

export const probeXai = createServerFn({ method: "POST" })
  .validator((data: unknown) => ({ apiKey: readKey(data) }))
  .handler(async ({ data }): Promise<ProbeResult> => {
    try {
      const response = await fetch("https://api.x.ai/v1/models", {
        headers: { Authorization: `Bearer ${data.apiKey}` },
        signal: AbortSignal.timeout(15000),
      });
      const body = (await response.json().catch(() => null)) as { data?: { id?: string }[]; error?: unknown } | null;
      if (keyRejected(response.status, errorText(body))) return { ok: false, error: "Ключ не принят" };
      if (response.status === 429) return { ok: false, error: "xAI ограничил частоту запросов" };
      if (!response.ok) return { ok: false, error: "xAI не ответил на проверку ключа" };
      const models = (body?.data ?? [])
        .map((item) => item.id ?? "")
        .filter((id) => isTextModel(id));
      return { ok: true, models };
    } catch {
      return { ok: false, error: "Нет связи с xAI" };
    }
  });

export const askArchive = createServerFn({ method: "POST" })
  .validator((data: unknown) => asInput(data))
  .handler(async ({ data }): Promise<AskResult> => {
    const key = cacheKey(data);
    const cached = cache.get(key);
    if (cached) return cached;

    try {
      const { status, body } = await complete(data.apiKey, data.model, data.query, data.passages);
      const message = errorText(body);
      if (keyRejected(status, message)) return { ok: false, error: "Ключ не принят. Проверьте его в окне API-ключа." };
      if (status === 429) return { ok: false, error: "xAI ограничил частоту запросов. Повторите через минуту." };
      if (status === 404 || (status >= 400 && /model/i.test(message))) {
        return { ok: false, error: "Эта модель недоступна для ключа. Выберите другую в окне API-ключа." };
      }
      if (status >= 400 || !body) return { ok: false, error: "Запрос к xAI не прошёл. Цитаты справа можно читать отдельно." };
      const content = readContent(body.choices?.[0]?.message?.content);
      if (!content) return { ok: false, error: "Модель не вернула текст ответа." };
      const grounded = interpret(content, data.passages.length);
      const result: AskResult = { ok: true, abstain: grounded.abstain, answer: grounded.answer, model: data.model };
      remember(key, result);
      return result;
    } catch {
      return { ok: false, error: "Связь с xAI прервалась. Фрагменты поиска сохранены справа." };
    }
  });
