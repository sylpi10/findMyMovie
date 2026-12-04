import { NextResponse, type NextRequest } from "next/server";
import { getAdminSupabase } from "@/lib/admin-auth";
import { getMovie, TmdbError } from "@/lib/tmdb";

/**
 * POST /admin/api/films/import  { tmdb_id }
 * Fetches the film from TMDB server-side and inserts it into `films`.
 * Only the id comes from the browser; stored data comes from TMDB.
 * → 201 { film_id } | 409 { film_id } if already in the catalogue.
 */
export async function POST(request: NextRequest) {
  const supabase = await getAdminSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const tmdbId = Number(body?.tmdb_id);
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) {
    return NextResponse.json({ error: "tmdb_id invalide." }, { status: 400 });
  }

  const findExisting = async () => {
    const { data } = await supabase
      .from("films")
      .select("id")
      .eq("tmdb_id", tmdbId)
      .maybeSingle();
    return data?.id ?? null;
  };

  const existingId = await findExisting();
  if (existingId) {
    return NextResponse.json(
      { error: "Ce film est déjà au catalogue.", film_id: existingId },
      { status: 409 }
    );
  }

  try {
    const movie = await getMovie(tmdbId);
    const { data, error } = await supabase
      .from("films")
      .insert(movie)
      .select("id")
      .single();

    if (error) {
      // Unique violation: added concurrently (e.g. double click)
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Ce film est déjà au catalogue.", film_id: await findExisting() },
          { status: 409 }
        );
      }
      throw new Error(error.message);
    }

    return NextResponse.json({ film_id: data.id }, { status: 201 });
  } catch (e) {
    const status = e instanceof TmdbError ? e.status : 500;
    const message = e instanceof Error ? e.message : "Erreur inconnue.";
    return NextResponse.json({ error: message }, { status });
  }
}
