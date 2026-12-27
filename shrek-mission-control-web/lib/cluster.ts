import type { NewsItem } from "./types";

// Groups near-identical headlines from different outlets into one "story" and ranks stories.
// No AI: plain word overlap, how many outlets ran it, and how recent it is.

export type StoryOutlet = {
  sourceId: string;
  sourceName: string;
  title: string;
  link: string;
  publishedAt?: string;
  summary?: string;
};

export type Story = {
  id: string;
  headline: string;
  summary?: string;
  latest?: string;
  outlets: StoryOutlet[]; // one entry per outlet, newest article from that outlet
  outletCount: number;
  score: number;
};

const STOPWORDS = new Set(
  (
    "a an the and or but of to in on at for from by with as is are was were be been being it its this that these those " +
    "after before over under into out up down off about amid says say said new news live updates update latest report reports " +
    "what why how who when where will would could should may might can has have had not no yes more most than then also " +
    "us u.s. president trump's"
  ).split(" "),
);

// Very light stemming so "passes", "passed", "passing" all match "pass".
function stem(word: string): string {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith("es")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function tokens(title: string): Set<string> {
  const cleaned = title
    .toLowerCase()
    .replace(/\s[-|–—]\s[^-|–—]{2,40}$/, "") // trailing " - Outlet Name"
    .replace(/[’']s\b/g, "")
    .replace(/[^a-z0-9\s]/g, " ");
  const out = new Set<string>();
  for (const word of cleaned.split(/\s+/)) {
    if (word.length < 3 || STOPWORDS.has(word)) continue;
    out.add(stem(word));
  }
  return out;
}

export function similar(a: Set<string>, b: Set<string>): boolean {
  if (!a.size || !b.size) return false;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  if (inter < 3) return false;
  const union = a.size + b.size - inter;
  const jaccard = inter / union;
  const overlap = inter / Math.min(a.size, b.size);
  return jaccard >= 0.55 || (overlap >= 0.8 && inter >= 4);
}

const time = (v?: string) => (v ? new Date(v).getTime() || 0 : 0);

export function clusterStories(items: NewsItem[], now = Date.now()): Story[] {
  const n = items.length;
  const toks = items.map((i) => tokens(i.title));
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (a: number, b: number) => {
    parent[find(a)] = find(b);
  };

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (find(i) === find(j)) continue;
      if (similar(toks[i], toks[j])) union(i, j);
    }
  }

  const groups = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    const root = find(i);
    groups.set(root, [...(groups.get(root) ?? []), i]);
  }

  const stories: Story[] = [];
  for (const members of groups.values()) {
    // One entry per outlet: keep that outlet's newest article.
    const byOutlet = new Map<string, NewsItem>();
    for (const idx of members) {
      const item = items[idx];
      const existing = byOutlet.get(item.sourceId);
      if (!existing || time(item.publishedAt) > time(existing.publishedAt)) byOutlet.set(item.sourceId, item);
    }
    const outlets: StoryOutlet[] = Array.from(byOutlet.values())
      .sort((a, b) => time(b.publishedAt) - time(a.publishedAt))
      .map((i) => ({
        sourceId: i.sourceId,
        sourceName: i.sourceName,
        title: i.title,
        link: i.link,
        publishedAt: i.publishedAt,
        summary: i.summary,
      }));

    const lead = outlets[0];
    const latestMs = time(lead.publishedAt);
    const ageHours = latestMs ? Math.max(0, (now - latestMs) / 3_600_000) : 24;
    const recency = Math.max(0, 24 - ageHours) / 24; // 1 = just now, 0 = a day old
    const withSummary = outlets.find((o) => o.summary && o.summary.length > 40);

    stories.push({
      id: lead.link,
      headline: lead.title,
      summary: withSummary?.summary,
      latest: lead.publishedAt,
      outlets,
      outletCount: outlets.length,
      score: outlets.length * 10 + recency * 5,
    });
  }

  return stories.sort((a, b) => b.score - a.score);
}
