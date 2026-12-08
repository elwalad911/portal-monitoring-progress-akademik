"use client";

import * as React from "react";
import { notFound } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun, Sparkles, Wand2 } from "lucide-react";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Badge,
  Input,
  Select,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Skeleton,
  EmptyState,
  AnimatedCounter,
  Avatar,
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  ThemeToggle,
  PageTransition,
  Reveal,
  Spotlight,
  Toaster,
  notify,
} from "@/components/ui";

export function ToggleThemeButton() {
  const { theme, setTheme } = useTheme();
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={theme === "dark" ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>Ganti tema</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default function DesignPage() {
  if (typeof process !== "undefined" && process.env.NODE_ENV === "production") {
    notFound();
  }

  const [tabsValue, setTabsValue] = React.useState("overview");

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <Toaster />

      <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-xl font-bold gradient-text">Design System</h1>
          </div>
          <div className="flex items-center gap-2">
            <ToggleThemeButton />
            <Button variant="gradient" size="sm" onClick={() => notify({ title: "Berhasil", description: "Notifikasi tes terkirim.", variant: "success" })}>
              Coba Toast
            </Button>
          </div>
        </div>
      </header>

      <div className="px-6 py-12">
        <section className="mb-16">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Primitif UI</h2>
              <p className="text-muted-foreground mt-2">
                Komponen dasar yang siap pakai di seluruh portal, dengan dukungan
                dark mode otomatis.
              </p>
            </div>
          </div>

          {/* Button */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Button</h3>
            <div className="flex flex-wrap gap-3">
              <Button>Default</Button>
              <Button variant="gradient">Gradient</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="glass">Glass</Button>
              <Button loading>Loading</Button>
              <Button size="icon" aria-label="Tambah">
                <span className="sr-only">Tambah</span>
                <span className="h-4 w-4">+</span>
              </Button>
            </div>
          </div>

          {/* Card */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Card</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="p-6">
                <CardHeader>
                  <CardTitle>Kartu Standar</CardTitle>
                  <CardDescription>Bordur halus, bayangan lembut.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">Isi konten kartu standar di sini.</p>
                </CardContent>
              </Card>
              <Card className="p-6 glass">
                <CardHeader>
                  <CardTitle>Kartu Glass</CardTitle>
                  <CardDescription>Backdrop blur, transparan lembut.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">Efek kaca untuk area sorotan.</p>
                </CardContent>
              </Card>
              <Card className="p-6 gradient-border">
                <CardHeader>
                  <CardTitle>Gradient Border</CardTitle>
                  <CardDescription>Bordur gradien brand.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">Aksen warna emergald-teal.</p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Badge */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Badge</h3>
            <div className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="success">Tuntas</Badge>
              <Badge variant="warning">Perlu Perhatian</Badge>
              <Badge variant="danger">Tidak Tuntas</Badge>
              <Badge variant="info">Info</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="ghost">Ghost</Badge>
            </div>
          </div>

          {/* Input & Select */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Input</label>
              <Input placeholder="Masukkan teks di sini" aria-label="Input teks" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Select</label>
              <Select aria-label="Pilih opsi">
                <option value="">Pilih salah satu</option>
                <option value="super_admin">Super Admin</option>
                <option value="ustadz">Ustadz</option>
                <option value="wali_santri">Wali Santri</option>
              </Select>
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Tabs</h3>
            <Tabs value={tabsValue} onValueChange={setTabsValue} className="w-fit">
              <TabsList>
                <TabsTrigger value="overview">Ringkasan</TabsTrigger>
                <TabsTrigger value="detail">Detail</TabsTrigger>
                <TabsTrigger value="setting">Pengaturan</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="mt-4 p-4 bg-muted/50 rounded-xl text-sm">
              {tabsValue === "overview" && "Konten ringkasan ditampilkan di sini."}
              {tabsValue === "detail" && "Konten detail ditampilkan di sini."}
              {tabsValue === "setting" && "Konten pengaturan ditampilkan di sini."}
            </div>
          </div>

          {/* Skeleton */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Skeleton</h3>
            <div className="space-y-3">
              <Skeleton width="40%" height="16px" />
              <Skeleton width="80%" height="20px" />
              <Skeleton width="100%" height="100px" className="rounded-2xl" />
            </div>
          </div>

          {/* EmptyState */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Empty State</h3>
            <EmptyState
              title="Tidak ada data"
              description="Belum ada informasi yang tersedia saat ini."
              action={<Button variant="outline" size="sm">Muat Ulang</Button>}
            />
          </div>

          {/* AnimatedCounter */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Animated Counter</h3>
            <div className="flex gap-8 text-center">
              <div>
                <div className="text-3xl font-bold"><AnimatedCounter value={1248} prefix="Rp " suffix=" jt" /></div>
                <div className="text-xs text-muted-foreground">Total Dana</div>
              </div>
              <div>
                <div className="text-3xl font-bold"><AnimatedCounter value={89} suffix="+" /></div>
                <div className="text-xs text-muted-foreground">Santri Aktif</div>
              </div>
              <div>
                <div className="text-3xl font-bold"><AnimatedCounter value={94} suffix="%" /></div>
                <div className="text-xs text-muted-foreground">Tingkat Ketuntasan</div>
              </div>
            </div>
          </div>

          {/* Avatar */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Avatar</h3>
            <div className="flex items-center gap-4">
              <Avatar fallback="AH" className="h-10 w-10" aria-label="Avatar Ahmad Hidayat" />
              <Avatar fallback="SR" className="h-12 w-12" aria-label="Avatar Siti Rahma" />
              <Avatar fallback="MK" className="h-16 w-16" aria-label="Avatar M. Kamil" />
            </div>
          </div>

          {/* Tooltip */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Tooltip</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <span className="sr-only">Tombol dengan tooltip</span>
                    <Wand2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Pengaturan canggih</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {/* ThemeToggle */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Theme Toggle</h3>
            <ThemeToggle iconSize="h-5 w-5" className="hidden md:block" />
            <p className="text-xs text-muted-foreground mt-2">Pakai next-themes, attribute class, system default.</p>
          </div>

          {/* Reveal */}
          <div className="mb-10 min-h-[400px] flex items-center justify-center">
            <Reveal className="p-8 bg-card border border-border rounded-2xl">
              <div>
                <h3 className="text-lg font-semibold">Reveal on Scroll</h3>
                <p className="text-muted-foreground">Elemen ini muncul dengan animasi saat masuk viewport.</p>
              </div>
            </Reveal>
          </div>

          {/* Spotlight */}
          <div className="mb-10">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Spotlight / Hover Glow</h3>
            <Spotlight className="p-8 border border-border bg-card">
              <div>
                <h4 className="font-semibold mb-2">Gerakkan kursor di sini</h4>
                <p className="text-sm text-muted-foreground">
                  Efek cahaya mengikuti gerakan kursor dalam kartu.
                </p>
              </div>
            </Spotlight>
          </div>
        </section>
      </div>
    </div>
  );
}
