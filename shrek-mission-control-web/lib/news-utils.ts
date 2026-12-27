import Parser from "rss-parser";
import { NEWS_SOURCES, SOURCE_MAP } from "./sources";
import { MILITARY_SOURCES, type FeedSource } from "./military-sources";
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

type Source = FeedSource;

const FIXTURE_STORIES: { titles: string[]; summary: string }[] = [
  { titles: ["Senate passes stopgap spending bill to avert government shutdown", "US Senate passes stopgap bill averting government shutdown", "Senate approves stopgap spending bill, averting shutdown at deadline", "Stopgap spending bill passes Senate to avert government shutdown"], summary: "The chamber voted late in the evening after weeks of negotiation over funding levels and policy riders." },
  { titles: ["Iran talks stall as sanctions deadline looms", "Iran nuclear talks stall with sanctions deadline looming", "Talks with Iran stall as sanctions deadline approaches"], summary: "Negotiators from several countries said gaps remain on enrichment limits and inspections." },
  { titles: ["Winter storm hits Northeast, thousands without power", "Winter storm slams Northeast leaving thousands without power"], summary: "Utilities warned that restoration could take days in the hardest hit counties." },
  { titles: ["Veterans Affairs announces new claims processing backlog numbers"], summary: "The department said the backlog fell for the third straight month." },
  { titles: ["Pentagon unveils plan to modernize aging shipyards"], summary: "Officials said the multiyear effort would be funded through a mix of new and existing appropriations." },
  { titles: ["Federal Reserve officials signal patience on interest rate cuts"], summary: "Minutes from the latest meeting showed members split on how quickly inflation is cooling." },
  { titles: ["Supreme Court agrees to hear challenge to federal agency powers"], summary: "Arguments are expected this spring with a decision by the end of June." },
  { titles: ["Ukraine reports overnight drone attacks on energy sites"], summary: "Officials said air defenses intercepted most of the incoming drones." },
];

const MILITARY_FIXTURE = [
  "Pentagon weighs new carrier deployment as Iran tensions rise",
  "Veterans Affairs expands burn pit benefits eligibility",
  "Ukraine says Russian drones hit energy sites overnight",
  "NDAA conference text adds pay raise for junior enlisted troops",
  "CIA director testifies on intelligence community budget",
  "Taiwan reports increased Chinese military flights near the strait",
  "Cuba blackout deepens as fuel shipments stall",
  "Army to cut aging helicopter fleet under new modernization plan",
];

function fixtureItems(source: Source): NewsItem[] {
  // Development only: lets the layout be checked without network access.
  const now = Date.now();
  const idx = NEWS_SOURCES.findIndex((s) => s.id === source.id);
  const out: NewsItem[] = [];
  if (idx < 0) {
    const m = MILITARY_SOURCES.findIndex((s) => s.id === source.id);
    return MILITARY_FIXTURE.filter((_, i) => (i + m) % 3 !== 0).map((t, i) => ({
      sourceId: source.id,
      sourceName: source.name,
      sourceHomepage: source.homepage,
      title: t,
      link: `${source.homepage}/sample/m-${m}-${i}`,
      publishedAt: new Date(now - (i * 41 + m * 11 + 9) * 60 * 1000).toISOString(),
      summary: "Sample summary used only for checking the layout in development.",
    }));
  }
  FIXTURE_STORIES.forEach((story, i) => {
    // Each outlet covers a different slice so some stories get multi-outlet coverage.
    const takes = story.titles.length > 1 ? (i + idx) % 2 === 0 || idx < story.titles.length : (i + idx) % 5 === 0;
    if (!takes) return;
    const title = story.titles[idx % story.titles.length];
    out.push({
      sourceId: source.id,
      sourceName: source.name,
      sourceHomepage: source.homepage,
      title,
      link: `${source.homepage}/sample/${i}-${idx}`,
      publishedAt: new Date(now - (i * 53 + idx * 7 + 6) * 60 * 1000).toISOString(),
      summary: story.summary,
    });
  });
  return out;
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
    const suffix = source.googleSourceName ? ` - ${source.googleSourceName}` : "";
    const cleanTitle = (raw?: string) => {
      const t = raw?.trim() || "Untitled";
      return suffix && t.endsWith(suffix) ? t.slice(0, -suffix.length).trim() : t;
    };
    const titleOk = (raw?: string) => {
      if (!source.viaGoogleNews) return true;
      const t = raw?.trim() ?? "";
      if (suffix && !t.endsWith(suffix)) return false;
      const clean = cleanTitle(t);
      return clean.length >= 8 && !(source.skipTitle && source.skipTitle.test(clean));
    };
    const cutoff = source.viaGoogleNews ? Date.now() - 30 * 86400000 : 0;
    const items = (feed.items ?? [])
      .filter((item) => !cutoff || new Date(item.isoDate || item.pubDate || 0).getTime() >= cutoff)
      .filter((item) => titleOk(item.title))
      .slice(0, 15)
      .map(
        (item) =>
          ({
            sourceId: source.id,
            sourceName: source.name,
            sourceHomepage: source.homepage,
            title: cleanTitle(item.title),
            link: item.link?.trim() || source.homepage,
            publishedAt: item.isoDate || item.pubDate,
            summary: source.viaGoogleNews
              ? ""
              : truncate(stripHtml(item.contentSnippet || item.content || item.description || "")),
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
  const selected: Source[] = sourceIds?.length
    ? NEWS_SOURCES.filter((s) => sourceIds.includes(s.id))
    : NEWS_SOURCES;
  return Promise.all(selected.map((source) => getOne(source)));
}

export async function fetchMilitaryDetailed(): Promise<SourceResult[]> {
  return Promise.all(MILITARY_SOURCES.map((source) => getOne(source)));
}

// Every outlet, general and military, for matching situations and topics.
export async function fetchEverything(): Promise<{ results: SourceResult[]; militaryIds: Set<string> }> {
  const [general, military] = await Promise.all([fetchSourcesDetailed(), fetchMilitaryDetailed()]);
  return { results: [...general, ...military], militaryIds: new Set(military.map((r) => r.id)) };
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
