import { NextRequest, NextResponse } from "next/server";
import { DAY_RE, UUID_RE, bad, db, notJson, readJson, storageDown, storageError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

// Star a day on the timeline and/or write a note about it.
export async function PATCH(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return bad();
  const wrong = notJson(request);
  if (wrong) return wrong;
  const client = db();
  if (!client) return storageDown();
  const body = await readJson(request);
  if (!body || typeof body.day !== "string" || !DAY_RE.test(body.day)) return bad();

  const update: Record<string, unknown> = {};
  if (typeof body.starred === "boolean") update.starred = body.starred;
  if (typeof body.annotation === "string") update.annotation = body.annotation.slice(0, 2000);
  if (!Object.keys(update).length) return bad();

  const { data, error } = await client
    .from("situation_snapshots")
    .update(update)
    .eq("situation_id", id)
    .eq("day", body.day)
    .select("id");
  if (error) return storageError();
  if (!data?.length) return bad("not_found", 404);
  return NextResponse.json({ ok: true });
}
