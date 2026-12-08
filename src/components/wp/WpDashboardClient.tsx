"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Droplets,
  Bell,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Building2,
  Calendar,
  ExternalLink,
  Plus,
  RefreshCw,
  MapPin,
  Save,
  Map as MapIcon,
  HandHelping,
  Send,
  Gauge,
  Menu,
  X,
  Settings,
} from "lucide-react";
import {
  ComplianceLevelBadge,
  PermitStatusPill,
  ReportStatusBadge,
  ScoreRing,
} from "@/components/ComplianceBadge";
import { ReportFormModal } from "@/components/wp/ReportFormModal";
import { NpatSimulator } from "@/components/NpatSimulator";
import { AccountSettingsPanel } from "@/components/AccountSettingsPanel";
import {
  formatDateID,
  getCategoryLabel,
  INDICATORS_OVER_10,
  MONTH_NAMES_ID,
  type ComplianceScoreResult,
  type ReportIndicatorType,
} from "@/lib/scoring";
import {
  REGENCY_LIST,
  SULBAR_PROVINCE,
  SULBAR_REGENCIES,
} from "@/lib/sulbar-regions";
import { CAT_ZONE_OPTIONS } from "@/lib/cat-zones";

const AkuiferMap = dynamic(
  () => import("@/components/AkuiferMap").then((m) => m.AkuiferMap),
  { ssr: false }
);

interface WpDashboardData {
  user: {
    id: string;
    email: string;
    phone: string;
    fullName: string;
  };
  business: {
    id: string;
    businessName: string;
    ownerName: string;
    province: string;
    regency: string;
    district: string;
    addressDetail: string;
    category: string;
    permitNumber: string | null;
    permitDebitM3PerDay: number | null;
    permitDate: string;
    permitExpiryDate: string;
    latitude: number | null;
    longitude: number | null;
    catZone: string | null;
  };
  score: ComplianceScoreResult;
  reports: Array<{
    id: string;
    indicatorType: string;
    periodMonth: number;
    periodYear: number;
    reportDate: string;
    summaryText: string;
    status: string;
    adminNotes: string | null;
    attachmentUrl: string | null;
    attachmentName: string | null;
    createdAt: string;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    type: string;
    isRead: boolean;
    createdAt: string;
  }>;
}

