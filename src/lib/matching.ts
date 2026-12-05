/**
 * Public questionnaire + matching: data access (server only, called from
 * Server Components). The matching rules themselves live in ./matching-core
 * (pure functions, unit-tested).
 */
import { supabasePublic } from "@utils/supabase/public";
import type { Locale } from "@/i18n/config";
import {
  rankFilms,
  type CandidateFilm,
  type Match,
  type MatchedFilm,
  type PublicQuestion,
  type SelectedAnswer,
} from "./matching-core";

export * from "./matching-core";

export function label(item: { label_fr: string; label_en: string }, locale: Locale) {
  return locale === "en" ? item.label_en : item.label_fr;
}

/** Active questions (with at least one answer), ordered, with ordered answers. */
export async function loadQuestions(): Promise<PublicQuestion[]> {
  const { data, error } = await supabasePublic
    .from("questions")
    .select(
      "id, slug, position, label_fr, label_en, kind, answers(id, slug, position, label_fr, label_en, icon, runtime_max, year_min, year_max)"
    )
    .eq("active", true)
    .order("position")
    .order("id");

  if (error) throw new Error(`Lecture des questions impossible : ${error.message}`);

  return (data as PublicQuestion[])
    .map((q) => ({
      ...q,
      answers: [...q.answers].sort((a, b) => a.position - b.position || a.id - b.id),
    }))
    .filter((q) => q.answers.length > 0);
}

export function newSeed() {
  return Math.random().toString(36).slice(2, 8);
}

/** Loads active films with their tags, then applies the matching rules. */
export async function findMatches(selected: SelectedAnswer[], seed: string): Promise<Match[]> {
  const { data, error } = await supabasePublic
    .from("films")
    .select("id, tmdb_id, title, year, runtime, poster_path, film_answers(answer_id)")
    .eq("active", true);

  if (error) throw new Error(`Lecture des films impossible : ${error.message}`);

  type Row = MatchedFilm & { film_answers: { answer_id: number }[] };
  const films: CandidateFilm[] = (data as Row[]).map(({ film_answers, ...film }) => ({
    ...film,
    answer_ids: film_answers.map((fa) => fa.answer_id),
  }));

  return rankFilms(films, selected, seed);
}

export type PosterFilm = { id: number; title: string; poster_path: string };

/** `count` random active films that have a poster (home page teaser). */
export async function randomPosters(count: number): Promise<PosterFilm[]> {
  const { data, error } = await supabasePublic
    .from("films")
    .select("id, title, poster_path")
    .eq("active", true)
    .not("poster_path", "is", null);

  if (error || !data) return []; // decorative block: fail silently

  // Fisher–Yates shuffle, then take the first `count`
  const films = [...(data as PosterFilm[])];
  for (let i = films.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [films[i], films[j]] = [films[j], films[i]];
  }
  return films.slice(0, count);
}
