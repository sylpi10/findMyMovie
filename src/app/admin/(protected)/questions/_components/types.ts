export type QuestionKind = "tag" | "runtime" | "year";

export type Question = {
  id: number;
  slug: string;
  position: number;
  label_fr: string;
  label_en: string;
  kind: QuestionKind;
  active: boolean;
  created_at: string;
};

export const KIND_LABELS: Record<QuestionKind, string> = {
  tag: "Étiquetée",
  runtime: "Durée",
  year: "Époque",
};

export type Answer = {
  id: number;
  question_id: number;
  slug: string;
  position: number;
  label_fr: string;
  label_en: string;
  icon: string | null;
  /** Minutes; only meaningful for `runtime` questions. null = no limit. */
  runtime_max: number | null;
  /** Release year range; only meaningful for `year` questions. null = no bound. */
  year_min: number | null;
  year_max: number | null;
  created_at: string;
};
