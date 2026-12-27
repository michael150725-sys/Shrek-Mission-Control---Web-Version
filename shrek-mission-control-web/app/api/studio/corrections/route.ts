import { NextRequest, NextResponse } from "next/server";
import { DAY_RE, UUID_RE, bad, clip, db, notJson, readJson, storageDown, storageError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

const COLS = "id, happened_on, platform, what_was_wrong, correction, link, created_at";

function validLink(value: string | null): string | null {
  if (!value) return null;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const s = db();
  if (!s) return storageDown();
  const { data, error } = await s.from("studio_corrections").select(COLS).order("happened_on", { ascending: false }).order("created_at", { ascending: false }).limit(500);
  if (error) return storageError();
  return NextResponse.json({ corrections: data ?? [] });
}

export async function POST(request: NextRequest) {
  const bj = notJson(request);
  if (bj) return bj;
  const s = db();
  if (!s) return storageDown();
  const body = await readJson(request);
  const day = clip(body?.happenedOn, 10);
  const wrong = clip(body?.whatWasWrong, 2000);
  const fix = clip(body?.correction, 2000);
  if (!body || !day || !DAY_RE.test(day) || !wrong || !fix) return bad();
  const rawLink = clip(body.link, 2000);
  const link = validLink(rawLink);
  if (rawLink && !link) return bad();
  const { data, error } = await s
    .from("studio_corrections")
    .insert({ happened_on: day, platform: clip(body.platform, 40) || null, what_was_wrong: wrong, correction: fix, link })
    .select(COLS)
    .single();
  if (error) return storageError();
  return NextResponse.json({ correction: data });
}

export async function DELETE(request: NextRequest) {
  const s = db();
  if (!s) return storageDown();
  const id = request.nextUrl.searchParams.get("id");
  if (!id || !UUID_RE.test(id)) return bad();
  const { error } = await s.from("studio_corrections").delete().eq("id", id);
  if (error) return storageError();
  return NextResponse.json({ ok: true });
}
