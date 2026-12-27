import { NextRequest, NextResponse } from "next/server";
import { UUID_RE, bad, clip, db, notJson, readJson, storageDown, storageError } from "@/lib/api-helpers";
import { parseKeywordList } from "@/lib/match";
import { computeStats, loadWindowItems, snapshotAll, type Situation } from "@/lib/situations-server";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return bad();
  const client = db();
  if (!client) return storageDown();

  const { data: sit, error } = await client.from("situations").select("*").eq("id", id).maybeSingle();
  if (error) return storageError();
  if (!sit) return bad("not_found", 404);

  const [{ items }, hiddenRes, notesRes, snapsRes] = await Promise.all([
    loadWindowItems(24),
    client.from("situation_hidden").select("link").eq("situation_id", id).limit(5000),
    client.from("situation_notes").select("id, body, created_at").eq("situation_id", id).order("created_at", { ascending: false }).limit(1000),
    client
      .from("situation_snapshots")
      .select("day, article_count, outlet_count, top_headline, top_link, top_outlets, starred, annotation")
      .eq("situation_id", id)
      .order("day", { ascending: false })
      .limit(120),
  ]);

  try {
    await snapshotAll(client, items);
  } catch {
    // best effort
  }

  const hidden = new Set((hiddenRes.data ?? []).map((r) => r.link as string));
  const stats = computeStats(sit as Situation, items, hidden);

  return NextResponse.json({
    situation: sit,
    stories: stats.stories.slice(0, 40),
    articleCount: stats.articleCount,
    outletCount: stats.outletCount,
    hiddenCount: hidden.size,
    notes: notesRes.data ?? [],
    snapshots: (snapsRes.data ?? []).reverse(),
  });
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return bad();
  const wrong = notJson(request);
  if (wrong) return wrong;
  const client = db();
  if (!client) return storageDown();
  const body = await readJson(request);
  if (!body) return bad();

  const update: Record<string, unknown> = {};
  if ("name" in body) {
    const name = clip(body.name, 80);
    if (!name) return bad("name_required");
    update.name = name;
  }
  if ("keywords" in body) {
    const kw = parseKeywordList(body.keywords);
    if (!kw.length) return bad("keywords_required");
    update.keywords = kw;
  }
  if ("excludeKeywords" in body) update.exclude_keywords = parseKeywordList(body.excludeKeywords);
  if ("assessment" in body) {
    if (typeof body.assessment !== "string") return bad();
    update.assessment = body.assessment.slice(0, 20000);
  }
  if ("status" in body) {
    if (body.status !== "active" && body.status !== "archived") return bad();
    update.status = body.status;
    update.archived_at = body.status === "archived" ? new Date().toISOString() : null;
  }
  if (!Object.keys(update).length) return bad();

  const { error } = await client.from("situations").update(update).eq("id", id);
  if (error) return storageError();
  return NextResponse.json({ ok: true });
}
