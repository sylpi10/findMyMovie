import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./constants";

/**
 * Read-only client for the public site: anon (publishable) key, no session,
 * no cookies. RLS allows public reads on questions/answers/films/film_answers.
 */
export const supabasePublic = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
