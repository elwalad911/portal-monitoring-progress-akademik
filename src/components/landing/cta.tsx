"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

export function CTA() {
  return (
    <section id="cta" className="py-20 lg:py-24">
      <div className="max-w-3xl mx-auto px-4 lg:px-6">
        <Reveal>
          <div className="relative rounded-3xl p-8 md:p-12 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500" />
            <div className="absolute inset-0 bg-black/20" />
            <div className="relative z-10 text-center">
              <h2 className="text-3xl font-bold text-white tracking-tight mb-4">
                Siap memantau akademik santri?
              </h2>
              <p className="text-emerald-100 text-lg mb-8 max-w-xl mx-auto">
                Gabungkan wali santri, ustadz, dan admin dalam satu portal
                monitoring yang aman dan terintegrasi.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white text-white hover:bg-white hover:text-emerald-900"
                  asChild
                >
                  <a href="/login">
                    Masuk ke Portal <ArrowRight className="ml-2 h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border bg-background py-8 text-muted-foreground text-sm">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
            <span className="text-[10px] text-white font-bold">PA</span>
          </div>
          <span className="font-semibold text-foreground">
            Portal Akademik Santri
          </span>
        </div>
        <p className="text-center md:text-left">
          © {year} Portal Akademik Santri — placeholder nama pesantren, ganti
          dengan nama institusi Anda.
        </p>
      </div>
    </footer>
  );
}
