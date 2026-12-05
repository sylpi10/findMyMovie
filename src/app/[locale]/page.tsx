import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getDictionary, isLocale } from "@/i18n";
import { Button } from "@/components/ui/button";
import { posterUrl } from "@/lib/film-display";
import { randomPosters } from "@/lib/matching";
import { cn } from "@/lib/utils";

// New random posters on every visit
export const dynamic = "force-dynamic";

// Slight fan effect: left / middle / right poster
const TILTS = ["-rotate-6 translate-y-3", "z-10 scale-110", "rotate-6 translate-y-3"];

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const posters = await randomPosters(3);

  return (
    <section className="flex flex-col items-center gap-6 py-16 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{dict.home.title}</h1>
      <p className="text-muted-foreground max-w-xl text-lg">{dict.home.subtitle}</p>
      <Button asChild size="lg">
        <Link href={`/${locale}/quiz`}>{dict.home.start}</Link>
      </Button>

      {posters.length > 0 && (
        <div className="mt-10 flex items-start justify-center gap-4 sm:gap-6" aria-hidden>
          {posters.map((film, i) => (
            <Image
              key={film.id}
              src={posterUrl(film.poster_path, "w342")!}
              alt=""
              width={140}
              height={210}
              unoptimized
              priority
              className={cn(
                "h-[150px] w-[100px] rounded-lg object-cover shadow-lg sm:h-[210px] sm:w-[140px]",
                posters.length === 3 && TILTS[i]
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
