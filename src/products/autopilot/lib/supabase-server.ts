import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  getSupabaseServerKey,
  getSupabaseUrl,
  isSupabaseServerConfigured,
} from "@/lib/supabase-env";

let _client: SupabaseClient | undefined;

export function isSupabaseConfigured(): boolean {
  return isSupabaseServerConfigured();
}

function createSupabaseServerClient(): SupabaseClient {
  const url = getSupabaseUrl();
  const key = getSupabaseServerKey();
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or SUPABASE_SERVICE_ROLE_KEY) in .env, then restart the dev server.",
    );
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getSupabase(): SupabaseClient {
  if (!_client) _client = createSupabaseServerClient();
  return _client;
}

/** Lazy server client — only connects when credentials are present. */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop, receiver) {
    return Reflect.get(getSupabase(), prop, receiver);
  },
});
