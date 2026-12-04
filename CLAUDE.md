# findMyMOvie

Public questionnaire that suggests films based on the viewer's situation (who with, mood, time available, streaming services…), plus a back-office to tune the recommendation rules.

## Stack

- Next.js 15 (App Router), TypeScript
- Refine **v5**, only under `app/admin/`. Ignore any Refine v3/v4 API or example (`@pankod/*`, `legacyRouterProvider`, `refine.new`). Docs: https://refine.dev/core/docs/
- UI: shadcn/ui + Tailwind
- Data: Supabase (Postgres + Auth), client in `utils/supabase/`
- Films: TMDB API, called **server-side only** (route handlers / Server Components)

## Architecture

- `app/(public)/`: questionnaire and results. No Refine, no login. Server Components by default.
- `app/admin/`: Refine back-office, protected by Supabase Auth.
- Refine resources with their own pages: `films`, `questions` (routes prefixed with `/admin`).
- `answers` are edited inside the question edit page (no own routes, not in the menu).
- `film_answers` is the join table, edited from the film form (checkboxes grouped by question), not as its own resource.
- Questions are never deleted from the list (cascade would wipe answers and film tags). Instead, the questions list shows an inline `active` switch that saves on click (replaces the status badge); the switch also stays in the edit form.
- Reference SQL schema: `supabase/schema.sql`. Do not change the schema without asking me.

## Data model

- The admin curates the catalogue: films are added by searching TMDB, then tagged with answers. The database holds the editorial judgement; TMDB holds the content.
- `films` stores only `tmdb_id`, a reference title, year, runtime, poster path. Posters, synopsis and translated titles shown to users are fetched from TMDB at display time, in the user's locale.
- Questions of kind `tag` are tagged by hand; questions of kind `runtime` are computed from `films.runtime` vs `answers.runtime_max` (never tagged).
- Matching: keep films within the chosen runtime, rank by number of matching tagged answers, show the top 5 with the matching answers as the explanation.

## Rules for the agent

- One task at a time; state the scope before coding. Propose a short plan if a task touches more than 3 files.
- Do not install dependencies without asking.
- Never touch `.env*` files or hardcode keys. The Supabase secret key (service_role) is never used client-side.
- User-facing text must exist in French and English (no hardcoded single-language strings on the public side). French is the default locale.
- Never present made-up data as real.

## Git

- Run `git status` (and `git diff --stat` if there are changes) before answering a question about the project state or giving a progress summary.
- Never commit, push, stash, reset or create branches. Commits are always done by me. When a task is done, suggest a commit message instead.

## Commands

- `npm run dev`: local server (port 3000)
- `npm run build`: must pass before a task is considered done
- `npm run lint`
