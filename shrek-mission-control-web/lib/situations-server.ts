import type { SupabaseClient } from "@supabase/supabase-js";
import { clusterStories, type Story } from "./cluster";
import { buildMatcher, itemMatches } from "./match";
import { fetchEverything, filterLastHours } from "./news-utils";
import type { NewsItem } from "./types";
import { etDay } from "./format";

export type Situation = {
  id: string;
  name: string;
  keywords: string[];
  exclude_keywords: string[];
  status: "active" | "archived";
  assessment: string;
  sort_order: number;
  created_at: string;
  archived_at: string | null;
};

export type Stats = {
  matched: NewsItem[];
  stories: Story[];
  articleCount: number;
  outletCount: number;
};

export function computeStats(sit: Pick<Situation, "keywords" | "exclude_keywords">, items: NewsItem[], hidden: Set<string>): Stats {
  const inc = buildMatcher(sit.keywords);
  const exc = buildMatcher(sit.exclude_keywords);
  const matched = items.filter((i) => !hidden.has(i.link) && itemMatches(i, inc, exc));
  return {
    matched,
    stories: clusterStories(matched),
    articleCount: matched.length,
    outletCount: new Set(matched.map((i) => i.sourceId)).size,
  };
}

export async function loadWindowItems(hours = 24): Promise<{ items: NewsItem[]; ok: number; total: number }> {
  const { results } = await fetchEverything();
  const all = results.flatMap((r) => r.items);
  // The same link can appear from two feeds; keep one.
  const seen = new Set<string>();
  const unique = all.filter((i) => (seen.has(i.link) ? false : (seen.add(i.link), true)));
  return { items: filterLastHours(unique, hours), ok: results.filter((r) => r.ok).length, total: results.length };
}

export async function loadHiddenMap(db: SupabaseClient): Promise<Map<string, Set<string>>> {
  const { data } = await db.from("situation_hidden").select("situation_id, link").limit(20000);
  const map = new Map<string, Set<string>>();
  for (const row of data ?? []) {
    const set = map.get(row.situation_id) ?? new Set<string>();
    set.add(row.link);
    map.set(row.situation_id, set);
  }
  return map;
}

// Records today's coverage for EVERY situation, archived ones included, so history keeps building.
// If the day already has a row with a higher count, it is kept (a later run with fewer fresh
// articles in the feeds shouldn't erase the day's peak). Stars and annotations are never touched.
export async function snapshotAll(db: SupabaseClient, items: NewsItem[], dayOverride?: string): Promise<number> {
  const { data: sits } = await db.from("situations").select("id, keywords, exclude_keywords");
  if (!sits?.length) return 0;
  const hiddenMap = await loadHiddenMap(db);
  const day = dayOverride ?? etDay();
  const { data: existing } = await db.from("situation_snapshots").select("situation_id, article_count").eq("day", day);
  const prev = new Map((existing ?? []).map((r) => [r.situation_id as string, r.article_count as number]));

  const rows = [];
  for (const sit of sits) {
    const stats = computeStats(sit as Situation, items, hiddenMap.get(sit.id) ?? new Set());
    const before = prev.get(sit.id);
    if (before !== undefined && before > stats.articleCount) continue;
    const top = stats.stories[0];
    rows.push({
      situation_id: sit.id,
      day,
      article_count: stats.articleCount,
      outlet_count: stats.outletCount,
      top_headline: top?.headline ?? null,
      top_link: top?.outlets[0]?.link ?? null,
      top_outlets: top?.outletCount ?? 0,
      updated_at: new Date().toISOString(),
    });
  }
  if (!rows.length) return 0;
  const { error } = await db.from("situation_snapshots").upsert(rows, { onConflict: "situation_id,day" });
  if (error) throw new Error("snapshot failed");
  return rows.length;
}
