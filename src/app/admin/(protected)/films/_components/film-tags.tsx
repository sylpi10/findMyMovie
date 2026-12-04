"use client";

import React from "react";
import { useCreate, useDelete, useList, type HttpError } from "@refinedev/core";

import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

import type { Answer, Question } from "../../questions/_components/types";
import type { FilmAnswer } from "./types";

type QuestionWithAnswers = Question & { answers: Answer[] };

const errorNotification = (error?: HttpError) => ({
  type: "error" as const,
  message: `Échec de l'enregistrement : ${error?.message ?? "erreur inconnue"}`,
});

/**
 * Tag checkboxes for one film, grouped by question. Each click saves
 * immediately (insert / delete in film_answers). Only `tag` questions are
 * shown: `runtime` answers are computed from films.runtime, never tagged.
 */
export function FilmTags({ filmId }: { filmId: number }) {
  const {
    result: { data: questions },
    query: { isLoading: questionsLoading },
  } = useList<QuestionWithAnswers>({
    resource: "questions",
    filters: [{ field: "kind", operator: "eq", value: "tag" }],
    sorters: [{ field: "position", order: "asc" }],
    pagination: { mode: "off" },
    meta: { select: "*, answers(*)" },
  });

  const {
    result: { data: filmAnswers },
    query: { isLoading: tagsLoading },
  } = useList<FilmAnswer>({
    resource: "film_answers",
    filters: [{ field: "film_id", operator: "eq", value: filmId }],
    pagination: { mode: "off" },
  });

  const { mutateAsync: createTag } = useCreate<FilmAnswer>();
  const { mutateAsync: deleteTag } = useDelete<FilmAnswer>();

  // Optimistic state: answerId → intended checked value, until the server agrees.
  const [overrides, setOverrides] = React.useState<Map<number, boolean>>(new Map());
  const [pending, setPending] = React.useState<Set<number>>(new Set());

  const tagByAnswerId = React.useMemo(
    () => new Map(filmAnswers.map((fa) => [fa.answer_id, fa])),
    [filmAnswers]
  );

  // Drop overrides once the refetched server data matches them.
  React.useEffect(() => {
    setOverrides((prev) => {
      let changed = false;
      const next = new Map(prev);
      prev.forEach((checked, answerId) => {
        if (!pending.has(answerId) && tagByAnswerId.has(answerId) === checked) {
          next.delete(answerId);
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [tagByAnswerId, pending]);

  const setPendingFor = (answerId: number, on: boolean) =>
    setPending((prev) => {
      const next = new Set(prev);
      if (on) next.add(answerId);
      else next.delete(answerId);
      return next;
    });

  const toggle = async (answerId: number, checked: boolean) => {
    setOverrides((prev) => new Map(prev).set(answerId, checked));
    setPendingFor(answerId, true);
    try {
      if (checked) {
        await createTag({
          resource: "film_answers",
          values: { film_id: filmId, answer_id: answerId },
          successNotification: false,
          errorNotification,
        });
      } else {
        const tag = tagByAnswerId.get(answerId);
        if (tag) {
          await deleteTag({
            resource: "film_answers",
            id: tag.id,
            successNotification: false,
            errorNotification,
          });
        }
      }
    } catch {
      // Revert the optimistic state; the error notification is already shown.
      setOverrides((prev) => {
        const next = new Map(prev);
        next.delete(answerId);
        return next;
      });
    } finally {
      setPendingFor(answerId, false);
    }
  };

  if (questionsLoading || tagsLoading) {
    return <p className="text-muted-foreground text-sm">Chargement des étiquettes…</p>;
  }

  if (questions.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Aucune question de type « Étiquetée » pour l&apos;instant.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {questions.map((question) => {
        const answers = [...question.answers].sort(
          (a, b) => a.position - b.position || a.id - b.id
        );
        return (
          <fieldset key={question.id} className="space-y-3">
            <legend className="flex items-center gap-2 font-medium">
              {question.label_fr}
              {!question.active && <Badge variant="secondary">Inactive</Badge>}
            </legend>
            {answers.length === 0 ? (
              <p className="text-muted-foreground text-sm">Aucune réponse.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {answers.map((answer) => {
                  const checked =
                    overrides.get(answer.id) ?? tagByAnswerId.has(answer.id);
                  const inputId = `answer-${answer.id}`;
                  return (
                    <label
                      key={answer.id}
                      htmlFor={inputId}
                      className="hover:bg-muted/50 flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2"
                    >
                      <Checkbox
                        id={inputId}
                        checked={checked}
                        disabled={pending.has(answer.id)}
                        onCheckedChange={(value) => toggle(answer.id, value === true)}
                      />
                      <span>{answer.icon}</span>
                      <span>{answer.label_fr}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}
