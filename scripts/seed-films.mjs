#!/usr/bin/env node
/**
 * Seed the catalogue with well-known films from TMDB (demo sample).
 *
 *   npm run seed:films                  # films ranked 1–100, asks for admin email/password
 *   npm run seed:films -- --count=200   # films ranked 1–200 (max 500)
 *   npm run seed:films -- --reset       # DELETE all films (and their tags) first, then seed
 *   npm run seed:films -- --dry-run     # no login, no writes: shows what would happen
 *
 * - Film data (French title, year, runtime, poster) comes from TMDB, never invented.
 * - Films already in the catalogue are skipped (their tags are left untouched).
 * - New films get SAMPLE tags from SAMPLE_TAG_RULES below (TMDB genres + year).
 *   This is a one-off demo shortcut, not editorial judgement: review in the admin.
 * - Writes go through your normal admin login (RLS applies); no secret key needed.
 *
 * Env (read from .env.local via `node --env-file`):
 *   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_KEY, TMDB_READ_ACCESS_TOKEN
 */
import { createInterface } from "node:readline";
import { createClient } from "@supabase/supabase-js";

const TMDB_API = "https://api.themoviedb.org/3";
const LANGUAGE = "fr-FR";

// TMDB movie genre ids
const ACTION = 28;
const ADVENTURE = 12;
const ANIMATION = 16;
const COMEDY = 35;
const CRIME = 80;
const DOCUMENTARY = 99;
const DRAMA = 18;
const FAMILY = 10751;
const FANTASY = 14;
const HISTORY = 36;
const HORROR = 27;
const MUSIC = 10402;
const MYSTERY = 9648;
const ROMANCE = 10749;
const SCIENCE_FICTION = 878;
const THRILLER = 53;
const WAR = 10752;
const WESTERN = 37;

/**
 * Sample tagging rules: "<question slug>/<answer slug>" → conditions (all must hold).
 *   any:     the film has at least one of these genres
 *   none:    the film has none of these genres
 *   maxYear: released this year or before
 * Demo heuristics only: they are rough and meant to be corrected in the admin.
 */
const SAMPLE_TAG_RULES = {
  // Avec qui ?
  "with/solo": { any: [DRAMA, THRILLER, MYSTERY, DOCUMENTARY], none: [FAMILY, ANIMATION, COMEDY] },
  "with/couple": { any: [ROMANCE, COMEDY], none: [HORROR, WAR, ANIMATION, FAMILY, ACTION] },
  "with/first-date": { any: [COMEDY, ROMANCE], none: [HORROR, WAR, CRIME, DOCUMENTARY, DRAMA, ANIMATION, FAMILY] },
  "with/friends": { any: [COMEDY, HORROR, ACTION], none: [DRAMA, DOCUMENTARY, FAMILY] },
  "with/kids": { any: [FAMILY, ANIMATION], none: [HORROR] },
  "with/parents": { any: [HISTORY, WAR, WESTERN, MUSIC, FAMILY], none: [HORROR] },
  // Mood
  "mood/calm": { any: [ANIMATION, FAMILY, ROMANCE, DOCUMENTARY, MUSIC], none: [ACTION, THRILLER, HORROR, WAR, CRIME] },
  "mood/adrenaline": { any: [ACTION, THRILLER] },
  "mood/hangover": { any: [COMEDY, ANIMATION], none: [DRAMA, HORROR, THRILLER, WAR] },
  "mood/cry": { any: [DRAMA], none: [HORROR, ACTION] },
  "mood/brain": { any: [SCIENCE_FICTION, MYSTERY, DOCUMENTARY, HISTORY] },
  "mood/laugh": { any: [COMEDY] },
  "mood/scared": { any: [HORROR] },
  "mood/escape": { any: [ADVENTURE, FANTASY, SCIENCE_FICTION] },
  "mood/nostalgia": { maxYear: 1999 },
};

function ruleMatches(rule, genreIds, year) {
  if (rule.any && !rule.any.some((g) => genreIds.has(g))) return false;
  if (rule.none && rule.none.some((g) => genreIds.has(g))) return false;
  if (rule.maxYear != null && (year == null || year > rule.maxYear)) return false;
  return true;
}

