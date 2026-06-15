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

export async function fetchSourceNews(
  sourceIds?: string[],
): Promise<NewsItem[]> {
  const selected = sourceIds?.length
    ? NEWS_SOURCES.filter((s) => sourceIds.includes(s.id))
    : NEWS_SOURCES;

  const settled = await Promise.allSettled(
    selected.map(async (source) => {
      const feedUrl = source.rss?.[0];
      if (!feedUrl) return [] as NewsItem[];

      try {
        const xml = await fetchFeedXml(feedUrl);
        const feed = await parser.parseString(xml);

        return (feed.items ?? []).slice(0, 15).map(
          (item) =>
            ({
              sourceId: source.id,
              sourceName: source.name,
              sourceHomepage: source.homepage,
              title: item.title?.trim() || "Untitled",
              link: item.link?.trim() || source.homepage,
              publishedAt: item.isoDate || item.pubDate,
              summary: truncate(
                stripHtml(
                  item.contentSnippet || item.content || item.description || "",
                ),
              ),
              image: undefined,
            }) satisfies NewsItem,
        );
      } catch (error) {
        console.warn(`Feed failed for ${source.name}:`, error);
        return [] as NewsItem[];
      }
    }),
  );

  return settled.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );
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
