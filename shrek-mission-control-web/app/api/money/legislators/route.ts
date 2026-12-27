import { NextResponse } from "next/server";
import { errorCode } from "@/lib/fm/http";
import { loadLegislators } from "@/lib/fm/legislators";

export const dynamic = "force-dynamic";

// Just enough to power the member search box.
export async function GET() {
  try {
    const r = await loadLegislators();
    return NextResponse.json({
      members: r.data.map((l) => ({
        id: l.bioguide,
        name: l.name,
        party: l.partyCode,
        state: l.state,
        district: l.district,
        chamber: l.chamber,
      })),
    });
  } catch (err) {
    console.error("money/legislators failed:", errorCode(err));
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