// ---------- args & env ----------

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const reset = args.includes("--reset");
const countArg = args.find((a) => a.startsWith("--count="));
const count = countArg ? parseInt(countArg.split("=")[1], 10) : 100;
if (!Number.isInteger(count) || count < 1 || count > 500) {
  fail("--count doit être un entier entre 1 et 500.");
}

const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_KEY, TMDB_READ_ACCESS_TOKEN } =
  process.env;
const missing = Object.entries({
  NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_KEY,
  TMDB_READ_ACCESS_TOKEN,
})
  .filter(([, v]) => !v)
  .map(([k]) => k);
if (missing.length) {
  fail(`Variables manquantes dans .env.local : ${missing.join(", ")}`);
}

// ---------- helpers ----------

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

function prompt(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    // Hide typed characters for the password
    rl._writeToOutput = (s) => {
      if (!muted) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
    muted = hidden;
  });
}

async function tmdb(path, params = {}) {
  const url = new URL(`${TMDB_API}${path}`);
  for (const [k, v] of Object.entries({ language: LANGUAGE, ...params })) {
    url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${TMDB_READ_ACCESS_TOKEN}`, accept: "application/json" },
  });
  if (res.status === 401) fail("Token TMDB refusé : vérifiez TMDB_READ_ACCESS_TOKEN.");
  if (!res.ok) throw new Error(`TMDB ${path} → ${res.status}`);
  return res.json();
}

const yearOf = (date) => {
  const y = date ? parseInt(date.slice(0, 4), 10) : NaN;
  return Number.isNaN(y) ? null : y;
};

// ---------- main ----------

const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_KEY, {
  auth: { persistSession: false },
});

if (!dryRun) {
  console.log("Connexion avec votre compte admin (Supabase Auth).");
  const email = (await prompt("E-mail : ")).trim();
  const password = await prompt("Mot de passe : ", { hidden: true });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) fail(`Connexion impossible : ${error.message}`);
  console.log("✔ Connecté\n");
} else {
  console.log("Mode --dry-run : aucune connexion, aucune écriture.\n");
}

// 0. Optional reset: delete every film (film_answers go with them: on delete cascade)
if (reset) {
  const { count: filmCount, error: countError } = await supabase
    .from("films")
    .select("id", { count: "exact", head: true });
  if (countError) fail(`Lecture des films impossible : ${countError.message}`);

  if (dryRun) {
    console.log(`--reset : ${filmCount} film(s) seraient supprimés avant l'import.\n`);
  } else if (filmCount > 0) {
    console.log(
      `⚠ --reset va supprimer les ${filmCount} film(s) du catalogue et toutes leurs étiquettes,\n` +
        "  y compris les films ajoutés et les corrections faites dans l'admin.\n" +
        "  Les questions et réponses ne sont pas touchées."
    );
    const confirmation = await prompt('Tapez SUPPRIMER pour confirmer : ');
    if (confirmation.trim() !== "SUPPRIMER") {
      await supabase.auth.signOut();
      fail("Annulé, rien n'a été supprimé.");
    }
    const { error: deleteError } = await supabase.from("films").delete().gt("id", 0);
    if (deleteError) fail(`Suppression impossible : ${deleteError.message}`);
    console.log(`✔ ${filmCount} film(s) supprimé(s)\n`);
  } else {
    console.log("--reset : catalogue déjà vide.\n");
  }
}

// Answer ids for the sample rules ("questionSlug/answerSlug" → id)
const { data: answerRows, error: answersError } = await supabase
  .from("answers")
  .select("id, slug, questions(slug, kind)");
if (answersError) fail(`Lecture des réponses impossible : ${answersError.message}`);

const answerIdByKey = new Map(
  answerRows
    .filter((a) => a.questions?.kind === "tag")
    .map((a) => [`${a.questions.slug}/${a.slug}`, a.id])
);
const rules = Object.entries(SAMPLE_TAG_RULES).filter(([key]) => answerIdByKey.has(key));
const unknownKeys = Object.keys(SAMPLE_TAG_RULES).filter((key) => !answerIdByKey.has(key));
if (unknownKeys.length) {
  console.warn(
    `⚠ Réponses introuvables (slugs modifiés ?), ignorées pour les étiquettes : ${unknownKeys.join(", ")}\n`
  );
}

