"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { ShieldCheck, UserRound, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createSantri, updateSantri, deleteSantri } from "@/lib/actions/master";
import { santriSchema } from "@/lib/validations/master";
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
import { Avatar } from "@/components/ui/avatar";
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

interface SantriRow {
  id: string;
  nis: string;
  full_name: string;
  email: string;
  kelas_id: string;
  wali_profile_id: string | null;
  kelas_nama_kelas?: string | null;
  wali_full_name?: string | null;
  created_at: string;
}

interface KelasOption {
  id: string;
  nama_kelas: string;
}

interface WaliOption {
  id: string;
  full_name: string;
}

export default function SantriPage() {
  const [santriData, setSantriData] = useState<SantriRow[]>([]);
  const [kelasOptions, setKelasOptions] = useState<KelasOption[]>([]);
  const [waliOptions, setWaliOptions] = useState<WaliOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<SantriRow | null>(null);

  const loadSantri = useCallback(async () => {
    const supabase = createClient();

    const [{ data: santriList }, { data: kelasList }, { data: waliList }] =
      await Promise.all([
        supabase
          .from("santri")
          .select(`
            *,
            profiles!santri_profile_id_fkey (full_name, email),
            kelas (nama_kelas),
            wali:profiles!santri_wali_profile_id_fkey (full_name)
          `)
          .order("created_at", { ascending: false }),
        supabase.from("kelas").select("id, nama_kelas").order("nama_kelas"),
        supabase
          .from("profiles")
          .select("id, full_name")
          .eq("role", "wali_santri")
          .order("full_name"),
      ]);

    const mapped: SantriRow[] = (santriList || []).map((s: any) => {
      const profile = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
      const kelas = Array.isArray(s.kelas) ? s.kelas[0] : s.kelas;
      const wali = Array.isArray(s.wali) ? s.wali[0] : s.wali;

      return {
        id: s.id,
        nis: s.nis,
        full_name: profile?.full_name || "-",
        email: profile?.email || "-",
        kelas_id: s.kelas_id,
        wali_profile_id: s.wali_profile_id || null,
        kelas_nama_kelas: kelas?.nama_kelas || "-",
        wali_full_name: wali?.full_name || "-",
        created_at: s.created_at,
      };
    });

    setSantriData(mapped);
    setKelasOptions(kelasList || []);
    setWaliOptions(waliList || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSantri();
  }, [loadSantri]);

  async function handleDelete(id: string) {
    const target = santriData.find((row) => row.id === id);
    const result = (await deleteSantri(id)) as ActionResult;

    if (result.error) {
      notify({
        title: "Gagal menghapus santri",
        description: result.error,
        variant: "error",
      });
      return;
    }

    notify({
      title: "Santri dihapus",
      description: `${target?.full_name ?? "Data santri"} berhasil dihapus.`,
      variant: "success",
    });
    await loadSantri();
  }

  const columns: Array<DataTableColumn<SantriRow>> = [
    {
      key: "full_name",
      label: "Santri",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar
            fallback={row.full_name.charAt(0).toUpperCase()}
            className="h-8 w-8 shrink-0 border border-emerald-500/20 bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
          />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">
              {row.full_name}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              {row.nis}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "nis",
      label: "NIS",
      hideOnMobile: true,
      render: (row) => (
        <span className="font-mono text-xs text-muted-foreground">{row.nis}</span>
      ),
    },
    {
      key: "email",
      label: "Email",
      hideOnMobile: true,
      render: (row) => (
        <span className="text-xs text-muted-foreground">{row.email}</span>
      ),
    },
    {
      key: "kelas_nama_kelas",
      label: "Kelas",
      render: (row) => <Badge variant="secondary">{row.kelas_nama_kelas}</Badge>,
    },
    {
      key: "wali_full_name",
      label: "Wali",
      render: (row) =>
        row.wali_profile_id ? (
          <span className="inline-flex items-center gap-1.5 text-sm text-foreground">
            <ShieldCheck
              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            {row.wali_full_name}
          </span>
        ) : (
          <Badge variant="warning">Belum ada wali</Badge>
        ),
      hideOnMobile: true,
    },
    {
      key: "created_at",
      label: "Dibuat",
      sortValue: (row) => row.created_at,
      render: (row) => (
        <span className="text-xs text-muted-foreground">
          {formatTanggal(row.created_at)}
        </span>
      ),
      hideOnMobile: true,
      hideBelow: "xl",
    },
  ];

  const filters: Array<DataTableFilter<SantriRow>> = [
    {
      id: "kelas",
      label: "Kelas",
      options: kelasOptions.map((kelas) => ({
        value: kelas.id,
        label: kelas.nama_kelas,
      })),
      getValue: (row) => row.kelas_id,
    },
    {
      id: "wali",
      label: "Wali",
      options: [
        { value: "ada", label: "Sudah ada wali" },
        { value: "belum", label: "Belum ada wali" },
      ],
      getValue: (row) => (row.wali_profile_id ? "ada" : "belum"),
    },
  ];

  const tanpaWali = useMemo(
    () => santriData.filter((row) => !row.wali_profile_id).length,
    [santriData]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Data induk"
        title="Manajemen Santri"
        description="Kelola data santri, NIS, penempatan kelas, dan relasi wali santri."
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
        meta={
          <>
            <Badge variant="success">{santriData.length} santri</Badge>
            <Badge variant="info">{kelasOptions.length} kelas</Badge>
            {tanpaWali > 0 && (
              <Badge variant="warning">{tanpaWali} tanpa wali</Badge>
            )}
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
            Tambah Santri
          </Button>
        }
      />

      <DataTable<SantriRow>
        columns={columns}
        data={santriData}
        loading={loading}
        idExtractor={(row) => row.id}
        onEdit={(row) => {
          setEditingRow(row);
          setFormOpen(true);
        }}
        onDelete={handleDelete}
        deleteLabel={(row) => `${row.full_name} (NIS ${row.nis})`}
        filters={filters}
        mobileTitleKey="full_name"
        searchPlaceholder="Cari nama, NIS, atau email santri..."
        emptyTitle="Belum ada santri"
        emptyDescription="Tambahkan santri dan tempatkan pada kelas untuk mulai memantau progres akademik."
        emptyIcon={
          <UserRound className="mx-auto h-9 w-9 text-muted-foreground" />
        }
      />

      <SantriDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        row={editingRow}
        kelasOptions={kelasOptions}
        waliOptions={waliOptions}
        onSaved={loadSantri}
      />
    </div>
  );
}

function SantriDialog({
  open,
  onOpenChange,
  row,
  kelasOptions,
  waliOptions,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: SantriRow | null;
  kelasOptions: KelasOption[];
  waliOptions: WaliOption[];
  onSaved: () => void;
}) {
  const [values, setValues] = useState({
    nis: "",
    full_name: "",
    email: "",
    kelas_id: "",
    wali_profile_id: "",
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
            nis: row.nis,
            full_name: row.full_name,
            email: row.email,
            kelas_id: row.kelas_id,
            wali_profile_id: row.wali_profile_id ?? "",
          }
        : {
            nis: "",
            full_name: "",
            email: "",
            kelas_id: "",
            wali_profile_id: "",
          }
    );
  }, [open, row]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = santriSchema.safeParse({
      nis: values.nis.trim(),
      full_name: values.full_name.trim(),
      email: values.email.trim(),
      kelas_id: values.kelas_id,
      wali_profile_id: values.wali_profile_id || null,
    });

    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error.issues));
      return;
    }

    setErrors({});
    setSaving(true);

    const payload = { ...parsed.data };
    if (!payload.wali_profile_id) delete payload.wali_profile_id;

    const result = (row
      ? await updateSantri(row.id, payload)
      : await createSantri(payload)) as ActionResult;

    setSaving(false);

    if (result.error) {
      setErrors(serverFieldErrors(result.details));
      setFormError(result.error);
      notify({
        title: "Gagal menyimpan santri",
        description: result.error,
        variant: "error",
      });
      return;
    }

    notify({
      title: row ? "Data santri diperbarui" : "Santri ditambahkan",
      description: `${parsed.data.full_name} berhasil disimpan.`,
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
      title={row ? "Ubah Data Santri" : "Tambah Santri"}
      description={
        row
          ? "Perbarui identitas, kelas, atau wali santri."
          : "Lengkapi data santri. Akun login akan dibuatkan sesuai email."
      }
      icon={<Users className="h-5 w-5" aria-hidden="true" />}
      size="lg"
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
            form="santri-form"
            variant="gradient"
            disabled={saving}
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      }
    >
      <form
        id="santri-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        <FormError message={formError} />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="nis"
            label="NIS / Stambuk"
            value={values.nis}
            onChange={(value) => setValues({ ...values, nis: value })}
            placeholder="Contoh: 2026001"
            error={errors.nis}
            required
            autoFocus
          />

          <TextField
            id="full_name"
            label="Nama Lengkap"
            value={values.full_name}
            onChange={(value) => setValues({ ...values, full_name: value })}
            placeholder="Contoh: Muhammad Zaki"
            error={errors.full_name}
            required
          />
        </div>

        <TextField
          id="email"
          label="Email"
          type="email"
          value={values.email}
          onChange={(value) => setValues({ ...values, email: value })}
          placeholder="Contoh: santri.zaki@pesantren.id"
          error={errors.email}
          disabled={Boolean(row)}
          hint={
            row
              ? "Email akun tidak dapat diubah dari halaman ini."
              : "Email digunakan untuk membuat akun login santri."
          }
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id="kelas_id"
            label="Kelas"
            value={values.kelas_id}
            onChange={(value) => setValues({ ...values, kelas_id: value })}
            options={kelasOptions.map((kelas) => ({
              value: kelas.id,
              label: kelas.nama_kelas,
            }))}
            placeholder="Pilih kelas"
            error={errors.kelas_id}
            required
          />

          <SelectField
            id="wali_profile_id"
            label="Wali Santri (opsional)"
            value={values.wali_profile_id}
            onChange={(value) =>
              setValues({ ...values, wali_profile_id: value })
            }
            options={waliOptions.map((wali) => ({
              value: wali.id,
              label: wali.full_name,
            }))}
            placeholder="Tidak ada wali"
            error={errors.wali_profile_id}
          />
        </div>
      </form>
    </Modal>
  );
}
