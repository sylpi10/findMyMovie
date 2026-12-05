/**
 * Pure matching logic: no database, no Next.js, no imports (unit-tested in
 * tests/matching.test.mjs with Node's built-in test runner).
 *
 * Rules (see CLAUDE.md):
 * - keep films within the chosen runtime and era (films with unknown
 *   runtime / year are kept),
 * - rank by number of matching tagged answers,
 * - top 5, with the matching answers as the explanation.
 * Ties are ordered by a seeded shuffle: same seed → same order (shareable URL),
 * new seed → new picks among equally-scored films.
 */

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

/** A film as needed for matching: its data + the ids of the answers it's tagged with */
export type CandidateFilm = MatchedFilm & { answer_ids: number[] };

export type Match = {
  film: MatchedFilm;
  score: number;
  /** Selected tag answers this film is tagged with (the explanation) */
  matched: PublicAnswer[];
};

export const RESULTS_LIMIT = 5;

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Reads `?<question slug>=<answer slug>` pairs. Unknown slugs are ignored.
 * `next` is the first question without a valid answer (null = all answered).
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

/** Filters derived from the selection. null bounds = no limit. */
export function criteriaFrom(selected: SelectedAnswer[]) {
  const answersOf = (kind: PublicQuestion["kind"]) =>
    selected.filter(({ question }) => question.kind === kind).map(({ answer }) => answer);

  const notNull = (values: (number | null)[]) => values.filter((v): v is number => v != null);

  // Several questions of the same kind: intersect their ranges
  const runtimeMaxes = notNull(answersOf("runtime").map((a) => a.runtime_max));
  const yearMins = notNull(answersOf("year").map((a) => a.year_min));
  const yearMaxes = notNull(answersOf("year").map((a) => a.year_max));

  return {
    runtimeMax: runtimeMaxes.length ? Math.min(...runtimeMaxes) : null,
    yearMin: yearMins.length ? Math.max(...yearMins) : null,
    yearMax: yearMaxes.length ? Math.min(...yearMaxes) : null,
    tagAnswers: answersOf("tag"),
  };
}

/** Unknown runtime is kept (we can't say it doesn't fit). */
export function fitsRuntime(runtime: number | null, runtimeMax: number | null) {
  return runtime == null || runtimeMax == null || runtime <= runtimeMax;
}

/** Bounds are inclusive. Unknown year is kept. */
export function fitsEra(year: number | null, yearMin: number | null, yearMax: number | null) {
  if (year == null) return true;
  return (yearMin == null || year >= yearMin) && (yearMax == null || year <= yearMax);
}

/**
 * Stable pseudo-random number for (seed, film id): FNV-1a 32-bit followed by
 * a murmur3 finalizer (plain FNV is visibly biased on short similar strings).
 */
export function seededRank(seed: string, id: number) {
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

/** Filters, scores and orders candidate films for a selection. */
export function rankFilms(
  films: CandidateFilm[],
  selected: SelectedAnswer[],
  seed: string,
  limit = RESULTS_LIMIT
): Match[] {
  const { runtimeMax, yearMin, yearMax, tagAnswers } = criteriaFrom(selected);

  return (
    films
      .filter((f) => fitsRuntime(f.runtime, runtimeMax) && fitsEra(f.year, yearMin, yearMax))
      .map(({ answer_ids, ...film }) => {
        const tagged = new Set(answer_ids);
        const matched = tagAnswers.filter((a) => tagged.has(a.id));
        return { film, matched, score: matched.length };
      })
      // With tag answers selected, a film must match at least one of them
      .filter((m) => tagAnswers.length === 0 || m.score > 0)
      .sort(
        (a, b) => b.score - a.score || seededRank(seed, a.film.id) - seededRank(seed, b.film.id)
      )
      .slice(0, limit)
  );
}
