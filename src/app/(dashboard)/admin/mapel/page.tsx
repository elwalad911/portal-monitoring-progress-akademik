"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { BookOpen, GraduationCap, Tag } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createMapel, updateMapel, deleteMapel } from "@/lib/actions/master";
import { mapelSchema } from "@/lib/validations/master";
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import {
  FormError,
  SelectField,
  TextField,
} from "@/components/shared/form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { notify } from "@/components/ui/toaster";
import { formatTanggal } from "@/lib/utils/format";
import {
  serverFieldErrors,
  zodFieldErrors,
  type ActionResult,
} from "@/lib/utils/form";
import { cn } from "@/lib/utils";

interface MapelRow {
  id: string;
  kode_mapel: string;
  nama_mapel: string;
  kategori: string;
  kkm: number;
  created_at: string | null;
}

const KATEGORI_OPTIONS = [
  { value: "UMUM", label: "Umum" },
  { value: "DINIYAH", label: "Diniyah" },
];

export default function MapelPage() {
  const [mapelData, setMapelData] = useState<MapelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<MapelRow | null>(null);

  const loadMapel = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("mata_pelajaran")
      .select("*")
      .order("created_at", { ascending: false });
    setMapelData(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadMapel();
  }, [loadMapel]);

  async function handleDelete(id: string) {
    const target = mapelData.find((row) => row.id === id);
    const result = (await deleteMapel(id)) as ActionResult;

    if (result.error) {
      notify({
        title: "Gagal menghapus mata pelajaran",
        description: result.error,
        variant: "error",
      });
      return;
    }

    notify({
      title: "Mata pelajaran dihapus",
      description: `${target?.nama_mapel ?? "Data mapel"} berhasil dihapus.`,
      variant: "success",
    });
    await loadMapel();
  }

  const columns: Array<DataTableColumn<MapelRow>> = [
    {
      key: "kode_mapel",
      label: "Kode",
      render: (row) => (
        <span className="inline-flex rounded-md border border-border/70 bg-muted/50 px-2 py-1 font-mono text-[11px] font-medium text-foreground">
          {row.kode_mapel}
        </span>
      ),
    },
    {
      key: "nama_mapel",
      label: "Mata Pelajaran",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-medium text-foreground">{row.nama_mapel}</span>
        </div>
      ),
    },
    {
      key: "kategori",
      label: "Kategori",
      render: (row) => (
        <Badge variant={row.kategori === "DINIYAH" ? "success" : "info"}>
          {row.kategori === "DINIYAH" ? "Diniyah" : "Umum"}
        </Badge>
      ),
    },
    {
      key: "kkm",
      label: "KKM",
      align: "left",
      sortValue: (row) => row.kkm,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="w-10 font-mono text-xs font-semibold text-foreground">
            {row.kkm}
          </span>
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
            <span
              className={cn(
                "block h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
              )}
              style={{ width: `${Math.min(Math.max(Number(row.kkm), 0), 100)}%` }}
            />
          </span>
        </div>
      ),
    },
    {
      key: "created_at",
      label: "Dibuat",
      sortValue: (row) => row.created_at ?? "",
      render: (row) => (
        <span className="text-xs text-muted-foreground">
          {formatTanggal(row.created_at)}
        </span>
      ),
      hideOnMobile: true,
    },
  ];

  const totalDiniyah = useMemo(
    () => mapelData.filter((row) => row.kategori === "DINIYAH").length,
    [mapelData]
  );

  const filters: Array<DataTableFilter<MapelRow>> = [
    {
      id: "kategori",
      label: "Kategori",
      options: KATEGORI_OPTIONS,
      getValue: (row) => row.kategori,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Kurikulum"
        title="Manajemen Mata Pelajaran"
        description="Kelola data mata pelajaran Umum dan Diniyah beserta Kriteria Ketuntasan Minimal (KKM)."
        icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
        meta={
          <>
            <Badge variant="success">{mapelData.length} mata pelajaran</Badge>
            <Badge variant="info">{totalDiniyah} diniyah</Badge>
            <Badge variant="outline">
              {mapelData.length - totalDiniyah} umum
            </Badge>
          </>
        }
        actions={
          <Button
            variant="gradient"
            onClick={() => {
              setEditingRow(null);
              setFormOpen(true);
            }}
          >
            Tambah Mata Pelajaran
          </Button>
        }
      />

      <DataTable<MapelRow>
        columns={columns}
        data={mapelData}
        loading={loading}
        idExtractor={(row) => row.id}
        onEdit={(row) => {
          setEditingRow(row);
          setFormOpen(true);
        }}
        onDelete={handleDelete}
        deleteLabel={(row) => `${row.kode_mapel} — ${row.nama_mapel}`}
        filters={filters}
        searchPlaceholder="Cari kode atau nama mata pelajaran..."
        emptyTitle="Belum ada mata pelajaran"
        emptyDescription="Tambahkan mata pelajaran Umum atau Diniyah untuk mulai menyusun kurikulum."
        emptyIcon={
          <GraduationCap className="mx-auto h-9 w-9 text-muted-foreground" />
        }
      />

      <MapelDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        row={editingRow}
        onSaved={loadMapel}
      />
    </div>
  );
}

