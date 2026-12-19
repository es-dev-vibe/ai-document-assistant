import { contentStems } from "@/lib/archive/retrieve";
import { NOT_FOUND, type Hit } from "@/lib/archive/types";

function bestSentence(query: string, text: string): string {
  const wanted = new Set(contentStems(query));
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 12);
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
export function composeDemo(query: string, hits: Hit[]): { abstain: boolean; answer: string } {
  if (hits.length === 0) return { abstain: true, answer: NOT_FOUND };
  const lines = hits.slice(0, 3).map((hit) => `${bestSentence(query, hit.chunk.text)} [${hit.n}]`);
  return { abstain: false, answer: lines.join(" ") };
}
