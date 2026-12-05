import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getDictionary, isLocale, tmdbLanguage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { FilmCard } from "@/components/public/film-card";
import {
  findMatches,
  label,
  loadQuestions,
  newSeed,
  readSelection,
  selectionQuery,
} from "@/lib/matching";
import { getLocalizedMovie } from "@/lib/tmdb";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ResultsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const query = await searchParams;
  const questions = await loadQuestions();
  const { selected, next } = readSelection(questions, query);

  // Incomplete answers → back to the questionnaire
  if (next || questions.length === 0) {
    redirect(`/${locale}/quiz?${selectionQuery(selected)}`);
  }

  // The seed makes the order among ties stable (reload / shared link)
  const seed = typeof query.seed === "string" && query.seed ? query.seed : null;
  if (!seed) {
    redirect(
      `/${locale}/results?${selectionQuery(selected, { seed: newSeed() })}`
    );
  }

  const matches = await findMatches(selected, seed);

  // Title / synopsis / poster in the visitor's language; fall back to DB data on failure
  const localized = await Promise.all(
    matches.map((m) =>
      getLocalizedMovie(m.film.tmdb_id, tmdbLanguage[locale]).catch(() => null)
    )
  );

  return (
    // Breaks out of the layout's max-w-3xl on large screens to fit 2 films per row
    <section className="space-y-8 xl:-mx-40">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold">{dict.results.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">
            {dict.results.yourChoices} :
          </span>
          {selected.map(({ question, answer }) => (
            <span
              key={question.id}
              className="rounded-full border px-2.5 py-0.5"
            >
              {answer.icon} {label(answer, locale)}
            </span>
          ))}
        </div>
      </div>

      {matches.length === 0 ? (
        <p className="text-muted-foreground">{dict.results.empty}</p>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {matches.map((match, i) => (
            <FilmCard
              key={match.film.id}
              match={match}
              localized={localized[i]}
              locale={locale}
              dict={dict}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {matches.length > 0 && (
          <Button asChild>
            <Link
              href={`/${locale}/results?${selectionQuery(selected, {
                seed: newSeed(),
              })}`}
            >
              {dict.results.moreIdeas}
            </Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href={`/${locale}/quiz`}>{dict.results.restart}</Link>
        </Button>
      </div>
    </section>
  );
}
