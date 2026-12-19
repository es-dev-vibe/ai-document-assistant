export const NOT_FOUND = "В документах эта информация отсутствует.";

export type ArchiveDoc = {
  id: string;
  name: string;
};

export type ArchiveChunk = {
  id: string;
  docId: string;
  locator: string;
  text: string;
  highlight: string;
  anchors: string[];
  salience: number;
  later?: boolean;
};

export type Hit = {
  n: number;
  chunk: ArchiveChunk;
  docName: string;
  similarity: number;
  highlight: string;
};

export type AskPassage = {
  n: number;
  file: string;
  locator: string;
  text: string;
  later: boolean;
};

export type AskResult =
  | { ok: true; abstain: boolean; answer: string; model: string }
  | { ok: false; error: string };
