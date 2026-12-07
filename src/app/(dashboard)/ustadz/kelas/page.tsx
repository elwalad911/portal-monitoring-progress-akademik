import { createServerClient } from "@/lib/supabase/server";

interface KelasDiampu {
  id: string;
  nama_kelas: string;
  tingkat: number;
  tahun_ajaran: string;
  mata_pelajaran: {
    id: string;
    kode_mapel: string;
    nama_mapel: string;
    kategori: string;
    kkm: number;
  }[];
}

export default async function UstadzKelasPage() {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: pengampu } = await supabase
    .from("ustadz_pengampu")
    .select(`
      *,
      kelas (id, nama_kelas, tingkat, tahun_ajaran),
      mata_pelajaran (id, kode_mapel, nama_mapel, kategori, kkm)
    `)
    .eq("ustadz_id", user?.id ?? "");

  // Kelompokkan per kelas
  const kelasMap = new Map<string, KelasDiampu>();

  pengampu?.forEach((p) => {
    const kelasId = p.kelas.id;
    if (!kelasMap.has(kelasId)) {
      kelasMap.set(kelasId, {
        id: p.kelas.id,
        nama_kelas: p.kelas.nama_kelas,
        tingkat: p.kelas.tingkat,
        tahun_ajaran: p.kelas.tahun_ajaran,
        mata_pelajaran: [],
      });
    }
    kelasMap.get(kelasId)?.mata_pelajaran.push(p.mata_pelajaran);
  });

  const kelasList = Array.from(kelasMap.values());

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kelas yang Diampu</h1>
        <p className="text-muted-foreground text-sm">
          Pilih kelas untuk melihat daftar mata pelajaran dan menginput nilai.
        </p>
      </div>

      {kelasList.length > 0 ? (
        <div className="space-y-3">
          {kelasList.map((kelas) => (
            <div
              key={kelas.id}
              className="bg-white border border-slate-200 rounded-xl p-6 hover:bg-slate-50 transition-colors"
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {kelas.nama_kelas}
                  </h2>
                  <p className="text-sm text-slate-500">
                    Tingkat {kelas.tingkat} • {kelas.tahun_ajaran}
                  </p>
                </div>
                <div className="flex gap-2">
                  {kelas.mata_pelajaran.map((mp) => (
                    <a
                      key={mp.id}
                      href={`/ustadz/gradebook?kelas_id=${kelas.id}&mapel_id=${mp.id}`}
                      className="px-4 py-2 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      {mp.nama_mapel} ({mp.kategori})
                    </a>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-muted-foreground">
            Belum ada kelas yang diampu. Hubungi super admin untuk plotting.
          </p>
        </div>
      )}
    </div>
  );
}