function MapelDialog({
  open,
  onOpenChange,
  row,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: MapelRow | null;
  onSaved: () => void;
}) {
  const [values, setValues] = useState({
    kode_mapel: "",
    nama_mapel: "",
    kategori: "UMUM",
    kkm: "70",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError(null);
    setValues(
      row
        ? {
            kode_mapel: row.kode_mapel,
            nama_mapel: row.nama_mapel,
            kategori: row.kategori,
            kkm: String(row.kkm),
          }
        : { kode_mapel: "", nama_mapel: "", kategori: "UMUM", kkm: "70" }
    );
  }, [open, row]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = mapelSchema.safeParse({
      kode_mapel: values.kode_mapel.trim(),
      nama_mapel: values.nama_mapel.trim(),
      kategori: values.kategori,
      kkm: Number(values.kkm),
    });

    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error.issues));
      return;
    }

    setErrors({});
    setSaving(true);

    const result = (row
      ? await updateMapel(row.id, parsed.data)
      : await createMapel(parsed.data)) as ActionResult;

    setSaving(false);

    if (result.error) {
      setErrors(serverFieldErrors(result.details));
      setFormError(result.error);
      notify({
        title: "Gagal menyimpan mata pelajaran",
        description: result.error,
        variant: "error",
      });
      return;
    }

    notify({
      title: row ? "Mata pelajaran diperbarui" : "Mata pelajaran ditambahkan",
      description: `${parsed.data.nama_mapel} berhasil disimpan.`,
      variant: "success",
    });
    onOpenChange(false);
    onSaved();
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!saving) onOpenChange(false);
      }}
      title={row ? "Ubah Mata Pelajaran" : "Tambah Mata Pelajaran"}
      description={
        row
          ? "Perbarui nama, kategori, atau KKM mata pelajaran."
          : "Lengkapi data mata pelajaran baru."
      }
      icon={<Tag className="h-5 w-5" aria-hidden="true" />}
      size="md"
      hideClose={saving}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form="mapel-form"
            variant="gradient"
            disabled={saving}
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      }
    >
      <form
        id="mapel-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        <FormError message={formError} />

        <TextField
          id="kode_mapel"
          label="Kode Mapel"
          value={values.kode_mapel}
          onChange={(value) => setValues({ ...values, kode_mapel: value })}
          placeholder="Contoh: DIN-NHW01"
          error={errors.kode_mapel}
          required
          autoFocus
        />

        <TextField
          id="nama_mapel"
          label="Nama Mata Pelajaran"
          value={values.nama_mapel}
          onChange={(value) => setValues({ ...values, nama_mapel: value })}
          placeholder="Contoh: Nahwu (Al-Ajurrumiyah)"
          error={errors.nama_mapel}
          required
        />

        <SelectField
          id="kategori"
          label="Kategori"
          value={values.kategori}
          onChange={(value) => setValues({ ...values, kategori: value })}
          options={KATEGORI_OPTIONS}
          placeholder="Pilih kategori"
          error={errors.kategori}
          required
        />

        <TextField
          id="kkm"
          label="KKM (Kriteria Ketuntasan Minimal)"
          type="number"
          value={values.kkm}
          onChange={(value) => setValues({ ...values, kkm: value })}
          placeholder="Contoh: 75"
          error={errors.kkm}
          hint="Nilai 0 sampai 100."
          min={0}
          max={100}
          required
        />
      </form>
    </Modal>
  );
}
