"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  UserRound,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import {
  formatNilai,
  riskLevelOf,
  type RiskLevel,
  type SantriRiskRow,
} from "@/components/analytics/types";

const LEVEL_STYLE: Record<
  RiskLevel,
  { label: string; variant: "success" | "warning" | "danger"; chip: string }
> = {
  aman: { label: "Aman", variant: "success", chip: "Tuntas seluruh mapel" },
  perhatian: {
    label: "Perlu perhatian",
    variant: "warning",
    chip: "1 mapel di bawah KKM",
  },
  berisiko: {
    label: "Risiko tinggi",
    variant: "danger",
    chip: "≥2 mapel di bawah KKM",
  },
};

export interface RiskDetailModalProps {
  santri: SantriRiskRow | null;
  onClose: () => void;
}

export function RiskDetailModal({ santri, onClose }: RiskDetailModalProps) {
  const level: RiskLevel = santri ? riskLevelOf(santri) : "aman";
  const levelStyle = LEVEL_STYLE[level];

  const mapelRows = santri
    ? [...santri.mapel_nilai].sort((a, b) => {
        if (a.remedial !== b.remedial) return a.remedial ? -1 : 1;
        return a.nama.localeCompare(b.nama);
      })
    : [];

  return (
    <Modal
      open={Boolean(santri)}
      onClose={onClose}
      title={santri?.nama ?? "Detail santri"}
      description={
        santri ? `NIS ${santri.nis} · Kelas ${santri.kelas}` : undefined
      }
      icon={<UserRound className="h-5 w-5" aria-hidden="true" />}
      size="md"
      footer={
        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
        </div>
      }
    >
      {santri && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={levelStyle.variant} className="gap-1">
              {level === "aman" ? (
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              )}
              {levelStyle.label}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {levelStyle.chip}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Mapel
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-foreground">
                {santri.total_mapel}
              </p>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Rata-rata
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-foreground">
                {formatNilai(santri.rata_rata)}
              </p>
            </div>
            <div
              className={cn(
                "rounded-xl border px-3 py-2.5",
                santri.remedial > 0
                  ? "border-rose-500/30 bg-rose-500/5"
                  : "border-emerald-500/30 bg-emerald-500/5"
              )}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Bawah KKM
              </p>
              <p
                className={cn(
                  "mt-0.5 font-mono text-lg font-bold tabular-nums",
                  santri.remedial > 0
                    ? "text-rose-600 dark:text-rose-300"
                    : "text-emerald-600 dark:text-emerald-300"
                )}
              >
                {santri.remedial}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
              Rincian nilai pada cakupan filter
            </p>

            <ul className="max-h-[42vh] space-y-1.5 overflow-y-auto pr-1">
              {mapelRows.map((mapel) => (
                <li
                  key={mapel.id}
                  className="rounded-xl border border-border/60 bg-background/50 px-3 py-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {mapel.nama}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                        KKM {mapel.kkm}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 font-mono text-sm font-bold tabular-nums",
                        mapel.remedial
                          ? "text-rose-600 dark:text-rose-300"
                          : "text-emerald-600 dark:text-emerald-300"
                      )}
                    >
                      {formatNilai(mapel.nilai)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          mapel.remedial
                            ? "bg-gradient-to-r from-rose-500 to-rose-600"
                            : "bg-gradient-to-r from-emerald-500 to-teal-500"
                        )}
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, Math.round(mapel.nilai))
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="shrink-0 text-[10px] font-medium text-muted-foreground">
                      {mapel.remedial ? "Remedial" : "Tuntas"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  );
}
