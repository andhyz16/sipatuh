"use client";

import React, { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";
import {
  ComplianceLevelBadge,
  PermitStatusPill,
  ReportStatusBadge,
  ScoreRing,
} from "@/components/ComplianceBadge";
import { ReportFormModal } from "@/components/wp/ReportFormModal";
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

const CURRENT_YEAR = new Date().getFullYear();

export function WpDashboardClient() {
  const router = useRouter();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(CURRENT_YEAR);
  const [activeTab, setActiveTab] = useState<"dashboard" | "history" | "profile">(
    "dashboard"
  );
  const [data, setData] = useState<WpDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [modalIndicator, setModalIndicator] =
    useState<ReportIndicatorType | null>(null);
  const [toast, setToast] = useState<string | null>(null);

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
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/wp/dashboard?month=${month}&year=${year}`,
        { cache: "no-store" }
      );
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const json: WpDashboardData = await res.json();
      setData(json);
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
        showToastMessage("Profil usaha dan masa berlaku izin diperbarui.");
        await loadDashboard();
      }
    } finally {
      setSavingProfile(false);
    }
  }

  if (loading && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />
          Memuat Portal Wajib Pajak...
        </div>
      </div>
    );
  }

  if (!data) return null;

  const unreadCount = data.notifications.filter((n) => !n.isRead).length;
  const permitEval = data.score.permitEvaluation;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-600 text-white">
              <Droplets className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-slate-900">
                {data.business.businessName}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="truncate">
                  {data.business.regency}, {SULBAR_PROVINCE}
                </span>
                <span>•</span>
                <span className="font-semibold text-sky-700">
                  {getCategoryLabel(data.business.category)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifPanel((p) => !p)}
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
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl z-40">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-2.5">
                    <span className="text-sm font-bold text-slate-900">
                      Notifikasi ({unreadCount} baru)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotifRead}
                        className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                      >
                        Tandai semua dibaca
                      </button>
                    )}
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

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex gap-1 border-t border-slate-100">
          {[
            { id: "dashboard", label: "Ringkasan & Skor", icon: CheckCircle2 },
            {
              id: "history",
              label: `Riwayat Laporan (${data.reports.length})`,
              icon: FileText,
            },
            { id: "profile", label: "Profil & Izin Usaha", icon: Building2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setActiveTab(tab.id as "dashboard" | "history" | "profile")
                }
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition cursor-pointer ${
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
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 space-y-6">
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
                    ? "PERINGATAN KRITIS: Masa Berlaku Izin WP Telah Berakhir!"
                    : "PERINGATAN DINI (≤ 6 Bulan): Masa Berlaku Izin WP Segera Berakhir"}
                </h2>
                <p className="text-xs mt-1 leading-relaxed">
                  Izin pengusahaan air tanah Anda berlaku hingga{" "}
                  <strong>{formatDateID(data.business.permitExpiryDate)}</strong>{" "}
                  ({permitEval.label}). Segera urus perpanjangan izin dan perbarui
                  tanggal masa berlaku di menu{" "}
                  <strong>Profil & Izin Usaha</strong> agar nilai skor kepatuhan
                  tetap maksimal.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer ${
                permitEval.status === "EXPIRED"
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-amber-600 hover:bg-amber-700"
              }`}
            >
              Perbarui Data Izin
            </button>
          </div>
        )}

        {/* TAB 1: DASHBOARD & SKOR */}
        {activeTab === "dashboard" && (
          <>
            {/* Period Filter + Score Summary */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col items-center text-center justify-center">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
                  Nilai Skor Kepatuhan — {MONTH_NAMES_ID[month - 1]} {year}
                </div>
                <ScoreRing score={data.score.totalScore} size={148} />
                <div className="mt-4">
                  <ComplianceLevelBadge level={data.score.complianceLevel} />
                </div>
                <p className="mt-3 text-xs text-slate-500 max-w-xs">
                  Skor dihitung otomatis dari laporan yang telah diverifikasi &
                  disetujui oleh Super Admin Provinsi Sulawesi Barat.
                </p>
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Periode Penilaian Kepatuhan
                      </h2>
                      <p className="text-xs text-slate-500">
                        Pilih bulan & tahun untuk melihat atau mengirim laporan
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

                  <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                        Kategori Usaha
                      </div>
                      <div className="mt-1 text-sm font-bold text-sky-800">
                        {data.business.category === "OVER_10"
                          ? "> 10 m³/hari"
                          : "≤ 10 m³/hari"}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 flex flex-wrap items-center justify-between gap-2">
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

            {/* Indicator Checklist & Action Cards */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Daftar Kewajiban & Rincian Skor ({data.score.indicators.length}{" "}
                    Indikator)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Unggah laporan dan bukti untuk setiap indikator agar diverifikasi
                    oleh Super Admin.
                  </p>
                </div>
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
                        <div className="flex items-start justify-between gap-2">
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
                          </div>
                        </div>

                        {/* Progress bar */}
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

        {/* TAB 2: RIWAYAT LAPORAN */}
        {activeTab === "history" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">
              Riwayat Pelaporan Wajib Pajak
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Seluruh laporan yang Anda kirim beserta status verifikasi dan
              catatan dari Super Admin.
            </p>

            {data.reports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">
                Belum ada laporan yang dikirim. Mulai lapor dari menu Ringkasan &
                Skor.
              </div>
            ) : (
              <div className="overflow-x-auto">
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
                            {MONTH_NAMES_ID[rep.periodMonth - 1]} {rep.periodYear}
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
            )}
          </div>
        )}

        {/* TAB 3: PROFIL & IZIN USAHA */}
        {activeTab === "profile" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs max-w-3xl">
            <h2 className="text-base font-bold text-slate-900">
              Profil Usaha & Masa Berlaku Izin
            </h2>
            <p className="text-xs text-slate-500 mt-1 mb-6">
              Perbarui informasi kontak, alamat usaha (Sulawesi Barat), atau
              perpanjangan masa berlaku izin WP Anda.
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
                  Alamat Usaha — Provinsi {SULBAR_PROVINCE}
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
              "Laporan berhasil dikirim! Menunggu verifikasi dari Super Admin."
            );
            loadDashboard();
          }}
        />
      )}
    </div>
  );
}
