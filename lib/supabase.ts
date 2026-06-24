import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface Insight {
  id: string;
  title: string;
  tags: string[];
  raw: string;
  source_type: "text" | "link" | "image" | "voice";
  created_at: string;
}

let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!_client) {
    _client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return _client;
}
