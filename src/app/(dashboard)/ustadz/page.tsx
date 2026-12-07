import { createServerClient } from "@/lib/supabase/server";

export default async function UstadzDashboardPage() {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, email")
    .eq("id", user?.id ?? "")
    .single();

  // Ambil pengampu ustadz yang login
  const { data: pengampu } = await supabase
    .from("ustadz_pengampu")
    .select(`
      *,
      mata_pelajaran (id, kode_mapel, nama_mapel, kategori, kkm),
      kelas (id, nama_kelas, tingkat)
    `)
    .eq("ustadz_id", user?.id ?? "");

  const kelasIds = [...new Set((pengampu ?? []).map((p) => p.kelas_id))];
  const mapelIds = [...new Set((pengampu ?? []).map((p) => p.mapel_id))];

  const { count: totalSantri } = kelasIds.length
    ? await supabase
        .from("santri")
        .select("*", { count: "exact", head: true })
        .in("kelas_id", kelasIds)
    : { count: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dasbor Ustadz</h1>
        <p className="text-muted-foreground text-sm">
          Selamat datang, {profile?.full_name || "Ustadz"}. Kelola nilai akademik santri di kelas yang diampu.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Kelas Diampu
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {kelasIds.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Mata Pelajaran
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {mapelIds.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Santri Tercatat
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {totalSantri ?? 0}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Mata Pelajaran yang Diampu
        </h2>
        {pengampu && pengampu.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {pengampu.map((p) => (
              <div key={p.id} className="border border-slate-200 rounded-lg p-4 hover:border-blue-500 transition-colors">
                <h3 className="font-semibold text-slate-900">{p.mata_pelajaran.nama_mapel}</h3>
                <p className="text-xs text-slate-500 mb-2">
                  {p.mata_pelajaran.kode_mapel} • {p.mata_pelajaran.kategori}
                </p>
                <p className="text-xs font-medium text-slate-700 mb-2">
                  Kelas: {p.kelas.nama_kelas}
                </p>
                <div className="flex gap-2">
                  <a
                    href={`/ustadz/gradebook?kelas_id=${p.kelas_id}&mapel_id=${p.mata_pelajaran.id}`}
                    className="flex-1 px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors text-center"
                  >
                    Input Nilai
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              Belum ada mata pelajaran yang diampu. Hubungi super admin untuk plotting.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}