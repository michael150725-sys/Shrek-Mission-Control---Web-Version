import { NextRequest, NextResponse } from "next/server";
import { errorCode } from "@/lib/fm/http";
import { BIOGUIDE_RE, buildMemberProfile } from "@/lib/fm/member";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ bioguide: string }> }) {
  const { bioguide } = await params;
  if (!BIOGUIDE_RE.test(bioguide)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  try {
    const profile = await buildMemberProfile(bioguide);
    if (!profile) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json(profile);
  } catch (err) {
    console.error("money/member failed:", errorCode(err));
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
