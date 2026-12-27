import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "./supabase";

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export const bad = (error = "bad_request", status = 400) => NextResponse.json({ error }, { status });
export const storageDown = () => NextResponse.json({ error: "storage_not_configured" }, { status: 503 });
export const storageError = () => NextResponse.json({ error: "storage_error" }, { status: 500 });

// Changing endpoints only accept JSON. A cross-site form can't send that without a preflight.
export function notJson(request: NextRequest): NextResponse | null {
  return request.headers.get("content-type")?.includes("application/json") ? null : bad("bad_request", 415);
}

export async function readJson(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const db = () => getSupabase();

export const clip = (value: unknown, max: number): string | null =>
  typeof value === "string" ? value.trim().slice(0, max) : null;

export const todayUtc = () => new Date().toISOString().slice(0, 10);
