# findmymovie

<div align="center" style="margin: 30px;">
    <a href="https://refine.dev">
    <img alt="refine logo" src="https://refine.ams3.cdn.digitaloceanspaces.com/readme/refine-readme-banner.png">
    </a>
</div>
<br/>

This [Refine](https://github.com/refinedev/refine) project was generated with [create refine-app](https://github.com/refinedev/refine/tree/master/packages/create-refine-app).

## Getting Started

A React Framework for building internal tools, admin panels, dashboards & B2B apps with unmatched flexibility ✨

Refine's hooks and components simplifies the development process and eliminates the repetitive tasks by providing industry-standard solutions for crucial aspects of a project, including authentication, access control, routing, networking, state management, and i18n.

## Available Scripts

### Running the development server.

```bash
    npm run dev
```

### Building for production.

```bash
    npm run build
```

### Running the production server.

```bash
    npm run start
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

To learn more about **Refine**, please check out the [Documentation](https://refine.dev/docs)

- **Supabase Data Provider** [Docs](https://refine.dev/docs/core/providers/data-provider/#overview)

## License

MIT
