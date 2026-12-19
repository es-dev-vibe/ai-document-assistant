import { DEFAULT_TEXT_MODEL, isTextModel } from "@/lib/archive/models";

const STORAGE_KEY = "archive.xai.apiKey";
const MODEL_KEY = "archive.xai.model";
const LINK_KEY = "archive.xai.link";

export type LinkStatus = "off" | "ok" | "error";

export function readApiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export function writeApiKey(value: string) {
  const next = value.trim();
  try {
    if (!next) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* private mode */
  }
}

export function readModel(): string {
  try {
    const stored = localStorage.getItem(MODEL_KEY)?.trim() ?? "";
    return isTextModel(stored) ? stored : DEFAULT_TEXT_MODEL;
  } catch {
    return DEFAULT_TEXT_MODEL;
  }
}

export function writeModel(value: string) {
  const next = isTextModel(value) ? value : DEFAULT_TEXT_MODEL;
  try {
    localStorage.setItem(MODEL_KEY, next);
  } catch {
    /* private mode */
  }
}

export function readLink(): LinkStatus {
  try {
    const stored = localStorage.getItem(LINK_KEY);
    return stored === "ok" || stored === "error" ? stored : "off";
  } catch {
    return "off";
  }
}

export function writeLink(value: LinkStatus) {
  try {
    if (value === "off") localStorage.removeItem(LINK_KEY);
    else localStorage.setItem(LINK_KEY, value);
  } catch {
    /* private mode */
  }
}

export function maskKey(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}
