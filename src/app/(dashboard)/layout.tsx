"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const SIDEBAR_ITEMS: Record<string, Array<{ label: string; href: string; icon: string }>> = {
  super_admin: [
    { label: "Dasbor", href: "/admin", icon: "LayoutDashboard" },
    { label: "Kelas", href: "/admin/kelas", icon: "Building2" },
    { label: "Mata Pelajaran", href: "/admin/mapel", icon: "BookOpen" },
    { label: "Santri", href: "/admin/santri", icon: "Users" },
    { label: "Plotting Ustadz", href: "/admin/pengampu", icon: "UserCheck" },
    { label: "Analitik & Early Warning", href: "/admin/analytics", icon: "BarChart3" },
  ],
  ustadz: [
    { label: "Dasbor", href: "/ustadz", icon: "LayoutDashboard" },
    { label: "Kelas Diampu", href: "/ustadz/kelas", icon: "Building2" },
    { label: "Input Nilai", href: "/ustadz/gradebook", icon: "BookOpen" },
  ],
  santri: [
    { label: "Dasbor", href: "/santri", icon: "LayoutDashboard" },
    { label: "Nilai Saya", href: "/santri/nilai", icon: "BookOpen" },
    { label: "Grafik Perkembangan", href: "/santri/grafik", icon: "BarChart3" },
  ],
  wali_santri: [
    { label: "Dasbor", href: "/wali", icon: "LayoutDashboard" },
    { label: "Nilai Anak", href: "/wali/nilai", icon: "User" },
    { label: "Export Rapor PDF", href: "/wali/rapor", icon: "FileText" },
  ],
};

interface Profile {
  full_name: string;
  role: string;
  email: string;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("full_name, role, email")
        .eq("id", user.id)
        .single();

      if (active) {
        setProfile((data as Profile) || null);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const role = profile?.role || "santri";
  const navItems = SIDEBAR_ITEMS[role] || SIDEBAR_ITEMS.santri;

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 z-20">
        <div className="h-full flex flex-col">
          <div className="p-6 bg-blue-700 text-white">
            <h1 className="text-xl font-bold">PORTAL AKADEMIK</h1>
            <p className="text-sm text-blue-100 mt-1">
              Sistem Monitoring Santri
            </p>
          </div>

          <nav className="flex-1 p-4 overflow-y-auto">
            <ul className="space-y-1">
              {navItems.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="flex items-center px-3 py-2 text-sm text-slate-600 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  >
                    <span className="mr-3">{item.icon}</span>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="p-4 border-t border-slate-200">
            <div className="p-3 bg-slate-50 rounded-lg">
              <p className="text-sm font-medium text-slate-900">
                {profile?.full_name || "Memuat..."}
              </p>
              <p className="text-xs text-slate-500">{role}</p>
              <p className="text-xs text-slate-400 mt-1">
                {profile?.email || "-"}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full mt-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 ml-64">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <button className="md:hidden text-slate-600">
              ☰
            </button>
            <h1 className="text-base font-semibold text-slate-900">
              Portal Akademik
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden md:block text-xs text-slate-500">
              {process.env.NEXT_PUBLIC_ACTIVE_SEMESTER || "2025/2026-Ganjil"}
            </span>
          </div>
        </header>

        <main className="p-6 flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
