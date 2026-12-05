import Image from "next/image";
import { Film as FilmIcon } from "lucide-react";

import { formatRuntime, posterUrl } from "@/lib/film-display";
import { label, type Match } from "@/lib/matching";
import type { Dictionary, Locale } from "@/i18n";
import type { LocalizedMovie } from "@/lib/tmdb";

type FilmCardProps = {
  match: Match;
  /** TMDB data in the visitor's language; null if TMDB failed (falls back to DB data) */
  localized: LocalizedMovie | null;
  locale: Locale;
  dict: Dictionary;
};

export function FilmCard({ match, localized, locale, dict }: FilmCardProps) {
  const { film, matched } = match;
  const title = localized?.title ?? film.title;
  const poster = posterUrl(localized?.poster_path ?? film.poster_path, "w342");

  return (
    <article className="flex gap-4 rounded-lg border p-4 sm:gap-6">
      {poster ? (
        <Image
          src={poster}
          alt={title}
          width={120}
          height={180}
          unoptimized
          className="h-[180px] w-[120px] shrink-0 rounded object-cover shadow-2xl"
        />
      ) : (
        <div className="bg-muted flex h-[180px] w-[120px] shrink-0 items-center justify-center rounded">
          <FilmIcon className="text-muted-foreground h-6 w-6" />
        </div>
      )}

      <div className="min-w-0 space-y-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-muted-foreground text-sm">
          {[
            film.year,
            film.runtime != null
              ? formatRuntime(film.runtime)
              : dict.results.unknownRuntime,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className="line-clamp-4 text-sm">
          {localized?.overview || dict.results.noOverview}
        </p>
        {matched.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
            <span className="text-muted-foreground">{dict.results.why} :</span>
            {matched.map((answer) => (
              <span
                key={answer.id}
                className="bg-muted rounded-full px-2.5 py-0.5"
              >
                {answer.icon} {label(answer, locale)}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
