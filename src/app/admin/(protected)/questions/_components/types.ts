export type QuestionKind = "tag" | "runtime";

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
};
