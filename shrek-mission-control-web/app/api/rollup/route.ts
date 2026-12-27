import { NextRequest, NextResponse } from "next/server";
import { clusterStories } from "@/lib/cluster";
import { fetchSourcesDetailed, filterLastHours } from "@/lib/news-utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const hours = Math.min(72, Math.max(1, Number(request.nextUrl.searchParams.get("hours") || "24") || 24));
  const results = await fetchSourcesDetailed();
  const items = filterLastHours(
    results.flatMap((r) => r.items),
    hours,
  );
  const stories = clusterStories(items).slice(0, 40);
  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    hours,
    basedOnCount: items.length,
    sourcesOk: results.filter((r) => r.ok).length,
    sourcesTotal: results.length,
    stories,
  });
}
