import { createServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { LandingPage } from "@/components/landing/landing";

export const metadata = {
  title: "Portal Monitoring Akademik Santri",
  description:
    "Sistem monitoring progres akademik santri berbasis RBAC & RLS. Pantau nilai, rapor, dan early warning dari mana saja.",
  openGraph: {
    title: "Portal Monitoring Akademik Santri",
    description:
      "Pantau perkembangan akademik santri, kapan saja, di mana saja.",
    type: "website",
  },
};

export default async function HomePage() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const roleHome: Record<string, string> = {
      super_admin: "/admin",
      ustadz: "/ustadz",
      santri: "/santri",
      wali_santri: "/wali",
    };

    redirect(roleHome[profile?.role || "santri"] || "/wali");
  }

  return <LandingPage />;
}
