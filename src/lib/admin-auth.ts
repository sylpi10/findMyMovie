import { createSupabaseServerClient } from "@utils/supabase/server";

/**
 * For admin route handlers: returns a Supabase client acting as the logged-in
 * user (so RLS applies), or null if nobody is logged in.
 */
export async function getAdminSupabase() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return supabase;
}
