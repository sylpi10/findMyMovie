-- trouvemoiunfilm : schéma Supabase v2 (catalogue étiqueté)
-- À coller dans SQL Editor > New query > Run, sur une base vide.

-- 1. Questions
create table questions (
  id bigint generated always as identity primary key,
  slug text not null unique,
  position int not null default 0,
  label_fr text not null,
  label_en text not null,
  kind text not null default 'tag' check (kind in ('tag', 'runtime', 'year')),
    -- 'tag'     : réponses étiquetées à la main sur les films (avec qui, mood…)
    -- 'runtime' : réponses calculées à partir de films.runtime (durée)
    -- 'year'    : réponses calculées à partir de films.year (époque)
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Réponses
create table answers (
  id bigint generated always as identity primary key,
  question_id bigint not null references questions(id) on delete cascade,
  slug text not null,
  position int not null default 0,
  label_fr text not null,
  label_en text not null,
  icon text,
  runtime_max int,   -- utilisé seulement si la question est de type 'runtime' (minutes, null = pas de limite)
  year_min int,      -- utilisés seulement si la question est de type 'year' :
  year_max int,      -- années de sortie incluses, null = pas de limite de ce côté
  created_at timestamptz not null default now(),
  unique (question_id, slug)
);

-- 3. Films (le minimum : le reste vient de TMDB à l'affichage, dans la langue de l'utilisateur)
create table films (
  id bigint generated always as identity primary key,
  tmdb_id int not null unique,
  title text not null,         -- titre de référence pour l'admin (FR)
  year int,
  runtime int,                 -- minutes, sert au filtre de durée
  poster_path text,            -- chemin TMDB, pour les vignettes de l'admin
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Étiquettes : quel film va avec quelle réponse
create table film_answers (
  id bigint generated always as identity primary key,  -- id simple, plus pratique avec Refine
  film_id bigint not null references films(id) on delete cascade,
  answer_id bigint not null references answers(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (film_id, answer_id)
);

create index on answers (question_id);
create index on film_answers (answer_id);

-- Droits d'accès : sans GRANT, Postgres refuse l'accès avant même d'évaluer la RLS
-- ("permission denied for table …"). La RLS ci-dessous restreint ensuite ces droits.
grant usage on schema public to anon, authenticated;
grant select on questions, answers, films, film_answers to anon;
grant select, insert, update, delete on questions, answers, films, film_answers to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- RLS : lecture publique, écriture pour les utilisateurs connectés
do $$
declare t text;
begin
  foreach t in array array['questions', 'answers', 'films', 'film_answers'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "public read" on %I for select to anon, authenticated using (true)', t);
    execute format('create policy "authenticated write" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Données de départ
insert into questions (slug, position, label_fr, label_en, kind) values
  ('with',    1, 'Avec qui ?',         'Who are you with?', 'tag'),
  ('mood',    2, 'T''es en mood…',     'What''s the mood?', 'tag'),
  ('runtime', 3, 'Combien de temps ?', 'How much time?',    'runtime');

insert into answers (question_id, slug, position, label_fr, label_en, icon)
select q.id, a.slug, a.pos, a.fr, a.en, a.icon
from questions q
join (values
  ('with', 'solo',        1, 'Solo',               'Alone',              '🧘'),
  ('with', 'couple',      2, 'En amoureux',        'As a couple',        '💑'),
  ('with', 'first-date',  3, 'Premier date',       'First date',         '🌹'),
  ('with', 'friends',     4, 'Entre potes',        'With friends',       '🍕'),
  ('with', 'kids',        5, 'En famille',         'With the kids',      '👨‍👩‍👧'),
  ('with', 'parents',     6, 'Avec les parents',   'With my parents',    '👵'),
  ('mood', 'calm',        1, 'Calme',              'Chill',              '☕'),
  ('mood', 'adrenaline',  2, 'Adrénaline',         'Adrenaline',         '⚡'),
  ('mood', 'hangover',    3, 'Lendemain de soirée','Hangover',           '🥴'),
  ('mood', 'cry',         4, 'Besoin de pleurer',  'Need a good cry',    '😢'),
  ('mood', 'brain',       5, 'Cerveau allumé',     'Brain on',           '🧠'),
  ('mood', 'laugh',       6, 'Rire franc',         'Big laughs',         '😂'),
  ('mood', 'scared',      7, 'Frissons',           'Scare me',           '👻'),
  ('mood', 'escape',      8, 'Dépaysement',        'Take me away',       '🌍'),
  ('mood', 'nostalgia',   9, 'Nostalgie',          'Nostalgia',          '📼')
) as a(qslug, slug, pos, fr, en, icon) on a.qslug = q.slug;

insert into answers (question_id, slug, position, label_fr, label_en, icon, runtime_max)
select q.id, a.slug, a.pos, a.fr, a.en, a.icon, a.max
from questions q
join (values
  ('express',  1, 'Moins de 1h30',        'Under 90 min',      '⏱️', 90),
  ('standard', 2, '2h max',               '2 hours max',       '🕑', 120),
  ('night',    3, 'J''ai toute la nuit',  'I''ve got all night','🌙', null)
) as a(slug, pos, fr, en, icon, max) on q.slug = 'runtime';
