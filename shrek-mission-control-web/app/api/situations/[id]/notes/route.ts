import { NextRequest, NextResponse } from "next/server";
import { UUID_RE, bad, clip, db, notJson, readJson, storageDown, storageError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return bad();
  const wrong = notJson(request);
  if (wrong) return wrong;
  const client = db();
  if (!client) return storageDown();
  const body = await readJson(request);
  const text = body ? clip(body.body, 5000) : null;
  if (!text) return bad("note_required");
  const { data, error } = await client.from("situation_notes").insert({ situation_id: id, body: text }).select("id, body, created_at").single();
  if (error) return storageError();
  return NextResponse.json({ ok: true, note: data });
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const noteId = request.nextUrl.searchParams.get("noteId") ?? "";
  if (!UUID_RE.test(id) || !UUID_RE.test(noteId)) return bad();
  const client = db();
  if (!client) return storageDown();
  const { error } = await client.from("situation_notes").delete().eq("id", noteId).eq("situation_id", id);
  if (error) return storageError();
  return NextResponse.json({ ok: true });
}
