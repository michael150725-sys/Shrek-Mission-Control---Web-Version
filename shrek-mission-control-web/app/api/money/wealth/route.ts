import { NextResponse } from "next/server";
import { errorCode } from "@/lib/fm/http";
import { getWealth } from "@/lib/fm/wealth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const r = await getWealth();
    return NextResponse.json({ series: r.data, stale: r.stale, fetchedAt: r.fetchedAt });
  } catch (err) {
    console.error("money/wealth failed:", errorCode(err));
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
