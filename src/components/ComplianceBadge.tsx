"use client";

import React from "react";
import type { ComplianceColor, ComplianceLevel, PermitStatus } from "@/lib/scoring";

export function ComplianceLevelBadge({
  level,
  color,
}: {
  level: ComplianceLevel | string;
  color?: ComplianceColor;
}) {
  const resolved =
    color ||
    (level === "Patuh"
      ? "green"
      : level === "Peringatan"
      ? "yellow"
      : "red");

  const styles: Record<ComplianceColor, string> = {
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    yellow: "bg-amber-50 text-amber-800 border-amber-300",
    red: "bg-rose-50 text-rose-700 border-rose-200",
  };

  const dot: Record<ComplianceColor, string> = {
    green: "bg-emerald-500",
    yellow: "bg-amber-500",
    red: "bg-rose-500",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[resolved]}`}
    >
      <span className={`h-2 w-2 rounded-full ${dot[resolved]}`} />
      {level}
    </span>
  );
}

export function ReportStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    APPROVED: {
      label: "Disetujui",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    PENDING: {
      label: "Menunggu Verifikasi",
      cls: "bg-amber-50 text-amber-700 border-amber-200",
    },
    REJECTED: {
      label: "Ditolak",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    },
    MISSING: {
      label: "Belum Dilaporkan",
      cls: "bg-slate-100 text-slate-600 border-slate-200",
    },
    ACTIVE: {
      label: "Izin Aktif",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    WARNING_6_MONTHS: {
      label: "Peringatan ≤ 6 Bulan",
      cls: "bg-amber-50 text-amber-800 border-amber-300",
    },
    EXPIRED: {
      label: "Izin Mati",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    },
  };

  const item = map[status] || {
    label: status,
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.cls}`}
    >
      {item.label}
    </span>
  );
}

export function PermitStatusPill({
  status,
  label,
}: {
  status: PermitStatus;
  label: string;
}) {
  const cls =
    status === "ACTIVE"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : status === "WARNING_6_MONTHS"
      ? "bg-amber-50 text-amber-800 border-amber-300"
      : "bg-rose-50 text-rose-700 border-rose-300";

  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-medium ${cls}`}
    >
      {label}
    </span>
  );
}

export function ScoreRing({
  score,
  color,
  size = 132,
}: {
  score: number;
  color?: ComplianceColor;
  size?: number;
}) {
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const resolved =
    color || (clamped >= 80 ? "green" : clamped >= 50 ? "yellow" : "red");
  const strokeColor =
    resolved === "green"
      ? "#059669"
      : resolved === "yellow"
      ? "#d97706"
      : "#e11d48";

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tracking-tight text-slate-900">
          {clamped}
        </span>
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
          dari 100
        </span>
      </div>
    </div>
  );
}
