"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Droplets,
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
  HandHelping,
  ClipboardCheck,
  Printer,
  Send,
  Menu,
  Settings,
  Plus,
  Upload,
  FileSpreadsheet,
  FileDown,
} from "lucide-react";
import {
  ComplianceLevelBadge,
  PermitStatusPill,
  ReportStatusBadge,
} from "@/components/ComplianceBadge";
import { WpDetailModal } from "@/components/admin/WpDetailModal";
import { WpFormModal } from "@/components/admin/WpFormModal";
import {
  BeritaAcaraModal,
  type BeritaAcaraTargetWp,
} from "@/components/admin/BeritaAcaraModal";
import { NpatSimulator } from "@/components/NpatSimulator";
import { AccountSettingsPanel } from "@/components/AccountSettingsPanel";
import {
  downloadWpExcelTemplate,
  parseWpSpreadsheet,
} from "@/lib/wp-excel";
import {
  formatDateID,
  INDICATORS_OVER_10,
  MONTH_NAMES_ID,
  type ComplianceScoreResult,
} from "@/lib/scoring";
import { REGENCY_LIST } from "@/lib/sulbar-regions";

const AkuiferMap = dynamic(
  () => import("@/components/AkuiferMap").then((m) => m.AkuiferMap),
  { ssr: false }
);

