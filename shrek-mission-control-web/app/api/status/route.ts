import { NextResponse } from "next/server";
import { fetchSourcesDetailed, filterLastHours } from "@/lib/news-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const results = await fetchSourcesDetailed();
  const all = results.flatMap((r) => r.items);
  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    sourcesOk: results.filter((r) => r.ok).length,
    sourcesTotal: results.length,
    articles24h: filterLastHours(all, 24).length,
    sources: results.map(({ id, name, ok, count }) => ({ id, name, ok, count })),
  });
}
