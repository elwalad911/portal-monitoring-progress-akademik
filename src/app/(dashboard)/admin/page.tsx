import { createServerClient } from "@/lib/supabase/server";

export default async function AdminDashboardPage() {
  const supabase = await createServerClient();

  const [
    { count: totalKelas },
    { count: totalMapel },
    { count: totalSantri },
    { count: totalUstadz },
    { count: totalPengampu },
  ] = await Promise.all([
    supabase.from("kelas").select("*", { count: "exact", head: true }),
    supabase.from("mata_pelajaran").select("*", { count: "exact", head: true }),
    supabase.from("santri").select("*", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "ustadz"),
    supabase.from("ustadz_pengampu").select("*", { count: "exact", head: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dasbor Super Admin</h1>
        <p className="text-muted-foreground text-sm">
          Selamat datang di dasbor pengelolaan akademik pesantren.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Kelas
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {totalKelas ?? 0}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Mata Pelajaran
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {totalMapel ?? 0}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Santri
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {totalSantri ?? 0}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Ustadz
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {totalUstadz ?? 0}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Plotting Pengampu
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {totalPengampu ?? 0}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Aksi Cepat
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <a href="/admin/kelas" className="px-4 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors">
            Kelola Kelas
          </a>
          <a href="/admin/mapel" className="px-4 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors">
            Kelola Mapel
          </a>
          <a href="/admin/santri" className="px-4 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors">
            Kelola Santri
          </a>
          <a href="/admin/pengampu" className="px-4 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors">
            Plotting Ustadz
          </a>
          <a href="/admin/analytics" className="px-4 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 transition-colors">
            Analitik & Early Warning
          </a>
        </div>
      </div>
    </div>
  );
}