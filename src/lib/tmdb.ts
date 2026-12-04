/**
 * TMDB API client — SERVER ONLY (route handlers / Server Components).
 * The read access token must never reach the browser.
 */
if (typeof window !== "undefined") {
  throw new Error("lib/tmdb.ts must only be imported on the server");
}

const TMDB_API = "https://api.themoviedb.org/3";
const LANGUAGE = "fr-FR"; // admin is French; reference titles are stored in French

export class TmdbError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

export type TmdbSearchResult = {
  tmdb_id: number;
  title: string;
  original_title: string;
  year: number | null;
  poster_path: string | null;
  overview: string;
};

export type TmdbMovie = {
  tmdb_id: number;
  title: string;
  year: number | null;
  runtime: number | null;
  poster_path: string | null;
};

type RawMovie = {
  id: number;
  title: string;
  original_title: string;
  release_date?: string;
  poster_path: string | null;
  overview?: string;
  runtime?: number | null;
};

function yearOf(releaseDate?: string): number | null {
  const year = releaseDate ? parseInt(releaseDate.slice(0, 4), 10) : NaN;
  return Number.isNaN(year) ? null : year;
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    throw new TmdbError(
      "TMDB_READ_ACCESS_TOKEN n'est pas défini dans .env.local (redémarrez le serveur après l'avoir ajouté).",
      500
    );
  }

  const url = new URL(`${TMDB_API}${path}`);
  for (const [key, value] of Object.entries({ language: LANGUAGE, ...params })) {
    url.searchParams.set(key, value);
  }

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
    cache: "no-store",
  });

  if (res.status === 401) {
    throw new TmdbError("Token TMDB refusé : vérifiez TMDB_READ_ACCESS_TOKEN.", 502);
  }
  if (res.status === 404) {
    throw new TmdbError("Film introuvable sur TMDB.", 404);
  }
  if (!res.ok) {
    throw new TmdbError(`Erreur TMDB (code ${res.status}).`, 502);
  }
  return res.json() as Promise<T>;
}

export async function searchMovies(query: string): Promise<TmdbSearchResult[]> {
  const data = await tmdbFetch<{ results: RawMovie[] }>("/search/movie", {
    query,
    include_adult: "false",
  });
  return data.results.map((m) => ({
    tmdb_id: m.id,
    title: m.title,
    original_title: m.original_title,
    year: yearOf(m.release_date),
    poster_path: m.poster_path,
    overview: m.overview ?? "",
  }));
}

export async function getMovie(tmdbId: number): Promise<TmdbMovie> {
  const m = await tmdbFetch<RawMovie>(`/movie/${tmdbId}`);
  return {
    tmdb_id: m.id,
    title: m.title,
    year: yearOf(m.release_date),
    // TMDB uses 0 when the runtime is unknown
    runtime: m.runtime ? m.runtime : null,
    poster_path: m.poster_path,
  };
}
