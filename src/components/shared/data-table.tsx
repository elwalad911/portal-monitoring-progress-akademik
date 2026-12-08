"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Inbox,
  Pencil,
  Search,
  SearchX,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionMenu } from "@/components/ui/action-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  key: string;
  label: string;
  render?: (row: T) => React.ReactNode;
  sortable?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  searchable?: boolean;
  hideOnMobile?: boolean;
  /** Sembunyikan kolom pada layar desktop yang lebih kecil dari breakpoint ini. */
  hideBelow?: "lg" | "xl";
  align?: "left" | "center" | "right";
}

export interface DataTableFilter<T> {
  id: string;
  label: string;
  options: Array<{ value: string; label: string }>;
  getValue: (row: T) => string;
}

export interface DataTableProps<T> {
  columns: Array<DataTableColumn<T>>;
  data: T[];
  idExtractor: (row: T) => string;
  loading?: boolean;
  onEdit?: (row: T) => void;
  onDelete?: (id: string) => void | Promise<void>;
  deleteLabel?: (row: T) => string;
  filters?: Array<DataTableFilter<T>>;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ReactNode;
  mobileTitleKey?: string;
  toolbarExtra?: React.ReactNode;
}

type SortState = { key: string; direction: "asc" | "desc" } | null;

function rawValue<T>(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key];
}

