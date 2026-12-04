"use client";

import { useState } from "react";

import { useNotification, useUpdatePassword } from "@refinedev/core";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { InputPassword } from "@/components/refine-ui/form/input-password";
import { cn } from "@/lib/utils";

const MIN_LENGTH = 6; // Supabase's default minimum

export const UpdatePasswordForm = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const { open } = useNotification();
  const { mutate: updatePassword, isPending } = useUpdatePassword();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      open?.({
        type: "error",
        message: "Les mots de passe ne correspondent pas",
        description: "Saisissez deux fois le même mot de passe.",
      });
      return;
    }

    updatePassword({ password });
  };

  return (
    <div
      className={cn(
        "flex",
        "flex-col",
        "items-center",
        "justify-center",
        "px-6",
        "py-8",
        "min-h-svh"
      )}
    >
      <Card className={cn("sm:w-[456px]", "p-12", "mt-6")}>
        <CardHeader className={cn("px-0")}>
          <CardTitle
            className={cn(
              "text-blue-600",
              "dark:text-blue-400",
              "text-3xl",
              "font-semibold"
            )}
          >
            Nouveau mot de passe
          </CardTitle>
          <CardDescription
            className={cn("text-muted-foreground", "font-medium")}
          >
            Choisissez votre nouveau mot de passe ({MIN_LENGTH} caractères
            minimum).
          </CardDescription>
        </CardHeader>

        <Separator />

        <CardContent className={cn("px-0")}>
          <form onSubmit={handleSubmit}>
            <div className={cn("relative", "flex", "flex-col", "gap-2")}>
              <Label htmlFor="password">Nouveau mot de passe</Label>
              <InputPassword
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={MIN_LENGTH}
                required
              />
            </div>

            <div
              className={cn("relative", "flex", "flex-col", "gap-2", "mt-6")}
            >
              <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
              <InputPassword
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={MIN_LENGTH}
                required
              />
            </div>

            <Button
              type="submit"
              size="lg"
              className={cn("w-full", "mt-6")}
              disabled={isPending}
            >
              {isPending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

UpdatePasswordForm.displayName = "UpdatePasswordForm";
