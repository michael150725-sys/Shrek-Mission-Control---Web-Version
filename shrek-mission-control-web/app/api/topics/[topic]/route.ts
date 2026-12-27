import { NextRequest, NextResponse } from "next/server";
import { clusterStories } from "@/lib/cluster";
import { buildMatcher, itemMatches } from "@/lib/match";
import { MILITARY_SOURCES } from "@/lib/military-sources";
import { TOPIC_MAP, type TopicId } from "@/lib/topics";
import { loadWindowItems } from "@/lib/situations-server";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, ctx: { params: Promise<{ topic: string }> }) {
  const { topic } = await ctx.params;
  if (!(topic in TOPIC_MAP)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const def = TOPIC_MAP[topic as TopicId];
  const matcher = buildMatcher(def.keywords);
  const autoSources = new Set(MILITARY_SOURCES.filter((s) => s.topics?.includes(def.id)).map((s) => s.id));

  const { items, ok, total } = await loadWindowItems(48);
  const picked = items.filter((i) => autoSources.has(i.sourceId) || itemMatches(i, matcher, null));
  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    topic: def.id,
    label: def.label,
    basedOnCount: picked.length,
    sourcesOk: ok,
    sourcesTotal: total,
    stories: clusterStories(picked).slice(0, 25),
  });
}
