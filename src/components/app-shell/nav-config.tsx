import {
  LayoutDashboard,
  Building2,
  BookOpen,
  UserCheck,
  BarChart3,
  Users,
  FileText,
  User,
  type LucideProps,
} from "lucide-react";
import type { ReactElement } from "react";

export type Role = "super_admin" | "ustadz" | "santri" | "wali_santri";

export interface NavItem {
  label: string;
  href: string;
  icon: ReactElement<LucideProps>;
}

export const NAV_CONFIG: Record<Role, NavItem[]> = {
  super_admin: [
    { label: "Dasbor", href: "/admin", icon: <LayoutDashboard /> },
    { label: "Kelas", href: "/admin/kelas", icon: <Building2 /> },
    { label: "Mata Pelajaran", href: "/admin/mapel", icon: <BookOpen /> },
    { label: "Santri", href: "/admin/santri", icon: <Users /> },
    { label: "Plotting Ustadz", href: "/admin/pengampu", icon: <UserCheck /> },
    {
      label: "Analitik & Early Warning",
      href: "/admin/analytics",
      icon: <BarChart3 />,
    },
  ],
  ustadz: [
    { label: "Dasbor", href: "/ustadz", icon: <LayoutDashboard /> },
    { label: "Kelas Diampu", href: "/ustadz/kelas", icon: <Building2 /> },
    { label: "Input Nilai", href: "/ustadz/gradebook", icon: <BookOpen /> },
  ],
  santri: [
    { label: "Dasbor & Nilai", href: "/santri", icon: <LayoutDashboard /> },
    {
      label: "Grafik Perkembangan",
      href: "/santri/grafik",
      icon: <BarChart3 />,
    },
    { label: "Profil Saya", href: "/santri/profile", icon: <User /> },
  ],
  wali_santri: [
    { label: "Dasbor & Nilai Anak", href: "/wali", icon: <LayoutDashboard /> },
    { label: "Export Rapor PDF", href: "/wali/rapor", icon: <FileText /> },
  ],
};

export const BREADCRUMB_LABELS: Record<string, string> = {
  "/admin": "Dasbor",
  "/admin/kelas": "Kelas",
  "/admin/mapel": "Mata Pelajaran",
  "/admin/santri": "Santri",
  "/admin/pengampu": "Plotting Ustadz",
  "/admin/analytics": "Analitik & Early Warning",
  "/ustadz": "Dasbor",
  "/ustadz/kelas": "Kelas Diampu",
  "/ustadz/gradebook": "Input Nilai",
  "/santri": "Dasbor & Nilai",
  "/santri/grafik": "Grafik Perkembangan",
  "/santri/profile": "Profil Saya",
  "/wali": "Dasbor & Nilai Anak",
  "/wali/rapor": "Export Rapor PDF",
  "/login": "Masuk",
};

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  ustadz: "Ustadz",
  santri: "Santri",
  wali_santri: "Wali Santri",
};

export const MAIN_NAV_BY_ROLE: Record<Role, string[]> = {
  super_admin: ["/admin", "/admin/kelas", "/admin/mapel", "/admin/santri", "/admin/analytics"],
  ustadz: ["/ustadz", "/ustadz/kelas", "/ustadz/gradebook"],
  santri: ["/santri", "/santri/grafik", "/santri/profile"],
  wali_santri: ["/wali", "/wali/rapor"],
};
