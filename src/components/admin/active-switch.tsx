"use client";

import { useUpdate } from "@refinedev/core";
import { Switch } from "@/components/ui/switch";

type ActiveSwitchProps = {
  resource: string;
  id: number;
  active: boolean;
  /** Notification messages, e.g. { on: "Film activé", off: "Film désactivé" } */
  messages: { on: string; off: string };
};

/** Toggles `<resource>.active` in place (saves on click, optimistic). */
export function ActiveSwitch({ resource, id, active, messages }: ActiveSwitchProps) {
  const { mutate, mutation } = useUpdate();

  return (
    <Switch
      checked={active}
      disabled={mutation.isPending}
      aria-label={active ? "Désactiver" : "Activer"}
      onCheckedChange={(checked) =>
        mutate({
          resource,
          id,
          values: { active: checked },
          mutationMode: "optimistic",
          successNotification: () => ({
            type: "success",
            message: checked ? messages.on : messages.off,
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
