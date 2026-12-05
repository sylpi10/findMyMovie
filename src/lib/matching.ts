/**
 * Public questionnaire + matching (server only: called from Server Components).
 *
 * Rules (see CLAUDE.md):
 * - keep active films within the chosen runtime and era (films with unknown
 *   runtime / year are kept),
 * - rank by number of matching tagged answers,
 * - top 5, with the matching answers as the explanation.
 * Ties are ordered by a seeded shuffle: same seed → same order (shareable URL),
 * new seed → new picks among equally-scored films.
 */
import { supabasePublic } from "@utils/supabase/public";
import type { Locale } from "@/i18n/config";

export type PublicAnswer = {
  id: number;
  slug: string;
  position: number;
  label_fr: string;
  label_en: string;
  icon: string | null;
  runtime_max: number | null;
  year_min: number | null;
  year_max: number | null;
};

export type PublicQuestion = {
  id: number;
  slug: string;
  position: number;
  label_fr: string;
  label_en: string;
  kind: "tag" | "runtime" | "year";
  answers: PublicAnswer[];
};

export type SelectedAnswer = { question: PublicQuestion; answer: PublicAnswer };

export type MatchedFilm = {
  id: number;
  tmdb_id: number;
  title: string;
  year: number | null;
  runtime: number | null;
  poster_path: string | null;
};

export type Match = {
  film: MatchedFilm;
  score: number;
  /** Selected tag answers this film is tagged with (the explanation) */
  matched: PublicAnswer[];
};

export const RESULTS_LIMIT = 5;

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

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Reads `?<question slug>=<answer slug>` pairs. Unknown slugs are ignored.
 * `next` is the first active question without a valid answer (null = done).
 */
export function readSelection(questions: PublicQuestion[], params: SearchParams) {
  const selected: SelectedAnswer[] = [];
  let next: PublicQuestion | null = null;

  for (const question of questions) {
    const raw = params[question.slug];
    const value = Array.isArray(raw) ? raw[0] : raw;
    const answer = question.answers.find((a) => a.slug === value);
    if (answer) {
      selected.push({ question, answer });
    } else if (!next) {
      next = question;
    }
  }

  return { selected, next };
}

/** Builds the query string for a selection (+ optional extra params like seed). */
export function selectionQuery(selected: SelectedAnswer[], extra: Record<string, string> = {}) {
  const params = new URLSearchParams();
  for (const { question, answer } of selected) params.set(question.slug, answer.slug);
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  return params.toString();
}

export function newSeed() {
  return Math.random().toString(36).slice(2, 8);
}

/**
 * Stable pseudo-random number for (seed, film id): FNV-1a 32-bit followed by
 * a murmur3 finalizer (plain FNV is visibly biased on short similar strings).
 */
function seededRank(seed: string, id: number) {
  let hash = 0x811c9dc5;
  for (const char of `${seed}:${id}`) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

export async function findMatches(selected: SelectedAnswer[], seed: string): Promise<Match[]> {
  // Runtime limit: the smallest runtime_max among answered runtime questions (null = no limit)
  const limits = selected
    .filter(({ question }) => question.kind === "runtime")
    .map(({ answer }) => answer.runtime_max)
    .filter((max): max is number => max != null);
  const runtimeMax = limits.length ? Math.min(...limits) : null;

  // Release year range: intersection of answered year questions (null = no bound)
  const yearAnswers = selected
    .filter(({ question }) => question.kind === "year")
    .map(({ answer }) => answer);
  const mins = yearAnswers.map((a) => a.year_min).filter((y): y is number => y != null);
  const maxs = yearAnswers.map((a) => a.year_max).filter((y): y is number => y != null);
  const yearMin = mins.length ? Math.max(...mins) : null;
  const yearMax = maxs.length ? Math.min(...maxs) : null;

  const tagAnswers = selected
    .filter(({ question }) => question.kind === "tag")
    .map(({ answer }) => answer);

  let query = supabasePublic
    .from("films")
    .select("id, tmdb_id, title, year, runtime, poster_path, film_answers(answer_id)")
    .eq("active", true);

  if (runtimeMax != null) {
    // Films with unknown runtime are kept (decision: don't exclude them)
    query = query.or(`runtime.lte.${runtimeMax},runtime.is.null`);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Lecture des films impossible : ${error.message}`);

  type Row = MatchedFilm & { film_answers: { answer_id: number }[] };

  const inEra = (year: number | null) =>
    // Films with unknown year are kept (same choice as unknown runtime)
    year == null ||
    ((yearMin == null || year >= yearMin) && (yearMax == null || year <= yearMax));

  const scored = (data as Row[])
    .filter((film) => inEra(film.year))
    .map(({ film_answers, ...film }) => {
    const tagged = new Set(film_answers.map((fa) => fa.answer_id));
    const matched = tagAnswers.filter((a) => tagged.has(a.id));
    return { film, matched, score: matched.length };
  });

  return scored
    // With tag answers selected, a film must match at least one of them
    .filter((m) => tagAnswers.length === 0 || m.score > 0)
    .sort(
      (a, b) => b.score - a.score || seededRank(seed, a.film.id) - seededRank(seed, b.film.id)
    )
    .slice(0, RESULTS_LIMIT);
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
