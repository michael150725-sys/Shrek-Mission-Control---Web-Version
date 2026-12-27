import Parser from "rss-parser";
import { NEWS_SOURCES, SOURCE_MAP } from "./sources";
import { NewsItem } from "./types";

const parser = new Parser({
  timeout: 15000,
  customFields: {
    item: [
      "media:content",
      "media:thumbnail",
      "description",
      "content:encoded",
    ],
  },
});

const stripHtml = (value: string = "") =>
  value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const truncate = (value: string = "", length = 240) => {
  if (value.length <= length) return value;
  return `${value.slice(0, length).trimEnd()}…`;
};

const hasKeyword = (text: string, keywords: string[]) => {
  const lower = text.toLowerCase();
  return keywords.some((keyword) => lower.includes(keyword.toLowerCase()));
};

async function fetchFeedXml(feedUrl: string) {
  const response = await fetch(feedUrl, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Feed request failed (${response.status}) for ${feedUrl}`);
  }

  return response.text();
}

export type SourceResult = {
  id: string;
  name: string;
  ok: boolean;
  count: number;
  items: NewsItem[];
};

const OK_TTL_MS = 5 * 60 * 1000;
const FAIL_TTL_MS = 60 * 1000;
const cache = new Map<string, { at: number; result: SourceResult }>();
const inflight = new Map<string, Promise<SourceResult>>();

type Source = (typeof NEWS_SOURCES)[number];

function fixtureItems(source: Source): NewsItem[] {
  // Development only: lets the layout be checked without network access.
  const now = Date.now();
  return Array.from({ length: 6 }, (_, i) => ({
    sourceId: source.id,
    sourceName: source.name,
    sourceHomepage: source.homepage,
    title: `${source.name} sample headline number ${i + 1} about a developing story`,
    link: `${source.homepage}/sample-${i + 1}`,
    publishedAt: new Date(now - (i * 47 + 5) * 60 * 1000).toISOString(),
    summary: "Sample summary text used only for checking the layout in development.",
  }));
}

async function fetchOne(source: Source): Promise<SourceResult> {
  if (process.env.NEWS_FIXTURE === "1" && process.env.NODE_ENV !== "production") {
    const items = fixtureItems(source);
    return { id: source.id, name: source.name, ok: true, count: items.length, items };
  }
  const feedUrl = source.rss?.[0];
  if (!feedUrl) return { id: source.id, name: source.name, ok: false, count: 0, items: [] };
  try {
    const xml = await fetchFeedXml(feedUrl);
    const feed = await parser.parseString(xml);
    const items = (feed.items ?? []).slice(0, 15).map(
      (item) =>
        ({
          sourceId: source.id,
          sourceName: source.name,
          sourceHomepage: source.homepage,
          title: item.title?.trim() || "Untitled",
          link: item.link?.trim() || source.homepage,
          publishedAt: item.isoDate || item.pubDate,
          summary: truncate(
            stripHtml(item.contentSnippet || item.content || item.description || ""),
          ),
          image: undefined,
        }) satisfies NewsItem,
    );
    return { id: source.id, name: source.name, ok: true, count: items.length, items };
  } catch (error) {
    console.warn(`Feed failed for ${source.name}:`, error);
    return { id: source.id, name: source.name, ok: false, count: 0, items: [] };
  }
}

async function getOne(source: Source): Promise<SourceResult> {
  const hit = cache.get(source.id);
  if (hit) {
    const ttl = hit.result.ok ? OK_TTL_MS : FAIL_TTL_MS;
    if (Date.now() - hit.at < ttl) return hit.result;
  }
  const running = inflight.get(source.id);
  if (running) return running;
  const promise = fetchOne(source)
    .then((result) => {
      cache.set(source.id, { at: Date.now(), result });
      return result;
    })
    .finally(() => inflight.delete(source.id));
  inflight.set(source.id, promise);
  return promise;
}

export async function fetchSourcesDetailed(sourceIds?: string[]): Promise<SourceResult[]> {
  const selected = sourceIds?.length
    ? NEWS_SOURCES.filter((s) => sourceIds.includes(s.id))
    : NEWS_SOURCES;
  return Promise.all(selected.map((source) => getOne(source)));
}

export async function fetchSourceNews(sourceIds?: string[]): Promise<NewsItem[]> {
  const results = await fetchSourcesDetailed(sourceIds);
  return results.flatMap((r) => r.items);
}

export function sortByDate(items: NewsItem[]) {
  return [...items].sort((a, b) => {
    const aTime = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const bTime = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return bTime - aTime;
  });
}

export function filterLastHours(items: NewsItem[], hours: number) {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  return items.filter((item) => {
    const time = item.publishedAt ? new Date(item.publishedAt).getTime() : 0;
    return time >= cutoff;
  });
}

export function filterUsIran(items: NewsItem[]) {
  return items.filter((item) => {
    const source = SOURCE_MAP[item.sourceId];
    const keywords = source?.usIranKeywords ?? [
      "iran",
      "u.s.",
      "united states",
    ];
    return hasKeyword(`${item.title} ${item.summary ?? ""}`, keywords);
  });
}

export function buildFallbackSummary(items: NewsItem[], maxParagraphs = 2) {
  const top = sortByDate(items).slice(0, 8);
  if (!top.length) {
    return "No recent articles were available from the configured feeds.";
  }

  const grouped = new Map<string, string[]>();
  for (const item of top) {
    const key = item.sourceName;
    const existing = grouped.get(key) ?? [];
    existing.push(item.title);
    grouped.set(key, existing);
  }

  const lines = Array.from(grouped.entries()).map(([source, headlines]) => {
    return `${source} is highlighting ${headlines.slice(0, 2).join("; ")}.`;
  });

  const paragraphs: string[] = [];
  const midpoint = Math.ceil(lines.length / maxParagraphs);
  for (let i = 0; i < lines.length; i += midpoint) {
    paragraphs.push(lines.slice(i, i + midpoint).join(" "));
  }

  return paragraphs.slice(0, maxParagraphs).join("\n\n");
}
