import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/api-helpers";
import { loadWindowItems, snapshotAll } from "@/lib/situations-server";
import { etDay } from "@/lib/format";

export const dynamic = "force-dynamic";

// Called once a day by Vercel Cron (04:30 UTC) so history keeps building on days nobody opens the site.
// Vercel sends "Authorization: Bearer <CRON_SECRET>". Without CRON_SECRET set, this refuses to run.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const client = db();
  if (!client) return NextResponse.json({ error: "storage_not_configured" }, { status: 503 });
  try {
    const { items } = await loadWindowItems(24);
    // Runs at 04:30 UTC, which is 11:30pm EST or 12:30am EDT. Subtracting two hours makes both
    // land on the Eastern day that just ended.
    const written = await snapshotAll(client, items, etDay(Date.now() - 2 * 3600 * 1000));
    return NextResponse.json({ ok: true, written });
  } catch {
    return NextResponse.json({ error: "snapshot_failed" }, { status: 500 });
  }
}
