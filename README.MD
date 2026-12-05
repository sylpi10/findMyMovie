# findMyMovie

A small public questionnaire that suggests films based on the viewer's situation (who they're with, their mood, how much time they have), plus a back-office to curate the catalogue and tune the questions.

It is meant as a **demo of [Refine](https://refine.dev) inside a Next.js app**: Refine powers the admin only, while the public site is plain Next.js.

## Architecture

| Part | URL | Built with |
|---|---|---|
| Public site | `/fr`, `/en` (`/` redirects to `/fr`) | Plain Next.js App Router, Server Components, no Refine, no login. FR/EN dictionaries in `src/i18n/`. |
| Admin | `/admin` | Refine v5 (`@refinedev/supabase` data provider, shadcn/ui components), protected by Supabase Auth. French only. |
| Database | Supabase (Postgres + Auth) | Schema and seed questions in `supabase/schema.sql`, with RLS: public read, writes for logged-in users. |
| Films | [TMDB](https://www.themoviedb.org/) API | Called server-side only (route handlers, Server Components). |

**How it works**

- The admin curates the catalogue: films are added by searching TMDB, then tagged with answers ("Entre potes", "Rire franc"…). The database stores only the TMDB id, a reference title, year, runtime and poster; synopsis and translated titles are fetched from TMDB at display time, in the visitor's language.
- Questions are either *tag* questions (tagged by hand on each film) or *runtime* questions (computed from the film's runtime vs the answer's `runtime_max`).
- Matching: keep active films within the chosen runtime, rank them by number of matching tags, show the top 5 with the matching answers as the explanation. Ties are shuffled with a seed kept in the URL, so a results link is shareable and "More ideas" draws a new set.

**Main folders**

```
src/app/[locale]/              public pages (home, quiz, results)
src/app/admin/(protected)/     Refine admin pages (questions + answers, films + tags)
src/app/admin/api/             admin route handlers (TMDB search, film import)
src/app/_refine_context.tsx    Refine setup (resources, providers), mounted by app/admin/layout.tsx
src/lib/matching.ts            public questionnaire + matching logic
src/lib/tmdb.ts                TMDB client (server only)
src/i18n/                      public site FR/EN texts
src/providers/                 Refine auth / data / i18n providers
scripts/seed-films.mjs         demo catalogue seeding (see below)
supabase/schema.sql            database schema
```

## Setup

1. **Install**

   ```bash
   npm install
   ```

2. **Supabase**: create a project, then run `supabase/schema.sql` in SQL Editor (on an empty database). It creates the tables, access rights, RLS policies and the starter questions/answers.

   In Authentication → URL Configuration, set the **Site URL** (`http://localhost:3000` in development) and add `http://localhost:3000/admin/auth/callback` to **Redirect URLs** (needed for password reset emails). Add the production equivalents when you deploy.

3. **TMDB**: create an account on themoviedb.org, request an API key (Settings → API), and copy the **API Read Access Token** (the long `eyJ…` one, not the short API key).

4. **Environment**: create `.env.local` at the project root:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
   NEXT_PUBLIC_SUPABASE_KEY=<Supabase anon / publishable key>
   TMDB_READ_ACCESS_TOKEN=<TMDB API Read Access Token>
   ```

   The TMDB token must not be prefixed with `NEXT_PUBLIC_`: it stays on the server. The Supabase service_role (secret) key is not used anywhere.

5. **Run**, then create your admin account at `/admin/register`:

   ```bash
   npm run dev
   ```

6. **Optional**: fill the catalogue with demo films (see *Seeding the film catalogue* below).

> Note: with the provided RLS policies, any registered account can edit the catalogue. Fine for a local demo; before a public deployment, disable sign-ups in Supabase or restrict writes to admin accounts.

## Available Scripts

```bash
    npm run dev       # development server (port 3000)
    npm run build     # production build
    npm run start     # production server
    npm run lint      # ESLint
    npm test          # unit tests of the matching rules (Node's built-in test runner, tests/)
```

### Seeding the film catalogue (demo sample)

Adds well-known films from TMDB to the catalogue, with sample tags, so the questionnaire has data to work with.

```bash
    npm run seed:films                  # films ranked 1–100 on TMDB
    npm run seed:films -- --count=200   # films ranked 1–200 (adds 101–200 if 1–100 are already there)
    npm run seed:films -- --reset       # delete ALL films (and their tags) first, then seed
    npm run seed:films -- --dry-run     # preview only: no login, nothing written
```

Options can be combined, e.g. `npm run seed:films -- --reset --count=200`, or `--reset --dry-run` to see how many films would be deleted.

**Prerequisites**

- `.env.local` contains `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_KEY` and `TMDB_READ_ACCESS_TOKEN` (TMDB "API Read Access Token", not the short API key).
- The database schema from `supabase/schema.sql` is in place.
- An admin account exists (created via `/admin/register`): the script asks for its email and password (hidden input) and writes as that user, so the database's RLS policies apply. No secret key is needed.

**How it works**

- Films are TMDB's best-known films (`discover`, sorted by number of votes), with French title, year, runtime and poster fetched from TMDB.
- `--count` sets how far down the TMDB ranking the script looks (max 500), not the size of the catalogue.
- Safe to run several times: films already in the catalogue are skipped and their tags left untouched. The `unique` constraint on `films.tmdb_id` prevents duplicates anyway. A film deleted in the admin will be re-added on the next run.
- New films get **sample tags** for every answer of the "tag" questions, from rules in `SAMPLE_TAG_RULES` (`scripts/seed-films.mjs`). Each rule combines TMDB genres the film must have (`any`), genres it must not have (`none`) and a release year limit (`maxYear`). Examples: Comedy → "Rire franc"; Family or Animation but not Horror → "En famille"; released before 2000 → "Nostalgie". These tags are a demo shortcut, not editorial choices: review and correct them in the admin (`/admin/films`).
- `--reset` deletes every film and its tags (questions and answers are kept), including films added and corrections made in the admin. The script asks you to type `SUPPRIMER` to confirm.
- Ends with a summary: films added, already present, errors, and number of films per sample tag.

## Learn More

- [Refine documentation](https://refine.dev/core/docs/)
- [TMDB API](https://developer.themoviedb.org/docs)

Film data and images are provided by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.

## License

MIT
