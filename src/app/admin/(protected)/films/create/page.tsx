"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInvalidate } from "@refinedev/core";
import { Plus, Search } from "lucide-react";

import { CreateView, CreateViewHeader } from "@/components/refine-ui/views/create-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { Poster } from "../_components/poster";

type SearchResult = {
  tmdb_id: number;
  title: string;
  original_title: string;
  year: number | null;
  poster_path: string | null;
  overview: string;
  film_id: number | null;
};

export default function FilmCreate() {
  const router = useRouter();
  const invalidate = useInvalidate();

  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[] | null>(null);
  const [searching, setSearching] = React.useState(false);
  const [importing, setImporting] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;

    setSearching(true);
    setError(null);
    try {
      const res = await fetch(`/admin/api/tmdb/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Erreur ${res.status}`);
      setResults(data.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue.");
      setResults(null);
    } finally {
      setSearching(false);
    }
  };

  const importFilm = async (tmdbId: number) => {
    setImporting(tmdbId);
    setError(null);
    try {
      const res = await fetch("/admin/api/films/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tmdb_id: tmdbId }),
      });
      const data = await res.json();
      if (res.status === 409 && data.film_id) {
        router.push(`/admin/films/edit/${data.film_id}`);
        return;
      }
      if (!res.ok) throw new Error(data.error ?? `Erreur ${res.status}`);

      await invalidate({ resource: "films", invalidates: ["list"] });
      router.push(`/admin/films/edit/${data.film_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue.");
      setImporting(null);
    }
  };

  return (
    <CreateView>
      <CreateViewHeader title="Ajouter un film" />

      <form onSubmit={search} className="flex max-w-xl gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Titre du film (ex. : Le Fabuleux Destin d'Amélie Poulain)"
          autoFocus
          aria-label="Rechercher un film sur TMDB"
        />
        <Button type="submit" disabled={searching || query.trim().length < 2}>
          <Search className="h-4 w-4" />
          {searching ? "Recherche…" : "Rechercher"}
        </Button>
      </form>

      {error && (
        <Alert variant="destructive" className="max-w-xl">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {results && results.length === 0 && (
        <p className="text-muted-foreground text-sm">Aucun résultat sur TMDB.</p>
      )}

      {results && results.length > 0 && (
        <ul className="divide-y rounded-md border">
          {results.map((r) => (
            <li key={r.tmdb_id} className="flex items-start gap-4 p-3">
              <Poster path={r.poster_path} title={r.title} />
              <div className="min-w-0 flex-1">
                <div className="font-medium">
                  {r.title}
                  {r.year && <span className="text-muted-foreground"> ({r.year})</span>}
                </div>
                {r.original_title !== r.title && (
                  <div className="text-muted-foreground text-xs">{r.original_title}</div>
                )}
                {r.overview && (
                  <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                    {r.overview}
                  </p>
                )}
              </div>
              {r.film_id ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/admin/films/edit/${r.film_id}`}>Déjà au catalogue</Link>
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => importFilm(r.tmdb_id)}
                  disabled={importing !== null}
                >
                  <Plus className="h-4 w-4" />
                  {importing === r.tmdb_id ? "Ajout…" : "Ajouter"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="text-muted-foreground text-xs">
        Données et affiches fournies par TMDB.
      </p>
    </CreateView>
  );
}
