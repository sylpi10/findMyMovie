import Image from "next/image";
import { Film as FilmIcon } from "lucide-react";
import { posterUrl, type PosterSize } from "@/lib/film-display";
import { cn } from "@/lib/utils";

const WIDTHS: Record<PosterSize, number> = { w92: 46, w185: 120, w342: 200 };

type PosterProps = {
  path: string | null;
  title: string;
  size?: PosterSize;
  className?: string;
};

/** TMDB poster thumbnail (2:3), with a placeholder when there's no poster. */
export function Poster({ path, title, size = "w92", className }: PosterProps) {
  const width = WIDTHS[size];
  const height = Math.round(width * 1.5);
  const url = posterUrl(path, size);

  if (!url) {
    return (
      <div
        className={cn("bg-muted flex items-center justify-center rounded", className)}
        style={{ width, height }}
      >
        <FilmIcon className="text-muted-foreground h-4 w-4" />
      </div>
    );
  }

  return (
    <Image
      src={url}
      alt={`Affiche : ${title}`}
      width={width}
      height={height}
      unoptimized
      className={cn("rounded object-cover", className)}
    />
  );
}
