import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Database, Eye, EyeOff, FileText, Scale, Search, Settings, ShieldCheck, Upload, X } from "lucide-react";
import { maskKey, readApiKey, readLink, readModel, writeApiKey, writeLink, writeModel, type LinkStatus } from "@/lib/archive/api-key";
import { askArchive, probeXai } from "@/lib/archive/ask.functions";
import { chunkText } from "@/lib/archive/chunk";
import { composeDemo } from "@/lib/archive/compose";
import { INITIAL_CHUNKS, INITIAL_DOCS, QUICK_QUERIES } from "@/lib/archive/corpus";
import { EVAL_ROWS, EVAL_SUMMARY, type EvalVerdict } from "@/lib/archive/eval-data";
import { DEFAULT_TEXT_MODEL, DOCUMENTED_TEXT_MODELS } from "@/lib/archive/models";
import { extractText, fileKind } from "@/lib/archive/parse-file";
import { retrieve } from "@/lib/archive/retrieve";
import { NOT_FOUND, type ArchiveChunk, type ArchiveDoc, type Hit } from "@/lib/archive/types";

type Pane = "docs" | "answer" | "sources";
type RightTab = "quotes" | "eval";
type HistoryEntry = {
  id: string;
  query: string;
  result: AnswerState;
};

type Mode = "demo" | "grok";

type AnswerState = {
  query: string;
  hits: Hit[];
  status: "searching" | "composing" | "ready" | "abstain" | "error";
  answer: string;
  error?: string;
  mode: Mode;
  model?: string;
  ms: number;
  scope: { id: string; name: string }[];
};

const VERDICT_LABEL: Record<EvalVerdict, string> = {
  match: "Сошлось",
  abstain: "Отказ верный",
  partial: "Частично",
};

function cls(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} ${one}`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} ${few}`;
  return `${n} ${many}`;
}

function formatSeconds(ms: number) {
  return `${(ms / 1000).toFixed(1).replace(".", ",")} сек`;
}

function Highlighted({ text, phrase }: { text: string; phrase: string }) {
  const index = phrase ? text.indexOf(phrase) : -1;
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <mark>{phrase}</mark>
      {text.slice(index + phrase.length)}
    </>
  );
}

