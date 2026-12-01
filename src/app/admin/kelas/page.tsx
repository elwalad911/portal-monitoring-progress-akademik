"use client";

import { useState, useEffect } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { createKelas, updateKelas, deleteKelas } from "@/lib/actions/master";
import { kelasSchema, type KelasInput } from "@/lib/validations/master";
import { DataTable } from "@/components/shared/data-table";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface KelasRow {
  id: string;
  nama_kelas: string;
  tingkat: number;
  tahun_ajaran: string;
  created_at: string;
}

export default async function KelasPage() {
  const supabase = createServerClient();
  const { data: kelasData } = await supabase
    .from("kelas")
    .select("*")
    .order("created_at", { ascending: false });

  const columns = [
    { key: "nama_kelas", label: "Nama Kelas" },
    { key: "tingkat", label: "Tingkat" },
    { key: "tahun_ajaran", label: "Tahun Ajaran" },
    { key: "created_at", label: "Dibuat Pada" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Manajemen Kelas</CardTitle>
            </CardHeader>
            <CardContent className="py-0">
              <p className="text-sm text-muted-foreground">
                Kelola data rombongan belajar santri.
              </p>
            </CardContent>
          </Card>
        </div>
        <KelasForm />
      </div>

      {kelasData ? (
        <DataTable<KelasRow>
          columns={columns}
          data={kelasData}
          idExtractor={(row) => row.id}
          onDelete={deleteKelas}
        />
      ) : (
        <LoadingSkeleton height="400px" />
      )}
    </div>
  );
}

function KelasForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<KelasInput>({
    nama_kelas: "",
    tingkat: 1,
    tahun_ajaran: "",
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

    const result = editingId
      ? await updateKelas(editingId, formData)
      : await createKelas(formData);

    setIsLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setIsOpen(false);
    setEditingId(null);
    setFormData({ nama_kelas: "", tingkat: 1, tahun_ajaran: "" });
  }

  return (
    <div>
      <Button
        onClick={() => {
          setEditingId(null);
          setFormData({ nama_kelas: "", tingkat: 1, tahun_ajaran: "" });
          setIsOpen(true);
        }}
      >
        + Tambah Kelas
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <Card className="w-full max-w-md bg-white shadow-xl">
            <CardHeader>
              <CardTitle>
                {editingId ? "Edit Kelas" : "Tambah Kelas"}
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
                  <Label htmlFor="nama_kelas">Nama Kelas</Label>
                  <Input
                    id="nama_kelas"
                    value={formData.nama_kelas}
                    onChange={(e) =>
                      setFormData({ ...formData, nama_kelas: e.target.value })
                    }
                    placeholder="Contoh: 1-B"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tingkat">Tingkat</Label>
                  <Input
                    id="tingkat"
                    type="number"
                    value={formData.tingkat}
                    onChange={(e) =>
                      setFormData({ ...formData, tingkat: Number(e.target.value) })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tahun_ajaran">Tahun Ajaran</Label>
                  <Input
                    id="tahun_ajaran"
                    value={formData.tahun_ajaran}
                    onChange={(e) =>
                      setFormData({ ...formData, tahun_ajaran: e.target.value })
                    }
                    placeholder="Contoh: 2025/2026"
                    required
                  />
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