import { NextRequest, NextResponse } from "next/server";
import { UUID_RE, bad, db, notJson, readJson, storageDown, storageError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

function cleanLinks(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const v of value.slice(0, 50)) {
    if (typeof v !== "string") continue;
    try {
      const u = new URL(v);
      if (u.protocol === "http:" || u.protocol === "https:") out.push(u.toString().slice(0, 2000));
    } catch {
      // skip bad links
    }
  }
  return out;
}

// "Not relevant": hides these articles from this situation only.
export async function POST(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return bad();
  const wrong = notJson(request);
  if (wrong) return wrong;
  const client = db();
  if (!client) return storageDown();
  const body = await readJson(request);
  const links = cleanLinks(body?.links);
  if (!links.length) return bad();
  const { error } = await client
    .from("situation_hidden")
    .upsert(links.map((link) => ({ situation_id: id, link })), { onConflict: "situation_id,link" });
  if (error) return storageError();
  return NextResponse.json({ ok: true });
}

// Restore everything hidden for this situation.
export async function DELETE(_request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return bad();
  const client = db();
  if (!client) return storageDown();
  const { error } = await client.from("situation_hidden").delete().eq("situation_id", id);
  if (error) return storageError();
  return NextResponse.json({ ok: true });
}
