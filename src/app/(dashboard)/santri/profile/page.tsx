"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, User, Mail, Phone, MapPin } from "lucide-react";

export default function SantriProfile() {
  const [profile, setProfile] = useState<any>(null);
  const [santri, setSantri] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);
    setError(null);

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setError("Anda tidak terautentikasi");
        return;
      }

      // Get profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (profileError || !profileData) {
        setError("Profile tidak ditemukan");
        return;
      }
      setProfile(profileData);

      // Get santri data
      const { data: santriData, error: santriError } = await supabase
        .from("santri")
        .select(`
          *,
          kelas:kelas_id (*),
          wali:wali_profile_id (*)
        `)
        .eq("profile_id", user.id)
        .single();
      if (santriError) {
        console.error("Error fetching santri:", santriError);
      }
      setSantri(santriData);
    } catch (err) {
      setError("Terjadi kesalahan saat memuat data");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-12 w-12 animate-spin text-slate-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-600">
          <h3 className="font-semibold mb-2">Error</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <h1 className="text-3xl font-bold text-slate-900">Profil Saya</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1">
          <Card className="overflow-hidden">
            <div className="h-32 bg-gradient-to-r from-blue-500 to-purple-600"></div>
            <CardContent className="pt-6 pb-6">
              <div className="text-center">
                <div className="h-24 w-24 bg-white rounded-full mx-auto flex items-center justify-center text-4xl text-slate-400 mb-4 border-4 border-white shadow-lg">
                  {profile?.full_name?.charAt(0).toUpperCase() || "S"}
                </div>
                <h2 className="text-xl font-bold text-slate-900">{profile?.full_name || "-"}</h2>
                <p className="text-slate-500 text-sm">{profile?.email || "-"}</p>
              </div>
              
              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-3 text-slate-700">
                  <User className="h-5 w-5 text-slate-400" />
                  <span className="text-sm">{santri?.nis || "-"}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-700">
                  <MapPin className="h-5 w-5 text-slate-400" />
                  <span className="text-sm">
                    {santri?.kelas?.nama_kelas || "Belum terdaftar di kelas"}
                  </span>
                </div>
                {profile?.phone && (
                  <div className="flex items-center gap-3 text-slate-700">
                    <Phone className="h-5 w-5 text-slate-400" />
                    <span className="text-sm">{profile.phone}</span>
                  </div>
                )}
                {santri?.wali?.full_name && (
                  <div className="flex items-center gap-3 text-slate-700">
                    <User className="h-5 w-5 text-slate-400" />
                    <span className="text-sm">
                      Orang Tua: {santri.wali.full_name}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Data Akademik</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500">Kelas</p>
                  <p className="font-medium text-slate-900">{santri?.kelas?.nama_kelas || "-"}</p>
                  <p className="text-sm text-slate-500">{santri?.kelas?.tingkat ? `Tingkat ${santri.kelas.tingkat}` : ""}</p>
                  <p className="text-sm text-slate-500">{santri?.kelas?.tahun_ajaran || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">NIS</p>
                  <p className="font-medium text-slate-900">{santri?.nis || "-"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Informasi Akun</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500">Email</p>
                  <p className="font-medium text-slate-900">{profile?.email || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Role</p>
                  <p className="font-medium text-slate-900">{profile?.role || "-"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
