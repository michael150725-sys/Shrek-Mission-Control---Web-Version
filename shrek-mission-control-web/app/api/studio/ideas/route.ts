import { NextRequest, NextResponse } from "next/server";
import { DAY_RE, UUID_RE, bad, clip, db, notJson, readJson, storageDown, storageError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

const STATUSES = ["idea", "scripting", "filmed", "posted"];
const COLS = "id, title, notes, status, platform, publish_on, created_at";

export async function GET() {
  const s = db();
  if (!s) return storageDown();
  const { data, error } = await s.from("studio_ideas").select(COLS).order("created_at", { ascending: false }).limit(500);
  if (error) return storageError();
  return NextResponse.json({ ideas: data ?? [] });
}

export async function POST(request: NextRequest) {
  const bj = notJson(request);
  if (bj) return bj;
  const s = db();
  if (!s) return storageDown();
  const body = await readJson(request);
  const title = clip(body?.title, 200);
  if (!body || !title) return bad();
  const day = clip(body.publishOn, 10);
  const status = typeof body.status === "string" && STATUSES.includes(body.status) ? body.status : "idea";
  const { data, error } = await s
    .from("studio_ideas")
    .insert({ title, notes: clip(body.notes, 4000) || null, status, platform: clip(body.platform, 40) || null, publish_on: day && DAY_RE.test(day) ? day : null })
    .select(COLS)
    .single();
  if (error) return storageError();
  return NextResponse.json({ idea: data });
}

export async function PATCH(request: NextRequest) {
  const bj = notJson(request);
  if (bj) return bj;
  const s = db();
  if (!s) return storageDown();
  const body = await readJson(request);
  const id = typeof body?.id === "string" && UUID_RE.test(body.id) ? body.id : null;
  if (!body || !id) return bad();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if ("title" in body) {
    const t = clip(body.title, 200);
    if (!t) return bad();
    patch.title = t;
  }
  if ("notes" in body) patch.notes = clip(body.notes, 4000) || null;
  if ("platform" in body) patch.platform = clip(body.platform, 40) || null;
  if ("status" in body) {
    if (typeof body.status !== "string" || !STATUSES.includes(body.status)) return bad();
    patch.status = body.status;
  }
  if ("publishOn" in body) {
    const d = clip(body.publishOn, 10);
    if (d && !DAY_RE.test(d)) return bad();
    patch.publish_on = d || null;
  }
  const { error } = await s.from("studio_ideas").update(patch).eq("id", id);
  if (error) return storageError();
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const s = db();
  if (!s) return storageDown();
  const id = request.nextUrl.searchParams.get("id");
  if (!id || !UUID_RE.test(id)) return bad();
  const { error } = await s.from("studio_ideas").delete().eq("id", id);
  if (error) return storageError();
  return NextResponse.json({ ok: true });
}
