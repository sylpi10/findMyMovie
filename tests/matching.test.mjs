/**
 * Unit tests for the matching rules (src/lib/matching-core.ts).
 * Run with: npm test   (Node's built-in test runner, no dependency;
 * Node ≥ 22.18 / 24 runs the .ts file directly by stripping types)
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  criteriaFrom,
  fitsEra,
  fitsRuntime,
  rankFilms,
  readSelection,
  selectionQuery,
  RESULTS_LIMIT,
} from "../src/lib/matching-core.ts";

// ---------- fixtures (made up for the tests, not real catalogue data) ----------

let nextId = 1;
const answer = (slug, extra = {}) => ({
  id: nextId++,
  slug,
  position: 0,
  label_fr: slug,
  label_en: slug,
  icon: null,
  runtime_max: null,
  year_min: null,
  year_max: null,
  ...extra,
});

const question = (slug, kind, answers) => ({
  id: nextId++,
  slug,
  position: 0,
  label_fr: slug,
  label_en: slug,
  kind,
  answers,
});

const A = {
  friends: answer("friends"),
  kids: answer("kids"),
  laugh: answer("laugh"),
  scared: answer("scared"),
  express: answer("express", { runtime_max: 90 }),
  anyTime: answer("any-time"),
  classic: answer("classic", { year_max: 1969 }),
  eighties: answer("seventies-eighties", { year_min: 1970, year_max: 1989 }),
  nineties: answer("nineties-noughties", { year_min: 1990, year_max: 2009 }),
  recent: answer("recent", { year_min: 2010 }),
  anyEra: answer("any-era"),
};

const Q = {
  with: question("with", "tag", [A.friends, A.kids]),
  mood: question("mood", "tag", [A.laugh, A.scared]),
  runtime: question("runtime", "runtime", [A.express, A.anyTime]),
  era: question("era", "year", [A.classic, A.eighties, A.nineties, A.recent, A.anyEra]),
};
const QUESTIONS = [Q.with, Q.mood, Q.runtime, Q.era];

let filmId = 1000;
const film = (title, year, runtime, tags = []) => ({
  id: filmId++,
  tmdb_id: filmId,
  title,
  year,
  runtime,
  poster_path: null,
  answer_ids: tags.map((t) => t.id),
});

/** Selection helper: sel([Q.mood, A.laugh], [Q.era, A.recent]) */
const sel = (...pairs) => pairs.map(([q, a]) => ({ question: q, answer: a }));

/** Titles of the results, all films allowed through (big limit) */
const titles = (films, selected, seed = "s") =>
  rankFilms(films, selected, seed, 100).map((m) => m.film.title);

// ---------- era ----------

describe("era (year questions)", () => {
  const films = [
    film("1962", 1962, 100, [A.laugh]),
    film("1969", 1969, 100, [A.laugh]),
    film("1970", 1970, 100, [A.laugh]),
    film("1980", 1980, 100, [A.laugh]),
    film("1989", 1989, 100, [A.laugh]),
    film("1990", 1990, 100, [A.laugh]),
    film("2009", 2009, 100, [A.laugh]),
    film("2010", 2010, 100, [A.laugh]),
    film("2024", 2024, 100, [A.laugh]),
    film("unknown year", null, 100, [A.laugh]),
  ];
  const forEra = (era) => titles(films, sel([Q.mood, A.laugh], [Q.era, era])).sort();

  it("a 1980 film appears only in the 70-80 era", () => {
    assert.ok(forEra(A.eighties).includes("1980"));
    for (const era of [A.classic, A.nineties, A.recent]) {
      assert.ok(!forEra(era).includes("1980"), `1980 should not be in ${era.slug}`);
    }
  });

  it("bounds are inclusive and eras don't overlap", () => {
    assert.deepEqual(forEra(A.classic), ["1962", "1969", "unknown year"]);
    assert.deepEqual(forEra(A.eighties), ["1970", "1980", "1989", "unknown year"]);
    assert.deepEqual(forEra(A.nineties), ["1990", "2009", "unknown year"]);
    assert.deepEqual(forEra(A.recent), ["2010", "2024", "unknown year"]);
  });

  it("'after 2010' includes a 2024 film", () => {
    assert.ok(forEra(A.recent).includes("2024"));
  });

  it("an answer with no bounds ('any') keeps every film", () => {
    assert.equal(forEra(A.anyEra).length, films.length);
  });

  it("films with unknown year are kept", () => {
    assert.equal(fitsEra(null, 1970, 1989), true);
  });
});

// ---------- runtime ----------

