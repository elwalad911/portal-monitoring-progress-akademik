"use client";

import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "next-themes";
import { PageTransition } from "@/components/ui/page-transition";
import { ProgressBar } from "@/components/app-shell/progress-bar";
import { Sidebar } from "@/components/app-shell/sidebar";
import { Topbar } from "@/components/app-shell/topbar";
import { MobileDrawer } from "@/components/app-shell/mobile-drawer";
import { BottomNav } from "@/components/app-shell/bottom-nav";
import { notify } from "@/components/ui/toaster";

// Dimuat saat dibutuhkan agar bundle awal tetap ringan.
const CommandPalette = dynamic(
  () =>
    import("@/components/app-shell/command-palette").then(
      (mod) => mod.CommandPalette
    ),
  { ssr: false }
);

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
  const { setTheme } = useTheme();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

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

  // Pintasan Ctrl/Cmd+K untuk membuka pencarian cepat.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const activeSemester =
    process.env.NEXT_PUBLIC_ACTIVE_SEMESTER || "Ganjil 2025/2026";

  const handleThemeChange = (next: string) => {
    setTheme(next);
    notify({
      title: "Tema diubah",
      description: next === "dark" ? "Mode gelap diaktifkan." : "Mode terang diaktifkan.",
      variant: "info",
    });
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground transition-colors duration-300">
      <ProgressBar />
      <PageTransition className="min-h-screen w-full min-w-0">
        {/* Mobile drawer */}
        <MobileDrawer
          open={mobileDrawerOpen}
          setOpen={setMobileDrawerOpen}
          profile={profile}
          onLogout={handleLogout}
        />

        {/* Desktop sidebar */}
        <Sidebar
          profile={profile}
          onLogout={handleLogout}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
        />

        {/* Main content */}
        <div
          className={cn(
            "flex min-h-screen min-w-0 flex-1 flex-col transition-[margin] duration-300",
            sidebarCollapsed ? "lg:ml-20" : "lg:ml-72"
          )}
        >
          <Topbar
            activeSemester={activeSemester}
            profile={profile}
            onNotificationOpen={() => {
              notify({
                title: "Notifikasi",
                description: "Belum ada notifikasi baru.",
                variant: "info",
              });
            }}
            onProfileMenuOpen={() => setMobileDrawerOpen(true)}
            onMenuOpen={() => setMobileDrawerOpen(true)}
            onCommandOpen={() => setCommandOpen(true)}
          />

          <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 pb-28 lg:p-6 lg:pb-8">
            {children}
          </main>
        </div>

        {/* Bottom nav (mobile only) */}
        <BottomNav profile={profile} />

        {/* Command palette */}
        <CommandPalette
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
          profile={profile}
          onLogout={handleLogout}
          onThemeChange={handleThemeChange}
        />
      </PageTransition>
    </div>
  );
}
