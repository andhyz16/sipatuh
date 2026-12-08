"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  LogOut,
  Users,
  BarChart3,
  Clock,
  AlertTriangle,
  Search,
  Download,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Eye,
  RefreshCw,
  MapPin,
  FileCheck2,
  MessageCircle,
  X,
} from "lucide-react";
import {
  ComplianceLevelBadge,
  PermitStatusPill,
  ReportStatusBadge,
} from "@/components/ComplianceBadge";
import { WpDetailModal } from "@/components/admin/WpDetailModal";
import {
  formatDateID,
  INDICATORS_OVER_10,
  MONTH_NAMES_ID,
  type ComplianceScoreResult,
} from "@/lib/scoring";
import { REGENCY_LIST } from "@/lib/sulbar-regions";

interface WpRecapItem {
  id: string;
  userId: string;
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  province: string;
  regency: string;
  district: string;
  addressDetail: string;
  category: string;
  permitNumber: string | null;
  permitDebitM3PerDay: number | null;
  permitDate: string;
  permitExpiryDate: string;
  score: ComplianceScoreResult;
  pendingReportsCount: number;
  totalReportsCount: number;
}

interface AdminOverviewData {
  periodMonth: number;
  periodYear: number;
  stats: {
    totalWP: number;
    over10Count: number;
    under10Count: number;
    averageScore: number;
    pendingReportsTotal: number;
    expiringSoonCount: number;
    expiredCount: number;
    complianceDistribution: Record<string, number>;
    byRegency: Array<{
      regency: string;
      count: number;
      averageScore: number;
      warningPermits: number;
    }>;
  };
  wpRecap: WpRecapItem[];
  permitWarnings: WpRecapItem[];
}

interface AdminReportRow {
  id: string;
  indicatorType: string;
  periodMonth: number;
  periodYear: number;
  summaryText: string;
  detailsJson: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  status: string;
  adminNotes: string | null;
  createdAt: string;
  business: {
    id: string;
    businessName: string;
    ownerName: string;
    regency: string;
    category: string;
    user: { email: string; phone: string };
  };
}

const CURRENT_YEAR = new Date().getFullYear();

