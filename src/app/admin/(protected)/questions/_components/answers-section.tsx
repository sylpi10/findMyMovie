"use client";

import React from "react";
import {
  useCreate,
  useDelete,
  useList,
  useUpdate,
  type HttpError,
} from "@refinedev/core";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import type { Answer, QuestionKind } from "./types";

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

type Draft = {
  label_fr: string;
  label_en: string;
  slug: string;
  icon: string;
  runtime_max: string;
  year_min: string;
  year_max: string;
};

const EMPTY_DRAFT: Draft = {
  label_fr: "",
  label_en: "",
  slug: "",
  icon: "",
  runtime_max: "",
  year_min: "",
  year_max: "",
};

function toDraft(answer: Answer): Draft {
  return {
    label_fr: answer.label_fr,
    label_en: answer.label_en,
    slug: answer.slug,
    icon: answer.icon ?? "",
    runtime_max: answer.runtime_max?.toString() ?? "",
    year_min: answer.year_min?.toString() ?? "",
    year_max: answer.year_max?.toString() ?? "",
  };
}

const MIN_YEAR = 1870;
const MAX_YEAR = 2100;

/** "" → null; otherwise the integer, or NaN if invalid */
function parseOptionalInt(value: string) {
  const v = value.trim();
  if (v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : NaN;
}

/** "1990 – 2009" / "jusqu'à 1969" / "depuis 2010" / "toutes" */
function formatYearRange(min: number | null, max: number | null) {
  if (min != null && max != null) return `${min} – ${max}`;
  if (max != null) return `jusqu'à ${max}`;
  if (min != null) return `depuis ${min}`;
  return "Toutes";
}

function validate(draft: Draft, isRuntime: boolean, isYear: boolean): string | null {
  if (!draft.label_fr.trim()) return "Le libellé français est obligatoire.";
  if (!draft.label_en.trim()) return "Le libellé anglais est obligatoire.";
  if (!SLUG_PATTERN.test(draft.slug))
    return "Slug : minuscules, chiffres et tirets uniquement (ex. : entre-potes).";
  if (isRuntime && draft.runtime_max.trim() !== "") {
    const n = Number(draft.runtime_max);
    if (!Number.isInteger(n) || n <= 0)
      return "Durée max : nombre entier de minutes, ou vide pour « sans limite ».";
  }
  if (isYear) {
    const min = parseOptionalInt(draft.year_min);
    const max = parseOptionalInt(draft.year_max);
    for (const y of [min, max]) {
      if (y !== null && (Number.isNaN(y) || y < MIN_YEAR || y > MAX_YEAR))
        return `Années : nombre entier entre ${MIN_YEAR} et ${MAX_YEAR}, ou vide pour « sans limite ».`;
    }
    if (min !== null && max !== null && min > max)
      return "Année min doit être inférieure ou égale à année max.";
  }
  return null;
}

function errorMessage(error?: HttpError) {
  const msg = error?.message ?? "";
  if (msg.includes("duplicate key") || msg.includes("answers_question_id_slug_key"))
    return "Ce slug existe déjà pour cette question.";
  return `Erreur : ${msg || "erreur inconnue"}`;
}

type AnswersSectionProps = {
  questionId: number;
  kind: QuestionKind;
};

export function AnswersSection({ questionId, kind }: AnswersSectionProps) {
  const isRuntime = kind === "runtime";
  const isYear = kind === "year";

  const {
    result: { data: answers },
    query: { isLoading },
  } = useList<Answer>({
    resource: "answers",
    filters: [{ field: "question_id", operator: "eq", value: questionId }],
    sorters: [
      { field: "position", order: "asc" },
      { field: "id", order: "asc" },
    ],
    pagination: { mode: "off" },
  });

  const { mutateAsync: createAnswer } = useCreate<Answer>();
  const { mutateAsync: updateAnswer } = useUpdate<Answer>();
  const { mutate: deleteAnswer } = useDelete<Answer>();

  // null = no row being edited; "new" = the add row; number = answer id
  const [editing, setEditing] = React.useState<number | "new" | null>(null);
  const [draft, setDraft] = React.useState<Draft>(EMPTY_DRAFT);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [reordering, setReordering] = React.useState(false);
  const [toDelete, setToDelete] = React.useState<Answer | null>(null);

  const startEdit = (target: number | "new", initial: Draft) => {
    setEditing(target);
    setDraft(initial);
    setFormError(null);
  };

  const cancelEdit = () => {
    setEditing(null);
    setFormError(null);
  };

  const buildValues = () => ({
    label_fr: draft.label_fr.trim(),
    label_en: draft.label_en.trim(),
    slug: draft.slug.trim(),
    icon: draft.icon.trim() || null,
    runtime_max:
      isRuntime && draft.runtime_max.trim() !== ""
        ? Number(draft.runtime_max)
        : null,
    year_min: isYear ? parseOptionalInt(draft.year_min) : null,
    year_max: isYear ? parseOptionalInt(draft.year_max) : null,
  });

  const save = async () => {
    const error = validate(draft, isRuntime, isYear);
    if (error) {
      setFormError(error);
      return;
    }
    setSaving(true);
    try {
      if (editing === "new") {
        const maxPosition = answers.reduce((m, a) => Math.max(m, a.position), 0);
        await createAnswer({
          resource: "answers",
          values: {
            ...buildValues(),
            question_id: questionId,
            position: maxPosition + 1,
          },
          successNotification: () => ({ type: "success", message: "Réponse ajoutée" }),
          errorNotification: (e) => ({ type: "error", message: errorMessage(e) }),
        });
      } else if (typeof editing === "number") {
        await updateAnswer({
          resource: "answers",
          id: editing,
          values: buildValues(),
          successNotification: () => ({ type: "success", message: "Réponse enregistrée" }),
          errorNotification: (e) => ({ type: "error", message: errorMessage(e) }),
        });
      }
      cancelEdit();
    } catch {
      // the error notification is already shown; keep the row open to fix it
    } finally {
      setSaving(false);
    }
  };

  /** Moves an answer up/down, then rewrites positions as 1..n for that question. */
  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= answers.length) return;

    const reordered = [...answers];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

    const changes = reordered
      .map((answer, i) => ({ answer, position: i + 1 }))
      .filter(({ answer, position }) => answer.position !== position);

    setReordering(true);
    try {
      await Promise.all(
        changes.map(({ answer, position }) =>
          updateAnswer({
            resource: "answers",
            id: answer.id,
            values: { position },
            successNotification: false,
            errorNotification: (e) => ({ type: "error", message: errorMessage(e) }),
          })
        )
      );
    } catch {
      // error notification already shown; the list is refetched either way
    } finally {
      setReordering(false);
    }
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteAnswer({
      resource: "answers",
      id: toDelete.id,
      successNotification: () => ({ type: "success", message: "Réponse supprimée" }),
      errorNotification: (e) => ({ type: "error", message: errorMessage(e) }),
    });
    if (editing === toDelete.id) cancelEdit();
    setToDelete(null);
  };

  const colCount = isRuntime || isYear ? 7 : 6;

  const renderEditRow = (key: string) => (
    <React.Fragment key={key}>
      <TableRow className="bg-muted/40 hover:bg-muted/40">
        <TableCell />
        <TableCell>
          <Input
            value={draft.icon}
            onChange={(e) => setDraft({ ...draft, icon: e.target.value })}
            placeholder="🍕"
            className="w-16"
            aria-label="Icône"
          />
        </TableCell>
        <TableCell>
          <Input
            value={draft.label_fr}
            onChange={(e) => setDraft({ ...draft, label_fr: e.target.value })}
            placeholder="Entre potes"
            aria-label="Libellé (FR)"
            autoFocus
          />
        </TableCell>
        <TableCell>
          <Input
            value={draft.label_en}
            onChange={(e) => setDraft({ ...draft, label_en: e.target.value })}
            placeholder="With friends"
            aria-label="Libellé (EN)"
          />
        </TableCell>
        <TableCell>
          <Input
            value={draft.slug}
            onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
            placeholder="friends"
            aria-label="Slug"
          />
        </TableCell>
        {isRuntime && (
          <TableCell>
            <Input
              type="number"
              min={1}
              value={draft.runtime_max}
              onChange={(e) => setDraft({ ...draft, runtime_max: e.target.value })}
              placeholder="Sans limite"
              className="w-28"
              aria-label="Durée max (minutes)"
            />
          </TableCell>
        )}
        {isYear && (
          <TableCell>
            <div className="flex items-center gap-1">
              <Input
                type="number"
                value={draft.year_min}
                onChange={(e) => setDraft({ ...draft, year_min: e.target.value })}
                placeholder="min"
                className="w-24"
                aria-label="Année min"
              />
              <span className="text-muted-foreground">–</span>
              <Input
                type="number"
                value={draft.year_max}
                onChange={(e) => setDraft({ ...draft, year_max: e.target.value })}
                placeholder="max"
                className="w-24"
                aria-label="Année max"
              />
            </div>
          </TableCell>
        )}
        <TableCell>
          <div className="flex gap-2">
            <Button size="sm" onClick={save} disabled={saving}>
              {saving ? "…" : "Enregistrer"}
            </Button>
            <Button size="sm" variant="outline" onClick={cancelEdit} disabled={saving}>
              Annuler
            </Button>
          </div>
        </TableCell>
      </TableRow>
      {formError && (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={colCount} className="text-destructive text-sm">
            {formError}
          </TableCell>
        </TableRow>
      )}
    </React.Fragment>
  );

  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-xl font-semibold">Réponses</h3>
        <p className="text-muted-foreground text-sm">
          Chaque réponse est enregistrée immédiatement, indépendamment du
          bouton « Enregistrer » de la question.
          {isRuntime &&
            " Durée max en minutes : un film est proposé si sa durée est inférieure ou égale. Vide = sans limite."}
          {isYear &&
            " Années de sortie (bornes incluses) : un film est proposé si son année est dans l'intervalle. Laisser min ou max vide = pas de limite de ce côté (les deux vides = toutes les époques)."}
        </p>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">Ordre</TableHead>
              <TableHead className="w-20">Icône</TableHead>
              <TableHead>Libellé (FR)</TableHead>
              <TableHead>Libellé (EN)</TableHead>
              <TableHead>Slug</TableHead>
              {isRuntime && <TableHead className="w-32">Durée max</TableHead>}
              {isYear && <TableHead className="w-56">Années</TableHead>}
              <TableHead className="w-48">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={colCount} className="text-muted-foreground">
                  Chargement…
                </TableCell>
              </TableRow>
            )}

            {!isLoading && answers.length === 0 && editing !== "new" && (
              <TableRow>
                <TableCell colSpan={colCount} className="text-muted-foreground">
                  Aucune réponse pour cette question.
                </TableCell>
              </TableRow>
            )}

            {answers.map((answer, index) =>
              editing === answer.id ? (
                renderEditRow(`edit-${answer.id}`)
              ) : (
                <TableRow key={answer.id}>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        disabled={index === 0 || reordering || editing !== null}
                        onClick={() => move(index, -1)}
                        aria-label="Monter"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        disabled={
                          index === answers.length - 1 || reordering || editing !== null
                        }
                        onClick={() => move(index, 1)}
                        aria-label="Descendre"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell className="text-lg">{answer.icon}</TableCell>
                  <TableCell>{answer.label_fr}</TableCell>
                  <TableCell className="text-muted-foreground">{answer.label_en}</TableCell>
                  <TableCell>
                    <code className="text-xs">{answer.slug}</code>
                  </TableCell>
                  {isRuntime && (
                    <TableCell>
                      {answer.runtime_max != null ? (
                        `${answer.runtime_max} min`
                      ) : (
                        <span className="text-muted-foreground">Sans limite</span>
                      )}
                    </TableCell>
                  )}
                  {isYear && (
                    <TableCell>{formatYearRange(answer.year_min, answer.year_max)}</TableCell>
                  )}
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={editing !== null || reordering}
                        onClick={() => startEdit(answer.id, toDraft(answer))}
                      >
                        <Pencil className="h-4 w-4" />
                        Modifier
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={editing !== null || reordering}
                        onClick={() => setToDelete(answer)}
                        aria-label={`Supprimer ${answer.label_fr}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            )}

            {editing === "new" && renderEditRow("new")}
          </TableBody>
        </Table>
      </div>

      <Button
        variant="outline"
        onClick={() => startEdit("new", EMPTY_DRAFT)}
        disabled={editing !== null || reordering || isLoading}
      >
        <Plus className="h-4 w-4" />
        Ajouter une réponse
      </Button>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Supprimer la réponse « {toDelete?.label_fr} » ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est définitive. Les étiquettes de cette réponse sur
              les films seront aussi supprimées.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
