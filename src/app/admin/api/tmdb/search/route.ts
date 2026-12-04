import { NextResponse, type NextRequest } from "next/server";
import { getAdminSupabase } from "@/lib/admin-auth";
import { searchMovies, TmdbError } from "@/lib/tmdb";

/** GET /admin/api/tmdb/search?q=… → TMDB results, flagged when already in the catalogue. */
export async function GET(request: NextRequest) {
  const supabase = await getAdminSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchMovies(query);

    const ids = results.map((r) => r.tmdb_id);
    const { data: existing, error } = ids.length
      ? await supabase.from("films").select("id, tmdb_id").in("tmdb_id", ids)
      : { data: [], error: null };
    if (error) throw error;

    const filmIdByTmdbId = new Map(existing?.map((f) => [f.tmdb_id, f.id]));
    return NextResponse.json({
      results: results.map((r) => ({
        ...r,
        film_id: filmIdByTmdbId.get(r.tmdb_id) ?? null,
      })),
    });
  } catch (e) {
    const status = e instanceof TmdbError ? e.status : 500;
    const message = e instanceof Error ? e.message : "Erreur inconnue.";
    return NextResponse.json({ error: message }, { status });
  }
}