describe("runtime", () => {
  it("max is inclusive, unknown runtime is kept, null max = no limit", () => {
    assert.equal(fitsRuntime(90, 90), true);
    assert.equal(fitsRuntime(91, 90), false);
    assert.equal(fitsRuntime(null, 90), true);
    assert.equal(fitsRuntime(240, null), true);
  });

  it("filters films longer than the chosen max", () => {
    const films = [
      film("short", 2000, 85, [A.laugh]),
      film("long", 2000, 150, [A.laugh]),
      film("no runtime", 2000, null, [A.laugh]),
    ];
    assert.deepEqual(
      titles(films, sel([Q.mood, A.laugh], [Q.runtime, A.express])).sort(),
      ["no runtime", "short"]
    );
    assert.equal(titles(films, sel([Q.mood, A.laugh], [Q.runtime, A.anyTime])).length, 3);
  });

  it("runtime and era filters combine", () => {
    const films = [
      film("80s short", 1985, 85, [A.laugh]),
      film("80s long", 1985, 150, [A.laugh]),
      film("recent short", 2020, 85, [A.laugh]),
    ];
    assert.deepEqual(
      titles(films, sel([Q.mood, A.laugh], [Q.runtime, A.express], [Q.era, A.eighties])),
      ["80s short"]
    );
  });
});

// ---------- scoring ----------

describe("scoring", () => {
  const films = [
    film("both", 2000, 100, [A.friends, A.laugh]),
    film("laugh only", 2000, 100, [A.laugh]),
    film("friends only", 2000, 100, [A.friends]),
    film("nothing matching", 2000, 100, [A.kids, A.scared]),
  ];
  const selected = sel([Q.with, A.friends], [Q.mood, A.laugh]);

  it("films matching more answers come first", () => {
    const results = rankFilms(films, selected, "s");
    assert.equal(results[0].film.title, "both");
    assert.equal(results[0].score, 2);
    assert.ok(results.slice(1).every((m) => m.score === 1));
  });

  it("explains a result with the matching answers", () => {
    const [best] = rankFilms(films, selected, "s");
    assert.deepEqual(best.matched.map((a) => a.slug).sort(), ["friends", "laugh"]);
  });

  it("films matching no selected tag are excluded", () => {
    assert.ok(!titles(films, selected).includes("nothing matching"));
  });

  it("without any tag answer, every film within the filters is allowed", () => {
    assert.equal(titles(films, sel([Q.era, A.anyEra])).length, films.length);
  });

  it(`returns at most ${RESULTS_LIMIT} films by default`, () => {
    const many = Array.from({ length: 20 }, (_, i) => film(`f${i}`, 2000, 100, [A.laugh]));
    assert.equal(rankFilms(many, sel([Q.mood, A.laugh]), "s").length, RESULTS_LIMIT);
  });
});

// ---------- seeded order among ties ----------

describe("seeded order among equal scores", () => {
  const many = Array.from({ length: 30 }, (_, i) => film(`tie${i}`, 2000, 100, [A.laugh]));
  const selected = sel([Q.mood, A.laugh]);
  const top5 = (seed) => rankFilms(many, selected, seed).map((m) => m.film.id).join(",");

  it("same seed → same results (reload / shared link)", () => {
    assert.equal(top5("abc123"), top5("abc123"));
  });

  it("different seeds → different picks ('More ideas')", () => {
    const seeds = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
    assert.ok(new Set(seeds.map(top5)).size > 1);
  });

  it("a higher score always beats the shuffle", () => {
    const withBest = [...many, film("best", 2000, 100, [A.laugh, A.friends])];
    const both = sel([Q.with, A.friends], [Q.mood, A.laugh]);
    for (const seed of ["a", "b", "c", "d", "e"]) {
      assert.equal(rankFilms(withBest, both, seed)[0].film.title, "best");
    }
  });
});

// ---------- reading answers from the URL ----------

describe("readSelection / selectionQuery", () => {
  it("reads valid answers and points to the first unanswered question", () => {
    const { selected, next } = readSelection(QUESTIONS, { with: "friends", mood: "laugh" });
    assert.deepEqual(selected.map(({ answer }) => answer.slug), ["friends", "laugh"]);
    assert.equal(next.slug, "runtime");
  });

  it("ignores unknown answer slugs", () => {
    const { selected, next } = readSelection(QUESTIONS, { with: "aliens" });
    assert.equal(selected.length, 0);
    assert.equal(next.slug, "with");
  });

  it("next is null when everything is answered", () => {
    const { next } = readSelection(QUESTIONS, {
      with: "kids",
      mood: "scared",
      runtime: "express",
      era: "recent",
    });
    assert.equal(next, null);
  });

  it("round-trips through the query string", () => {
    const selected = sel([Q.with, A.kids], [Q.era, A.recent]);
    const query = selectionQuery(selected, { seed: "xyz" });
    const params = Object.fromEntries(new URLSearchParams(query));
    assert.equal(params.seed, "xyz");
    assert.deepEqual(
      readSelection(QUESTIONS, params).selected.map(({ answer }) => answer.slug),
      ["kids", "recent"]
    );
  });

  it("criteriaFrom intersects ranges", () => {
    const c = criteriaFrom(sel([Q.era, A.eighties], [Q.runtime, A.express], [Q.mood, A.laugh]));
    assert.deepEqual(
      { runtimeMax: c.runtimeMax, yearMin: c.yearMin, yearMax: c.yearMax, tags: c.tagAnswers.length },
      { runtimeMax: 90, yearMin: 1970, yearMax: 1989, tags: 1 }
    );
  });
});
