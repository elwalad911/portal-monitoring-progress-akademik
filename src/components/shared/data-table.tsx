"use client";

import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface DataTableProps<T> {
  columns: Array<{
    key: string;
    label: string;
    render?: (value: any, row: T) => React.ReactNode;
  }>;
  data: T[];
  onEdit?: (row: T) => void;
  onDelete?: (id: string) => void;
  deleteConfirmMessage?: (row: T) => string;
  idExtractor: (row: T) => string;
}

export function DataTable<T extends { [key: string]: any }>({
  columns,
  data,
  onEdit,
  onDelete,
  deleteConfirmMessage,
  idExtractor,
}: DataTableProps<T>) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const hasActions = Boolean(onEdit || onDelete);

  if (data.length === 0) {
    return (
      <div className="bg-card border border-slate-200 rounded-xl p-6 text-center">
        <p className="text-muted-foreground">Tidak ada data tersedia.</p>
      </div>
    );
  }

  return (
    <div className="bg-card border border-slate-200 rounded-xl overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead key={col.key}>{col.label}</TableHead>
            ))}
            {hasActions && <TableHead className="w-32">Aksi</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => {
            const id = idExtractor(row);
            const isDeleting = deletingId === id;
            return (
              <TableRow key={id}>
                {columns.map((col) => (
                  <TableCell key={col.key}>
                    {col.render ? col.render(col.key, row) : String(row[col.key])}
                  </TableCell>
                ))}
                {hasActions && (
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(row)}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                      )}
                      {onDelete &&
                        (isDeleting ? (
                          <button
                            onClick={() => {
                              setDeletingId(null);
                              onDelete(id);
                            }}
                            className="text-xs bg-destructive text-destructive-foreground px-2 py-1 rounded hover:bg-destructive/90"
                          >
                            Ya, Hapus
                          </button>
                        ) : (
                          <button
                            onClick={() => setDeletingId(id)}
                            className="text-xs text-destructive hover:underline"
                          >
                            Hapus
                          </button>
                        ))}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}