export function AdminDashboardClient({ adminName }: { adminName: string }) {
  const router = useRouter();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(CURRENT_YEAR);
  const [activeTab, setActiveTab] = useState<
    "overview" | "recap" | "verify" | "permits"
  >("overview");

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [lastWaAction, setLastWaAction] = useState<{
    label: string;
    waMeUrl: string;
    reportId?: string;
    businessName: string;
    phone: string;
    fonnteConfigured?: boolean;
  } | null>(null);
  const [sendingWaId, setSendingWaId] = useState<string | null>(null);

  // Filters for Rekap WP
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRegency, setFilterRegency] = useState("ALL");
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [filterLevel, setFilterLevel] = useState("ALL");

  // Filters for Verification tab
  const [reportStatusFilter, setReportStatusFilter] = useState("PENDING");
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>(
    {}
  );
  const [processingReportId, setProcessingReportId] = useState<string | null>(
    null
  );

  // Detail modal
  const [selectedWpId, setSelectedWpId] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, repRes] = await Promise.all([
        fetch(`/api/admin/overview?month=${month}&year=${year}`, {
          cache: "no-store",
        }),
        fetch(`/api/admin/reports?status=${reportStatusFilter}`, {
          cache: "no-store",
        }),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        router.push("/login");
        return;
      }

      const ovJson = await ovRes.json();
      const repJson = await repRes.json();
      setOverview(ovJson);
      setReports(repJson.reports || []);
    } finally {
      setLoading(false);
    }
  }, [month, year, reportStatusFilter, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleVerify(
    reportId: string,
    status: "APPROVED" | "REJECTED"
  ) {
    const notes = (decisionNotes[reportId] || "").trim();
    if (status === "REJECTED" && !notes) {
      showToast("Mohon tuliskan alasan penolakan pada kolom catatan terlebih dahulu.");
      return;
    }

    setProcessingReportId(reportId);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          status,
          adminNotes: notes || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal memverifikasi laporan.");
      } else {
        showToast(json.message);
        if (json.whatsappPreview) {
          setLastWaAction({
            label: `Kirim hasil verifikasi ke WA ${json.whatsappPreview.businessName} (${json.whatsappPreview.phone})`,
            waMeUrl: json.whatsappPreview.waMeUrl,
            reportId: json.whatsappPreview.reportId,
            businessName: json.whatsappPreview.businessName,
            phone: json.whatsappPreview.phone,
            fonnteConfigured: json.whatsappPreview.fonnteConfigured,
          });
        }
        await loadData();
      }
    } finally {
      setProcessingReportId(null);
    }
  }

  async function handleSendVerificationWa(reportId: string) {
    setSendingWaId(reportId);
    try {
      const res = await fetch("/api/admin/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal mengirim WhatsApp.");
        return;
      }
      showToast(json.message);
      if (json.whatsapp && !json.whatsapp.sentViaApi && json.whatsapp.waMeUrl) {
        window.open(json.whatsapp.waMeUrl, "_blank", "noopener,noreferrer");
      }
      setLastWaAction(null);
    } finally {
      setSendingWaId(null);
    }
  }

  async function handleSendPermitReminder(
    businessId: string,
    businessName: string
  ) {
    setSendingWaId(businessId);
    try {
      const res = await fetch(`/api/admin/wp/${businessId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (res.ok) {
        showToast(json.message || `Pengingat dikirim ke ${businessName}.`);
        if (json.whatsapp && !json.whatsapp.sentViaApi && json.whatsapp.waMeUrl) {
          window.open(json.whatsapp.waMeUrl, "_blank", "noopener,noreferrer");
          setLastWaAction({
            label: `Jika tab WhatsApp tidak terbuka otomatis, klik untuk buka WA ${businessName}`,
            waMeUrl: json.whatsapp.waMeUrl,
            businessName,
            phone: json.whatsapp.phone,
          });
        }
      } else {
        showToast(json.error || "Gagal mengirim pengingat.");
      }
    } finally {
      setSendingWaId(null);
    }
  }

  const filteredWp = useMemo(() => {
    if (!overview) return [];
    const q = searchQuery.toLowerCase().trim();
    return overview.wpRecap.filter((w) => {
      if (filterRegency !== "ALL" && w.regency !== filterRegency) return false;
      if (filterCategory !== "ALL" && w.category !== filterCategory)
        return false;
      if (filterLevel !== "ALL" && w.score.complianceLevel !== filterLevel)
        return false;
      if (q) {
        const hay = `${w.businessName} ${w.ownerName} ${w.regency} ${w.email} ${w.phone} ${w.permitNumber || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [overview, searchQuery, filterRegency, filterCategory, filterLevel]);

  function handleExportCsv() {
    if (!filteredWp.length) return;
    const headers = [
      "Nama Usaha",
      "Pemilik",
      "Kabupaten (Sulbar)",
      "Kecamatan",
      "Kategori",
      "No. Izin",
      "Tanggal Izin",
      "Masa Berlaku Izin",
      "Status Izin",
      "Skor Kepatuhan",
      "Tingkat Kepatuhan",
      "Email",
      "No. HP",
    ];
    const rows = filteredWp.map((w) => [
      w.businessName,
      w.ownerName,
      w.regency,
      w.district,
      w.category === "OVER_10" ? "> 10 m3/hari" : "<= 10 m3/hari",
      w.permitNumber || "-",
      formatDateID(w.permitDate),
      formatDateID(w.permitExpiryDate),
      w.score.permitEvaluation.label,
      String(w.score.totalScore),
      w.score.complianceLevel,
      w.email,
      w.phone,
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
        )
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Rekap-Kepatuhan-WP-Air-Tanah-Sulbar-${MONTH_NAMES_ID[month - 1]}-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading && !overview) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />
          Memuat Dashboard Admin...
        </div>
      </div>
    );
  }

  if (!overview) return null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/20 border border-sky-400/30 text-sky-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">
                Admin — SI-PATUH Air Tanah Sulbar
              </div>
              <div className="text-xs text-slate-400">{adminName}</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Period Picker */}
            <div className="hidden sm:flex items-center gap-1.5 rounded-xl bg-slate-800 border border-slate-700 px-2.5 py-1.5">
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {MONTH_NAMES_ID.map((m, idx) => (
                  <option key={m} value={idx + 1} className="text-slate-900">
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {[CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1].map((y) => (
                  <option key={y} value={y} className="text-slate-900">
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-rose-600 hover:border-rose-500 hover:text-white transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white text-slate-700 border-t border-slate-200">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
            {[
              { id: "overview", label: "Ringkasan Sulbar", icon: BarChart3 },
              {
                id: "recap",
                label: `Rekap Nilai WP (${overview.stats.totalWP})`,
                icon: Users,
              },
              {
                id: "verify",
                label: "Verifikasi Laporan",
                icon: FileCheck2,
                badge: overview.stats.pendingReportsTotal,
              },
              {
                id: "permits",
                label: "Peringatan Izin ≤ 6 Bln",
                icon: AlertTriangle,
                badge: overview.permitWarnings.length,
              },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setActiveTab(
                      t.id as "overview" | "recap" | "verify" | "permits"
                    )
                  }
                  className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition cursor-pointer ${
                    active
                      ? "border-sky-700 text-sky-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                  {typeof t.badge === "number" && t.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        t.id === "permits"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 space-y-6">
        {toast && (
          <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-900 shadow-xs">
            {toast}
          </div>
        )}

        {lastWaAction && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 shadow-xs">
            <div className="flex items-center gap-2 font-medium">
              <MessageCircle className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
              <span>{lastWaAction.label}</span>
            </div>
            <div className="flex items-center gap-2">
              {lastWaAction.reportId ? (
                <button
                  type="button"
                  disabled={sendingWaId === lastWaAction.reportId}
                  onClick={() =>
                    handleSendVerificationWa(lastWaAction.reportId!)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {lastWaAction.fonnteConfigured
                    ? "Kirim Otomatis via WA"
                    : "Buka & Kirim via WhatsApp"}
                </button>
              ) : (
                <a
                  href={lastWaAction.waMeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Buka WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={() => setLastWaAction(null)}
                className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Mobile Period Picker */}
        <div className="flex sm:hidden items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
          <span className="text-xs font-semibold text-slate-600">Periode:</span>
          <div className="flex items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold"
            >
              {MONTH_NAMES_ID.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold"
            >
              {[CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Total WP Terdaftar
              </span>
              <Users className="h-4.5 w-4.5 text-sky-600" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">
              {overview.stats.totalWP}
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              &gt;10 m³: <strong>{overview.stats.over10Count}</strong> • ≤10 m³:{" "}
              <strong>{overview.stats.under10Count}</strong>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Rata-rata Skor Kepatuhan
              </span>
              <BarChart3 className="h-4.5 w-4.5 text-emerald-600" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">
              {overview.stats.averageScore}
              <span className="text-sm font-medium text-slate-400"> /100</span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              Periode {MONTH_NAMES_ID[month - 1]} {year}
            </div>
          </div>

          <div
            onClick={() => setActiveTab("verify")}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-amber-300 transition cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Menunggu Verifikasi
              </span>
              <Clock className="h-4.5 w-4.5 text-amber-600" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-amber-600">
              {overview.stats.pendingReportsTotal}
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              Klik untuk memverifikasi laporan masuk
            </div>
          </div>

          <div
            onClick={() => setActiveTab("permits")}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-rose-300 transition cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Izin ≤ 6 Bulan / Kadaluarsa
              </span>
              <AlertTriangle className="h-4.5 w-4.5 text-rose-600" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-rose-600">
              {overview.permitWarnings.length}
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              ≤6 Bln: <strong>{overview.stats.expiringSoonCount}</strong> •
              Kadaluarsa: <strong>{overview.stats.expiredCount}</strong>
            </div>
          </div>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Distribusi Kepatuhan */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">
                Distribusi Tingkat Kepatuhan WP
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-5">
                Sebaran predikat kepatuhan pengusaha air tanah bulan{" "}
                {MONTH_NAMES_ID[month - 1]} {year}
              </p>

              <div className="space-y-4">
                {[
                  {
                    label: "Sangat Patuh",
                    range: "85 – 100",
                    bar: "bg-emerald-500",
                    badge: "text-emerald-700 bg-emerald-50",
                  },
                  {
                    label: "Patuh",
                    range: "70 – 84",
                    bar: "bg-sky-500",
                    badge: "text-sky-700 bg-sky-50",
                  },
                  {
                    label: "Cukup Patuh",
                    range: "50 – 69",
                    bar: "bg-amber-500",
                    badge: "text-amber-700 bg-amber-50",
                  },
                  {
                    label: "Tidak Patuh",
                    range: "< 50",
                    bar: "bg-rose-500",
                    badge: "text-rose-700 bg-rose-50",
                  },
                ].map((tier) => {
                  const count =
                    overview.stats.complianceDistribution[tier.label] || 0;
                  const pct =
                    overview.stats.totalWP > 0
                      ? Math.round((count / overview.stats.totalWP) * 100)
                      : 0;
                  return (
                    <div key={tier.label}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-slate-800">
                          {tier.label}{" "}
                          <span className="font-normal text-slate-400">
                            ({tier.range})
                          </span>
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-bold ${tier.badge}`}
                        >
                          {count} WP ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${tier.bar} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Statistik per Kabupaten di Sulawesi Barat */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Rekapitulasi per Kabupaten — Provinsi Sulawesi Barat
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Jumlah WP, rata-rata skor kepatuhan, dan peringatan izin per
                    wilayah
                  </p>
                </div>
                <MapPin className="h-5 w-5 text-sky-600" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {overview.stats.byRegency.map((reg) => (
                  <div
                    key={reg.regency}
                    onClick={() => {
                      setFilterRegency(reg.regency);
                      setActiveTab("recap");
                    }}
                    className="rounded-xl border border-slate-200 p-4 hover:border-sky-300 hover:bg-sky-50/30 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">
                        {reg.regency}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                        {reg.count} WP
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Rata-rata Skor:{" "}
                        <strong className="text-slate-900">
                          {reg.averageScore}
                        </strong>
                      </span>
                      {reg.warningPermits > 0 ? (
                        <span className="font-semibold text-amber-700">
                          {reg.warningPermits} izin perhatian
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-medium">
                          Izin aman
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REKAP NILAI WP */}
        {activeTab === "recap" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Rekapitulasi Skor & Tingkat Kepatuhan Semua Pengusaha
                </h2>
                <p className="text-xs text-slate-500">
                  Menampilkan {filteredWp.length} dari {overview.stats.totalWP}{" "}
                  Wajib Pajak di Sulawesi Barat
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Unduh Rekap CSV / Excel
              </button>
            </div>

            {/* Filter Bar */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari usaha, pemilik, HP..."
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
                />
              </div>

              <select
                value={filterRegency}
                onChange={(e) => setFilterRegency(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ALL">Semua Kabupaten (Sulbar)</option>
                {REGENCY_LIST.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ALL">Semua Kategori Debit</option>
                <option value="OVER_10">&gt; 10 m³/hari (7 Indikator)</option>
                <option value="UNDER_OR_EQUAL_10">
                  ≤ 10 m³/hari (4 Indikator)
                </option>
              </select>

              <select
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ALL">Semua Tingkat Kepatuhan</option>
                <option value="Sangat Patuh">Sangat Patuh (85–100)</option>
                <option value="Patuh">Patuh (70–84)</option>
                <option value="Cukup Patuh">Cukup Patuh (50–69)</option>
                <option value="Tidak Patuh">Tidak Patuh (&lt;50)</option>
              </select>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Usaha & Pemilik</th>
                    <th className="px-4 py-3">Kabupaten</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Masa Berlaku Izin</th>
                    <th className="px-4 py-3 text-center">Skor</th>
                    <th className="px-4 py-3">Tingkat Kepatuhan</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredWp.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-10 text-center text-slate-400"
                      >
                        Tidak ada Wajib Pajak yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    filteredWp.map((w) => (
                      <tr key={w.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-slate-900">
                            {w.businessName}
                          </div>
                          <div className="text-slate-500">
                            {w.ownerName} • {w.phone}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                          <div>{w.regency}</div>
                          <div className="text-slate-400">Kec. {w.district}</div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 font-bold ${
                              w.category === "OVER_10"
                                ? "bg-sky-100 text-sky-800"
                                : "bg-teal-100 text-teal-800"
                            }`}
                          >
                            {w.category === "OVER_10"
                              ? "> 10 m³/hari"
                              : "≤ 10 m³/hari"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-medium text-slate-800 mb-1">
                            {formatDateID(w.permitExpiryDate)}
                          </div>
                          <PermitStatusPill
                            status={w.score.permitEvaluation.status}
                            label={w.score.permitEvaluation.label}
                          />
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className="text-lg font-extrabold text-slate-900">
                            {w.score.totalScore}
                          </span>
                          <span className="text-slate-400">/100</span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <ComplianceLevelBadge
                            level={w.score.complianceLevel}
                          />
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedWpId(w.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-sky-700 hover:bg-sky-50 hover:border-sky-300 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: VERIFIKASI LAPORAN */}
        {activeTab === "verify" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Verifikasi Laporan & Bukti Wajib Pajak
                </h2>
                <p className="text-xs text-slate-500">
                  Setujui atau tolak laporan yang masuk agar skor kepatuhan WP
                  terhitung akurat.
                </p>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
                {[
                  { id: "PENDING", label: "Menunggu" },
                  { id: "APPROVED", label: "Disetujui" },
                  { id: "REJECTED", label: "Ditolak" },
                  { id: "ALL", label: "Semua" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReportStatusFilter(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      reportStatusFilter === f.id
                        ? "bg-white text-sky-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {reports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">
                Tidak ada laporan dengan status{" "}
                <strong>{reportStatusFilter}</strong>.
              </div>
            ) : (
              <div className="space-y-4">
                {reports.map((rep) => {
                  const def = INDICATORS_OVER_10.find(
                    (i) => i.key === rep.indicatorType
                  );
                  const isPending = rep.status === "PENDING";
                  return (
                    <div
                      key={rep.id}
                      className="rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              {rep.business.businessName}
                            </span>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {rep.business.regency}
                            </span>
                            <ReportStatusBadge status={rep.status} />
                          </div>
                          <div className="mt-1 text-xs text-slate-600">
                            Indikator:{" "}
                            <strong className="text-sky-800">
                              {def?.label || rep.indicatorType}
                            </strong>{" "}
                            • Periode:{" "}
                            <strong>
                              {MONTH_NAMES_ID[rep.periodMonth - 1]}{" "}
                              {rep.periodYear}
                            </strong>
                          </div>
                        </div>

                        {rep.attachmentUrl ? (
                          <a
                            href={rep.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                          >
                            Lihat Bukti ({rep.attachmentName || "Lampiran"})
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] text-slate-500">
                            Tanpa lampiran file
                          </span>
                        )}
                      </div>

                      <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800">
                        <strong>Ringkasan Laporan:</strong> {rep.summaryText}
                      </div>

                      {!isPending && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="text-xs text-slate-600">
                            {rep.adminNotes ? (
                              <>
                                <strong>Catatan Verifikasi:</strong>{" "}
                                {rep.adminNotes}
                              </>
                            ) : (
                              <span className="text-slate-400">
                                Telah diverifikasi ({rep.business.user.phone})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={sendingWaId === rep.id}
                            onClick={() => handleSendVerificationWa(rep.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            {sendingWaId === rep.id
                              ? "Menyiapkan WA..."
                              : "Kirim Hasil ke WA"}
                          </button>
                        </div>
                      )}

                      {isPending && (
                        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100">
                          <input
                            type="text"
                            value={decisionNotes[rep.id] || ""}
                            onChange={(e) =>
                              setDecisionNotes({
                                ...decisionNotes,
                                [rep.id]: e.target.value,
                              })
                            }
                            placeholder="Catatan verifikasi (wajib diisi jika menolak)..."
                            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={processingReportId === rep.id}
                              onClick={() => handleVerify(rep.id, "APPROVED")}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={processingReportId === rep.id}
                              onClick={() => handleVerify(rep.id, "REJECTED")}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                            >
                              <XCircle className="h-4 w-4" />
                              Tolak
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PERINGATAN IZIN <= 6 BULAN */}
        {activeTab === "permits" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Monitoring Masa Berlaku Izin WP (Peringatan ≤ 6 Bulan &
                Kadaluarsa)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daftar prioritas Wajib Pajak di Sulawesi Barat yang masa berlaku
                izinnya tersisa kurang dari 6 bulan atau sudah berakhir.
              </p>
            </div>

            {overview.permitWarnings.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 py-10 text-center text-sm font-medium text-emerald-800">
                Seluruh Wajib Pajak memiliki masa berlaku izin aktif (&gt; 6
                bulan).
              </div>
            ) : (
              <div className="space-y-3">
                {overview.permitWarnings.map((w) => {
                  const expired =
                    w.score.permitEvaluation.status === "EXPIRED";
                  return (
                    <div
                      key={w.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-4 ${
                        expired
                          ? "border-rose-200 bg-rose-50/60"
                          : "border-amber-200 bg-amber-50/60"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {w.businessName}
                          </span>
                          <PermitStatusPill
                            status={w.score.permitEvaluation.status}
                            label={w.score.permitEvaluation.label}
                          />
                        </div>
                        <div className="text-xs text-slate-700">
                          Pemilik: <strong>{w.ownerName}</strong> • {w.regency} •
                          HP: <strong>{w.phone}</strong> • Email: {w.email}
                        </div>
                        <div className="text-xs text-slate-600">
                          Tanggal Izin: {formatDateID(w.permitDate)} •{" "}
                          <strong>
                            Berakhir: {formatDateID(w.permitExpiryDate)}
                          </strong>{" "}
                          {w.permitNumber && `• No. Izin: ${w.permitNumber}`}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedWpId(w.id)}
                          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Lihat Detail
                        </button>
                        <button
                          type="button"
                          disabled={sendingWaId === w.id}
                          onClick={() =>
                            handleSendPermitReminder(w.id, w.businessName)
                          }
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer ${
                            expired
                              ? "bg-rose-600 hover:bg-rose-700"
                              : "bg-emerald-600 hover:bg-emerald-700"
                          }`}
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {sendingWaId === w.id
                            ? "Mengirim..."
                            : "Kirim Notifikasi & WA"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {selectedWpId && (
        <WpDetailModal
          businessId={selectedWpId}
          month={month}
          year={year}
          onClose={() => setSelectedWpId(null)}
          onSendReminder={handleSendPermitReminder}
        />
      )}
    </div>
  );
}
