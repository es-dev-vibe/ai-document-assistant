import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

const MAMMOTH_URL = "https://cdn.jsdelivr.net/npm/mammoth@1.9.0/mammoth.browser.min.js";
const PDFJS_CMAP = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/";
const PDFJS_FONTS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/";
const NO_TEXT_LAYER = "В этом PDF не обнаружен текстовый слой. Для обработки требуется OCR";

type PdfItem = { str?: string; hasEOL?: boolean };

type Pdfjs = {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: Record<string, unknown>) => {
    promise: Promise<{
      numPages: number;
      getPage: (n: number) => Promise<{
        getTextContent: () => Promise<{ items: PdfItem[] }>;
        getAnnotations: () => Promise<Array<{ contents?: string }>>;
        getOperatorList: () => Promise<{ fnArray: number[] }>;
      }>;
      destroy: () => Promise<void>;
    }>;
  };
  OPS: Record<string, number>;
};

type MammothApi = {
  extractRawText: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
};

let pdfjsPromise: Promise<Pdfjs> | null = null;

export function fileKind(file: { name: string; type?: string }): "pdf" | "docx" | "txt" | "md" | null {
  const name = file.name.toLowerCase();
  const type = (file.type ?? "").toLowerCase();
  if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (
    type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    name.endsWith(".docx")
  ) {
    return "docx";
  }
  if (type === "text/plain" || name.endsWith(".txt")) return "txt";
  if (type === "text/markdown" || name.endsWith(".md")) return "md";
  return null;
}

export async function extractText(file: File): Promise<string> {
  if (file.size > 8 * 1024 * 1024) throw new Error("Файл больше 8 МБ");
  const kind = fileKind(file);
  if (!kind) throw new Error("Нужен PDF, DOCX, TXT или MD");
  if (kind === "txt" || kind === "md") return (await file.text()).trim();
  if (kind === "docx") return extractDocx(file);
  return extractPdf(file);
}

function readable(value: string): boolean {
  return /[\p{L}\p{N}]{2,}/u.test(value.replace(/\s+/g, ""));
}

function loadPdfjs(): Promise<Pdfjs> {
  pdfjsPromise ??= import("pdfjs-dist").then((mod) => {
    const pdfjs = mod as unknown as Pdfjs;
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    return pdfjs;
  });
  return pdfjsPromise;
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const prior = document.querySelector(`script[data-src="${src}"]`);
    if (prior) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Не удалось загрузить читалку DOCX"));
    document.head.appendChild(script);
  });
}

async function extractDocx(file: File): Promise<string> {
  const host = window as Window & { mammoth?: MammothApi };
  if (!host.mammoth) await loadScript(MAMMOTH_URL);
  if (!host.mammoth) throw new Error("Читалка DOCX не инициализировалась");
  const result = await host.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value.trim();
}

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await loadPdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  let pdf: Awaited<ReturnType<Pdfjs["getDocument"]>["promise"]>;
  try {
    pdf = await pdfjs.getDocument({
      data,
      cMapUrl: PDFJS_CMAP,
      cMapPacked: true,
      standardFontDataUrl: PDFJS_FONTS,
      useSystemFonts: true,
      enableXfa: true,
      isEvalSupported: false,
    }).promise;
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "PasswordException") throw new Error("PDF закрыт паролем, текст прочитать нельзя");
    if (name === "InvalidPDFException") throw new Error("Файл повреждён или это не PDF");
    throw new Error("Не удалось прочитать PDF");
  }

  const textOps = new Set(
    ["showText", "showSpacedText", "nextLineShowText", "nextLineSetSpacingShowText"]
      .map((name) => pdfjs.OPS[name])
      .filter((code) => typeof code === "number"),
  );
  const pages: string[] = [];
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
      for (const note of notes) {
        if (note.contents) pageText += `\n${note.contents}`;
      }
      if (!readable(pageText) && !sawTextOperator) {
        const operators = await page.getOperatorList();
        if (operators.fnArray.some((fn) => textOps.has(fn))) sawTextOperator = true;
      }
      if (pageText.trim()) pages.push(pageText.trim());
    }
  } finally {
    await pdf.destroy().catch(() => undefined);
  }

  const text = pages.join("\n").trim();
  if (!readable(text)) {
    if (sawTextOperator) throw new Error("В PDF есть текст, но кодировка шрифта не позволила его прочитать");
    throw new Error(NO_TEXT_LAYER);
  }
  return text;
}
