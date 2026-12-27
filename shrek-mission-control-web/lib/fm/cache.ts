import { getSupabase } from "../supabase";

// Everything pulled from outside sources goes through here. Fresh data is served from the
// cache. If a source is down or rate-limited, the last good copy is served instead (marked stale),
// so a bad day at an outside service never blanks the page. This is a short-lived cache, not an archive.
export type Cached<T> = { data: T; stale: boolean; fetchedAt: string };

type Entry = { data: unknown; at: number };
const memory = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();

export async function cached<T>(key: string, ttlSec: number, loader: () => Promise<T>): Promise<Cached<T>> {
  const now = Date.now();
  const mem = memory.get(key);
  if (mem && now - mem.at < ttlSec * 1000) {
    return { data: mem.data as T, stale: false, fetchedAt: new Date(mem.at).toISOString() };
  }

  const db = getSupabase();
  let stored: Entry | null = mem ?? null;
  if (db) {
    try {
      const { data } = await db.from("fm_cache").select("data, fetched_at").eq("key", key).maybeSingle();
      if (data) {
        const at = new Date(data.fetched_at as string).getTime();
        stored = { data: data.data, at };
        if (now - at < ttlSec * 1000) {
          memory.set(key, stored);
          return { data: data.data as T, stale: false, fetchedAt: data.fetched_at as string };
        }
      }
    } catch {
      // Storage trouble should not stop a live fetch.
    }
  }

  let pending = inflight.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = (async () => {
      try {
        return await loader();
      } finally {
        inflight.delete(key);
      }
    })();
    inflight.set(key, pending);
  }

  try {
    const fresh = await pending;
    const at = Date.now();
    memory.set(key, { data: fresh, at });
    if (db) {
      try {
        await db.from("fm_cache").upsert({ key, data: fresh as object, fetched_at: new Date(at).toISOString() }, { onConflict: "key" });
      } catch {
        // Best effort.
      }
    }
    return { data: fresh, stale: false, fetchedAt: new Date(at).toISOString() };
  } catch (err) {
    if (stored) return { data: stored.data as T, stale: true, fetchedAt: new Date(stored.at).toISOString() };
    throw err;
  }
}
