import { getSupabase } from "./supabase";

const PER_IP_LIMIT = 5; // failed tries per window
const GLOBAL_LIMIT = 40; // failed tries from anyone per window
const WINDOW_MS = 15 * 60 * 1000;
const GLOBAL_WINDOW_MS = 60 * 60 * 1000;

// Fallback when the database is unavailable. Per server instance only, so it is a weaker guard.
const memory = new Map<string, number[]>();

function memoryFailures(ipHash: string, windowMs: number) {
  const now = Date.now();
  const recent = (memory.get(ipHash) ?? []).filter((t) => now - t < windowMs);
  memory.set(ipHash, recent);
  return recent.length;
}

export async function isLockedOut(ipHash: string): Promise<boolean> {
  const db = getSupabase();
  if (db) {
    try {
      const since = new Date(Date.now() - WINDOW_MS).toISOString();
      const globalSince = new Date(Date.now() - GLOBAL_WINDOW_MS).toISOString();
      const [perIp, global] = await Promise.all([
        db
          .from("login_attempts")
          .select("id", { count: "exact", head: true })
          .eq("ip_hash", ipHash)
          .eq("success", false)
          .gte("attempted_at", since),
        db
          .from("login_attempts")
          .select("id", { count: "exact", head: true })
          .eq("success", false)
          .gte("attempted_at", globalSince),
      ]);
      if (!perIp.error && !global.error) {
        return (perIp.count ?? 0) >= PER_IP_LIMIT || (global.count ?? 0) >= GLOBAL_LIMIT;
      }
    } catch {
      // fall through to memory
    }
  }
  return memoryFailures(ipHash, WINDOW_MS) >= PER_IP_LIMIT;
}

export async function recordAttempt(ipHash: string, success: boolean): Promise<void> {
  if (!success) memory.set(ipHash, [...(memory.get(ipHash) ?? []), Date.now()]);
  const db = getSupabase();
  if (!db) return;
  try {
    await db.from("login_attempts").insert({ ip_hash: ipHash, success });
    if (success) {
      const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      await db.from("login_attempts").delete().lt("attempted_at", cutoff);
    }
  } catch {
    // Logging must never block a login.
  }
}
