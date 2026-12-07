"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { createMapel, updateMapel, deleteMapel } from "@/lib/actions/master";
import { type MapelInput } from "@/lib/validations/master";
import { DataTable } from "@/components/shared/data-table";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MapelRow {
  id: string;
  kode_mapel: string;
  nama_mapel: string;
  kategori: string;
  kkm: number;
  created_at: string | null;
}

export default function MapelPage() {
  const [mapelData, setMapelData] = useState<MapelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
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
    const result = await deleteMapel(id);
    if (result?.error) {
      setPageError(result.error);
      return;
    }
    setPageError(null);
    await loadMapel();
  }

  const columns = [
    { key: "kode_mapel", label: "Kode Mapel" },
    { key: "nama_mapel", label: "Nama Mata Pelajaran" },
    { key: "kategori", label: "Kategori" },
    { key: "kkm", label: "KKM" },
    { key: "created_at", label: "Dibuat Pada" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Manajemen Mata Pelajaran</CardTitle>
            </CardHeader>
            <CardContent className="py-0">
              <p className="text-sm text-muted-foreground">
                Kelola data mata pelajaran Umum dan Diniyah beserta KKM.
              </p>
            </CardContent>
          </Card>
        </div>
        <MapelForm
          onSaved={loadMapel}
          editRow={editingRow}
          onCloseEdit={() => setEditingRow(null)}
        />
      </div>

      {pageError && (
        <div className="p-2 rounded bg-red-50 text-red-700 text-sm">
          {pageError}
        </div>
      )}

      {!loading ? (
        <DataTable<MapelRow>
          columns={columns}
          data={mapelData}
          idExtractor={(row) => row.id}
          onEdit={setEditingRow}
          onDelete={handleDelete}
        />
      ) : (
        <LoadingSkeleton height="400px" />
      )}
    </div>
  );
}

function MapelForm({
  onSaved,
  editRow,
  onCloseEdit,
}: {
  onSaved?: () => void;
  editRow?: MapelRow | null;
  onCloseEdit?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<MapelInput>({
    kode_mapel: "",
    nama_mapel: "",
    kategori: "UMUM",
    kkm: 70,
  });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!editRow) return;
    setEditingId(editRow.id);
    setFormData({
      kode_mapel: editRow.kode_mapel,
      nama_mapel: editRow.nama_mapel,
      kategori: editRow.kategori as "UMUM" | "DINIYAH",
      kkm: editRow.kkm,
    });
    setError(null);
    setIsOpen(true);
  }, [editRow]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  function closeForm() {
    setIsOpen(false);
    setEditingId(null);
    onCloseEdit?.();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const result = editingId
      ? await updateMapel(editingId, formData)
      : await createMapel(formData);

    setIsLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setFormData({ kode_mapel: "", nama_mapel: "", kategori: "UMUM", kkm: 70 });
    closeForm();
    onSaved?.();
  }

  return (
    <div>
      <Button
        onClick={() => {
          setEditingId(null);
          setFormData({ kode_mapel: "", nama_mapel: "", kategori: "UMUM", kkm: 70 });
          onCloseEdit?.();
          setIsOpen(true);
        }}
      >
        + Tambah Mata Pelajaran
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <Card className="w-full max-w-md bg-white shadow-xl">
            <CardHeader>
              <CardTitle>
                {editingId ? "Edit Mata Pelajaran" : "Tambah Mata Pelajaran"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="mb-4 p-2 rounded bg-red-50 text-red-700 text-sm">
                  {error}
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="kode_mapel">Kode Mapel</Label>
                  <Input
                    id="kode_mapel"
                    value={formData.kode_mapel}
                    onChange={(e) =>
                      setFormData({ ...formData, kode_mapel: e.target.value })
                    }
                    placeholder="Contoh: DIN-NHW01"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nama_mapel">Nama Mata Pelajaran</Label>
                  <Input
                    id="nama_mapel"
                    value={formData.nama_mapel}
                    onChange={(e) =>
                      setFormData({ ...formData, nama_mapel: e.target.value })
                    }
                    placeholder="Contoh: Nahwu (Al-Ajurrumiyah)"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kategori">Kategori</Label>
                  <select
                    id="kategori"
                    value={formData.kategori}
                    onChange={(e) =>
                      setFormData({ ...formData, kategori: e.target.value as "UMUM" | "DINIYAH" })
                    }
                    className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="UMUM">UMUM</option>
                    <option value="DINIYAH">DINIYAH</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kkm">KKM (Kriteria Ketuntasan Minimal)</Label>
                  <Input
                    id="kkm"
                    type="number"
                    value={formData.kkm}
                    onChange={(e) => setFormData({ ...formData, kkm: Number(e.target.value) })}
                    placeholder="Contoh: 75"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeForm}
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