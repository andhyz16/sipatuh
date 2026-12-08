"use client";

import React from "react";
import type { ComplianceLevel, PermitStatus } from "@/lib/scoring";

export function ComplianceLevelBadge({ level }: { level: ComplianceLevel | string }) {
  const styles: Record<string, string> = {
    "Sangat Patuh": "bg-emerald-50 text-emerald-700 border-emerald-200",
    Patuh: "bg-sky-50 text-sky-700 border-sky-200",
    "Cukup Patuh": "bg-amber-50 text-amber-700 border-amber-200",
    "Tidak Patuh": "bg-rose-50 text-rose-700 border-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[level] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          level === "Sangat Patuh"
            ? "bg-emerald-500"
            : level === "Patuh"
            ? "bg-sky-500"
            : level === "Cukup Patuh"
            ? "bg-amber-500"
            : "bg-rose-500"
        }`}
      />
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
      cls: "bg-amber-50 text-amber-700 border-amber-200",
    },
    EXPIRED: {
      label: "Izin Kadaluarsa",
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
  size = 132,
}: {
  score: number;
  size?: number;
}) {
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 85
      ? "#059669"
      : clamped >= 70
      ? "#0284c7"
      : clamped >= 50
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
