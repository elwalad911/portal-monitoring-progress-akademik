"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { notify } from "@/components/ui/toaster";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [errorNonce, setErrorNonce] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const supabase = createClient();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const { errors } = form.formState;

  // Parallax halus hanya untuk perangkat dengan pointer & tanpa reduced-motion.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const handleMove = (event: MouseEvent) => {
      setPointer({
        x: event.clientX / window.innerWidth - 0.5,
        y: event.clientY / window.innerHeight - 0.5,
      });
    };

    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  function fail(message: string) {
    setError(message);
    setErrorNonce((nonce) => nonce + 1);
    notify({
      title: "Login gagal",
      description: message,
      variant: "error",
    });
  }

  async function onSubmit(values: LoginInput) {
    setIsLoading(true);
    setError(null);

    const { error: supabaseError } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    setIsLoading(false);

    if (supabaseError) {
      fail(supabaseError.message);
      return;
    }

    // Arahkan ke halaman home sesuai role
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      fail("Gagal membaca sesi pengguna. Silakan coba lagi.");
      return;
    }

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

    router.push(roleHome[profile?.role || "santri"] || "/");
    router.refresh();
  }

  const parallax = (depth: number): CSSProperties => ({
    transform: `translate3d(${(pointer.x * depth).toFixed(2)}px, ${(
      pointer.y * depth
    ).toFixed(2)}px, 0)`,
  });

  const panelValue = [
    {
      icon: TrendingUp,
      label: "Nilai & rapor real-time",
    },
    {
      icon: AlertCircle,
      label: "Early warning santri berisiko",
    },
    {
      icon: ShieldCheck,
      label: "Aman per peran (RBAC & RLS)",
    },
  ];

  return (
    <div className="relative min-h-dvh overflow-hidden bg-background text-foreground">
      {/* Ambience kolom form */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 right-0 h-[26rem] w-[26rem] rounded-full bg-emerald-400/15 blur-[130px]" />
        <div className="absolute bottom-0 right-1/4 h-[22rem] w-[22rem] rounded-full bg-teal-400/15 blur-[130px]" />
      </div>

      {/* Aksi pojok: kembali & tema */}
      <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between p-4 sm:p-5">
        <Button
          asChild
          variant="ghost"
          className="h-11 gap-2 rounded-xl border border-border bg-background/80 px-3 text-sm font-medium backdrop-blur hover:bg-accent"
        >
          <a href="/" aria-label="Kembali ke beranda">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Kembali</span>
          </a>
        </Button>
        <ThemeToggle className="h-11 w-11 rounded-xl border border-border bg-background/80 text-foreground backdrop-blur hover:bg-accent" />
      </div>

      <div className="relative z-10 grid min-h-dvh lg:grid-cols-2">
        {/* Panel visual (desktop) */}
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div
              className="absolute -left-24 top-8 h-80 w-80 rounded-full bg-emerald-500/35 blur-[110px] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"
              style={parallax(34)}
            />
            <div
              className="absolute -right-16 top-1/3 h-96 w-96 rounded-full bg-teal-400/25 blur-[120px] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"
              style={parallax(-28)}
            />
            <div
              className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-cyan-400/20 blur-[110px] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"
              style={parallax(18)}
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(255,255,255,0.10),transparent_55%)]" />
          </div>

          {/* Elemen mengambang */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-8 top-24 z-10 hidden xl:block motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"
            style={parallax(-30)}
          >
            <div className="animate-float rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur-xl">
              <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-200/80">
                Rata-rata kelas
              </p>
              <p className="mt-1 text-2xl font-bold">87,4</p>
              <p className="mt-0.5 text-[11px] text-white/60">+2,1 dari bulan lalu</p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-28 right-16 z-10 hidden xl:block motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"
            style={parallax(26)}
          >
            <div className="animate-float rounded-2xl border border-white/15 bg-white/10 px-4 py-3 shadow-2xl backdrop-blur-xl [animation-delay:-2.5s]">
              <p className="flex items-center gap-2 text-xs font-medium text-white/85">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Progres tersimpan
              </p>
            </div>
          </div>

          {/* Brand */}
          <div className="relative z-10 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/30">
              <Sparkles className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-wide">Portal Akademik</p>
              <p className="text-xs text-white/60">Monitoring Progres Santri</p>
            </div>
          </div>

          {/* Kutipan & nilai pesantren */}
          <div className="relative z-10 my-10 max-w-md space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              Aman, terintegrasi, per peran
            </div>

            <h2 className="text-3xl font-bold leading-[1.18] tracking-tight xl:text-[2.65rem]">
              Menjaga amanah{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-200 bg-clip-text text-transparent">
                pendidikan santri
              </span>{" "}
              dalam satu portal.
            </h2>

            <p className="text-base leading-relaxed text-white/70">
              Pantau nilai, rapor, dan peringatan dini secara real-time — dari
              ustadz, wali santri, hingga pengelola pesantren.
            </p>

            <blockquote className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm italic leading-relaxed text-white/75 backdrop-blur">
              “Setiap angka adalah amanah. Catat dengan jujur, sampaikan dengan
              jelas.”
              <footer className="mt-3 text-xs not-italic text-white/50">
                — Nilai pesantren
              </footer>
            </blockquote>
          </div>

          <ul className="relative z-10 flex flex-wrap gap-2 text-xs text-white/75">
            {panelValue.map((item) => (
              <li
                key={item.label}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur"
              >
                <item.icon className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                {item.label}
              </li>
            ))}
          </ul>
        </aside>

        {/* Header ringkas (mobile) */}
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-950 px-6 pb-10 pt-20 text-white lg:hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -left-10 -top-16 h-56 w-56 rounded-full bg-emerald-500/40 blur-[90px]" />
            <div className="absolute -right-10 top-10 h-56 w-56 rounded-full bg-teal-400/30 blur-[90px]" />
          </div>
          <div className="relative z-10 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/30">
              <Sparkles className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Portal Akademik Santri</p>
              <p className="text-xs text-white/60">Monitoring progres · per peran</p>
            </div>
          </div>
        </div>

        {/* Kolom form */}
        <section className="relative flex items-center justify-center px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-20">
          <div className="w-full max-w-md">
            <div className="mb-8 hidden lg:block">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                Selamat datang kembali
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight">
                Masuk ke Portal
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Silakan login dengan email dan password Anda.
              </p>
            </div>

            <Card className="overflow-hidden rounded-3xl border-border/70 bg-card/80 shadow-2xl shadow-emerald-950/10 backdrop-blur-xl">
              <CardContent className="p-6 sm:p-8">
                <div className="mb-6 lg:hidden">
                  <h1 className="text-2xl font-bold tracking-tight">
                    Masuk ke Portal
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Silakan login dengan email dan password Anda.
                  </p>
                </div>

                {error && (
                  <div
                    key={errorNonce}
                    role="alert"
                    aria-live="assertive"
                    className="mb-5 flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive animate-shake"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">{error}</p>
                  </div>
                )}

                <form
                  noValidate
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  {/* Email */}
                  <div className="space-y-1.5">
                    <div className="field-float rounded-2xl bg-gradient-to-r from-border to-border p-[1.5px] transition focus-within:from-emerald-500 focus-within:to-teal-500 focus-within:shadow-[0_0_0_4px_rgba(20,184,166,0.14)]">
                      <Input
                        id="email"
                        type="email"
                        placeholder=" "
                        autoComplete="email"
                        autoFocus
                        aria-label="Email"
                        aria-invalid={errors.email ? true : undefined}
                        aria-describedby={
                          errors.email ? "email-error" : undefined
                        }
                        disabled={isLoading}
                        {...form.register("email")}
                      />
                      <Label htmlFor="email">Email</Label>
                      <Mail
                        className="field-float-icon"
                        aria-hidden="true"
                      />
                    </div>
                    {errors.email && (
                      <p id="email-error" className="px-1 text-xs text-destructive">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  {/* Kata sandi */}
                  <div className="space-y-1.5">
                    <div className="field-float field-float--password rounded-2xl bg-gradient-to-r from-border to-border p-[1.5px] transition focus-within:from-emerald-500 focus-within:to-teal-500 focus-within:shadow-[0_0_0_4px_rgba(20,184,166,0.14)]">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder=" "
                        autoComplete="current-password"
                        aria-label="Kata sandi"
                        aria-invalid={errors.password ? true : undefined}
                        aria-describedby={
                          errors.password ? "password-error" : undefined
                        }
                        disabled={isLoading}
                        {...form.register("password")}
                      />
                      <Label htmlFor="password">Kata Sandi</Label>
                      <Lock className="field-float-icon" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={
                          showPassword
                            ? "Sembunyikan kata sandi"
                            : "Tampilkan kata sandi"
                        }
                        aria-pressed={showPassword}
                        className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p
                        id="password-error"
                        className="px-1 text-xs text-destructive"
                      >
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="gradient"
                    disabled={isLoading}
                    className="group relative mt-2 h-12 w-full overflow-hidden rounded-2xl text-sm font-semibold shadow-lg shadow-emerald-500/25"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden"
                    />
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {isLoading ? (
                        <>
                          <Loader2
                            className="h-4 w-4 animate-spin motion-reduce:animate-none"
                            aria-hidden="true"
                          />
                          Memproses...
                        </>
                      ) : (
                        "Masuk"
                      )}
                    </span>
                  </Button>
                </form>
              </CardContent>

              <CardFooter className="flex flex-col gap-2 border-t border-border/60 bg-muted/30 px-6 py-5 sm:px-8">
                <p className="text-center text-xs leading-relaxed text-muted-foreground">
                  Belum punya akun? Hubungi admin pesantren untuk registrasi.
                </p>
                <p className="text-center text-[11px] text-muted-foreground/80">
                  Akses tersedia untuk super admin, ustadz, santri, dan wali
                  santri.
                </p>
              </CardFooter>
            </Card>

            <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Data dilindungi RBAC &amp; RLS
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
