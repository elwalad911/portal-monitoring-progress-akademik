"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { createPengampu, deletePengampu } from "@/lib/actions/master";
import { type PengampuInput } from "@/lib/validations/master";
import { DataTable } from "@/components/shared/data-table";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
  const [pageError, setPageError] = useState<string | null>(null);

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
    const result = await deletePengampu(id);
    if (result?.error) {
      setPageError(result.error);
      return;
    }
    setPageError(null);
    await loadPengampu();
  }

  const columns = [
    { key: "ustadz_full_name", label: "Ustadz" },
    { key: "mapel_kode_mapel", label: "Kode Mapel" },
    { key: "mapel_nama_mapel", label: "Mata Pelajaran" },
    { key: "kelas_nama_kelas", label: "Kelas" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Plotting Ustadz Pengampu</CardTitle>
            </CardHeader>
            <CardContent className="py-0">
              <p className="text-sm text-muted-foreground">
                Tentukan ustadz yang mengampu mata pelajaran di kelas tertentu.
              </p>
            </CardContent>
          </Card>
        </div>
        <PengampuForm
          ustadzOptions={ustadzOptions || []}
          mapelOptions={mapelOptions || []}
          kelasOptions={kelasOptions || []}
          onSaved={loadPengampu}
        />
      </div>

      {pageError && (
        <div className="p-2 rounded bg-red-50 text-red-700 text-sm">
          {pageError}
        </div>
      )}

      {!loading ? (
        <DataTable<PengampuRow>
          columns={columns}
          data={pengampuData}
          idExtractor={(row) => row.id}
          onDelete={handleDelete}
        />
      ) : (
        <LoadingSkeleton height="400px" />
      )}
    </div>
  );
}

function PengampuForm({
  ustadzOptions,
  mapelOptions,
  kelasOptions,
  onSaved,
}: {
  ustadzOptions: UstadzOption[];
  mapelOptions: MapelOption[];
  kelasOptions: KelasOption[];
  onSaved?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState<PengampuInput>({
    ustadz_id: "",
    mapel_id: "",
    kelas_id: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const result = await createPengampu(formData);

    setIsLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setIsOpen(false);
    setFormData({ ustadz_id: "", mapel_id: "", kelas_id: "" });
    onSaved?.();
  }

  return (
    <div>
      <Button
        onClick={() => {
          setFormData({ ustadz_id: "", mapel_id: "", kelas_id: "" });
          setIsOpen(true);
        }}
      >
        + Tambah Plotting
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <Card className="w-full max-w-md bg-white shadow-xl">
            <CardHeader>
              <CardTitle>Tambah Plotting Ustadz</CardTitle>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="mb-4 p-2 rounded bg-red-50 text-red-700 text-sm">
                  {error}
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ustadz_id">Ustadz Pengampu</Label>
                  <select
                    id="ustadz_id"
                    value={formData.ustadz_id}
                    onChange={(e) =>
                      setFormData({ ...formData, ustadz_id: e.target.value })
                    }
                    className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Pilih ustadz</option>
                    {ustadzOptions.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mapel_id">Mata Pelajaran</Label>
                  <select
                    id="mapel_id"
                    value={formData.mapel_id}
                    onChange={(e) =>
                      setFormData({ ...formData, mapel_id: e.target.value })
                    }
                    className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Pilih mata pelajaran</option>
                    {mapelOptions.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.kode_mapel} — {m.nama_mapel}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kelas_id">Kelas</Label>
                  <select
                    id="kelas_id"
                    value={formData.kelas_id}
                    onChange={(e) =>
                      setFormData({ ...formData, kelas_id: e.target.value })
                    }
                    className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Pilih kelas</option>
                    {kelasOptions.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.nama_kelas}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsOpen(false)}
                    disabled={isLoading}
                  >
                    Batal
                  </Button>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? "Menyimpan..." : "Simpan"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}