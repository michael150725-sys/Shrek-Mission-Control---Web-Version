import { NextResponse } from "next/server";
import { getPills } from "@/lib/fm/pills";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getPills());
}
