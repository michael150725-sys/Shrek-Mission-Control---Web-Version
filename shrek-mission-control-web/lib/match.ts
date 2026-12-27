import type { NewsItem } from "./types";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Matches at the START of a word, so "iran" finds "Iranian" but "ran" doesn't find "Iran".
// Case-insensitive. Returns null when there are no keywords (matches nothing).
export function buildMatcher(keywords: string[]): RegExp | null {
  const cleaned = keywords.map((k) => k.trim().toLowerCase()).filter(Boolean);
  if (!cleaned.length) return null;
  return new RegExp(`(?:^|[^a-z0-9])(?:${cleaned.map(escape).join("|")})`, "i");
}

export function itemText(item: NewsItem): string {
  return `${item.title} ${item.summary ?? ""}`;
}

export function itemMatches(item: NewsItem, include: RegExp | null, exclude: RegExp | null): boolean {
  if (!include) return false;
  const text = itemText(item);
  if (!include.test(text)) return false;
  return !(exclude && exclude.test(text));
}

export function parseKeywordList(input: unknown): string[] {
  const raw = Array.isArray(input) ? input : typeof input === "string" ? input.split(/[,\n]/) : [];
  const out: string[] = [];
  for (const k of raw) {
    if (typeof k !== "string") continue;
    const t = k.trim().toLowerCase().slice(0, 60);
    if (t && !out.includes(t)) out.push(t);
    if (out.length >= 40) break;
  }
  return out;
}
