import { NextRequest, NextResponse } from "next/server";
import { getBargoMembers, getRecentTradeCount } from "@/lib/fm/bargo";
import { loadLegislators } from "@/lib/fm/legislators";
import { getQuotes, hasQuoteKey } from "@/lib/fm/quotes";
import { getDebt } from "@/lib/fm/treasury";
import { getPacLeaders } from "@/lib/fm/pac";
import { getWealth } from "@/lib/fm/wealth";

export const dynamic = "force-dynamic";

// Runs once a day so the Follow the Money page opens fast and the outside sources are asked
// politely, on a schedule, instead of in a burst when someone loads the page.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const jobs: [string, () => Promise<unknown>][] = [
    ["legislators", loadLegislators],
    ["wealth", getWealth],
    ["debt", getDebt],
    ["members", getBargoMembers],
    ["recentTrades", getRecentTradeCount],
    ["pacLeaders", getPacLeaders],
  ];
  if (hasQuoteKey()) jobs.push(["quotes", getQuotes]);
  const results: Record<string, boolean> = {};
  for (const [name, fn] of jobs) {
    try {
      await fn();
      results[name] = true;
    } catch {
      results[name] = false;
    }
  }
  return NextResponse.json({ ok: true, results });
}
