import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only. The service key bypasses row-level security, so this file must never be imported
// from a client component. Nothing here is exposed to the browser.
let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  client =
    url && key
      ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      : null;
  return client;
}