function AnswerBody({
  text,
  active,
  onCite,
}: {
  text: string;
  active: number | null;
  onCite: (n: number) => void;
}) {
  const parts = text.split(/(\[\d+\])/g);
  return (
    <div className="whitespace-pre-wrap text-sm leading-relaxed text-pretty text-fg">
      {parts.map((part, index) => {
        const match = /^\[(\d+)\]$/.exec(part);
        if (!match) return <span key={index}>{part}</span>;
        const n = Number(match[1]);
        return (
          <button
            key={index}
            type="button"
            onClick={() => onCite(n)}
            aria-label={`Источник ${n}`}
            className={cls(
              "mx-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-sm px-1 text-xs font-medium tabular-nums",
              active === n ? "bg-accent-strong text-on-accent" : "bg-accent/15 text-accent",
            )}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}

export function ArchiveApp() {
  const ask = useServerFn(askArchive);
  const probe = useServerFn(probeXai);
  const [docs, setDocs] = useState<ArchiveDoc[]>(INITIAL_DOCS);
  const [chunks, setChunks] = useState<ArchiveChunk[]>(INITIAL_CHUNKS);
  const [selected, setSelected] = useState<string[]>(() => INITIAL_DOCS.map((doc) => doc.id));
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState<AnswerState | null>(null);
  const [pending, setPending] = useState(false);
  const [pane, setPane] = useState<Pane>("docs");
  const [rightTab, setRightTab] = useState<RightTab>("quotes");
  const [activeCite, setActiveCite] = useState<number | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [keyDraft, setKeyDraft] = useState("");
  const [keyOpen, setKeyOpen] = useState(false);
  const [revealKey, setRevealKey] = useState(false);
  const [modelId, setModelId] = useState<string>(DEFAULT_TEXT_MODEL);
  const [modelChoices, setModelChoices] = useState<string[]>([...DOCUMENTED_TEXT_MODELS]);
  const [link, setLink] = useState<LinkStatus>("off");
  const [linkNote, setLinkNote] = useState("");
  const [probing, setProbing] = useState(false);
  const [uploadNote, setUploadNote] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [verdictFilter, setVerdictFilter] = useState<EvalVerdict | "all">("all");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const queryRef = useRef<HTMLInputElement>(null);
  const reqRef = useRef(0);
  const historyRef = useRef<HistoryEntry[]>([]);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const keyInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = readApiKey();
    setApiKey(saved);
    setKeyDraft(saved);
    setModelId(readModel());
    setLink(saved ? readLink() : "off");
  }, []);

  useEffect(() => {
    if (!keyOpen) return;
    keyInputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setKeyOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyOpen]);

  useEffect(() => {
    if (activeCite == null) return;
    document.getElementById(`hit-${activeCite}`)?.scrollIntoView({ block: "nearest" });
  }, [activeCite, rightTab]);

  function focusCite(n: number) {
    setActiveCite(n);
    setRightTab("quotes");
    setPane("sources");
  }

  const selectedCount = docs.filter((doc) => selected.includes(doc.id)).length;
  const allSelected = docs.length > 0 && selectedCount === docs.length;

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = selectedCount > 0 && !allSelected;
  }, [selectedCount, allSelected]);

  function toggleDoc(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function toggleAll() {
    setSelected(allSelected ? [] : docs.map((doc) => doc.id));
  }

  function publish(result: AnswerState) {
    setAnswer(result);
    if (result.status !== "ready" && result.status !== "abstain") return;
    const id = `h-${Date.now()}-${historyRef.current.length}`;
    const next = [{ id, query: result.query, result }, ...historyRef.current];
    historyRef.current = next;
    setHistory(next);
    setActiveId(id);
  }

  function removeHistory(id: string) {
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

  function openHistory(entry: HistoryEntry) {
    reqRef.current += 1;
    setPending(false);
    setActiveId(entry.id);
    setQuery(entry.query);
    setAnswer(entry.result);
    setActiveCite(null);
    setRightTab("quotes");
    setPane("answer");
  }

  async function submit(raw?: string) {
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
        scope: [],
      });
      setPending(false);
      return;
    }
    const chosenIds = new Set(chosen.map((doc) => doc.id));
    const scope = chosen.map((doc) => ({ id: doc.id, name: doc.name }));
    const hits = retrieve(
      q,
      chunks.filter((chunk) => chosenIds.has(chunk.docId)),
      chosen,
    );
    if (hits.length === 0) {
      publish({
        query: q,
        hits,
        status: "abstain",
        answer: NOT_FOUND,
        mode: apiKey ? "grok" : "demo",
        ms: performance.now() - started,
        scope,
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
      scope,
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
        scope,
      });
      setPending(false);
      return;
    }
    try {
      const result = await ask({
        data: {
          apiKey,
          model: modelId,
          query: q,
          passages: hits.map((hit) => ({
            n: hit.n,
            file: hit.docName,
            locator: hit.chunk.locator,
            text: hit.chunk.text,
            later: Boolean(hit.chunk.later),
          })),
        },
      });
      if (req !== reqRef.current) return;
      const ms = performance.now() - started;
      if (!result.ok) {
        setAnswer({ query: q, hits, status: "error", answer: "", error: result.error, mode: "grok", ms, scope });
      } else if (result.abstain) {
        publish({ query: q, hits, status: "abstain", answer: NOT_FOUND, mode: "grok", model: result.model, ms, scope });
      } else {
        publish({
          query: q,
          hits,
          status: "ready",
          answer: result.answer,
          mode: "grok",
          model: result.model,
          ms,
          scope,
        });
      }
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
        scope,
      });
    } finally {
      if (req === reqRef.current) setPending(false);
    }
  }

  function removeDoc(id: string) {
    setDocs((current) => current.filter((doc) => doc.id !== id));
    setChunks((current) => current.filter((chunk) => chunk.docId !== id));
    setSelected((current) => current.filter((item) => item !== id));
  }

  async function onFile(file: File | undefined) {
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
      const text = await extractText(file);
      const pieces = chunkText(text);
      if (pieces.length === 0) throw new Error("В файле не удалось найти текст");
      const docId = `u-${Date.now()}`;
      const nextChunks: ArchiveChunk[] = pieces.map((piece, index) => ({
        id: `${docId}-${index + 1}`,
        docId,
        locator: `фрагмент ${index + 1}`,
        text: piece,
        highlight: "",
        anchors: [],
        salience: 1,
      }));
      setDocs((current) => [{ id: docId, name: file.name }, ...current]);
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
    const status: LinkStatus = next ? link : "off";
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
      setModelId((current) => (choices.includes(current) ? current : choices.includes(DEFAULT_TEXT_MODEL) ? DEFAULT_TEXT_MODEL : choices[0]));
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

  return (
    <div className="archive-screen flex flex-col bg-bg text-fg">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-accent-strong text-on-accent">
            <Scale className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight tracking-tight">Архив</p>
            <p className="truncate text-xs text-muted">
              {plural(docs.length, "документ", "документа", "документов")}
              <span className="text-faint"> · </span>
              {plural(chunks.length, "фрагмент", "фрагмента", "фрагментов")}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setKeyDraft(apiKey);
            setRevealKey(!apiKey);
            setKeyOpen(true);
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium hover:border-accent"
        >
          <Settings className="size-4 text-accent" aria-hidden="true" />
          <span>API-ключ Grok</span>
          <span
            className={cls(
              "size-1.5 rounded-full",
              link === "ok" && apiKey ? "bg-cite" : link === "error" ? "bg-danger" : "bg-faint",
            )}
            aria-hidden="true"
          />
        </button>
      </header>

      <div className="archive-switch flex shrink-0 gap-1 border-b border-line p-2">
        {(
          [
            ["docs", "Корпус"],
            ["answer", "Ответ"],
            ["sources", "Цитаты"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPane(id)}
            className={cls(
              "min-h-11 flex-1 rounded-lg text-sm font-medium",
              pane === id ? "bg-raised text-fg" : "text-muted",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="archive-grid">
        <aside className={cls("archive-pane archive-docs", pane === "docs" && "is-active")}>
          <div className="archive-queries border-b border-line px-4 py-3">
            <h2 className="text-xs font-medium tracking-tight text-muted">Запросы</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {history.length === 0 ? (
                <li className="rounded-lg border border-dashed border-line px-3 py-2 text-xs leading-snug text-muted">
                  История пуста. Задайте новый вопрос или выберите пример ниже.
                </li>
              ) : null}
              {history.map((entry) => (
                <li key={entry.id} className="archive-query-row relative">
                  <button
                    type="button"
                    aria-current={entry.id === activeId ? "true" : undefined}
                    title={entry.query}
                    onClick={() => openHistory(entry)}
                    className={cls(
                      "line-clamp-2 min-h-11 w-full rounded-lg border py-2 pr-9 pl-3 text-left text-sm leading-snug text-pretty",
                      entry.id === activeId
                        ? "border-accent bg-accent/10 text-fg"
                        : "border-line bg-surface hover:border-accent",
                    )}
                  >
                    {entry.query}
                  </button>
                  <button
                    type="button"
                    aria-label={`Удалить запрос: ${entry.query}`}
                    title="Удалить запрос"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      removeHistory(entry.id);
                    }}
                    className="archive-query-remove absolute top-1/2 right-1 grid size-7 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-raised hover:text-fg"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
              {QUICK_QUERIES.filter((item) => !history.some((entry) => entry.query === item)).map((item) => (
                <li key={item}>
                  <button
                    type="button"
                    disabled={pending || uploading}
                    title={item}
                    onClick={() => void submit(item)}
                    className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2 text-left text-sm leading-snug text-pretty hover:border-accent disabled:opacity-40"
                  >
                    {item}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="archive-corpus px-4 py-3">
            <div className="flex shrink-0 items-center justify-between gap-2">
              <h2 className="text-sm font-medium tracking-tight">Корпус документов</h2>
              <p className="shrink-0 font-mono text-xs text-muted tabular-nums">
                Выбрано: {selectedCount} из {docs.length}
              </p>
            </div>
            {docs.length > 0 ? (
              <label className="mt-2 flex min-h-11 shrink-0 items-center gap-2 text-sm">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="size-4 shrink-0 accent-accent"
                />
                Выбрать все
              </label>
            ) : null}
            <ul className="archive-doc-list mt-2 flex flex-col gap-2">
              {docs.map((doc) => {
                const count = chunks.filter((chunk) => chunk.docId === doc.id).length;
                const on = selected.includes(doc.id);
                return (
                  <li
                    key={doc.id}
                    className={cls(
                      "archive-doc-card min-h-16 gap-2 rounded-lg border px-3 py-2.5",
                      on ? "border-accent bg-accent/10" : "border-line bg-surface",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggleDoc(doc.id)}
                      aria-label={`Искать в ${doc.name}`}
                      className="mt-1 size-4 shrink-0 accent-accent"
                    />
                    <FileText className="mt-0.5 size-4 shrink-0 text-faint" aria-hidden="true" />
                    <span className="archive-doc-body">
                      <span className={cls("archive-doc-name", on ? "text-fg" : "text-muted")} title={doc.name}>
                        {doc.name}
                      </span>
                      <span className="archive-doc-count rounded-full border border-cite/30 bg-cite/10 px-2 py-0.5 text-xs font-medium text-cite">
                        {plural(count, "фрагмент", "фрагмента", "фрагментов")}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeDoc(doc.id)}
                      aria-label={`Удалить ${doc.name}`}
                      className="grid size-11 shrink-0 place-items-center rounded-lg text-faint hover:bg-raised hover:text-fg"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
              {docs.length === 0 ? (
                <li className="rounded-lg border border-line px-3 py-4 text-sm text-muted">Корпус пуст. Загрузите файл.</li>
              ) : null}
            </ul>
            <div className="shrink-0 border-t border-line pt-2">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
                className="sr-only"
                onChange={(event) => void onFile(event.target.files?.[0])}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-accent-strong px-3 text-xs font-medium text-on-accent hover:brightness-110 disabled:opacity-40"
              >
                <Upload className="size-3.5" aria-hidden="true" />
                {uploading ? "Читаем файл" : "Загрузить документ"}
              </button>
              <p className="mt-1 text-center text-[11px] text-muted">PDF, DOCX, TXT</p>
              {uploadNote ? <p className="mt-1 text-xs text-cite">{uploadNote}</p> : null}
              {uploadError ? <p className="mt-1 text-xs text-danger">{uploadError}</p> : null}
            </div>
          </div>
        </aside>

        <section className={cls("archive-pane", pane === "answer" && "is-active")}>
          <form
            className="flex shrink-0 items-center gap-2 border-b border-line p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <label className="sr-only" htmlFor="archive-query">
              Вопрос по документам
            </label>
            <div className="relative min-w-0 flex-1">
              <input
                ref={queryRef}
                id="archive-query"
                value={query}
                placeholder="Спросите о сроках, штрафах, обязанностях"
                onChange={(event) => setQuery(event.target.value)}
                className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 pr-11 text-sm text-fg outline-none placeholder:text-faint"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Очистить вопрос"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setQuery("");
                    queryRef.current?.focus();
                  }}
                  className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-raised hover:text-fg"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <button
              type="submit"
              disabled={pending || uploading || query.trim().length < 3}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-accent-strong px-4 text-sm font-medium text-on-accent hover:brightness-110 disabled:opacity-40"
            >
              <Search className="size-4" aria-hidden="true" />
              {pending ? "Ищем" : "Найти"}
            </button>
          </form>
          <div className="archive-fill p-4">
            {!answer ? (
              <div className="rounded-xl border border-line bg-surface p-4">
                <p className="text-sm font-medium">Ответ появится здесь</p>
                <p className="mt-2 text-sm leading-relaxed text-pretty text-muted">
                  Выберите готовый запрос или загрузите свой PDF, DOCX или TXT. Без ключа Архив собирает ответ только из
                  найденных фрагментов. С ключом формулировку пишет Grok и не выходит за эти фрагменты.
                </p>
              </div>
            ) : (
              <article aria-live="polite">
                <p className="text-sm leading-snug text-pretty text-muted">{answer.query}</p>
                {answer.scope.length > 0 ? (
                  <p className="mt-1 text-xs leading-snug text-pretty text-faint">
                    Искали в: {answer.scope.map((doc) => doc.name).join(", ")}
                  </p>
                ) : null}
                <div className="mt-3 rounded-xl border border-line bg-surface p-4">
                  {answer.status === "composing" ? <p className="shimmer-line text-sm">Grok сверяет формулировку с цитатами</p> : null}
                  {answer.status === "ready" || answer.status === "abstain" ? (
                    <>
                      <p
                        className={cls(
                          "mb-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
                          answer.status === "abstain"
                            ? "border-line text-muted"
                            : "border-cite/40 bg-cite/10 text-cite",
                        )}
                      >
                        <ShieldCheck className="size-3.5" aria-hidden="true" />
                        {answer.status === "abstain"
                          ? answer.mode === "grok"
                            ? `Проверка фактов · ${answer.model ?? "Grok"} · ответа нет`
                            : "Демо-режим · ответа в выбранных документах нет"
                          : answer.mode === "grok"
                            ? `Проверка фактов · ${answer.model ?? "Grok"} · только фрагменты`
                            : "Демо-режим · ответ собран из фрагментов"}
                      </p>
                      <AnswerBody text={answer.answer} active={activeCite} onCite={focusCite} />
                      {answer.hits.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {answer.hits.map((hit) => (
                            <button
                              key={hit.chunk.id}
                              type="button"
                              onClick={() => focusCite(hit.n)}
                              className="max-w-full truncate rounded-lg border border-line px-2 py-1 text-left text-xs text-muted hover:border-accent"
                            >
                              <span className="text-accent">[{hit.n}]</span> {hit.docName}
                            </button>
                          ))}
                        </div>
                      ) : null}
                      <p className="mt-3 font-mono text-xs text-faint tabular-nums">
                        {answer.hits.length > 0
                          ? `${plural(answer.hits.length, "источник", "источника", "источников")} · `
                          : "без источников · "}
                        {formatSeconds(answer.ms)}
                      </p>
                    </>
                  ) : null}
                  {answer.status === "error" ? (
                    <p className="flex items-start gap-2 text-sm leading-relaxed text-danger">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {answer.error}
                    </p>
                  ) : null}
                </div>
              </article>
            )}
          </div>
        </section>

        <aside className={cls("archive-pane", pane === "sources" && "is-active")}>
          <div className="flex shrink-0 border-b border-line">
            <button
              type="button"
              onClick={() => setRightTab("quotes")}
              className={cls(
                "min-h-11 flex-1 px-3 text-sm font-medium",
                rightTab === "quotes" ? "border-b-2 border-accent text-fg" : "text-muted",
              )}
            >
              Цитаты
              {answer && answer.hits.length > 0 ? (
                <span className="ml-1 font-mono text-xs text-accent tabular-nums">{answer.hits.length}</span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setRightTab("eval")}
              className={cls(
                "min-h-11 flex-1 px-3 text-sm font-medium",
                rightTab === "eval" ? "border-b-2 border-accent text-fg" : "text-muted",
              )}
            >
              Eval
            </button>
          </div>
          {rightTab === "quotes" ? (
            <div className="archive-fill p-3">
              {!answer ? (
                <div className="rounded-xl border border-line bg-surface p-4">
                  <Database className="size-4 text-faint" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium">Цитаты ещё не собраны</p>
                  <p className="mt-2 text-sm leading-relaxed text-pretty text-muted">
                    После запроса здесь будут до четырёх фрагментов: файл, место и сходство.
                  </p>
                </div>
              ) : null}
              {answer && answer.hits.length === 0 ? (
                <div className="rounded-xl border border-line bg-surface p-4">
                  <p className="text-sm font-medium">Совпадений нет</p>
                  <p className="mt-2 text-sm leading-relaxed text-pretty text-muted">
                    В корпусе нет фрагмента по этому вопросу, поэтому ответ не достраивается.
                  </p>
                </div>
              ) : null}
              <ul className="flex flex-col gap-3">
                {answer?.hits.map((hit) => (
                  <li key={hit.chunk.id}>
                    <button
                      id={`hit-${hit.n}`}
                      type="button"
                      onClick={() => focusCite(hit.n)}
                      className={cls(
                        "w-full rounded-xl border bg-surface p-3 text-left",
                        activeCite === hit.n ? "border-accent" : "border-line",
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-sm bg-accent/15 px-1 text-xs font-medium text-accent tabular-nums">
                          {hit.n}
                        </span>
                        <span className={cls("font-mono text-xs tabular-nums", hit.similarity >= 85 ? "text-cite" : "text-muted")}>
                          Сходство: {hit.similarity}%
                        </span>
                      </span>
                      <span className="mt-2 block truncate text-sm">{hit.docName}</span>
                      <span className="mt-1 block font-mono text-xs text-faint">{hit.chunk.locator}</span>
                      <span className="mt-2 block text-sm leading-relaxed text-pretty text-muted">
                        <Highlighted text={hit.chunk.text} phrase={hit.highlight} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="archive-fill p-3">
              <p className="text-sm font-medium">Прогон перед запуском</p>
              <p className="mt-1 text-xs text-muted">25 вопросов · март 2026</p>
              <dl className="mt-3 grid grid-cols-2 gap-2">
                {EVAL_SUMMARY.map((metric) => (
                  <div key={metric.label} className="rounded-xl border border-line bg-surface p-3">
                    <dt className="text-xs text-muted">{metric.label}</dt>
                    <dd className={cls("mt-1 font-mono text-lg font-medium tabular-nums", metric.label === "Галлюцинации" ? "text-cite" : "text-fg")}>
                      {metric.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3 flex flex-wrap gap-1">
                {(
                  [
                    ["all", "Все"],
                    ["match", "Сошлось"],
                    ["abstain", "Отказы"],
                    ["partial", "Частично"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setVerdictFilter(id)}
                    className={cls(
                      "min-h-11 rounded-lg border px-3 text-xs font-medium",
                      verdictFilter === id ? "border-accent bg-accent/10 text-fg" : "border-line text-muted",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <ul className="mt-3 flex flex-col gap-2">
                {filteredEval.map((row) => (
                  <li key={row.id} className="rounded-lg border border-line bg-surface px-3 py-2">
                    <p className="text-sm leading-snug text-pretty">{row.question}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{row.expected}</p>
                    <p className="mt-2 flex items-center justify-between text-xs">
                      <span
                        className={cls(
                          "font-medium",
                          row.verdict === "match" && "text-cite",
                          row.verdict === "abstain" && "text-accent",
                          row.verdict === "partial" && "text-muted",
                        )}
                      >
                        {VERDICT_LABEL[row.verdict]}
                      </span>
                      <span className="font-mono text-faint tabular-nums">{row.time}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {keyOpen ? (
        <div
          className="fixed inset-0 z-20 grid place-items-center bg-bg/80 p-4"
          onClick={() => setKeyOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="key-title"
            className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-xl border border-line bg-surface p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="key-title" className="text-sm font-medium">
              Подключение Grok API
            </h2>
            <p
              className={cls(
                "mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
                link === "ok" ? "border-cite/40 text-cite" : link === "error" ? "border-danger/40 text-danger" : "border-line text-muted",
              )}
            >
              <span
                className={cls("size-1.5 rounded-full", link === "ok" ? "bg-cite" : link === "error" ? "bg-danger" : "bg-faint")}
                aria-hidden="true"
              />
              {link === "ok" ? "Подключено" : link === "error" ? "Ошибка" : "Не подключено"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-pretty text-muted">
              Ключ хранится только в этом браузере. Сервер передаёт его в xAI на время запроса и не записывает.
            </p>
            <label className="mt-3 block text-xs text-muted" htmlFor="xai-key">
              Ключ xAI
            </label>
            <div className="relative mt-1">
              <input
                ref={keyInputRef}
                id="xai-key"
                type="text"
                autoComplete="off"
                spellCheck={false}
                readOnly={Boolean(keyDraft) && !revealKey}
                value={keyDraft && !revealKey ? maskKey(keyDraft) : keyDraft}
                placeholder="xai-…"
                onChange={(event) => {
                  setKeyDraft(event.target.value);
                  setLink("off");
                  setLinkNote("");
                }}
                className="min-h-11 w-full rounded-lg border border-line bg-bg px-3 pr-24 font-mono text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setRevealKey((current) => !current)}
                disabled={!keyDraft}
                className="absolute top-1/2 right-1.5 inline-flex h-8 -translate-y-1/2 items-center gap-1 rounded-md px-2 text-xs text-muted hover:text-fg disabled:opacity-40"
              >
                {revealKey ? <EyeOff className="size-3.5" aria-hidden="true" /> : <Eye className="size-3.5" aria-hidden="true" />}
                {revealKey ? "Скрыть" : "Показать"}
              </button>
            </div>
            <label className="mt-3 block text-xs text-muted" htmlFor="xai-model">
              Модель
            </label>
            <select
              id="xai-model"
              value={modelChoices.includes(modelId) ? modelId : modelChoices[0]}
              onChange={(event) => {
                const next = event.target.value;
                setModelId(next);
                writeModel(next);
              }}
              className="mt-1 min-h-11 w-full rounded-lg border border-line bg-bg px-3 font-mono text-xs outline-none"
            >
              {modelChoices.map((id) => (
                <option key={id} value={id}>
                  {id === DEFAULT_TEXT_MODEL ? `${id} · рекомендуется` : id}
                </option>
              ))}
            </select>
            {linkNote ? <p className={cls("mt-2 text-xs", link === "error" ? "text-danger" : "text-cite")}>{linkNote}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={probing || keyDraft.trim().length < 8}
                onClick={() => void checkKey()}
                className="min-h-11 rounded-lg border border-line px-3 text-sm hover:border-accent disabled:opacity-40"
              >
                {probing ? "Проверяем" : "Проверить подключение"}
              </button>
              <button
                type="button"
                onClick={saveKey}
                className="min-h-11 rounded-lg bg-accent-strong px-4 text-sm font-medium text-on-accent hover:brightness-110"
              >
                Сохранить
              </button>
              <button
                type="button"
                onClick={clearKey}
                className="min-h-11 rounded-lg border border-line px-3 text-sm text-muted hover:text-fg"
              >
                Удалить ключ
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
