import { createClient } from "@supabase/supabase-js";

// Only used in server-side code (API routes). Never imported by client components.
// Uses the service_role key which bypasses RLS — keep it secret.
export const supabaseServer = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);
