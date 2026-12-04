"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { useDelete, useOne } from "@refinedev/core";
import { ExternalLink, Trash2 } from "lucide-react";

import { EditView, EditViewHeader } from "@/components/refine-ui/views/edit-view";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatRuntime, tmdbMovieUrl } from "@/lib/film-display";

import { Poster } from "../../_components/poster";
import { FilmTags } from "../../_components/film-tags";
import type { Film } from "../../_components/types";

export default function FilmEdit() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const {
    result: film,
    query: { isLoading, isError },
  } = useOne<Film>({ resource: "films", id });

  const { mutate: deleteFilm } = useDelete();

  const handleDelete = () => {
    if (!film) return;
    deleteFilm(
      {
        resource: "films",
        id: film.id,
        successNotification: () => ({ type: "success", message: "Film supprimé" }),
      },
      { onSuccess: () => router.push("/admin/films") }
    );
  };

  return (
    <EditView>
      <EditViewHeader title="Film" />

      {isLoading && <p className="text-muted-foreground text-sm">Chargement…</p>}
      {isError && <p className="text-destructive text-sm">Film introuvable.</p>}

      {film && (
        <>
          <div className="flex flex-wrap items-start gap-6">
            <Poster path={film.poster_path} title={film.title} size="w185" />
            <div className="space-y-3">
              <div>
                <h3 className="text-2xl font-semibold">{film.title}</h3>
                <p className="text-muted-foreground">
                  {film.year ?? "Année inconnue"} · {formatRuntime(film.runtime)}
                </p>
                {film.runtime == null && (
                  <p className="text-sm text-amber-600 dark:text-amber-400">
                    Durée inconnue sur TMDB.
                  </p>
                )}
              </div>
              <a
                href={tmdbMovieUrl(film.tmdb_id)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm underline"
              >
                Voir sur TMDB <ExternalLink className="h-3 w-3" />
              </a>
              <div className="flex items-center gap-3">
                <ActiveSwitch
                  resource="films"
                  id={film.id}
                  active={film.active}
                  messages={{ on: "Film activé", off: "Film désactivé" }}
                />
                <span className="text-sm">
                  Actif (peut être proposé dans les résultats)
                </span>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    <Trash2 className="h-4 w-4" />
                    Supprimer
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Supprimer « {film.title} » ?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Le film et ses étiquettes seront supprimés du catalogue.
                      Vous pourrez le rajouter depuis TMDB, mais il faudra
                      l&apos;étiqueter à nouveau.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>Supprimer</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          <Separator className="my-4" />

          <section className="space-y-3">
            <div>
              <h3 className="text-xl font-semibold">Étiquettes</h3>
              <p className="text-muted-foreground text-sm">
                Chaque case est enregistrée immédiatement. La durée n&apos;est
                pas à étiqueter : elle est calculée depuis la durée du film.
              </p>
            </div>
            <FilmTags filmId={film.id} />
          </section>
        </>
      )}
    </EditView>
  );
}
