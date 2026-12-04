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
    npm run seed:films -- --dry-run     # preview only: no login, nothing written
```

**Prerequisites**

- `.env.local` contains `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_KEY` and `TMDB_READ_ACCESS_TOKEN` (TMDB "API Read Access Token", not the short API key).
- The database schema from `supabase/schema.sql` is in place.
- An admin account exists (created via `/admin/register`): the script asks for its email and password (hidden input) and writes as that user, so the database's RLS policies apply. No secret key is needed.

**How it works**

- Films are TMDB's best-known films (`discover`, sorted by number of votes), with French title, year, runtime and poster fetched from TMDB.
- `--count` sets how far down the TMDB ranking the script looks (max 500), not the size of the catalogue.
- Safe to run several times: films already in the catalogue are skipped and their tags left untouched. The `unique` constraint on `films.tmdb_id` prevents duplicates anyway. A film deleted in the admin will be re-added on the next run.
- New films get **sample tags derived from TMDB genres** (e.g. Horror → "Frissons", Comedy → "Rire franc", Family/Animation → "En famille"). The mapping is `GENRE_TO_ANSWERS` in `scripts/seed-films.mjs`. These tags are a demo shortcut, not editorial choices: review and correct them in the admin (`/admin/films`).
- Answers with no matching genre (e.g. "Calme", "Nostalgie", "Entre potes") are never tagged by the script.
- Ends with a summary: films added, already present, errors.

## Learn More

To learn more about **Refine**, please check out the [Documentation](https://refine.dev/docs)

- **Supabase Data Provider** [Docs](https://refine.dev/docs/core/providers/data-provider/#overview)

## License

MIT