// 1. Best-known films on TMDB (sorted by number of votes)
const pages = Math.ceil(count / 20);
const candidates = [];
for (let page = 1; page <= pages; page++) {
  const data = await tmdb("/discover/movie", {
    sort_by: "vote_count.desc",
    include_adult: "false",
    page,
  });
  candidates.push(...data.results);
}
const selected = candidates.slice(0, count);
console.log(`${selected.length} films récupérés sur TMDB.`);

// 2. Skip films already in the catalogue (after a real --reset there are none)
const { data: existingRows, error: existingError } = await supabase
  .from("films")
  .select("tmdb_id")
  .in(
    "tmdb_id",
    selected.map((m) => m.id)
  );
if (existingError) fail(`Lecture des films impossible : ${existingError.message}`);
const existing = new Set(reset && dryRun ? [] : existingRows.map((f) => f.tmdb_id));
const toAdd = selected.filter((m) => !existing.has(m.id));
console.log(`${existing.size} déjà au catalogue, ${toAdd.length} à ajouter.\n`);

// 3. Insert films + sample tags
let added = 0;
let tagged = 0;
const errors = [];
const tagCounts = new Map(rules.map(([key]) => [key, 0]));

for (const [i, summary] of toAdd.entries()) {
  const prefix = `[${String(i + 1).padStart(3)}/${toAdd.length}]`;
  try {
    const m = await tmdb(`/movie/${summary.id}`);
    const film = {
      tmdb_id: m.id,
      title: m.title,
      year: yearOf(m.release_date),
      runtime: m.runtime ? m.runtime : null, // TMDB uses 0 for unknown
      poster_path: m.poster_path,
    };

    const genreIds = new Set((m.genres ?? []).map((g) => g.id));
    const matchedKeys = rules
      .filter(([, rule]) => ruleMatches(rule, genreIds, film.year))
      .map(([key]) => key);
    const answerIds = matchedKeys.map((key) => answerIdByKey.get(key));
    const tagLabel = matchedKeys.map((key) => key.split("/")[1]).join(", ") || "aucune";

    if (dryRun) {
      matchedKeys.forEach((key) => tagCounts.set(key, tagCounts.get(key) + 1));
      console.log(`${prefix} ${film.title} (${film.year ?? "?"}) → ${tagLabel}`);
      continue;
    }

    const { data: inserted, error: insertError } = await supabase
      .from("films")
      .insert(film)
      .select("id")
      .single();
    if (insertError) throw new Error(insertError.message);
    added++;

    if (answerIds.length) {
      const { error: tagError } = await supabase
        .from("film_answers")
        .insert(answerIds.map((answer_id) => ({ film_id: inserted.id, answer_id })));
      if (tagError) throw new Error(`film ajouté, mais étiquettes en erreur : ${tagError.message}`);
      tagged++;
      matchedKeys.forEach((key) => tagCounts.set(key, tagCounts.get(key) + 1));
    }

    console.log(`${prefix} ✔ ${film.title} (${film.year ?? "?"}) → ${tagLabel}`);
  } catch (e) {
    errors.push(`${summary.title} : ${e.message}`);
    console.log(`${prefix} ✖ ${summary.title} — ${e.message}`);
  }
}

if (!dryRun) await supabase.auth.signOut();

console.log("\n— Résumé —");
if (dryRun) {
  console.log(`${toAdd.length} film(s) seraient ajoutés (dry-run, rien n'a été écrit).`);
} else {
  console.log(`${added} film(s) ajouté(s), dont ${tagged} avec des étiquettes d'exemple.`);
}
console.log(`${existing.size} déjà présent(s), ignoré(s).`);
console.log("Films par étiquette d'exemple :");
for (const [key, n] of tagCounts) console.log(`  ${key.padEnd(18)} ${n}`);
if (errors.length) {
  console.log(`${errors.length} erreur(s) :`);
  errors.forEach((e) => console.log(`  - ${e}`));
  process.exitCode = 1;
}
