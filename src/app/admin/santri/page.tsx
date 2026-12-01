"use client";

import { useState, useEffect } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { createSantri, updateSantri, deleteSantri } from "@/lib/actions/master";
import { santriSchema, type SantriInput } from "@/lib/validations/master";
import { DataTable } from "@/components/shared/data-table";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SantriRow {
  id: string;
  nis: string;
  full_name: string;
  email: string;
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

export default async function SantriPage() {
  const supabase = createServerClient();

  const { data: santriData } = await supabase
    .from("santri")
    .select(`
      *,
      kelas (nama_kelas),
      wali:profiles!santri_wali_profile_id_fkey (full_name)
    `)
    .order("created_at", { ascending: false });

  const { data: kelasOptions } = await supabase
    .from("kelas")
    .select("id, nama_kelas")
    .order("nama_kelas");

  const { data: waliOptions } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "wali_santri")
    .order("full_name");

  const columns = [
    { key: "nis", label: "NIS" },
    { key: "full_name", label: "Nama Lengkap" },
    { key: "email", label: "Email" },
    { key: "kelas_nama_kelas", label: "Kelas" },
    { key: "wali_full_name", label: "Wali" },
    { key: "created_at", label: "Dibuat Pada" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Manajemen Santri</CardTitle>
            </CardHeader>
            <CardContent className="py-0">
              <p className="text-sm text-muted-foreground">
                Kelola data santri, NIS, kelas, dan relasi wali.
              </p>
            </CardContent>
          </Card>
        </div>
        <SantriForm
          kelasOptions={kelasOptions || []}
          waliOptions={waliOptions || []}
        />
      </div>

      {santriData ? (
        <DataTable<SantriRow>
          columns={columns}
          data={santriData}
          idExtractor={(row) => row.id}
          onDelete={deleteSantri}
        />
      ) : (
        <LoadingSkeleton height="400px" />
      )}
    </div>
  );
}

function SantriForm({
  kelasOptions,
  waliOptions,
}: {
  kelasOptions: KelasOption[];
  waliOptions: WaliOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<SantriInput>({
    nis: "",
    full_name: "",
    email: "",
    kelas_id: "",
    wali_profile_id: null,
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

    const payload = { ...formData };
    if (!payload.wali_profile_id) delete payload.wali_profile_id;

    const result = editingId
      ? await updateSantri(editingId, payload)
      : await createSantri(payload);

    setIsLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setIsOpen(false);
    setEditingId(null);
    setFormData({ nis: "", full_name: "", email: "", kelas_id: "", wali_profile_id: null });
  }

  return (
    <div>
      <Button
        onClick={() => {
          setEditingId(null);
          setFormData({ nis: "", full_name: "", email: "", kelas_id: "", wali_profile_id: null });
          setIsOpen(true);
        }}
      >
        + Tambah Santri
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <Card className="w-full max-w-md bg-white shadow-xl">
            <CardHeader>
              <CardTitle>
                {editingId ? "Edit Santri" : "Tambah Santri"}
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
                  <Label htmlFor="nis">NIS / Stambuk</Label>
                  <Input
                    id="nis"
                    value={formData.nis}
                    onChange={(e) =>
                      setFormData({ ...formData, nis: e.target.value })
                    }
                    placeholder="Contoh: 2026001"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="full_name">Nama Lengkap</Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) =>
                      setFormData({ ...formData, full_name: e.target.value })
                    }
                    placeholder="Contoh: Muhammad Zaki"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="Contoh: santri.zaki@pesantren.id"
                    required
                  />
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
                <div className="space-y-2">
                  <Label htmlFor="wali_profile_id">Wali Santri (Opsional)</Label>
                  <select
                    id="wali_profile_id"
                    value={formData.wali_profile_id || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        wali_profile_id: e.target.value || null,
                      })
                    }
                    className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Tidak ada wali</option>
                    {waliOptions.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.full_name}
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