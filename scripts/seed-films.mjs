#!/usr/bin/env node
/**
 * Seed the catalogue with well-known films from TMDB (demo sample).
 *
 *   npm run seed:films                 # 100 films, asks for admin email/password
 *   npm run seed:films -- --count=40   # fewer films (rounded up to pages of 20)
 *   npm run seed:films -- --dry-run    # no login, no writes: shows what would happen
 *
 * - Film data (French title, year, runtime, poster) comes from TMDB, never invented.
 * - Films already in the catalogue are skipped (their tags are left untouched).
 * - New films get SAMPLE tags derived from TMDB genres (GENRE_TO_ANSWERS below).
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

/** TMDB movie genre id → [question slug, answer slug] sample tags. */
const GENRE_TO_ANSWERS = {
  28: [["mood", "adrenaline"]], // Action
  12: [["mood", "adrenaline"], ["mood", "escape"]], // Aventure
  53: [["mood", "adrenaline"]], // Thriller
  27: [["mood", "scared"]], // Horreur
  35: [["mood", "laugh"]], // Comédie
  18: [["mood", "cry"]], // Drame
  878: [["mood", "brain"], ["mood", "escape"]], // Science-Fiction
  9648: [["mood", "brain"]], // Mystère
  99: [["mood", "brain"]], // Documentaire
  36: [["mood", "brain"]], // Histoire
  14: [["mood", "escape"]], // Fantastique
  10751: [["with", "kids"]], // Familial
  16: [["with", "kids"]], // Animation
  10749: [["with", "couple"]], // Romance
};

// ---------- args & env ----------

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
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

// Answer ids for the sample mapping ("questionSlug/answerSlug" → id)
const { data: answerRows, error: answersError } = await supabase
  .from("answers")
  .select("id, slug, questions(slug, kind)");
if (answersError) fail(`Lecture des réponses impossible : ${answersError.message}`);

const answerIdByKey = new Map(
  answerRows
    .filter((a) => a.questions?.kind === "tag")
    .map((a) => [`${a.questions.slug}/${a.slug}`, a.id])
);
const unknownKeys = [
  ...new Set(
    Object.values(GENRE_TO_ANSWERS)
      .flat()
      .map(([q, a]) => `${q}/${a}`)
      .filter((key) => !answerIdByKey.has(key))
  ),
];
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

// 2. Skip films already in the catalogue
const { data: existingRows, error: existingError } = await supabase
  .from("films")
  .select("tmdb_id")
  .in(
    "tmdb_id",
    selected.map((m) => m.id)
  );
if (existingError) fail(`Lecture des films impossible : ${existingError.message}`);
const existing = new Set(existingRows.map((f) => f.tmdb_id));
const toAdd = selected.filter((m) => !existing.has(m.id));
console.log(`${existing.size} déjà au catalogue, ${toAdd.length} à ajouter.\n`);

// 3. Insert films + sample tags
let added = 0;
let tagged = 0;
const errors = [];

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

    const answerIds = [
      ...new Set(
        (m.genres ?? [])
          .flatMap((g) => GENRE_TO_ANSWERS[g.id] ?? [])
          .map(([q, a]) => answerIdByKey.get(`${q}/${a}`))
          .filter(Boolean)
      ),
    ];
    const genres = (m.genres ?? []).map((g) => g.name).join(", ");

    if (dryRun) {
      console.log(`${prefix} ${film.title} (${film.year ?? "?"}) — ${genres} → ${answerIds.length} étiquette(s)`);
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
    }

    console.log(`${prefix} ✔ ${film.title} (${film.year ?? "?"}) — ${answerIds.length} étiquette(s)`);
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
if (errors.length) {
  console.log(`${errors.length} erreur(s) :`);
  errors.forEach((e) => console.log(`  - ${e}`));
  process.exitCode = 1;
}
