const SIZE = 600;
const OVERLAP = 120;

export function chunkText(raw: string): string[] {
  const text = raw.replace(/\s+/g, " ").trim();
  if (!text) return [];
  if (text.length <= SIZE) return [text];

  const parts: string[] = [];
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
