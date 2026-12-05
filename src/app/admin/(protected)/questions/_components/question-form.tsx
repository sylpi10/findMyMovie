"use client";

import type { HttpError } from "@refinedev/core";
import { useForm } from "@refinedev/react-hook-form";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import { KIND_LABELS, type Question, type QuestionKind } from "./types";

type QuestionFormValues = Omit<Question, "id" | "created_at">;

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Shared by create and edit: Refine's useForm infers the action
 * (create / edit + id) from the current route.
 */
export function QuestionForm() {
  const router = useRouter();

  const {
    refineCore: { onFinish, formLoading },
    ...form
  } = useForm<Question, HttpError, QuestionFormValues>({
    defaultValues: {
      slug: "",
      position: 0,
      label_fr: "",
      label_en: "",
      kind: "tag",
      active: true,
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => onFinish(values))}
        className="max-w-xl space-y-6"
      >
        <FormField
          control={form.control}
          name="label_fr"
          rules={{ required: "Le libellé français est obligatoire" }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Libellé (FR)</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Avec qui ?" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="label_en"
          rules={{ required: "Le libellé anglais est obligatoire" }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Libellé (EN)</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Who are you with?" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="slug"
          rules={{
            required: "Le slug est obligatoire",
            pattern: {
              value: SLUG_PATTERN,
              message: "Minuscules, chiffres et tirets uniquement (ex. : avec-qui)",
            },
          }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Slug</FormLabel>
              <FormControl>
                <Input {...field} placeholder="with" />
              </FormControl>
              <FormDescription>
                Identifiant technique, unique. Évitez de le modifier une fois
                le questionnaire en ligne.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="position"
          rules={{ required: "L'ordre est obligatoire" }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ordre</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  {...field}
                  value={Number.isNaN(field.value) ? "" : field.value}
                  onChange={(e) => field.onChange(e.target.valueAsNumber)}
                  className="w-32"
                />
              </FormControl>
              <FormDescription>
                Ordre d&apos;affichage dans le questionnaire (croissant).
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="kind"
          rules={{ required: "Le type est obligatoire" }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select
                onValueChange={(v) => field.onChange(v as QuestionKind)}
                value={field.value}
              >
                <FormControl>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {(Object.keys(KIND_LABELS) as QuestionKind[]).map((kind) => (
                    <SelectItem key={kind} value={kind}>
                      {KIND_LABELS[kind]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>
                « Étiquetée » : réponses cochées à la main sur chaque film.
                « Durée » : réponses calculées depuis la durée du film (champ
                durée max sur chaque réponse). « Époque » : réponses calculées
                depuis l&apos;année de sortie du film (années min / max sur
                chaque réponse).
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="active"
          render={({ field }) => (
            <FormItem className="flex items-center gap-3">
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <FormLabel className="!mt-0">
                Active (affichée dans le questionnaire)
              </FormLabel>
            </FormItem>
          )}
        />

        <div className="flex gap-2">
          <Button type="submit" disabled={isSubmitting || formLoading}>
            {isSubmitting ? "Enregistrement…" : "Enregistrer"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Annuler
          </Button>
        </div>
      </form>
    </Form>
  );
}
