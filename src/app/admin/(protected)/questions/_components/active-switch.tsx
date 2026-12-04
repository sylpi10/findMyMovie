"use client";

import { useUpdate } from "@refinedev/core";
import { Switch } from "@/components/ui/switch";

type ActiveSwitchProps = {
  questionId: number;
  active: boolean;
};

/** Toggles questions.active directly from the list (saves on click). */
export function ActiveSwitch({ questionId, active }: ActiveSwitchProps) {
  const { mutate, mutation } = useUpdate();

  return (
    <Switch
      checked={active}
      disabled={mutation.isPending}
      aria-label={active ? "Désactiver la question" : "Activer la question"}
      onCheckedChange={(checked) =>
        mutate({
          resource: "questions",
          id: questionId,
          values: { active: checked },
          mutationMode: "optimistic",
          successNotification: () => ({
            type: "success",
            message: checked ? "Question activée" : "Question désactivée",
          }),
          errorNotification: (error) => ({
            type: "error",
            message: `Échec de la mise à jour : ${error?.message ?? "erreur inconnue"}`,
          }),
        })
      }
    />
  );
}
