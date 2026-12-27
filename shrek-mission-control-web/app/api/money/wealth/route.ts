import { NextResponse } from "next/server";
import { getWealth } from "@/lib/fm/wealth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const r = await getWealth();
    return NextResponse.json({ series: r.data, stale: r.stale, fetchedAt: r.fetchedAt });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
