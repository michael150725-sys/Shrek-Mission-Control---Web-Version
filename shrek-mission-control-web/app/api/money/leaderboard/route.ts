import { NextRequest, NextResponse } from "next/server";
import { errorCode } from "@/lib/fm/http";
import { buildLeaderboard, type ChamberFilter } from "@/lib/fm/leaderboard";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("chamber");
  const chamber: ChamberFilter = raw === "senate" || raw === "all" ? raw : "house";
  try {
    return NextResponse.json(await buildLeaderboard(chamber));
  } catch (err) {
    console.error("money/leaderboard failed:", errorCode(err));
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
