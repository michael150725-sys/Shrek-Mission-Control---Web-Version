import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const clip = (value: unknown, max: number): string | null =>
  typeof value === "string" ? value.trim().slice(0, max) : null;

function validLink(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const notReady = () => NextResponse.json({ error: "storage_not_configured" }, { status: 503 });

export async function GET() {
  const db = getSupabase();
  if (!db) return notReady();
  const { data, error } = await db
    .from("pins")
    .select("id, link, title, source_id, source_name, summary, published_at, pinned_at, note, situation_id")
    .order("pinned_at", { ascending: false })
    .limit(500);
  if (error) return NextResponse.json({ error: "storage_error" }, { status: 500 });
  return NextResponse.json({ pins: data ?? [] });
}

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "bad_request" }, { status: 415 });
  }
  const db = getSupabase();
  if (!db) return notReady();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const link = validLink(clip(body.link, 2000));
  const title = clip(body.title, 500);
  if (!link || !title) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const published = clip(body.publishedAt, 40);
  const publishedAt = published && !Number.isNaN(new Date(published).getTime()) ? new Date(published).toISOString() : null;

  const row = {
    link,
    title,
    source_id: clip(body.sourceId, 80),
    source_name: clip(body.sourceName, 120),
    summary: clip(body.summary, 1000),
    published_at: publishedAt,
  };

  const sid = typeof body.situationId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.situationId) ? body.situationId : null;
  if (sid) (row as Record<string, unknown>).situation_id = sid;

  // Upsert on link so pinning twice never creates a duplicate. A saved note is left untouched.
  const { error } = await db.from("pins").upsert(row, { onConflict: "link" });
  if (error) return NextResponse.json({ error: "storage_error" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

// Saves or clears the note on a pin (used by the Studio story board).
export async function PATCH(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "bad_request" }, { status: 415 });
  }
  const db = getSupabase();
  if (!db) return notReady();
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const link = validLink(clip(body.link, 2000));
  if (!link || typeof body.note !== "string") return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { error } = await db.from("pins").update({ note: clip(body.note, 2000) || null }).eq("link", link);
  if (error) return NextResponse.json({ error: "storage_error" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const db = getSupabase();
  if (!db) return notReady();
  const link = validLink(request.nextUrl.searchParams.get("link"));
  if (!link) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { error } = await db.from("pins").delete().eq("link", link);
  if (error) return NextResponse.json({ error: "storage_error" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
