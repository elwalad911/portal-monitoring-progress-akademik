"use client";

import { useState, useEffect, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { FormError } from "@/components/shared/form-controls";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </dt>
        <dd className="mt-0.5 break-words text-sm font-medium text-foreground">
          {value}
        </dd>
      </div>
    </div>
  );
}

export default function SantriProfile() {
  const [profile, setProfile] = useState<any>(null);
  const [santri, setSantri] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadProfile() {
    setLoading(true);
    setError(null);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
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
        .select(
          `
          *,
          kelas:kelas_id (*),
          wali:wali_profile_id (*)
        `
        )
        .eq("profile_id", user.id)
        .single();
      if (santriError) {
        // Profil tetap ditampilkan walau data santri belum terhubung.
      }
      setSantri(santriData);
    } catch {
      setError("Terjadi kesalahan saat memuat data");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-56 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl" />
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader
          eyebrow="Ruang Santri"
          title="Profil Saya"
          description="Informasi akun dan data akademik Anda."
          icon={<User className="h-5 w-5" />}
        />
        <FormError message={error} />
      </div>
    );
  }

  const initial = profile?.full_name?.charAt(0).toUpperCase() || "S";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ruang Santri"
        title="Profil Saya"
        description="Informasi akun dan data akademik Anda."
        icon={<User className="h-5 w-5" />}
        meta={<Badge variant="success">Santri aktif</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Kartu identitas */}
        <Card className="overflow-hidden border-border/70 bg-card/70 backdrop-blur">
          <div className="h-24 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500" />
          <div className="px-5 pb-5">
            <div className="-mt-10 flex flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-card bg-card text-2xl font-bold text-emerald-700 shadow-lg dark:text-emerald-300">
                {initial}
              </div>
              <h2 className="mt-3 text-lg font-semibold text-foreground">
                {profile?.full_name || "-"}
              </h2>
              <p className="break-all text-sm text-muted-foreground">
                {profile?.email || "-"}
              </p>
            </div>

            <dl className="mt-5 space-y-3">
              <InfoRow
                icon={<GraduationCap className="h-4 w-4" aria-hidden="true" />}
                label="NIS"
                value={santri?.nis || "-"}
              />
              <InfoRow
                icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                label="Kelas"
                value={santri?.kelas?.nama_kelas || "Belum terdaftar di kelas"}
              />
              {profile?.phone && (
                <InfoRow
                  icon={<Phone className="h-4 w-4" aria-hidden="true" />}
                  label="Telepon"
                  value={profile.phone}
                />
              )}
              {santri?.wali?.full_name && (
                <InfoRow
                  icon={<Users className="h-4 w-4" aria-hidden="true" />}
                  label="Orang Tua / Wali"
                  value={santri.wali.full_name}
                />
              )}
            </dl>
          </div>
        </Card>

        {/* Detail */}
        <div className="space-y-4 lg:col-span-2">
          <Card className="border-border/70 bg-card/70 p-5 backdrop-blur sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold text-foreground">
                Data Akademik
              </h2>
            </div>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Kelas
                </dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {santri?.kelas?.nama_kelas || "-"}
                </dd>
                <dd className="text-xs text-muted-foreground">
                  {santri?.kelas?.tingkat
                    ? `Tingkat ${santri.kelas.tingkat}`
                    : ""}
                  {santri?.kelas?.tahun_ajaran
                    ? ` • ${santri.kelas.tahun_ajaran}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  NIS
                </dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {santri?.nis || "-"}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="border-border/70 bg-card/70 p-5 backdrop-blur sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold text-foreground">
                Informasi Akun
              </h2>
            </div>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Email
                </dt>
                <dd className="mt-1 break-all text-sm font-medium text-foreground">
                  {profile?.email || "-"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Peran
                </dt>
                <dd className="mt-1">
                  <Badge variant="secondary">{profile?.role || "-"}</Badge>
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