interface WpRecapItem {
  id: string;
  userId: string | null;
  businessName: string;
  ownerName: string;
  nib?: string | null;
  email: string;
  phone: string;
  province: string;
  regency: string;
  district: string;
  village?: string | null;
  addressDetail: string;
  category: string;
  permitNumber: string | null;
  permitType?: string | null;
  registrationNumber?: string | null;
  wellCount?: number | null;
  wellNumber?: string | null;
  purpose?: string | null;
  permitDebitM3PerDay: number | null;
  permitDate: string;
  permitExpiryDate: string;
  latitude: number | null;
  longitude: number | null;
  catZone: string | null;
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
    openServiceRequestsTotal: number;
    expiringSoonCount: number;
    expiredCount: number;
    debitExceededCount: number;
    complianceDistribution: Record<string, number>;
    byRegency: Array<{
      regency: string;
      count: number;
      averageScore: number;
      patuhCount: number;
      warningCount: number;
      redCount: number;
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

interface AdminServiceRow {
  id: string;
  type: "KONSULTASI" | "KEBERATAN";
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  adminReply: string | null;
  createdAt: string;
  business: {
    id: string;
    businessName: string;
    ownerName: string;
    regency: string;
    user: { phone: string; email: string };
  };
}

interface EvaluationData {
  quarter: number;
  year: number;
  quarterMonths: number[];
  summary: {
    totalWP: number;
    patuhCount: number;
    peringatanCount: number;
    tidakPatuhCount: number;
    exceededCount: number;
    totalQuarterlyDebitM3: number;
    totalQuarterlyQuotaM3: number;
    totalQuarterlyTaxRp: number;
  };
  rows: Array<{
    id: string;
    businessName: string;
    ownerName: string;
    regency: string;
    catZone: string | null;
    category: string;
    phone: string;
    permitNumber: string | null;
    permitDebitM3PerDay: number | null;
    monthlyQuotaM3: number | null;
    reportedDebitM3: number | null;
    utilizationPct: number | null;
    debitStatusLabel: string;
    isDebitExceeded: boolean;
    quarterlyDebitM3: number;
    quarterlyQuotaM3: number | null;
    quarterlyTaxRp: number;
    totalScore: number;
    complianceLevel: "Patuh" | "Peringatan" | "Tidak Patuh";
    statusColor: "green" | "yellow" | "red";
    reasons: string[];
    recommendations: string[];
  }>;
}

const CURRENT_YEAR = new Date().getFullYear();

function formatRp(val: number): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(val);
}

export function AdminDashboardClient({ adminName }: { adminName: string }) {
  const router = useRouter();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(CURRENT_YEAR);
  const [quarter, setQuarter] = useState(
    Math.floor(new Date().getMonth() / 3) + 1
  );
  const [displayAdminName, setDisplayAdminName] = useState(adminName);
  const [activeTab, setActiveTab] = useState<
    | "overview"
    | "recap"
    | "verify"
    | "permits"
    | "fasilitasi"
    | "evaluasi"
    | "settings"
  >("overview");

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [serviceRows, setServiceRows] = useState<AdminServiceRow[]>([]);
  const [evaluation, setEvaluation] = useState<EvaluationData | null>(null);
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

  // Reply state for Fasilitasi
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  // Detail modal, add WP modal, Berita Acara modal & mobile menu
  const [selectedWpId, setSelectedWpId] = useState<string | null>(null);
  const [showAddWpModal, setShowAddWpModal] = useState(false);
  const [baModalOpen, setBaModalOpen] = useState(false);
  const [baTargetWp, setBaTargetWp] = useState<BeritaAcaraTargetWp | null>(null);
  const [importingWp, setImportingWp] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, repRes, svcRes, evalRes] = await Promise.all([
        fetch(`/api/admin/overview?month=${month}&year=${year}`, {
          cache: "no-store",
        }),
        fetch(`/api/admin/reports?status=${reportStatusFilter}`, {
          cache: "no-store",
        }),
        fetch("/api/admin/services", { cache: "no-store" }),
        fetch(`/api/admin/evaluation?quarter=${quarter}&year=${year}`, {
          cache: "no-store",
        }),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        router.push("/login");
        return;
      }

      setOverview(await ovRes.json());
      const repJson = await repRes.json();
      setReports(repJson.reports || []);
      if (svcRes.ok) {
        const svcJson = await svcRes.json();
        setServiceRows(svcJson.requests || []);
      }
      if (evalRes.ok) {
        setEvaluation(await evalRes.json());
      }
    } finally {
      setLoading(false);
    }
  }, [month, year, quarter, reportStatusFilter, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleImportWpExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImportingWp(true);
    try {
      const parsed = await parseWpSpreadsheet(file);
      const res = await fetch("/api/admin/wp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: parsed.items }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal mengimpor file Excel WP.");
      } else {
        showToast(json.message);
        await loadData();
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal membaca file Excel WP."
      );
    } finally {
      setImportingWp(false);
    }
  }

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
      showToast(
        "Mohon tuliskan alasan penolakan pada kolom catatan terlebih dahulu."
      );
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

  async function handleReplyService(
    id: string,
    status: "IN_PROGRESS" | "RESOLVED"
  ) {
    const text = (replyText[id] || "").trim();
    if (!text) {
      showToast("Mohon isi tanggapan Admin terlebih dahulu.");
      return;
    }
    setReplyingId(id);
    try {
      const res = await fetch("/api/admin/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, adminReply: text }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal mengirim tanggapan.");
      } else {
        showToast(json.message);
        await loadData();
      }
    } finally {
      setReplyingId(null);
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
        const hay =
          `${w.businessName} ${w.ownerName} ${w.nib || ""} ${w.registrationNumber || ""} ${w.purpose || ""} ${w.village || ""} ${w.district} ${w.regency} ${w.catZone || ""} ${w.email} ${w.phone} ${w.permitNumber || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [overview, searchQuery, filterRegency, filterCategory, filterLevel]);

  function downloadCsv(filename: string, headers: string[], rows: string[][]) {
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
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportRecapCsv() {
    if (!filteredWp.length) return;
    downloadCsv(
      `AKUIFER-Rekap-Kepatuhan-${MONTH_NAMES_ID[month - 1]}-${year}.csv`,
      [
        "No.",
        "Nama Usaha",
        "Pemilik",
        "NIB",
        "Kabupaten",
        "Zona CAT",
        "Kategori",
        "No. Izin",
        "Masa Berlaku Izin",
        "Debit vs Izin",
        "Skor",
        "Status Kepatuhan",
        "Alasan Kepatuhan",
        "Rekomendasi Tindak Lanjut",
        "No. HP",
      ],
      filteredWp.map((w, idx) => [
        String(idx + 1),
        w.businessName,
        w.ownerName,
        w.nib || "-",
        w.regency,
        w.catZone || "-",
        w.category === "OVER_10" ? "> 10 m3/hari" : "<= 10 m3/hari",
        w.permitNumber || "-",
        formatDateID(w.permitExpiryDate),
        w.score.debitEvaluation.statusLabel,
        String(w.score.totalScore),
        w.score.complianceLevel,
        w.score.reasons.join("; "),
        w.score.recommendations.join("; "),
        w.phone,
      ])
    );
  }

  function handleExportQuarterlyCsv() {
    if (!evaluation) return;
    downloadCsv(
      `AKUIFER-Laporan-Triwulan-Q${evaluation.quarter}-${evaluation.year}-ESDM-Bapenda.csv`,
      [
        "Nama Usaha",
        "Pemilik",
        "Kabupaten",
        "Zona CAT",
        "No. Izin",
        "Kuota Izin Bulanan (m3)",
        "Realisasi Debit Triwulan (m3)",
        "Evaluasi Debit vs Izin",
        "Realisasi NPAT/Pajak Triwulan (Rp)",
        "Skor",
        "Status Kepatuhan",
        "Alasan",
        "Rekomendasi Tindak Lanjut",
      ],
      evaluation.rows.map((r) => [
        r.businessName,
        r.ownerName,
        r.regency,
        r.catZone || "-",
        r.permitNumber || "-",
        String(r.monthlyQuotaM3 ?? "-"),
        String(r.quarterlyDebitM3),
        r.debitStatusLabel,
        String(r.quarterlyTaxRp),
        String(r.totalScore),
        r.complianceLevel,
        r.reasons.join("; "),
        r.recommendations.join("; "),
      ])
    );
  }

  if (loading && !overview) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />
          Memuat Dashboard Admin AKUIFER...
        </div>
      </div>
    );
  }

  if (!overview) return null;

  const adminTabs = [
    {
      id: "overview" as const,
      label: "Dashboard & Peta CAT",
      icon: BarChart3,
    },
    {
      id: "recap" as const,
      label: `Kepatuhan (${overview.stats.totalWP})`,
      icon: Users,
    },
    {
      id: "verify" as const,
      label: "Verifikasi Laporan",
      icon: FileCheck2,
      badge: overview.stats.pendingReportsTotal,
    },
    {
      id: "permits" as const,
      label: "Izin ≤ 6 Bln",
      icon: AlertTriangle,
      badge: overview.permitWarnings.length,
    },
    {
      id: "fasilitasi" as const,
      label: "Fasilitasi & NPAT",
      icon: HandHelping,
      badge: overview.stats.openServiceRequestsTotal,
    },
    {
      id: "evaluasi" as const,
      label: "Evaluasi & Triwulan",
      icon: ClipboardCheck,
    },
    {
      id: "settings" as const,
      label: "Pengaturan Akun",
      icon: Settings,
    },
  ];
  const currentAdminTab =
    adminTabs.find((t) => t.id === activeTab) || adminTabs[0];
  const totalAlerts =
    overview.stats.pendingReportsTotal +
    overview.permitWarnings.length +
    overview.stats.openServiceRequestsTotal;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-900 text-white print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-3 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-teal-500 text-white shadow-sm">
              <Droplets className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-extrabold tracking-tight">
                  AKUIFER
                </span>
                <span className="rounded-md bg-sky-500/20 border border-sky-400/30 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                  ADMIN
                </span>
              </div>
              <div className="truncate text-[11px] sm:text-xs text-slate-400">
                {displayAdminName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 rounded-xl bg-slate-800 border border-slate-700 px-2.5 py-1.5">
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
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-rose-600 hover:border-rose-500 hover:text-white transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>

            {/* Mobile Hamburger Button (Menu Baris Tiga) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Buka menu Admin"
              className="md:hidden relative inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800 p-2 text-white hover:bg-slate-700 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
              {!mobileMenuOpen && totalAlerts > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {totalAlerts}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Desktop Navigation Tabs */}
        <div className="hidden md:block bg-white text-slate-700 border-t border-slate-200">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-6">
            {adminTabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-3 text-sm font-semibold transition cursor-pointer ${
                    active
                      ? "border-sky-700 text-sky-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                  {typeof t.badge === "number" && t.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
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

        {/* Mobile Active Section Strip */}
        <div className="md:hidden flex items-center justify-between bg-white text-slate-800 border-t border-slate-200 px-3.5 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-sky-800 truncate">
            <currentAdminTab.icon className="h-3.5 w-3.5 shrink-0" />
            {currentAdminTab.label}
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="shrink-0 text-[11px] font-semibold text-slate-600 underline cursor-pointer"
          >
            {mobileMenuOpen ? "Tutup Menu" : "Menu Admin"}
          </button>
        </div>

        {/* Mobile Slide-Down Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white text-slate-800 border-t border-slate-200 px-3.5 py-3 shadow-xl space-y-2">
            {/* Period Selector inside Mobile Menu */}
            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
              <span className="font-semibold text-slate-600">Periode:</span>
              <div className="flex items-center gap-1.5">
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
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
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                >
                  {[CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              {adminTabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(t.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
                      active
                        ? "bg-sky-50 text-sky-800 border border-sky-200"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                      {t.label}
                    </span>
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

            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Keluar dari Akun Admin
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-4 sm:px-6 sm:py-6 space-y-5 sm:space-y-6">
        {toast && (
          <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-900 shadow-xs print:hidden">
            {toast}
          </div>
        )}

        {lastWaAction && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 shadow-xs print:hidden">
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

        {/* KPI Cards — Hanya tampil di menu Dashboard & Peta CAT */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 print:hidden">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
                  Status 3 Warna
                </span>
                <Users className="h-4 w-4 text-sky-600 shrink-0" />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-extrabold">
                <span className="text-emerald-600">
                  ● {overview.stats.complianceDistribution["Patuh"] || 0}
                </span>
                <span className="text-amber-600">
                  ● {overview.stats.complianceDistribution["Peringatan"] || 0}
                </span>
                <span className="text-rose-600">
                  ● {overview.stats.complianceDistribution["Tidak Patuh"] || 0}
                </span>
              </div>
              <div className="mt-1.5 text-[11px] sm:text-xs text-slate-500">
                <strong>{overview.stats.totalWP}</strong> WP • Skor{" "}
                <strong>{overview.stats.averageScore}</strong>
              </div>
            </div>

            <div
              onClick={() => setActiveTab("verify")}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs hover:border-amber-300 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
                  Perlu Verifikasi
                </span>
                <Clock className="h-4 w-4 text-amber-600 shrink-0" />
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-amber-600">
                {overview.stats.pendingReportsTotal}
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-slate-500">
                Laporan masuk WP
              </div>
            </div>

            <div
              onClick={() => setActiveTab("permits")}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs hover:border-rose-300 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
                  Izin ≤ 6 Bln / Mati
                </span>
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-rose-600">
                {overview.permitWarnings.length}
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-slate-500">
                ≤6 Bln: <strong>{overview.stats.expiringSoonCount}</strong> • Mati:{" "}
                <strong>{overview.stats.expiredCount}</strong>
              </div>
            </div>

            <div
              onClick={() => setActiveTab("fasilitasi")}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs hover:border-sky-300 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
                  Tiket Fasilitasi
                </span>
                <HandHelping className="h-4 w-4 text-teal-600 shrink-0" />
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-teal-700">
                {overview.stats.openServiceRequestsTotal}
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-slate-500">
                Konsultasi &amp; keberatan
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: DASHBOARD & PETA CAT */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Peta CAT & Sebaran Sumur */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Peta Cekungan Air Tanah (CAT) &amp; Sebaran Sumur Sulawesi
                  Barat
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik titik sumur untuk melihat status kepatuhan
                  (Hijau/Kuning/Merah), alasan pelanggaran, dan detail pelaku
                  usaha.
                </p>
              </div>
              <AkuiferMap
                height="440px"
                allowCatUpload={true}
                wells={overview.wpRecap.map((w) => ({
                  id: w.id,
                  businessName: w.businessName,
                  ownerName: w.ownerName,
                  regency: w.regency,
                  district: w.district,
                  category: w.category,
                  catZone: w.catZone,
                  latitude: w.latitude,
                  longitude: w.longitude,
                  totalScore: w.score.totalScore,
                  complianceLevel: w.score.complianceLevel,
                  statusColor: w.score.statusColor,
                  reasons: w.score.reasons,
                  debitLabel: w.score.debitEvaluation.statusLabel,
                }))}
                onSelectWell={(id) => setSelectedWpId(id)}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Distribusi 3 Warna */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">
                  Sebaran Status Kepatuhan (Hijau / Kuning / Merah)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 mb-5">
                  Periode {MONTH_NAMES_ID[month - 1]} {year}
                </p>

                <div className="space-y-4">
                  {[
                    {
                      label: "Patuh",
                      desc: "Hijau — Skor ≥ 80, izin aktif, NPAT & meter air patuh",
                      bar: "bg-emerald-500",
                      badge: "text-emerald-700 bg-emerald-50",
                    },
                    {
                      label: "Peringatan",
                      desc: "Kuning — Skor 50–79, izin ≤ 6 bln, atau ada catatan",
                      bar: "bg-amber-500",
                      badge: "text-amber-800 bg-amber-50",
                    },
                    {
                      label: "Tidak Patuh",
                      desc: "Merah — Skor < 50, izin mati, debit > izin, atau tunggakan NPAT",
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
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-bold text-slate-800">
                            {tier.label}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 font-bold ${tier.badge}`}
                          >
                            {count} WP ({pct}%)
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mb-1.5">
                          {tier.desc}
                        </p>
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

              {/* Statistik per Kabupaten */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Rekapitulasi per Kabupaten — Provinsi Sulawesi Barat
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Klik kabupaten untuk menyaring daftar pelaku usaha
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
                      <div className="mt-2.5 flex items-center justify-between text-xs">
                        <span className="text-slate-500">
                          Skor:{" "}
                          <strong className="text-slate-900">
                            {reg.averageScore}
                          </strong>
                        </span>
                        <div className="flex items-center gap-2 font-bold">
                          <span className="text-emerald-600">
                            ●{reg.patuhCount}
                          </span>
                          <span className="text-amber-600">
                            ●{reg.warningCount}
                          </span>
                          <span className="text-rose-600">●{reg.redCount}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KEPATUHAN SEMUA PELAKU USAHA */}
        {activeTab === "recap" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Daftar WP Berizin &amp; Status Kepatuhan
                </h2>
                <p className="text-xs text-slate-500">
                  Menampilkan {filteredWp.length} dari {overview.stats.totalWP}{" "}
                  pelaku usaha berizin Dinas ESDM Sulawesi Barat
                </p>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setBaTargetWp(null);
                    setBaModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 transition cursor-pointer"
                >
                  <FileDown className="h-4 w-4" />
                  Berita Acara (ZIP)
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddWpModal(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Tambah WP
                </button>
                <button
                  type="button"
                  onClick={() => downloadWpExcelTemplate()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Template WP
                </button>
                <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer">
                  <Upload className="h-4 w-4" />
                  {importingWp ? "Mengimpor..." : "Import Excel WP"}
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    disabled={importingWp}
                    onChange={handleImportWpExcel}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleExportRecapCsv}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Ekspor CSV
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari usaha, pemilik, zona CAT..."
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
                <option value="ALL">Semua Status Warna</option>
                <option value="Patuh">Hijau — Patuh</option>
                <option value="Peringatan">Kuning — Peringatan</option>
                <option value="Tidak Patuh">Merah — Tidak Patuh</option>
              </select>
            </div>

            {/* Mobile Card List (Kepatuhan) */}
            <div className="md:hidden space-y-3">
              {filteredWp.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-400">
                  Tidak ada pelaku usaha yang sesuai dengan filter.
                </div>
              ) : (
                filteredWp.map((w, idx) => (
                  <div
                    key={w.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex items-start gap-2">
                        <span className="mt-0.5 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-sky-100 px-1.5 text-[11px] font-bold text-sky-800">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">
                            {w.businessName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {w.ownerName} • {w.regency}
                          </div>
                          <div className="text-[11px] font-medium text-sky-700 mt-0.5">
                            {w.catZone} •{" "}
                            {w.category === "OVER_10" ? ">10 m³" : "≤10 m³"}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-lg font-extrabold text-slate-900 leading-none">
                          {w.score.totalScore}
                          <span className="text-[11px] font-normal text-slate-400">
                            /100
                          </span>
                        </div>
                        <div className="mt-1">
                          <ComplianceLevelBadge
                            level={w.score.complianceLevel}
                            color={w.score.statusColor}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                      <span className="text-slate-600">
                        Izin s.d. <strong>{formatDateID(w.permitExpiryDate)}</strong>
                      </span>
                      <PermitStatusPill
                        status={w.score.permitEvaluation.status}
                        label={w.score.permitEvaluation.label}
                      />
                    </div>

                    <ul className="rounded-lg bg-white border border-slate-200 p-2 space-y-0.5 text-[11px] text-slate-600">
                      {w.score.reasons.map((r) => (
                        <li key={r}>• {r}</li>
                      ))}
                    </ul>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBaTargetWp(w);
                          setBaModalOpen(true);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-700 px-3 py-2 font-semibold text-white hover:bg-indigo-800 cursor-pointer"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        Download BA
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedWpId(w.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-2 font-semibold text-sky-700 hover:bg-sky-50 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detail &amp; Nilai
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table (Kepatuhan) */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-3 text-center w-12">No.</th>
                    <th className="px-4 py-3">Pelaku Usaha &amp; Zona CAT</th>
                    <th className="px-4 py-3">Kategori &amp; Izin</th>
                    <th className="px-4 py-3 text-center">Skor</th>
                    <th className="px-4 py-3">Status &amp; Alasan Jelas</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredWp.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-slate-400"
                      >
                        Tidak ada pelaku usaha yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    filteredWp.map((w, idx) => (
                      <tr key={w.id} className="hover:bg-slate-50/70 align-top">
                        <td className="px-3 py-3.5 text-center font-bold text-slate-500 whitespace-nowrap">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-slate-900">
                            {w.businessName}
                          </div>
                          <div className="text-slate-500">
                            {w.ownerName} • {w.regency}
                          </div>
                          <div className="mt-1 text-[11px] font-medium text-sky-700">
                            {w.catZone}
                            {w.nib ? ` • NIB: ${w.nib}` : ""}
                            {w.phone ? ` • HP: ${w.phone}` : ""}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap space-y-1">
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
                          <div className="text-slate-700">
                            Berakhir: {formatDateID(w.permitExpiryDate)}
                          </div>
                          <PermitStatusPill
                            status={w.score.permitEvaluation.status}
                            label={w.score.permitEvaluation.label}
                          />
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span className="text-lg font-extrabold text-slate-900">
                            {w.score.totalScore}
                          </span>
                          <span className="text-slate-400">/100</span>
                        </td>
                        <td className="px-4 py-3.5 max-w-sm space-y-1.5">
                          <ComplianceLevelBadge
                            level={w.score.complianceLevel}
                            color={w.score.statusColor}
                          />
                          <ul className="space-y-0.5 text-[11px] text-slate-600">
                            {w.score.reasons.map((r) => (
                              <li key={r}>• {r}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setBaTargetWp(w);
                                setBaModalOpen(true);
                              }}
                              title="Download Berita Acara Pengawasan (.docx)"
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-2.5 py-1.5 font-semibold text-white hover:bg-indigo-800 cursor-pointer"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              BA
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedWpId(w.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-sky-700 hover:bg-sky-50 hover:border-sky-300 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Detail
                            </button>
                          </div>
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
                  Verifikasi Laporan &amp; Bukti Pelaku Usaha
                </h2>
                <p className="text-xs text-slate-500">
                  Setujui atau tolak laporan masuk, lalu kirim hasilnya ke WA
                  perusahaan bila diperlukan.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:flex items-center gap-1.5 rounded-xl bg-slate-100 p-1 w-full sm:w-auto">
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
                                Telah diverifikasi ({rep.business.user?.phone || "-"})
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
                Pengingat Jatuh Tempo Izin (≤ 6 Bulan &amp; Izin Mati)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daftar prioritas pelaku usaha yang izinnya mendekati jatuh tempo
                atau sudah kadaluarsa.
              </p>
            </div>

            {overview.permitWarnings.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 py-10 text-center text-sm font-medium text-emerald-800">
                Seluruh pelaku usaha memiliki masa berlaku izin aktif (&gt; 6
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
                          HP: <strong>{w.phone}</strong>
                        </div>
                        <div className="text-xs text-slate-600">
                          Berakhir:{" "}
                          <strong>{formatDateID(w.permitExpiryDate)}</strong>{" "}
                          {w.permitNumber && `• No. Izin: ${w.permitNumber}`}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedWpId(w.id)}
                          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Detail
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

        {/* TAB 5: FASILITASI (KONSULTASI, KEBERATAN & SIMULASI NPAT) */}
        {activeTab === "fasilitasi" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Layanan Konsultasi &amp; Pengajuan Keberatan Pelaku Usaha (
                  {serviceRows.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tanggapi pertanyaan teknis, pendampingan izin, dan keberatan
                  perhitungan debit/NPAT dari pelaku usaha.
                </p>
              </div>

              {serviceRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
                  Belum ada permohonan konsultasi atau pengajuan keberatan.
                </div>
              ) : (
                <div className="space-y-4">
                  {serviceRows.map((sr) => (
                    <div
                      key={sr.id}
                      className="rounded-xl border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                sr.type === "KEBERATAN"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-sky-100 text-sky-800"
                              }`}
                            >
                              {sr.type}
                            </span>
                            <span className="text-sm font-bold text-slate-900">
                              {sr.subject}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                sr.status === "RESOLVED"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : sr.status === "IN_PROGRESS"
                                  ? "bg-sky-50 text-sky-700 border border-sky-200"
                                  : "bg-amber-50 text-amber-800 border border-amber-200"
                              }`}
                            >
                              {sr.status === "RESOLVED"
                                ? "Selesai"
                                : sr.status === "IN_PROGRESS"
                                ? "Diproses"
                                : "Menunggu"}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            <strong>{sr.business.businessName}</strong> (
                            {sr.business.ownerName} • {sr.business.regency} •{" "}
                            {sr.business.user?.phone || "-"})
                          </div>
                        </div>

                        {sr.business.user?.phone && (
                          <a
                            href={`https://wa.me/${sr.business.user.phone
                              .replace(/\D/g, "")
                              .replace(/^0/, "62")}?text=${encodeURIComponent(
                              `Halo ${sr.business.ownerName} (${sr.business.businessName}), menindaklanjuti ${sr.type} di AKUIFER perihal "${sr.subject}": `
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Hubungi WA
                          </a>
                        )}
                      </div>

                      <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                        {sr.message}
                      </div>

                      {sr.adminReply && (
                        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-950">
                          <strong>Tanggapan Admin:</strong> {sr.adminReply}
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          type="text"
                          value={replyText[sr.id] || ""}
                          onChange={(e) =>
                            setReplyText({
                              ...replyText,
                              [sr.id]: e.target.value,
                            })
                          }
                          placeholder="Tulis tanggapan resmi Admin untuk pelaku usaha..."
                          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={replyingId === sr.id}
                            onClick={() =>
                              handleReplyService(sr.id, "IN_PROGRESS")
                            }
                            className="rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
                          >
                            Diproses
                          </button>
                          <button
                            type="button"
                            disabled={replyingId === sr.id}
                            onClick={() =>
                              handleReplyService(sr.id, "RESOLVED")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Kirim &amp; Selesai
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <NpatSimulator />
          </div>
        )}

        {/* TAB 6: EVALUASI DEBIT VS IZIN & LAPORAN TRIWULAN ESDM - BAPENDA */}
        {activeTab === "evaluasi" && evaluation && (
          <div className="space-y-6">
            {/* Header & Quarter Filter */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                    AKUIFER — Evaluasi Terpadu ESDM &amp; Bapenda Provinsi
                    Sulawesi Barat
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
                    Laporan Triwulan {evaluation.quarter} Tahun{" "}
                    {evaluation.year} (
                    {MONTH_NAMES_ID[evaluation.quarterMonths[0] - 1]} –{" "}
                    {MONTH_NAMES_ID[evaluation.quarterMonths[2] - 1]})
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 print:hidden">
                  <select
                    value={quarter}
                    onChange={(e) => setQuarter(Number(e.target.value))}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value={1}>Triwulan I (Jan–Mar)</option>
                    <option value={2}>Triwulan II (Apr–Jun)</option>
                    <option value={3}>Triwulan III (Jul–Sep)</option>
                    <option value={4}>Triwulan IV (Okt–Des)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    Cetak / PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleExportQuarterlyCsv}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    Ekspor CSV Triwulan
                  </button>
                </div>
              </div>

              {/* Quarterly KPI Summary */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">
                    Realisasi Debit Triwulan
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-sky-800">
                    {evaluation.summary.totalQuarterlyDebitM3.toLocaleString(
                      "id-ID"
                    )}{" "}
                    m³
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Kuota Izin:{" "}
                    {evaluation.summary.totalQuarterlyQuotaM3.toLocaleString(
                      "id-ID"
                    )}{" "}
                    m³
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">
                    Realisasi Pajak / NPAT Terverifikasi
                  </div>
                  <div className="mt-1 text-xl font-extrabold text-emerald-700">
                    {formatRp(evaluation.summary.totalQuarterlyTaxRp)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Rekap setoran Bapenda Q{evaluation.quarter}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">
                    Distribusi Kepatuhan Q{evaluation.quarter}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2.5 text-sm font-bold">
                    <span className="text-emerald-600">
                      {evaluation.summary.patuhCount} Hijau
                    </span>
                    <span className="text-amber-600">
                      {evaluation.summary.peringatanCount} Kuning
                    </span>
                    <span className="text-rose-600">
                      {evaluation.summary.tidakPatuhCount} Merah
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Dari {evaluation.summary.totalWP} pelaku usaha aktif
                  </div>
                </div>

                <div className="rounded-xl bg-rose-50 border border-rose-200 p-4">
                  <div className="text-xs font-semibold text-rose-700">
                    Debit Melebihi Izin
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-rose-700">
                    {evaluation.summary.exceededCount} Usaha
                  </div>
                  <div className="text-[11px] text-rose-600 mt-0.5">
                    Prioritas inspeksi ESDM
                  </div>
                </div>
              </div>

              {/* Mobile Card View (Evaluasi Triwulan) */}
              <div className="md:hidden space-y-3 print:hidden">
                {evaluation.rows.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900">
                          {r.businessName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {r.regency} • {r.catZone || "-"}
                        </div>
                      </div>
                      <ComplianceLevelBadge
                        level={r.complianceLevel}
                        color={r.statusColor}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-white border border-slate-200 p-2 text-[11px]">
                      <div>
                        <div className="text-slate-400">Debit vs Izin</div>
                        <div
                          className={`font-bold ${
                            r.isDebitExceeded ? "text-rose-700" : "text-slate-800"
                          }`}
                        >
                          {r.debitStatusLabel}
                        </div>
                        <div className="text-slate-500">
                          Q{evaluation.quarter}: {r.quarterlyDebitM3} m³
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-slate-400">
                          NPAT/Pajak Q{evaluation.quarter}
                        </div>
                        <div className="font-bold text-emerald-700">
                          {formatRp(r.quarterlyTaxRp)}
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <strong>Rekomendasi:</strong>{" "}
                      {r.recommendations.join(" • ")}
                    </div>
                  </div>
                ))}
              </div>

              {/* Evaluasi Debit vs Izin + Rekomendasi Tindak Lanjut Table */}
              <div className="hidden md:block print:block overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-3.5 py-3">Pelaku Usaha &amp; CAT</th>
                      <th className="px-3.5 py-3">Evaluasi Debit vs Izin</th>
                      <th className="px-3.5 py-3 text-right">
                        NPAT/Pajak Q{evaluation.quarter}
                      </th>
                      <th className="px-3.5 py-3">Status &amp; Alasan</th>
                      <th className="px-3.5 py-3">Rekomendasi Tindak Lanjut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {evaluation.rows.map((r) => (
                      <tr key={r.id} className="align-top hover:bg-slate-50/60">
                        <td className="px-3.5 py-3">
                          <div className="font-bold text-slate-900">
                            {r.businessName}
                          </div>
                          <div className="text-slate-500">
                            {r.regency} • {r.catZone || "-"}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {r.permitNumber || "No. Izin belum diisi"}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 min-w-[180px]">
                          <div
                            className={`font-bold ${
                              r.isDebitExceeded
                                ? "text-rose-700"
                                : "text-slate-800"
                            }`}
                          >
                            {r.debitStatusLabel}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Debit Q{evaluation.quarter}:{" "}
                            <strong>{r.quarterlyDebitM3} m³</strong>
                            {r.monthlyQuotaM3
                              ? ` (Kuota/bln: ${r.monthlyQuotaM3} m³)`
                              : ""}
                          </div>
                          {r.utilizationPct !== null && (
                            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  r.isDebitExceeded
                                    ? "bg-rose-500"
                                    : r.utilizationPct >= 85
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                                }`}
                                style={{
                                  width: `${Math.min(100, r.utilizationPct)}%`,
                                }}
                              />
                            </div>
                          )}
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap font-bold text-slate-800">
                          {formatRp(r.quarterlyTaxRp)}
                        </td>
                        <td className="px-3.5 py-3 max-w-[220px] space-y-1">
                          <ComplianceLevelBadge
                            level={r.complianceLevel}
                            color={r.statusColor}
                          />
                          <ul className="text-[11px] text-slate-600 space-y-0.5">
                            {r.reasons.slice(0, 2).map((reason) => (
                              <li key={reason}>• {reason}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="px-3.5 py-3 max-w-[260px]">
                          <ul className="text-[11px] text-slate-700 space-y-1">
                            {r.recommendations.map((rec) => (
                              <li key={rec}>• {rec}</li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: PENGATURAN AKUN ADMIN */}
        {activeTab === "settings" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pengaturan Profil &amp; Keamanan Akun Admin
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ubah nama tampilan, alamat email/nomor HP login, atau ganti
                password akun Admin AKUIFER Anda.
              </p>
            </div>
            <AccountSettingsPanel
              onProfileUpdated={(u) => {
                setDisplayAdminName(u.fullName);
                showToast("Profil Admin berhasil diperbarui.");
              }}
            />
          </div>
        )}
      </main>

      {selectedWpId && (
        <WpDetailModal
          businessId={selectedWpId}
          month={month}
          year={year}
          onClose={() => setSelectedWpId(null)}
          onChanged={() => loadData()}
          onSendReminder={handleSendPermitReminder}
        />
      )}

      {showAddWpModal && (
        <WpFormModal
          onClose={() => setShowAddWpModal(false)}
          onSuccess={(msg) => {
            setShowAddWpModal(false);
            showToast(msg);
            loadData();
          }}
        />
      )}

      {baModalOpen && (
        <BeritaAcaraModal
          targetWp={baTargetWp}
          defaultRegency={filterRegency}
          totalWpCount={overview.stats.totalWP}
          onClose={() => {
            setBaModalOpen(false);
            setBaTargetWp(null);
          }}
        />
      )}
    </div>
  );
}
