import { NextResponse } from "next/server";
import { errorCode } from "@/lib/fm/http";
import { getPacLeaders } from "@/lib/fm/pac";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getPacLeaders());
  } catch (err) {
    console.error("money/pac failed:", errorCode(err));
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
