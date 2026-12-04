"use client";

import React from "react";
import { useTable } from "@refinedev/react-table";
import { createColumnHelper } from "@tanstack/react-table";

import { DataTable } from "@/components/refine-ui/data-table/data-table";
import {
  ListView,
  ListViewHeader,
} from "@/components/refine-ui/views/list-view";
import { EditButton } from "@/components/refine-ui/buttons/edit";
import { DeleteButton } from "@/components/refine-ui/buttons/delete";
import { Badge } from "@/components/ui/badge";

import { KIND_LABELS, type Question } from "./_components/types";

export default function QuestionList() {
  const columns = React.useMemo(() => {
    const columnHelper = createColumnHelper<Question>();

    return [
      columnHelper.accessor("position", {
        id: "position",
        header: "Ordre",
        enableSorting: true,
        size: 80,
      }),
      columnHelper.accessor("label_fr", {
        id: "label_fr",
        header: "Libellé",
        enableSorting: true,
        cell: ({ row }) => (
          <div>
            <div>{row.original.label_fr}</div>
            <div className="text-muted-foreground text-xs">
              {row.original.label_en}
            </div>
          </div>
        ),
      }),
      columnHelper.accessor("slug", {
        id: "slug",
        header: "Slug",
        enableSorting: true,
        cell: ({ getValue }) => <code className="text-xs">{getValue()}</code>,
      }),
      columnHelper.accessor("kind", {
        id: "kind",
        header: "Type",
        enableSorting: false,
        cell: ({ getValue }) => (
          <Badge variant="outline">{KIND_LABELS[getValue()]}</Badge>
        ),
      }),
      columnHelper.accessor("active", {
        id: "active",
        header: "Statut",
        enableSorting: false,
        cell: ({ getValue }) =>
          getValue() ? (
            <Badge>Active</Badge>
          ) : (
            <Badge variant="secondary">Inactive</Badge>
          ),
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        enableSorting: false,
        size: 200,
        cell: ({ row }) => (
          <div className="flex gap-2">
            <EditButton recordItemId={row.original.id} size="sm" />
            <DeleteButton recordItemId={row.original.id} size="sm" />
          </div>
        ),
      }),
    ];
  }, []);

  const table = useTable<Question>({
    columns,
    refineCoreProps: {
      syncWithLocation: true,
      sorters: { initial: [{ field: "position", order: "asc" }] },
    },
  });

  return (
    <ListView>
      <ListViewHeader title="Questions" />
      <DataTable table={table} />
    </ListView>
  );
}
