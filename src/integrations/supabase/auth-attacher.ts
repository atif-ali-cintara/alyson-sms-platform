import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(
  async ({ next, context }) => {
    if (typeof window === "undefined") return next({ context });

    const { supabase, isSupabaseConfigured } = await import("./client");
    if (!isSupabaseConfigured()) return next({ context });

    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return next({ context });

    return next({
      context: {
        ...context,
        fetch: (input: RequestInfo | URL, init?: RequestInit) => {
          const headers = new Headers(init?.headers);
          headers.set("Authorization", `Bearer ${token}`);
          return fetch(input, { ...init, headers });
        },
      },
    });
  },
);

import { getSupabasePublishableKey, getSupabaseUrl } from "@/lib/supabase-env";

export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const url = getSupabaseUrl();
  const key = getSupabasePublishableKey();
  if (!url || !key) {
    return next();
  }

  const request = getRequest();
  const authHeader = request?.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw new Response("Unauthorized", { status: 401 });
  }

  const { createClient } = await import("@supabase/supabase-js");
  const token = authHeader.replace("Bearer ", "");
  const client = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) {
    throw new Response("Unauthorized", { status: 401 });
  }

  return next({ context: { userId: data.user.id, user: data.user } });
});
