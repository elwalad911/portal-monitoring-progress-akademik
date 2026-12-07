// Universal Supabase client - works both in Server and Client components
// For Server Components, caller should provide cookies for session management
// For Client Components, uses browser client with localStorage

import { createBrowserClient } from "@supabase/ssr";

export function createServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Supabase URL dan Key harus di-set");
  }

  // Always return browser client for universal compatibility
  // Session management via localStorage (NextAuth pattern)
  return createBrowserClient(url, key);
}
