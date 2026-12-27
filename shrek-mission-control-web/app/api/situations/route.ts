import { addDays, etDay } from "@/lib/format";
import { NextRequest, NextResponse } from "next/server";
import { bad, clip, db, notJson, readJson, storageDown, storageError } from "@/lib/api-helpers";
import { parseKeywordList } from "@/lib/match";
import { computeStats, loadHiddenMap, loadWindowItems, snapshotAll, type Situation } from "@/lib/situations-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const client = db();
  if (!client) return storageDown();
  const includeArchived = request.nextUrl.searchParams.get("archived") === "1";

  const [{ data: sits, error }, { items, ok, total }] = await Promise.all([
    client.from("situations").select("*").order("sort_order").order("created_at"),
    loadWindowItems(24),
  ]);
  if (error) return storageError();

  // Quietly keep history growing: every time this page loads, today's row is refreshed.
  try {
    await snapshotAll(client, items);
  } catch {
    // History is best effort; the cards still load.
  }

  const hiddenMap = await loadHiddenMap(client);
  const since = addDays(etDay(), -14);
  const { data: snaps } = await client
    .from("situation_snapshots")
    .select("situation_id, day, article_count")
    .gte("day", since)
    .order("day");
  const sparkMap = new Map<string, { day: string; count: number }[]>();
  for (const s of snaps ?? []) {
    const arr = sparkMap.get(s.situation_id) ?? [];
    arr.push({ day: s.day, count: s.article_count });
    sparkMap.set(s.situation_id, arr);
  }

  const list = (sits as Situation[])
    .filter((s) => includeArchived || s.status === "active")
    .map((s) => {
      const stats = computeStats(s, items, hiddenMap.get(s.id) ?? new Set());
      const top = stats.stories[0];
      return {
        ...s,
        articleCount: stats.articleCount,
        outletCount: stats.outletCount,
        top: top ? { headline: top.headline, outletCount: top.outletCount } : null,
        spark: sparkMap.get(s.id) ?? [],
      };
    });

  return NextResponse.json({ situations: list, sourcesOk: ok, sourcesTotal: total });
}

export async function POST(request: NextRequest) {
  const wrong = notJson(request);
  if (wrong) return wrong;
  const client = db();
  if (!client) return storageDown();
  const body = await readJson(request);
  if (!body) return bad();

  const name = clip(body.name, 80);
  const keywords = parseKeywordList(body.keywords);
  if (!name || !keywords.length) return bad("name_and_keywords_required");

  const { data: last } = await client.from("situations").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const { data, error } = await client
    .from("situations")
    .insert({
      name,
      keywords,
      exclude_keywords: parseKeywordList(body.excludeKeywords),
      sort_order: (last?.[0]?.sort_order ?? 0) + 1,
    })
    .select("id")
    .single();
  if (error) return storageError();
  return NextResponse.json({ ok: true, id: data.id });
}
