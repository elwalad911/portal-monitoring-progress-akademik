"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { UserCheck, Users2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createPengampu, deletePengampu } from "@/lib/actions/master";
import { pengampuSchema } from "@/lib/validations/master";
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import {
  FormError,
  SelectField,
} from "@/components/shared/form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { notify } from "@/components/ui/toaster";
import {
  serverFieldErrors,
  zodFieldErrors,
  type ActionResult,
} from "@/lib/utils/form";

interface PengampuRow {
  id: string;
  ustadz_full_name: string;
  mapel_kode_mapel: string;
  mapel_nama_mapel: string;
  kelas_nama_kelas: string;
}

interface UstadzOption {
  id: string;
  full_name: string;
}

interface MapelOption {
  id: string;
  kode_mapel: string;
  nama_mapel: string;
}

interface KelasOption {
  id: string;
  nama_kelas: string;
}

export default function PengampuPage() {
  const [pengampuData, setPengampuData] = useState<PengampuRow[]>([]);
  const [ustadzOptions, setUstadzOptions] = useState<UstadzOption[]>([]);
  const [mapelOptions, setMapelOptions] = useState<MapelOption[]>([]);
  const [kelasOptions, setKelasOptions] = useState<KelasOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const loadPengampu = useCallback(async () => {
    const supabase = createClient();

    const [
      { data: pengampuList },
      { data: ustadzList },
      { data: mapelList },
      { data: kelasList },
    ] = await Promise.all([
      supabase.from("ustadz_pengampu").select(`
        *,
        ustadz:profiles!ustadz_pengampu_ustadz_id_fkey (full_name),
        mapel:mata_pelajaran (kode_mapel, nama_mapel),
        kelas (nama_kelas)
      `),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "ustadz")
        .order("full_name"),
      supabase
        .from("mata_pelajaran")
        .select("id, kode_mapel, nama_mapel")
        .order("nama_mapel"),
      supabase.from("kelas").select("id, nama_kelas").order("nama_kelas"),
    ]);

    const mapped: PengampuRow[] = (pengampuList || []).map((p: any) => {
      const ustadz = Array.isArray(p.ustadz) ? p.ustadz[0] : p.ustadz;
      const mapel = Array.isArray(p.mapel) ? p.mapel[0] : p.mapel;
      const kelas = Array.isArray(p.kelas) ? p.kelas[0] : p.kelas;

      return {
        id: p.id,
        ustadz_full_name: ustadz?.full_name || "-",
        mapel_kode_mapel: mapel?.kode_mapel || "-",
        mapel_nama_mapel: mapel?.nama_mapel || "-",
        kelas_nama_kelas: kelas?.nama_kelas || "-",
      };
    });

    setPengampuData(mapped);
    setUstadzOptions(ustadzList || []);
    setMapelOptions(mapelList || []);
    setKelasOptions(kelasList || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPengampu();
  }, [loadPengampu]);

  async function handleDelete(id: string) {
    const target = pengampuData.find((row) => row.id === id);
    const result = (await deletePengampu(id)) as ActionResult;

    if (result.error) {
      notify({
        title: "Gagal menghapus plotting",
        description: result.error,
        variant: "error",
      });
      return;
    }

    notify({
      title: "Plotting dihapus",
      description: target
        ? `${target.ustadz_full_name} — ${target.mapel_nama_mapel} di kelas ${target.kelas_nama_kelas} berhasil dihapus.`
        : "Plotting pengampu berhasil dihapus.",
      variant: "success",
    });
    await loadPengampu();
  }

  const columns: Array<DataTableColumn<PengampuRow>> = [
    {
      key: "ustadz_full_name",
      label: "Ustadz",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-300">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-medium text-foreground">
            {row.ustadz_full_name}
          </span>
        </div>
      ),
    },
    {
      key: "mapel_nama_mapel",
      label: "Mata Pelajaran",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm text-foreground">
            {row.mapel_nama_mapel}
          </p>
          <p className="font-mono text-[11px] text-muted-foreground">
            {row.mapel_kode_mapel}
          </p>
        </div>
      ),
    },
    {
      key: "kelas_nama_kelas",
      label: "Kelas",
      render: (row) => <Badge variant="secondary">{row.kelas_nama_kelas}</Badge>,
    },
  ];

  const totalUstadzAktif = useMemo(
    () => new Set(pengampuData.map((row) => row.ustadz_full_name)).size,
    [pengampuData]
  );

  const uniqueKelas = useMemo(
    () =>
      Array.from(new Set(pengampuData.map((row) => row.kelas_nama_kelas))).sort(
        (a, b) => a.localeCompare(b, "id")
      ),
    [pengampuData]
  );

  const uniqueUstadz = useMemo(
    () =>
      Array.from(new Set(pengampuData.map((row) => row.ustadz_full_name))).sort(
        (a, b) => a.localeCompare(b, "id")
      ),
    [pengampuData]
  );

  const filters: Array<DataTableFilter<PengampuRow>> = [
    {
      id: "ustadz",
      label: "Ustadz",
      options: uniqueUstadz.map((nama) => ({ value: nama, label: nama })),
      getValue: (row) => row.ustadz_full_name,
    },
    {
      id: "kelas",
      label: "Kelas",
      options: uniqueKelas.map((nama) => ({ value: nama, label: nama })),
      getValue: (row) => row.kelas_nama_kelas,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Penugasan"
        title="Plotting Ustadz Pengampu"
        description="Tentukan ustadz yang mengampu mata pelajaran pada kelas tertentu."
        icon={<UserCheck className="h-5 w-5" aria-hidden="true" />}
        meta={
          <>
            <Badge variant="success">{pengampuData.length} plotting</Badge>
            <Badge variant="info">{totalUstadzAktif} ustadz mengampu</Badge>
            <Badge variant="outline">{uniqueKelas.length} kelas</Badge>
          </>
        }
        actions={
          <Button variant="gradient" onClick={() => setFormOpen(true)}>
            Tambah Plotting
          </Button>
        }
      />

      <DataTable<PengampuRow>
        columns={columns}
        data={pengampuData}
        loading={loading}
        idExtractor={(row) => row.id}
        onDelete={handleDelete}
        deleteLabel={(row) =>
          `${row.ustadz_full_name} — ${row.mapel_nama_mapel} (${row.kelas_nama_kelas})`
        }
        filters={filters}
        searchPlaceholder="Cari ustadz, mapel, atau kelas..."
        emptyTitle="Belum ada plotting"
        emptyDescription="Pasangkan ustadz dengan mata pelajaran dan kelas agar mereka dapat menginput nilai."
        emptyIcon={
          <Users2 className="mx-auto h-9 w-9 text-muted-foreground" />
        }
      />

      <PengampuDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        ustadzOptions={ustadzOptions}
        mapelOptions={mapelOptions}
        kelasOptions={kelasOptions}
        onSaved={loadPengampu}
      />
    </div>
  );
}