interface ServiceRequestItem {
  id: string;
  type: "KONSULTASI" | "KEBERATAN";
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

const CURRENT_YEAR = new Date().getFullYear();

export function WpDashboardClient() {
  const router = useRouter();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(CURRENT_YEAR);
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "map" | "fasilitasi" | "history" | "profile" | "settings"
  >("dashboard");
  const [data, setData] = useState<WpDashboardData | null>(null);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequestItem[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalIndicator, setModalIndicator] =
    useState<ReportIndicatorType | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Fasilitasi form state
  const [reqType, setReqType] = useState<"KONSULTASI" | "KEBERATAN">(
    "KONSULTASI"
  );
  const [reqSubject, setReqSubject] = useState("");
  const [reqMessage, setReqMessage] = useState("");
  const [submittingReq, setSubmittingReq] = useState(false);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    businessName: "",
    ownerName: "",
    phone: "",
    regency: REGENCY_LIST[0],
    district: "",
    addressDetail: "",
    permitNumber: "",
    permitDebitM3PerDay: "",
    permitDate: "",
    permitExpiryDate: "",
    catZone: CAT_ZONE_OPTIONS[0],
    latitude: "",
    longitude: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, svcRes] = await Promise.all([
        fetch(`/api/wp/dashboard?month=${month}&year=${year}`, {
          cache: "no-store",
        }),
        fetch("/api/wp/services", { cache: "no-store" }),
      ]);
      if (dashRes.status === 401) {
        router.push("/login");
        return;
      }
      const json: WpDashboardData = await dashRes.json();
      setData(json);
      if (svcRes.ok) {
        const svcJson = await svcRes.json();
        setServiceRequests(svcJson.requests || []);
      }
      setProfileForm({
        businessName: json.business.businessName,
        ownerName: json.business.ownerName,
        phone: json.user.phone,
        regency: json.business.regency,
        district: json.business.district,
        addressDetail: json.business.addressDetail,
        permitNumber: json.business.permitNumber || "",
        permitDebitM3PerDay:
          json.business.permitDebitM3PerDay !== null
            ? String(json.business.permitDebitM3PerDay)
            : "",
        permitDate: json.business.permitDate.slice(0, 10),
        permitExpiryDate: json.business.permitExpiryDate.slice(0, 10),
        catZone: json.business.catZone || CAT_ZONE_OPTIONS[0],
        latitude:
          json.business.latitude !== null ? String(json.business.latitude) : "",
        longitude:
          json.business.longitude !== null
            ? String(json.business.longitude)
            : "",
      });
    } finally {
      setLoading(false);
    }
  }, [month, year, router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function showToastMessage(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function markAllNotifRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    loadDashboard();
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/wp/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const json = await res.json();
      if (!res.ok) {
        showToastMessage(json.error || "Gagal menyimpan profil.");
      } else {
        showToastMessage(
          "Profil usaha, izin, dan koordinat sumur berhasil diperbarui."
        );
        await loadDashboard();
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSubmitServiceRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!reqSubject.trim() || !reqMessage.trim()) return;
    setSubmittingReq(true);
    try {
      const res = await fetch("/api/wp/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: reqType,
          subject: reqSubject,
          message: reqMessage,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToastMessage(json.error || "Gagal mengirim permohonan.");
      } else {
        showToastMessage(json.message);
        setReqSubject("");
        setReqMessage("");
        await loadDashboard();
      }
    } finally {
      setSubmittingReq(false);
    }
  }

  if (loading && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />
          Memuat Portal AKUIFER...
        </div>
      </div>
    );
  }

  if (!data) return null;

  const unreadCount = data.notifications.filter((n) => !n.isRead).length;
  const permitEval = data.score.permitEvaluation;
  const debitEval = data.score.debitEvaluation;

  const wpTabs = [
    { id: "dashboard" as const, label: "Kepatuhan & Skor", icon: CheckCircle2 },
    { id: "map" as const, label: "Peta CAT & Sumur", icon: MapIcon },
    { id: "fasilitasi" as const, label: "Fasilitasi & NPAT", icon: HandHelping },
    {
      id: "history" as const,
      label: `Riwayat Laporan (${data.reports.length})`,
      icon: FileText,
    },
    { id: "profile" as const, label: "Profil & Izin", icon: Building2 },
    { id: "settings" as const, label: "Pengaturan Akun", icon: Settings },
  ];
  const currentTabObj = wpTabs.find((t) => t.id === activeTab) || wpTabs[0];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col overflow-x-hidden">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-600 text-white">
              <Droplets className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold tracking-wide text-sky-700">
                  AKUIFER
                </span>
                <span className="hidden sm:inline text-[11px] text-slate-400">
                  • Patuh, Mudah, Terjaga
                </span>
              </div>
              <div className="truncate text-sm font-bold text-slate-900">
                {data.business.businessName}
              </div>
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                <span className="truncate">
                  {data.business.regency}, {SULBAR_PROVINCE}
                </span>
                <span>•</span>
                <span className="font-semibold text-teal-700">
                  {getCategoryLabel(data.business.category)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifPanel((p) => !p);
                  setMobileMenuOpen(false);
                }}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
                title="Notifikasi"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifPanel && (
                <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl z-40">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-2.5">
                    <span className="text-sm font-bold text-slate-900">
                      Notifikasi ({unreadCount} baru)
                    </span>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotifRead}
                          className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                        >
                          Tandai dibaca
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowNotifPanel(false)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {data.notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">
                        Belum ada notifikasi.
                      </p>
                    ) : (
                      data.notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-3 text-xs ${
                            n.isRead
                              ? "border-slate-100 bg-slate-50/50 text-slate-600"
                              : n.type === "PERMIT_EXPIRED" ||
                                n.type === "REPORT_REJECTED"
                              ? "border-rose-200 bg-rose-50 text-rose-900"
                              : n.type === "PERMIT_WARNING"
                              ? "border-amber-200 bg-amber-50 text-amber-900"
                              : "border-sky-200 bg-sky-50 text-sky-900"
                          }`}
                        >
                          <div className="font-bold">{n.title}</div>
                          <p className="mt-1 leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Desktop Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>

            {/* Mobile Hamburger Button (Menu Baris Tiga) */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((p) => !p);
                setShowNotifPanel(false);
              }}
              aria-label="Buka menu navigasi"
              className="md:hidden inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Desktop Navigation Tabs */}
        <div className="hidden md:flex mx-auto max-w-6xl px-6 gap-1 border-t border-slate-100">
          {wpTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? "border-sky-700 text-sky-700"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Mobile Active Section Strip */}
        <div className="md:hidden flex items-center justify-between border-t border-slate-100 bg-slate-50/90 px-3.5 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-sky-800">
            <currentTabObj.icon className="h-3.5 w-3.5" />
            {currentTabObj.label}
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((p) => !p)}
            className="text-[11px] font-semibold text-slate-600 underline cursor-pointer"
          >
            {mobileMenuOpen ? "Tutup Menu" : "Ganti Menu"}
          </button>
        </div>

        {/* Mobile Slide-Down Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-3.5 py-3 shadow-lg space-y-1.5">
            <div className="px-2 pb-1.5 text-[11px] text-slate-500 border-b border-slate-100">
              {data.business.regency} • {getCategoryLabel(data.business.category)}
            </div>
            {wpTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
                    active
                      ? "bg-sky-50 text-sky-800 border border-sky-200"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Keluar dari Akun
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-4 sm:px-6 sm:py-6 space-y-5 sm:space-y-6">
        {toast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-xs">
            {toast}
          </div>
        )}

        {/* Permit 6-Month / Expired Warning Banner */}
        {permitEval.needsWarning && (
          <div
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 shadow-xs ${
              permitEval.status === "EXPIRED"
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className={`h-6 w-6 shrink-0 mt-0.5 ${
                  permitEval.status === "EXPIRED"
                    ? "text-rose-600"
                    : "text-amber-600"
                }`}
              />
              <div>
                <h2 className="text-sm font-bold">
                  {permitEval.status === "EXPIRED"
                    ? "PERINGATAN MERAH: Izin Pengusahaan Air Tanah Telah Mati!"
                    : "PERINGATAN KUNING (≤ 6 Bulan): Masa Berlaku Izin Segera Berakhir"}
                </h2>
                <p className="text-xs mt-1 leading-relaxed">
                  Izin Anda berlaku hingga{" "}
                  <strong>{formatDateID(data.business.permitExpiryDate)}</strong>{" "}
                  ({permitEval.label}). Gunakan menu <strong>Fasilitasi</strong>{" "}
                  jika memerlukan konsultasi perpanjangan izin atau perbarui
                  tanggal izin di menu <strong>Profil &amp; Izin</strong>.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("fasilitasi")}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Konsultasi Izin
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className={`rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer ${
                  permitEval.status === "EXPIRED"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                Perbarui Izin
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: KEPATUHAN & SKOR */}
        {activeTab === "dashboard" && (
          <>
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col items-center text-center justify-center">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
                  Status &amp; Skor Kepatuhan — {MONTH_NAMES_ID[month - 1]}{" "}
                  {year}
                </div>
                <ScoreRing
                  score={data.score.totalScore}
                  color={data.score.statusColor}
                  size={148}
                />
                <div className="mt-4">
                  <ComplianceLevelBadge
                    level={data.score.complianceLevel}
                    color={data.score.statusColor}
                  />
                </div>
                {/* Explicit Reasons Box */}
                <div
                  className={`mt-4 w-full rounded-xl border p-3 text-left text-xs ${
                    data.score.statusColor === "green"
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : data.score.statusColor === "yellow"
                      ? "border-amber-200 bg-amber-50/70 text-amber-950"
                      : "border-rose-200 bg-rose-50/70 text-rose-900"
                  }`}
                >
                  <div className="font-bold mb-1">Alasan Status Kepatuhan:</div>
                  <ul className="space-y-1">
                    {data.score.reasons.map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Periode Penilaian Kepatuhan
                      </h2>
                      <p className="text-xs text-slate-500">
                        Zona: <strong>{data.business.catZone || "CAT Sulawesi Barat"}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={month}
                        onChange={(e) => setMonth(Number(e.target.value))}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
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
                        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                      >
                        {[CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1].map(
                          (y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                      <div className="text-xs text-slate-500">
                        Indikator Terpenuhi
                      </div>
                      <div className="mt-1 text-2xl font-bold text-emerald-700">
                        {data.score.verifiedCount} /{" "}
                        {data.score.indicators.length}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                      <div className="text-xs text-slate-500">
                        Menunggu Verifikasi
                      </div>
                      <div className="mt-1 text-2xl font-bold text-amber-600">
                        {data.score.pendingCount}
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                      <div className="text-xs text-slate-500">
                        Kategori Debit
                      </div>
                      <div className="mt-1 text-sm font-bold text-sky-800">
                        {data.business.category === "OVER_10"
                          ? "> 10 m³/hari"
                          : "≤ 10 m³/hari"}
                      </div>
                    </div>
                  </div>

                  {/* Evaluasi Debit vs Izin */}
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                        <Gauge className="h-4 w-4 text-sky-600" />
                        Evaluasi Debit vs Kuota Izin Bulanan
                      </span>
                      <span
                        className={`font-bold ${
                          debitEval.isExceeded
                            ? "text-rose-700"
                            : debitEval.isNearLimit
                            ? "text-amber-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {debitEval.statusLabel}
                      </span>
                    </div>
                    {debitEval.monthlyQuotaM3 && (
                      <div className="mt-2">
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span>
                            Realisasi: {debitEval.reportedDebitM3 ?? 0} m³
                          </span>
                          <span>
                            Kuota Izin: {debitEval.monthlyQuotaM3} m³/bln
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${
                              debitEval.isExceeded
                                ? "bg-rose-500"
                                : debitEval.isNearLimit
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                            }`}
                            style={{
                              width: `${Math.min(
                                100,
                                debitEval.utilizationPct || 0
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <Calendar className="h-4 w-4 text-sky-600" />
                    <span>
                      Masa Berlaku Izin:{" "}
                      <strong>
                        {formatDateID(data.business.permitDate)} –{" "}
                        {formatDateID(data.business.permitExpiryDate)}
                      </strong>
                    </span>
                  </div>
                  <PermitStatusPill
                    status={permitEval.status}
                    label={permitEval.label}
                  />
                </div>
              </div>
            </div>

            {/* Indicator Checklist */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-5">
                <h2 className="text-base font-bold text-slate-900">
                  Daftar Kewajiban &amp; Rincian Skor (
                  {data.score.indicators.length} Indikator)
                </h2>
                <p className="text-xs text-slate-500">
                  Unggah laporan dan bukti untuk setiap indikator agar
                  diverifikasi oleh Admin AKUIFER.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {data.score.indicators.map((ind) => {
                  const isAutoPermit = ind.key === "PERMIT_VALIDITY";
                  const pct = Math.round((ind.earnedScore / ind.maxScore) * 100);
                  return (
                    <div
                      key={ind.key}
                      className="rounded-xl border border-slate-200 p-4 hover:border-sky-300 transition flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {ind.label}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <ReportStatusBadge status={ind.status} />
                          <span className="text-xs font-semibold text-slate-500">
                            Bobot: {ind.earnedScore} / {ind.maxScore} poin
                          </span>
                        </div>

                        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all ${
                              pct === 100
                                ? "bg-emerald-500"
                                : pct > 0
                                ? "bg-amber-500"
                                : "bg-slate-300"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        {ind.latestReport && (
                          <div className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                            <div className="font-semibold">
                              Ringkasan: {ind.latestReport.summaryText}
                            </div>
                            {ind.latestReport.adminNotes && (
                              <div className="mt-1 text-slate-600">
                                Catatan Admin:{" "}
                                <span className="italic">
                                  {ind.latestReport.adminNotes}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="text-[11px] font-medium text-slate-500">
                          {ind.frequency === "MONTHLY"
                            ? "Wajib lapor setiap bulan"
                            : ind.frequency === "PERIODIC_6M"
                            ? "Wajib uji berkala (per 6–12 bulan)"
                            : ind.frequency === "FACILITY"
                            ? "Verifikasi fasilitas fisik"
                            : "Otomatis dari masa berlaku izin"}
                        </span>

                        {!isAutoPermit ? (
                          <button
                            type="button"
                            onClick={() =>
                              setModalIndicator(ind.key as ReportIndicatorType)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 transition cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {ind.status === "REJECTED"
                              ? "Kirim Ulang"
                              : ind.status === "APPROVED"
                              ? "Perbarui"
                              : "Lapor Sekarang"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveTab("profile")}
                            className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                          >
                            Lihat Izin
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* TAB 2: PETA CAT & SUMUR */}
        {activeTab === "map" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Peta Cekungan Air Tanah (CAT) &amp; Lokasi Sumur Usaha
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Menampilkan zona Cekungan Air Tanah Provinsi Sulawesi Barat serta
                posisi titik sumur usaha Anda. Anda dapat memperbarui koordinat
                di menu Profil &amp; Izin.
              </p>
            </div>

            <AkuiferMap
              height="460px"
              wells={[
                {
                  id: data.business.id,
                  businessName: data.business.businessName,
                  ownerName: data.business.ownerName,
                  regency: data.business.regency,
                  district: data.business.district,
                  category: data.business.category,
                  catZone: data.business.catZone,
                  latitude: data.business.latitude,
                  longitude: data.business.longitude,
                  totalScore: data.score.totalScore,
                  complianceLevel: data.score.complianceLevel,
                  statusColor: data.score.statusColor,
                  reasons: data.score.reasons,
                  debitLabel: data.score.debitEvaluation.statusLabel,
                },
              ]}
            />
          </div>
        )}

        {/* TAB 3: FASILITASI (SIMULASI NPAT, KONSULTASI/KEBERATAN, PANDUAN) */}
        {activeTab === "fasilitasi" && (
          <div className="space-y-6">
            {/* Layanan Konsultasi & Pengajuan Keberatan */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">
                  Layanan Konsultasi &amp; Pengajuan Keberatan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 mb-4">
                  Sampaikan pertanyaan teknis perizinan/sumur resapan atau ajukan
                  keberatan perhitungan debit/NPAT kepada Admin ESDM–Bapenda.
                </p>

                <form onSubmit={handleSubmitServiceRequest} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Jenis Layanan
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(["KONSULTASI", "KEBERATAN"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setReqType(t)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                            reqType === t
                              ? t === "KEBERATAN"
                                ? "border-amber-500 bg-amber-50 text-amber-900"
                                : "border-sky-600 bg-sky-50 text-sky-900"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          {t === "KONSULTASI"
                            ? "Layanan Konsultasi"
                            : "Pengajuan Keberatan"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Judul / Perihal *
                    </label>
                    <input
                      type="text"
                      required
                      value={reqSubject}
                      onChange={(e) => setReqSubject(e.target.value)}
                      placeholder={
                        reqType === "KEBERATAN"
                          ? "Misal: Keberatan selisih pembacaan debit bulan ini"
                          : "Misal: Konsultasi perpanjangan SIPA & sumur resapan"
                      }
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Uraian Lengkap *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={reqMessage}
                      onChange={(e) => setReqMessage(e.target.value)}
                      placeholder="Jelaskan detail pertanyaan atau dasar pengajuan keberatan Anda..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReq}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submittingReq ? "Mengirim..." : "Kirim Permohonan"}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900 mb-1">
                  Riwayat Konsultasi &amp; Keberatan ({serviceRequests.length})
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Pantau tanggapan resmi dari Admin AKUIFER Sulawesi Barat.
                </p>

                {serviceRequests.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-xs text-slate-500">
                    Belum ada permohonan konsultasi atau keberatan yang dikirim.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {serviceRequests.map((sr) => (
                      <div
                        key={sr.id}
                        className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 font-bold ${
                                sr.type === "KEBERATAN"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-sky-100 text-sky-800"
                              }`}
                            >
                              {sr.type}
                            </span>
                            <span className="font-bold text-slate-900">
                              {sr.subject}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${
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
                        <p className="text-slate-600">{sr.message}</p>
                        {sr.adminReply && (
                          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-emerald-950">
                            <strong>Tanggapan Admin:</strong> {sr.adminReply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Simulasi NPAT + Panduan */}
            <NpatSimulator />
          </div>
        )}

        {/* TAB 4: RIWAYAT LAPORAN */}
        {activeTab === "history" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">
              Riwayat Pelaporan Wajib Pajak
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Seluruh laporan yang Anda kirim beserta status verifikasi dan
              catatan dari Admin.
            </p>

            {data.reports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">
                Belum ada laporan yang dikirim. Mulai lapor dari menu Kepatuhan
                &amp; Skor.
              </div>
            ) : (
              <>
                {/* Mobile Card View */}
                <div className="md:hidden space-y-3">
                  {data.reports.map((rep) => {
                    const def = INDICATORS_OVER_10.find(
                      (i) => i.key === rep.indicatorType
                    );
                    return (
                      <div
                        key={rep.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900">
                              {def?.shortLabel || rep.indicatorType}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {MONTH_NAMES_ID[rep.periodMonth - 1]}{" "}
                              {rep.periodYear}
                            </div>
                          </div>
                          <ReportStatusBadge status={rep.status} />
                        </div>
                        <div className="text-slate-700">{rep.summaryText}</div>
                        {rep.adminNotes && (
                          <div className="rounded-lg bg-white border border-slate-200 p-2 text-[11px] text-slate-600">
                            <strong>Catatan Admin:</strong> {rep.adminNotes}
                          </div>
                        )}
                        {rep.attachmentUrl && (
                          <a
                            href={rep.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                          >
                            Lihat Bukti Lampiran
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                        <th className="py-3 pr-4">Indikator</th>
                        <th className="py-3 px-4">Periode</th>
                        <th className="py-3 px-4">Ringkasan Data</th>
                        <th className="py-3 px-4">Bukti</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 pl-4">Catatan Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.reports.map((rep) => {
                        const def = INDICATORS_OVER_10.find(
                          (i) => i.key === rep.indicatorType
                        );
                        return (
                          <tr key={rep.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 pr-4 font-semibold text-slate-900">
                              {def?.shortLabel || rep.indicatorType}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                              {MONTH_NAMES_ID[rep.periodMonth - 1]}{" "}
                              {rep.periodYear}
                            </td>
                            <td className="py-3.5 px-4 text-slate-700">
                              {rep.summaryText}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {rep.attachmentUrl ? (
                                <a
                                  href={rep.attachmentUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
                                >
                                  Lihat File
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  Tidak ada
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <ReportStatusBadge status={rep.status} />
                            </td>
                            <td className="py-3.5 pl-4 text-xs text-slate-600 max-w-xs">
                              {rep.adminNotes || (
                                <span className="inline-flex items-center gap-1 text-slate-400">
                                  <Clock className="h-3 w-3" /> -
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 5: PROFIL, IZIN & KOORDINAT SUMUR */}
        {activeTab === "profile" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs max-w-3xl">
            <h2 className="text-base font-bold text-slate-900">
              Profil Usaha, Masa Berlaku Izin &amp; Koordinat Sumur
            </h2>
            <p className="text-xs text-slate-500 mt-1 mb-6">
              Perbarui informasi kontak, alamat usaha (Sulawesi Barat), zona CAT,
              koordinat sumur, atau perpanjangan masa berlaku izin Anda.
            </p>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Usaha
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.businessName}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        businessName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Pemilik Usaha
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.ownerName}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        ownerName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Login (Tetap)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={data.user.email}
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor HP / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, phone: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                  <MapPin className="h-4 w-4 text-sky-600" />
                  Alamat &amp; Lokasi Sumur — Provinsi {SULBAR_PROVINCE}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kabupaten
                    </label>
                    <select
                      value={profileForm.regency}
                      onChange={(e) => {
                        const r = e.target.value;
                        const firstDist = SULBAR_REGENCIES[r]?.[0] || "";
                        setProfileForm({
                          ...profileForm,
                          regency: r,
                          district: firstDist,
                        });
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {REGENCY_LIST.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kecamatan
                    </label>
                    <select
                      value={profileForm.district}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          district: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {(SULBAR_REGENCIES[profileForm.regency] || []).map((d) => (
                        <option key={d} value={d}>
                          Kec. {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alamat Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.addressDetail}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        addressDetail: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Zona CAT
                    </label>
                    <select
                      value={profileForm.catZone}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          catZone: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      {CAT_ZONE_OPTIONS.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Latitude Sumur
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={profileForm.latitude}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          latitude: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Longitude Sumur
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={profileForm.longitude}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          longitude: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor Izin (SIPA / SIPAT)
                  </label>
                  <input
                    type="text"
                    value={profileForm.permitNumber}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        permitNumber: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Debit Izin (m³/hari)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={profileForm.permitDebitM3PerDay}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        permitDebitM3PerDay: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Terbit Izin
                  </label>
                  <input
                    type="date"
                    required
                    value={profileForm.permitDate}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        permitDate: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Masa Berlaku Izin (Tanggal Berakhir)
                  </label>
                  <input
                    type="date"
                    required
                    value={profileForm.permitExpiryDate}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        permitExpiryDate: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  {savingProfile ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 6: PENGATURAN AKUN (UBAH PROFIL LOGIN & PASSWORD) */}
        {activeTab === "settings" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pengaturan Akun &amp; Password
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbarui nama pemilik, email/nomor HP login, atau ubah password
                akun AKUIFER Anda.
              </p>
            </div>
            <AccountSettingsPanel
              onProfileUpdated={() => {
                showToastMessage("Pengaturan akun berhasil disimpan.");
                loadDashboard();
              }}
            />
          </div>
        )}
      </main>

      {modalIndicator && (
        <ReportFormModal
          indicatorType={modalIndicator}
          category={data.business.category}
          defaultMonth={month}
          defaultYear={year}
          onClose={() => setModalIndicator(null)}
          onSuccess={() => {
            setModalIndicator(null);
            showToastMessage(
              "Laporan berhasil dikirim! Menunggu verifikasi dari Admin AKUIFER."
            );
            loadDashboard();
          }}
        />
      )}
    </div>
  );
}
