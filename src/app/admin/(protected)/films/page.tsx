"use client";

import React from "react";
import { useTable } from "@refinedev/react-table";
import { createColumnHelper } from "@tanstack/react-table";

import { DataTable } from "@/components/refine-ui/data-table/data-table";
import { ListView, ListViewHeader } from "@/components/refine-ui/views/list-view";
import { EditButton } from "@/components/refine-ui/buttons/edit";
import { ActiveSwitch } from "@/components/admin/active-switch";
import { Badge } from "@/components/ui/badge";
import { formatRuntime } from "@/lib/film-display";

import { Poster } from "./_components/poster";
import type { FilmWithTagCount } from "./_components/types";

export default function FilmList() {
  const columns = React.useMemo(() => {
    const columnHelper = createColumnHelper<FilmWithTagCount>();

    return [
      columnHelper.display({
        id: "poster",
        header: "",
        size: 70,
        cell: ({ row }) => (
          <Poster path={row.original.poster_path} title={row.original.title} />
        ),
      }),
      columnHelper.accessor("title", {
        id: "title",
        header: "Titre",
        enableSorting: true,
      }),
      columnHelper.accessor("year", {
        id: "year",
        header: "Année",
        enableSorting: true,
        size: 90,
        cell: ({ getValue }) => getValue() ?? "—",
      }),
      columnHelper.accessor("runtime", {
        id: "runtime",
        header: "Durée",
        enableSorting: true,
        size: 100,
        cell: ({ getValue }) => formatRuntime(getValue()),
      }),
      columnHelper.display({
        id: "tags",
        header: "Étiquettes",
        size: 110,
        cell: ({ row }) => {
          const count = row.original.film_answers?.[0]?.count ?? 0;
          return count ? (
            <Badge variant="outline">{count}</Badge>
          ) : (
            <Badge variant="secondary">À étiqueter</Badge>
          );
        },
      }),
      columnHelper.accessor("active", {
        id: "active",
        header: "Actif",
        enableSorting: false,
        size: 80,
        cell: ({ row }) => (
          <ActiveSwitch
            resource="films"
            id={row.original.id}
            active={row.original.active}
            messages={{ on: "Film activé", off: "Film désactivé" }}
          />
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        size: 120,
        cell: ({ row }) => <EditButton recordItemId={row.original.id} size="sm" />,
      }),
    ];
  }, []);

  const table = useTable<FilmWithTagCount>({
    columns,
    refineCoreProps: {
      syncWithLocation: true,
      sorters: { initial: [{ field: "created_at", order: "desc" }] },
      meta: { select: "*, film_answers(count)" },
    },
  });

  return (
    <ListView>
      <ListViewHeader title="Films" />
      <DataTable table={table} />
    </ListView>
  );
}