function PengampuDialog({
  open,
  onOpenChange,
  ustadzOptions,
  mapelOptions,
  kelasOptions,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ustadzOptions: UstadzOption[];
  mapelOptions: MapelOption[];
  kelasOptions: KelasOption[];
  onSaved: () => void;
}) {
  const [values, setValues] = useState({
    ustadz_id: "",
    mapel_id: "",
    kelas_id: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError(null);
    setValues({ ustadz_id: "", mapel_id: "", kelas_id: "" });
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = pengampuSchema.safeParse(values);

    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error.issues));
      return;
    }

    setErrors({});
    setSaving(true);

    const result = (await createPengampu(parsed.data)) as ActionResult;

    setSaving(false);

    if (result.error) {
      setErrors(serverFieldErrors(result.details));
      setFormError(result.error);
      notify({
        title: "Gagal menyimpan plotting",
        description: result.error,
        variant: "error",
      });
      return;
    }

    notify({
      title: "Plotting ditambahkan",
      description: "Ustadz berhasil diplot pada mata pelajaran dan kelas.",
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
      title="Tambah Plotting Ustadz"
      description="Pasangkan ustadz dengan mata pelajaran dan kelas yang diampu."
      icon={<UserCheck className="h-5 w-5" aria-hidden="true" />}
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
            form="pengampu-form"
            variant="gradient"
            disabled={saving}
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      }
    >
      <form
        id="pengampu-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        <FormError message={formError} />

        <SelectField
          id="ustadz_id"
          label="Ustadz Pengampu"
          value={values.ustadz_id}
          onChange={(value) => setValues({ ...values, ustadz_id: value })}
          options={ustadzOptions.map((ustadz) => ({
            value: ustadz.id,
            label: ustadz.full_name,
          }))}
          placeholder="Pilih ustadz"
          error={errors.ustadz_id}
          required
        />

        <SelectField
          id="mapel_id"
          label="Mata Pelajaran"
          value={values.mapel_id}
          onChange={(value) => setValues({ ...values, mapel_id: value })}
          options={mapelOptions.map((mapel) => ({
            value: mapel.id,
            label: `${mapel.kode_mapel} — ${mapel.nama_mapel}`,
          }))}
          placeholder="Pilih mata pelajaran"
          error={errors.mapel_id}
          required
        />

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
      </form>
    </Modal>
  );
}