export function DataTable<T>({
  columns,
  data,
  idExtractor,
  loading = false,
  onEdit,
  onDelete,
  deleteLabel,
  filters = [],
  searchPlaceholder = "Cari data...",
  emptyTitle = "Belum ada data",
  emptyDescription = "Data akan tampil di sini setelah ditambahkan.",
  emptyIcon,
  mobileTitleKey,
  toolbarExtra,
}: DataTableProps<T>) {
  const [query, setQuery] = React.useState("");
  const [filterState, setFilterState] = React.useState<Record<string, string>>(
    {}
  );
  const [sort, setSort] = React.useState<SortState>(null);
  const [pendingDelete, setPendingDelete] = React.useState<T | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const hasActions = Boolean(onEdit || onDelete);
  const titleColumn =
    columns.find((column) => column.key === mobileTitleKey) ?? columns[0];

  const searched = React.useMemo(() => {
    const needle = query.trim().toLowerCase();

    return data.filter((row) => {
      if (needle) {
        const haystack = columns
          .filter((column) => column.searchable !== false)
          .map((column) => String(rawValue(row, column.key) ?? ""))
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }

      return filters.every((filter) => {
        const active = filterState[filter.id];
        if (!active) return true;
        return filter.getValue(row) === active;
      });
    });
  }, [columns, data, filters, filterState, query]);

  const rows = React.useMemo(() => {
    if (!sort) return searched;
    const column = columns.find((item) => item.key === sort.key);
    const getValue =
      column?.sortValue ?? ((row: T) => rawValue(row, sort.key) as string);

    return [...searched].sort((a, b) => {
      const left = getValue(a);
      const right = getValue(b);

      if (left == null && right == null) return 0;
      if (left == null) return 1;
      if (right == null) return -1;

      const result =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right), "id", {
              numeric: true,
              sensitivity: "base",
            });

      return sort.direction === "asc" ? result : -result;
    });
  }, [columns, searched, sort]);

  const isFiltered = query.trim().length > 0 || Object.values(filterState).some(Boolean);

  function toggleSort(key: string) {
    setSort((current) => {
      if (current?.key !== key) return { key, direction: "asc" };
      if (current.direction === "asc") return { key, direction: "desc" };
      return null;
    });
  }

  function resetFilters() {
    setQuery("");
    setFilterState({});
  }

  function cellValue(column: DataTableColumn<T>, row: T) {
    if (column.render) return column.render(row);
    const value = rawValue(row, column.key);
    if (value === null || value === undefined || value === "") return "—";
    return String(value);
  }

  function menuItems(row: T) {
    return [
      ...(onEdit
        ? [
            {
              label: "Ubah data",
              icon: <Pencil className="h-4 w-4" />,
              onSelect: () => onEdit(row),
            },
          ]
        : []),
      ...(onDelete
        ? [
            {
              label: "Hapus",
              icon: <Trash2 className="h-4 w-4" />,
              variant: "danger" as const,
              onSelect: () => setPendingDelete(row),
            },
          ]
        : []),
    ];
  }

  async function confirmDelete() {
    if (!pendingDelete || !onDelete) return;
    setDeleting(true);
    try {
      await onDelete(idExtractor(pendingDelete));
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  const deleteTargetLabel = pendingDelete
    ? deleteLabel?.(pendingDelete) ?? "data ini"
    : "data ini";

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/60 p-3 shadow-sm backdrop-blur sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 flex-1 sm:min-w-[12rem]">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            disabled={loading}
            placeholder={searchPlaceholder}
            aria-label="Cari data tabel"
            className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-10 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-emerald-500/50 focus-visible:ring-2 focus-visible:ring-emerald-500/30 disabled:opacity-60 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {filters.map((filter) => (
          <div key={filter.id} className="relative">
            <label className="sr-only" htmlFor={`filter-${filter.id}`}>
              Filter {filter.label}
            </label>
            <select
              id={`filter-${filter.id}`}
              value={filterState[filter.id] ?? ""}
              onChange={(event) =>
                setFilterState((current) => ({
                  ...current,
                  [filter.id]: event.target.value,
                }))
              }
              disabled={loading}
              className="h-11 w-full appearance-none rounded-xl border border-input bg-background pl-3.5 pr-9 text-sm outline-none transition-colors hover:border-border/80 focus-visible:border-emerald-500/50 focus-visible:ring-2 focus-visible:ring-emerald-500/30 disabled:opacity-60 sm:w-auto"
            >
              <option value="">Semua {filter.label}</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        ))}

        {toolbarExtra}

        <div className="flex items-center gap-2 text-xs text-muted-foreground sm:ml-auto sm:pl-2">
          <span aria-live="polite">
            {loading ? "Memuat…" : `${rows.length} dari ${data.length} data`}
          </span>
          {isFiltered && !loading && (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-md px-2 py-1 font-medium text-emerald-700 transition-colors hover:bg-emerald-500/10 dark:text-emerald-300"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card/60 shadow-sm backdrop-blur md:block">
        <div className="max-h-[68vh] overflow-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border/70">
                {columns.map((column) => {
                  const sortable = column.sortable !== false;
                  const active = sort?.key === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      className={cn(
                        "sticky top-0 z-10 whitespace-nowrap border-b border-border/70 bg-card/95 px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur",
                        column.align === "center" && "text-center",
                        column.align === "right" && "text-right",
                        column.align !== "center" &&
                          column.align !== "right" &&
                          "text-left",
                        column.hideBelow === "lg" && "hidden lg:table-cell",
                        column.hideBelow === "xl" && "hidden xl:table-cell"
                      )}
                    >
                      {sortable ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(column.key)}
                          aria-label={`Urutkan berdasarkan ${column.label}`}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            active && "text-foreground"
                          )}
                        >
                          {column.label}
                          {active ? (
                            sort?.direction === "asc" ? (
                              <ArrowUp className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ArrowDown className="h-3 w-3" aria-hidden="true" />
                            )
                          ) : (
                            <ArrowUpDown
                              className="h-3 w-3 opacity-40"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      ) : (
                        column.label
                      )}
                    </th>
                  );
                })}
                {hasActions && (
                  <th
                    scope="col"
                    className="sticky top-0 z-10 w-14 border-b border-border/70 bg-card/95 px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur"
                  >
                    Aksi
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 6 }).map((_, rowIndex) => (
                    <tr key={`skeleton-${rowIndex}`} className="border-b border-border/50">
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={cn(
                            "px-4 py-4",
                            column.hideBelow === "lg" && "hidden lg:table-cell",
                            column.hideBelow === "xl" && "hidden xl:table-cell"
                          )}
                        >
                          <div className="h-3.5 w-full max-w-[9rem] animate-shimmer rounded-md bg-muted" />
                        </td>
                      ))}
                      {hasActions && (
                        <td className="px-4 py-4">
                          <div className="ml-auto h-8 w-8 animate-shimmer rounded-lg bg-muted" />
                        </td>
                      )}
                    </tr>
                  ))
                : rows.map((row) => (
                    <tr
                      key={idExtractor(row)}
                      className="group relative border-b border-border/50 transition-colors last:border-0 hover:bg-emerald-500/[0.045] focus-within:bg-emerald-500/[0.045]"
                    >
                      {columns.map((column, columnIndex) => (
                        <td
                          key={column.key}
                          className={cn(
                            "relative px-4 py-3.5 align-middle text-foreground",
                            column.align === "center" && "text-center",
                            column.align === "right" && "text-right",
                            column.hideBelow === "lg" && "hidden lg:table-cell",
                            column.hideBelow === "xl" && "hidden xl:table-cell"
                          )}
                        >
                          {columnIndex === 0 && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-1 left-0 w-[3px] rounded-full bg-gradient-to-b from-emerald-500 to-teal-500 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                            />
                          )}
                          {cellValue(column, row)}
                        </td>
                      ))}
                      {hasActions && (
                        <td className="px-4 py-2.5 text-right">
                          <div className="flex justify-end">
                            <ActionMenu items={menuItems(row)} />
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {!loading && rows.length === 0 && (
          <div className="border-t border-border/50 px-4 py-2">
            <EmptyState
              icon={
                emptyIcon ??
                (data.length === 0 ? (
                  <Inbox className="mx-auto h-9 w-9 text-muted-foreground" />
                ) : (
                  <SearchX className="mx-auto h-9 w-9 text-muted-foreground" />
                ))
              }
              title={data.length === 0 ? emptyTitle : "Tidak ada data yang cocok"}
              description={
                data.length === 0
                  ? emptyDescription
                  : "Coba ubah kata kunci pencarian atau reset filter."
              }
              action={
                data.length > 0 ? (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Reset filter
                  </Button>
                ) : undefined
              }
            />
          </div>
        )}
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {loading &&
          Array.from({ length: 4 }).map((_, index) => (
            <div
              key={`mobile-skeleton-${index}`}
              className="rounded-2xl border border-border/70 bg-card/60 p-4"
            >
              <div className="h-3 w-24 animate-shimmer rounded bg-muted" />
              <div className="mt-3 h-4 w-40 animate-shimmer rounded bg-muted" />
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="h-3 w-full animate-shimmer rounded bg-muted" />
                <div className="h-3 w-full animate-shimmer rounded bg-muted" />
                <div className="h-3 w-full animate-shimmer rounded bg-muted" />
                <div className="h-3 w-full animate-shimmer rounded bg-muted" />
              </div>
            </div>
          ))}

        {!loading &&
          rows.map((row) => {
            const details = columns.filter(
              (column) =>
                column.key !== titleColumn?.key && column.hideOnMobile !== true
            );

            return (
              <article
                key={idExtractor(row)}
                className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-4 shadow-sm transition-colors hover:border-emerald-500/30"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-emerald-500 to-teal-500 opacity-0 transition-opacity group-hover:opacity-100"
                />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {titleColumn && (
                      <>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {titleColumn.label}
                        </p>
                        <div className="mt-0.5 break-words text-sm font-semibold text-foreground">
                          {cellValue(titleColumn, row)}
                        </div>
                      </>
                    )}
                  </div>
                  {hasActions && <ActionMenu items={menuItems(row)} />}
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                  {details.map((column) => (
                    <div key={column.key} className="min-w-0">
                      <dt className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        {column.label}
                      </dt>
                      <dd className="mt-0.5 break-words text-sm text-foreground">
                        {cellValue(column, row)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            );
          })}

        {!loading && rows.length === 0 && (
          <div className="rounded-2xl border border-border/70 bg-card/60 p-2">
            <EmptyState
              icon={
                emptyIcon ??
                (data.length === 0 ? (
                  <Inbox className="mx-auto h-9 w-9 text-muted-foreground" />
                ) : (
                  <SearchX className="mx-auto h-9 w-9 text-muted-foreground" />
                ))
              }
              title={data.length === 0 ? emptyTitle : "Tidak ada data yang cocok"}
              description={
                data.length === 0
                  ? emptyDescription
                  : "Coba ubah kata kunci pencarian atau reset filter."
              }
              action={
                data.length > 0 ? (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Reset filter
                  </Button>
                ) : undefined
              }
            />
          </div>
        )}
      </div>

      {/* Konfirmasi hapus */}
      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => {
          if (!deleting) setPendingDelete(null);
        }}
        title="Hapus data ini?"
        description="Tindakan ini tidak dapat dibatalkan."
        icon={<Trash2 className="h-5 w-5" aria-hidden="true" />}
        size="sm"
        hideClose={deleting}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setPendingDelete(null)}
              disabled={deleting}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleting}
            >
              {deleting ? "Menghapus..." : "Ya, hapus"}
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          Data{" "}
          <span className="font-semibold text-foreground">
            {deleteTargetLabel}
          </span>{" "}
          akan dihapus permanen dari sistem. Pastikan tidak ada data lain yang
          masih bergantung padanya.
        </p>
      </Modal>
    </div>
  );
}
