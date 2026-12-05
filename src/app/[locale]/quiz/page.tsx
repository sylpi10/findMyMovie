import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { format, getDictionary, isLocale } from "@/i18n";
import {
  label,
  loadQuestions,
  newSeed,
  readSelection,
  selectionQuery,
} from "@/lib/matching";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** One question per screen; answers are plain links that add `?question=answer`. */
export default async function QuizPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const questions = await loadQuestions();
  if (questions.length === 0) {
    return <p className="text-muted-foreground">{dict.quiz.noQuestions}</p>;
  }

  const { selected, next } = readSelection(questions, await searchParams);

  if (!next) {
    redirect(
      `/${locale}/results?${selectionQuery(selected, { seed: newSeed() })}`
    );
  }
  const current = selected.length + 1;
  const total = questions.length;
  const isFirst = selected.length === 0;
  const backHref = isFirst
    ? `/${locale}`
    : `/${locale}/quiz?${selectionQuery(selected.slice(0, -1))}`;
  const backLabel = isFirst ? dict.quiz.home : dict.quiz.back;

  return (
    <section className="space-y-8">
      <div className="space-y-3">
        <p className="text-muted-foreground text-sm">
          {format(dict.quiz.step, { current, total })}
        </p>
        <div className="bg-muted h-1.5 overflow-hidden rounded-full">
          <div
            className="bg-primary h-full rounded-full transition-all"
            style={{ width: `${((current - 1) / total) * 100}%` }}
          />
        </div>
        <h1 className="text-3xl font-bold">{label(next, locale)}</h1>
      </div>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {next.answers.map((answer) => (
          <li key={answer.id}>
            <Link
              href={`/${locale}/quiz?${selectionQuery([
                ...selected,
                { question: next, answer },
              ])}`}
              className="hover:border-primary hover:bg-muted flex items-center gap-3 rounded-lg border p-4 text-lg transition-colors"
            >
              <span className="text-2xl" aria-hidden>
                {answer.icon}
              </span>
              {label(answer, locale)}
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex gap-4 text-sm">
        <Link href={backHref} className="text-muted-foreground underline">
          ← {backLabel}
        </Link>
        {selected.length > 0 && (
          <Link
            href={`/${locale}/quiz`}
            className="text-muted-foreground underline"
          >
            {dict.quiz.restart}
          </Link>
        )}
      </div>
    </section>
  );
}
