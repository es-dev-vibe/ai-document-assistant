import type { ArchiveChunk, ArchiveDoc, Hit } from "@/lib/archive/types";

const STOP = new Set([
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
  "вам",
]);

const SUFFIXES = [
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
  "о",
];

export function norm(value: string): string {
  return value
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^a-zа-я0-9%]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stemToken(word: string): string {
  let stem = word;
  for (const suffix of SUFFIXES) {
    if (stem.endsWith(suffix) && stem.length - suffix.length >= 4) {
      stem = stem.slice(0, -suffix.length);
      break;
    }
  }
  return stem.length > 5 ? stem.slice(0, 5) : stem;
}

function stems(normalized: string): string[] {
  const out: string[] = [];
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

export function contentStems(value: string): string[] {
  return stems(norm(value));
}

function phraseHits(queryNorm: string, textNorm: string): number {
  const words = queryNorm.split(" ").filter((word) => word.length >= 5 && !STOP.has(word));
  let count = 0;
  for (let index = 0; index < words.length - 1; index += 1) {
    if (textNorm.includes(`${words[index]} ${words[index + 1]}`)) count += 1;
  }
  return count;
}

function bestHighlight(query: string, chunk: ArchiveChunk, anchorHits: number): string {
  if (anchorHits > 0 && chunk.highlight && chunk.text.includes(chunk.highlight)) return chunk.highlight;
  const wanted = new Set(stems(norm(query)));
  const sentences = chunk.text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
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

export function retrieve(query: string, chunks: ArchiveChunk[], docs: ArchiveDoc[]): Hit[] {
  const q = norm(query);
  if (q.length < 3) return [];
  const qStems = [...new Set(stems(q))];
  if (qStems.length === 0) return [];

  const scored: { chunk: ArchiveChunk; docName: string; similarity: number; score: number }[] = [];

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
    let score = coverage * 0.7 + Math.min(overlap.length, 6) * 0.04 + anchorHits * 0.2 + phrases * 0.08;
    if (anchorHits > 0) score = Math.max(score, 0.88 + Math.min(anchorHits, 2) * 0.03);
    if (anchorHits === 0 && phrases === 0 && (coverage < 0.4 || score < 0.48)) continue;
    if (anchorHits === 0 && overlap.length < 2 && phrases === 0) continue;
    score = Math.min(score, 0.96);

    const doc = docs.find((item) => item.id === chunk.docId);
    scored.push({
      chunk,
      docName: doc?.name ?? "Документ",
      similarity: Math.round(score * 100),
      score: score + chunk.salience / 1000,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map((hit, index) => ({
    n: index + 1,
    chunk: hit.chunk,
    docName: hit.docName,
    similarity: hit.similarity,
    highlight: bestHighlight(query, hit.chunk, hit.chunk.anchors.some((anchor) => q.includes(norm(anchor))) ? 1 : 0),
  }));
}
