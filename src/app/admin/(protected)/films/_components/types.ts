export type Film = {
  id: number;
  tmdb_id: number;
  title: string;
  year: number | null;
  runtime: number | null;
  poster_path: string | null;
  active: boolean;
  created_at: string;
};

/** List row: films selected with `film_answers(count)` */
export type FilmWithTagCount = Film & {
  film_answers: { count: number }[];
};

export type FilmAnswer = {
  id: number;
  film_id: number;
  answer_id: number;
};
