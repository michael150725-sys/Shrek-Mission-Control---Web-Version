import { NextRequest, NextResponse } from "next/server";
import {
  buildFallbackSummary,
  fetchSourceNews,
  filterLastHours,
  filterUsIran,
  sortByDate,
} from "@/lib/news-utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const focus = request.nextUrl.searchParams.get("focus") || "global";
  const hours = Number(request.nextUrl.searchParams.get("hours") || "24");
  const itemsRaw = sortByDate(await fetchSourceNews());
  const itemsWindow = filterLastHours(itemsRaw, hours);
  const items = focus === "us-iran" ? filterUsIran(itemsWindow) : itemsWindow;

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    focus,
    hours,
    summary: buildFallbackSummary(items, 2),
    basedOnCount: items.length,
  });
}
