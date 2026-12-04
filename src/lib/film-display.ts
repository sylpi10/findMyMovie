/** Client-safe display helpers for films (no API calls, no secrets). */

export type PosterSize = "w92" | "w185" | "w342";

export function posterUrl(path: string | null, size: PosterSize = "w92") {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

export function tmdbMovieUrl(tmdbId: number) {
  return `https://www.themoviedb.org/movie/${tmdbId}`;
}

/** 112 → "1 h 52" ; 45 → "45 min" ; null → "—" */
export function formatRuntime(minutes: number | null) {
  if (minutes == null) return "—";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m.toString().padStart(2, "0")}` : `${h} h`;
}
