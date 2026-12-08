"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Building2, Layers, School } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createKelas, updateKelas, deleteKelas } from "@/lib/actions/master";
import { kelasSchema } from "@/lib/validations/master";
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import {
  FormError,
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

interface KelasRow {
  id: string;
  nama_kelas: string;
  tingkat: number;
  tahun_ajaran: string;
  created_at: string | null;
}

export default function KelasPage() {
  const [kelasData, setKelasData] = useState<KelasRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<KelasRow | null>(null);

  const loadKelas = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("kelas")
      .select("*")
      .order("created_at", { ascending: false });
    setKelasData(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadKelas();
  }, [loadKelas]);

  async function handleDelete(id: string) {
    const target = kelasData.find((row) => row.id === id);
    const result = (await deleteKelas(id)) as ActionResult;

    if (result.error) {
      notify({
        title: "Gagal menghapus kelas",
        description: result.error,
        variant: "error",
      });
      return;
    }

    notify({
      title: "Kelas dihapus",
      description: `${target?.nama_kelas ?? "Data kelas"} berhasil dihapus.`,
      variant: "success",
    });
    await loadKelas();
  }

  const columns: Array<DataTableColumn<KelasRow>> = [
    {
      key: "nama_kelas",
      label: "Nama Kelas",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <School className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-medium text-foreground">{row.nama_kelas}</span>
        </div>
      ),
    },
    {
      key: "tingkat",
      label: "Tingkat",
      sortValue: (row) => row.tingkat,
      render: (row) => <Badge variant="secondary">Tingkat {row.tingkat}</Badge>,
    },
    {
      key: "tahun_ajaran",
      label: "Tahun Ajaran",
      render: (row) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.tahun_ajaran}
        </span>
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

  const uniqueTahunAjaran = useMemo(
    () =>
      Array.from(new Set(kelasData.map((row) => row.tahun_ajaran).filter(Boolean))),
    [kelasData]
  );

  const uniqueTingkat = useMemo(
    () =>
      Array.from(new Set(kelasData.map((row) => row.tingkat))).sort(
        (a, b) => a - b
      ),
    [kelasData]
  );

  const filters: Array<DataTableFilter<KelasRow>> = [
    {
      id: "tingkat",
      label: "Tingkat",
      options: uniqueTingkat.map((tingkat) => ({
        value: String(tingkat),
        label: `Tingkat ${tingkat}`,
      })),
      getValue: (row) => String(row.tingkat),
    },
    {
      id: "tahun_ajaran",
      label: "Tahun Ajaran",
      options: uniqueTahunAjaran.map((tahun) => ({
        value: tahun,
        label: tahun,
      })),
      getValue: (row) => row.tahun_ajaran,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Master data"
        title="Manajemen Kelas"
        description="Kelola data rombongan belajar santri beserta tingkat dan tahun ajarannya."
        icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
        meta={
          <>
            <Badge variant="success">{kelasData.length} kelas</Badge>
            <Badge variant="info">{uniqueTahunAjaran.length} tahun ajaran</Badge>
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
            Tambah Kelas
          </Button>
        }
      />

      <DataTable<KelasRow>
        columns={columns}
        data={kelasData}
        loading={loading}
        idExtractor={(row) => row.id}
        onEdit={(row) => {
          setEditingRow(row);
          setFormOpen(true);
        }}
        onDelete={handleDelete}
        deleteLabel={(row) => row.nama_kelas}
        filters={filters}
        searchPlaceholder="Cari nama kelas atau tahun ajaran..."
        emptyTitle="Belum ada kelas"
        emptyDescription="Tambahkan rombongan belajar pertama untuk mulai mengelola data akademik."
        emptyIcon={<Layers className="mx-auto h-9 w-9 text-muted-foreground" />}
      />

      <KelasDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        row={editingRow}
        onSaved={loadKelas}
      />
    </div>
  );
}

function KelasDialog({
  open,
  onOpenChange,
  row,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: KelasRow | null;
  onSaved: () => void;
}) {
  const [values, setValues] = useState({
    nama_kelas: "",
    tingkat: "1",
    tahun_ajaran: "",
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
            nama_kelas: row.nama_kelas,
            tingkat: String(row.tingkat),
            tahun_ajaran: row.tahun_ajaran,
          }
        : { nama_kelas: "", tingkat: "1", tahun_ajaran: "" }
    );
  }, [open, row]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = kelasSchema.safeParse({
      nama_kelas: values.nama_kelas.trim(),
      tingkat: Number(values.tingkat),
      tahun_ajaran: values.tahun_ajaran.trim(),
    });

    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error.issues));
      return;
    }

    setErrors({});
    setSaving(true);

    const result = (row
      ? await updateKelas(row.id, parsed.data)
      : await createKelas(parsed.data)) as ActionResult;

    setSaving(false);

    if (result.error) {
      setErrors(serverFieldErrors(result.details));
      setFormError(result.error);
      notify({
        title: "Gagal menyimpan kelas",
        description: result.error,
        variant: "error",
      });
      return;
    }

    notify({
      title: row ? "Kelas diperbarui" : "Kelas ditambahkan",
      description: `${parsed.data.nama_kelas} berhasil disimpan.`,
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
      title={row ? "Ubah Data Kelas" : "Tambah Kelas"}
      description={
        row
          ? "Perbarui informasi rombongan belajar."
          : "Lengkapi data untuk membuat rombongan belajar baru."
      }
      icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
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
            form="kelas-form"
            variant="gradient"
            disabled={saving}
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      }
    >
      <form
        id="kelas-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        <FormError message={formError} />

        <TextField
          id="nama_kelas"
          label="Nama Kelas"
          value={values.nama_kelas}
          onChange={(value) => setValues({ ...values, nama_kelas: value })}
          placeholder="Contoh: 1-B"
          error={errors.nama_kelas}
          required
          autoFocus
        />

        <TextField
          id="tingkat"
          label="Tingkat"
          type="number"
          value={values.tingkat}
          onChange={(value) => setValues({ ...values, tingkat: value })}
          placeholder="Contoh: 1"
          error={errors.tingkat}
          hint="Tingkat 1 sampai 12."
          min={1}
          max={12}
          required
        />

        <TextField
          id="tahun_ajaran"
          label="Tahun Ajaran"
          value={values.tahun_ajaran}
          onChange={(value) => setValues({ ...values, tahun_ajaran: value })}
          placeholder="Contoh: 2025/2026"
          error={errors.tahun_ajaran}
          required
        />
      </form>
    </Modal>
  );
}
