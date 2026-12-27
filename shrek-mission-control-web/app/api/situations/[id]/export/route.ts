import { NextRequest, NextResponse } from "next/server";
import { UUID_RE, bad, db, storageDown, storageError } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

const fmt = (iso: string) => new Date(iso).toISOString().replace("T", " ").slice(0, 16) + " UTC";

export async function GET(_request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return bad();
  const client = db();
  if (!client) return storageDown();

  const [sitRes, notesRes, snapsRes] = await Promise.all([
    client.from("situations").select("name, status, keywords, assessment").eq("id", id).maybeSingle(),
    client.from("situation_notes").select("body, created_at").eq("situation_id", id).order("created_at"),
    client
      .from("situation_snapshots")
      .select("day, article_count, top_headline, top_link, starred, annotation")
      .eq("situation_id", id)
      .order("day"),
  ]);
  if (sitRes.error || notesRes.error || snapsRes.error) return storageError();
  const sit = sitRes.data;
  if (!sit) return bad("not_found", 404);

  const lines: string[] = [];
  lines.push(`SITUATION: ${sit.name}`);
  lines.push(`Status: ${sit.status}`);
  lines.push(`Tracking keywords: ${(sit.keywords as string[]).join(", ")}`);
  lines.push(`Exported: ${fmt(new Date().toISOString())}`);
  lines.push("", "CURRENT ASSESSMENT", "------------------");
  lines.push(sit.assessment?.trim() || "(none written)");

  lines.push("", "NOTES LOG (oldest first)", "------------------------");
  if (!notesRes.data?.length) lines.push("(no notes)");
  for (const n of notesRes.data ?? []) lines.push("", `[${fmt(n.created_at)}]`, n.body);

  const marked = (snapsRes.data ?? []).filter((s) => s.starred || s.annotation);
  lines.push("", "STARRED AND ANNOTATED DAYS", "--------------------------");
  if (!marked.length) lines.push("(none)");
  for (const s of marked) {
    lines.push("", `${s.day}${s.starred ? " *" : ""}  (${s.article_count} articles)`);
    if (s.top_headline) lines.push(`Top story: ${s.top_headline}`);
    if (s.top_link) lines.push(s.top_link);
    if (s.annotation) lines.push(`Note: ${s.annotation}`);
  }

  const safe = String(sit.name).replace(/[^A-Za-z0-9 ._-]+/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "situation";
  return new NextResponse(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safe}-notes.txt"`,
    },
  });
}
