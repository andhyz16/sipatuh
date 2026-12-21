"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  X,
  MapPin,
  Phone,
  Mail,
  Calendar,
  ExternalLink,
  RefreshCw,
  MessageCircle,
  Gauge,
  AlertCircle,
  ClipboardCheck,
  Pencil,
  Trash2,
  Plus,
  Upload,
  FileCheck2,
  Check,
  FileDown,
} from "lucide-react";
import {
  ComplianceLevelBadge,
  PermitStatusPill,
  ReportStatusBadge,
  ScoreRing,
} from "@/components/ComplianceBadge";
import {
  WpFormModal,
  type WpFormInitialData,
} from "@/components/admin/WpFormModal";
import { BeritaAcaraModal } from "@/components/admin/BeritaAcaraModal";
import {
  formatDateID,
  getCategoryLabel,
  INDICATORS_OVER_10,
  MONTH_NAMES_ID,
  type ComplianceScoreResult,
  type ReportIndicatorType,
} from "@/lib/scoring";

interface WpDetailModalProps {
  businessId: string;
  month: number;
  year: number;
  onClose: () => void;
  onChanged?: () => void;
  onSendReminder: (businessId: string, businessName: string) => void;
}

interface DetailResponse {
  business: {
    id: string;
    businessName: string;
    ownerName: string;
    nib: string | null;
    province: string;
    regency: string;
    district: string;
    village: string | null;
    addressDetail: string;
    category: string;
    catZone: string | null;
    latitude: number | null;
    longitude: number | null;
    permitNumber: string | null;
    permitType: string | null;
    permitAuthority: string | null;
    permitDurationYears: number | null;
    registrationNumber: string | null;
    wellCount: number | null;
    wellNumber: string | null;
    purpose: string | null;
    permitDebitM3PerDay: number | null;
    wellDepthM: number | null;
    wellDiameterInch: number | null;
    aquiferDepth: string | null;
    screenDepth: string | null;
    pumpType: string | null;
    pumpDepth: string | null;
    permitDate: string;
    permitExpiryDate: string;
    user: { email: string; phone: string };
    reports: Array<{
      id: string;
      indicatorType: string;
      periodMonth: number;
      periodYear: number;
      summaryText: string;
      status: string;
      adminNotes: string | null;
      attachmentUrl: string | null;
      createdAt: string;
    }>;
  };
  score: ComplianceScoreResult;
}

export function WpDetailModal({
  businessId,
  month,
  year,
  onClose,
  onChanged,
  onSendReminder,
}: WpDetailModalProps) {
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBaModal, setShowBaModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Admin direct compliance entry state
  const [inputIndicator, setInputIndicator] =
    useState<ReportIndicatorType | null>(null);
  const [summaryVal, setSummaryVal] = useState("");
  const [numericVal, setNumericVal] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [savingIndicator, setSavingIndicator] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/wp/${businessId}?month=${month}&year=${year}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        setDetail(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [businessId, month, year]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleDeleteWp() {
    if (!detail) return;
    if (
      !window.confirm(
        `Hapus permanen data WP "${detail.business.businessName}" beserta seluruh riwayat kepatuhannya?`
      )
    ) {
      return;
    }
    setDeleting(true);
    const res = await fetch(`/api/admin/wp/${detail.business.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onChanged?.();
      onClose();
    } else {
      setDeleting(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok) {
        setAttachmentUrl(json.url);
        setAttachmentName(json.fileName);
      }
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleSaveIndicator(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || !inputIndicator) return;
    setSavingIndicator(true);
    setFeedback(null);
    try {
      const details: Record<string, unknown> = {};
      let finalSummary = summaryVal.trim();

      if (inputIndicator === "TAX_PAYMENT" && numericVal) {
        const rp = Number(numericVal);
        if (Number.isFinite(rp)) {
          details.nominalRp = rp;
          if (!finalSummary)
            finalSummary = `Rp ${new Intl.NumberFormat("id-ID").format(rp)} — Lunas`;
        }
      } else if (inputIndicator === "DEBIT_MONTHLY" && numericVal) {
        const vol = Number(numericVal);
        if (Number.isFinite(vol)) {
          details.volumeM3 = vol;
          if (!finalSummary) finalSummary = `${vol} m³`;
        }
      }

      if (!finalSummary) {
        setFeedback("Isi keterangan / nilai indikator terlebih dahulu.");
        setSavingIndicator(false);
        return;
      }

      const res = await fetch(`/api/admin/wp/${detail.business.id}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          indicatorType: inputIndicator,
          periodMonth: month,
          periodYear: year,
          summaryText: finalSummary,
          details,
          attachmentUrl,
          attachmentName,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setInputIndicator(null);
        setSummaryVal("");
        setNumericVal("");
        setAttachmentUrl(null);
        setAttachmentName(null);
        setFeedback(json.message);
        await loadDetail();
        onChanged?.();
      } else {
        setFeedback(json.error || "Gagal menyimpan.");
      }
    } finally {
      setSavingIndicator(false);
    }
  }

  const editInitial: WpFormInitialData | null = detail
    ? {
        id: detail.business.id,
        businessName: detail.business.businessName,
        ownerName: detail.business.ownerName,
        nib: detail.business.nib || "",
        regency: detail.business.regency,
        district: detail.business.district,
        village: detail.business.village || "",
        addressDetail: detail.business.addressDetail,
        permitNumber: detail.business.permitNumber || "",
        permitType: detail.business.permitType || "Penataan",
        permitDate: detail.business.permitDate.slice(0, 10),
        permitExpiryDate: detail.business.permitExpiryDate.slice(0, 10),
        registrationNumber: detail.business.registrationNumber || "",
        wellCount:
          detail.business.wellCount !== null
            ? String(detail.business.wellCount)
            : "1",
        wellNumber: detail.business.wellNumber || "SB-1",
        purpose: detail.business.purpose || "",
        permitDebitM3PerDay:
          detail.business.permitDebitM3PerDay !== null
            ? String(detail.business.permitDebitM3PerDay)
            : "",
        wellDepthM:
          detail.business.wellDepthM !== null
            ? String(detail.business.wellDepthM)
            : "",
        wellDiameterInch:
          detail.business.wellDiameterInch !== null
            ? String(detail.business.wellDiameterInch)
            : "",
        aquiferDepth: detail.business.aquiferDepth || "",
        screenDepth: detail.business.screenDepth || "",
        pumpType: detail.business.pumpType || "Centrifugal",
        pumpDepth: detail.business.pumpDepth || "",
        latitude:
          detail.business.latitude !== null
            ? String(detail.business.latitude)
            : "",
        longitude:
          detail.business.longitude !== null
            ? String(detail.business.longitude)
            : "",
        catZone: detail.business.catZone || "",
        contactPhone: detail.business.user.phone || "",
        contactEmail: detail.business.user.email || "",
      }
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              Detail WP Berizin &amp; Penilaian Kepatuhan — AKUIFER
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 break-words">
              {detail?.business.businessName || "Memuat..."}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {detail && (
              <>
                <button
                  type="button"
                  onClick={() => setShowBaModal(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800 cursor-pointer"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Berita Acara</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-50 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Edit WP</span>
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteWp}
                  title="Hapus WP"
                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {feedback && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
            {feedback}
          </div>
        )}

        {loading || !detail ? (
          <div className="flex items-center justify-center py-16 text-sm text-slate-500 gap-2">
            <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />
            Memuat data detail Pelaku Usaha...
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Top summary */}
            <div className="grid gap-4 sm:grid-cols-12 items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="sm:col-span-4 flex flex-col items-center">
                <ScoreRing
                  score={detail.score.totalScore}
                  color={detail.score.statusColor}
                  size={118}
                />
                <div className="mt-2.5">
                  <ComplianceLevelBadge
                    level={detail.score.complianceLevel}
                    color={detail.score.statusColor}
                  />
                </div>
              </div>
              <div className="sm:col-span-8 space-y-2 text-xs text-slate-700">
                <div className="text-sm font-bold text-slate-900">
                  Pemilik: {detail.business.ownerName}
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-sky-600 shrink-0 mt-0.5" />
                  <span>
                    {[
                      detail.business.addressDetail,
                      detail.business.village
                        ? `Desa/Kel. ${detail.business.village}`
                        : "",
                      `Kec. ${detail.business.district}`,
                      detail.business.regency,
                      detail.business.province,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-lg bg-white border border-slate-200 p-2.5 text-[11px]">
                  <div>
                    <span className="text-slate-400">NIB:</span>{" "}
                    <strong>{detail.business.nib || "-"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">No. Registrasi:</span>{" "}
                    <strong>{detail.business.registrationNumber || "-"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Nomor IPAT:</span>{" "}
                    <strong className="break-all">
                      {detail.business.permitNumber || "-"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Tgl Terbit / Jenis:</span>{" "}
                    <strong>
                      {formatDateID(detail.business.permitDate)} •{" "}
                      {detail.business.permitType || "Penataan"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Sumur:</span>{" "}
                    <strong>
                      {detail.business.wellNumber || "SB-1"} (Total{" "}
                      {detail.business.wellCount || 1} sumur)
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Debit IPAT:</span>{" "}
                    <strong>
                      {detail.business.permitDebitM3PerDay ?? "-"} m³/hari
                    </strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400">Peruntukan / KBLI:</span>{" "}
                    <strong>{detail.business.purpose || "-"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Kedalaman / Ø:</span>{" "}
                    <strong>
                      {detail.business.wellDepthM ?? "-"} m
                      {detail.business.wellDiameterInch
                        ? ` / ${detail.business.wellDiameterInch} inchi`
                        : ""}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Pompa:</span>{" "}
                    <strong>
                      {detail.business.pumpType || "-"}
                      {detail.business.pumpDepth
                        ? ` (ked. ${detail.business.pumpDepth})`
                        : ""}
                    </strong>
                  </div>
                  {(detail.business.aquiferDepth ||
                    detail.business.screenDepth) && (
                    <div className="sm:col-span-2">
                      <span className="text-slate-400">
                        Akuifer / Saringan:
                      </span>{" "}
                      <strong>
                        {detail.business.aquiferDepth || "-"} • Saringan:{" "}
                        {detail.business.screenDepth || "-"}
                      </strong>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400">Zona CAT:</span>{" "}
                    <strong>{detail.business.catZone || "-"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Koordinat (X / Y):</span>{" "}
                    <strong>
                      {detail.business.longitude ?? "-"} /{" "}
                      {detail.business.latitude ?? "-"}
                    </strong>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  {detail.business.user.email && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {detail.business.user.email}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {detail.business.user.phone || "No. WA belum diisi"}
                    {detail.business.user.phone && (
                      <a
                        href={`https://wa.me/${detail.business.user.phone
                          .replace(/\D/g, "")
                          .replace(/^0/, "62")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-200 transition"
                      >
                        <MessageCircle className="h-3 w-3" />
                        Chat WA
                      </a>
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-sky-600" />
                    Masa Berlaku:{" "}
                    <strong>
                      {formatDateID(detail.business.permitExpiryDate)}
                    </strong>{" "}
                    ({getCategoryLabel(detail.business.category)})
                  </span>
                  <PermitStatusPill
                    status={detail.score.permitEvaluation.status}
                    label={detail.score.permitEvaluation.label}
                  />
                </div>
              </div>
            </div>

            {/* Alasan Status & Rekomendasi Tindak Lanjut */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  detail.score.statusColor === "green"
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                    : detail.score.statusColor === "yellow"
                    ? "border-amber-200 bg-amber-50/70 text-amber-950"
                    : "border-rose-200 bg-rose-50/70 text-rose-900"
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold mb-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  Alasan Status Kepatuhan
                </div>
                <ul className="space-y-1">
                  {detail.score.reasons.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-950">
                <div className="flex items-center gap-1.5 font-bold mb-1.5">
                  <ClipboardCheck className="h-4 w-4 shrink-0 text-sky-700" />
                  Rekomendasi Tindak Lanjut
                </div>
                <ul className="space-y-1">
                  {detail.score.recommendations.map((rec) => (
                    <li key={rec}>• {rec}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Debit vs Izin */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                <Gauge className="h-4 w-4 text-sky-600" />
                Evaluasi Debit vs Izin:
              </span>
              <span className="font-semibold text-slate-800">
                {detail.score.debitEvaluation.statusLabel}
                {detail.score.debitEvaluation.monthlyQuotaM3
                  ? ` (Kuota ${detail.score.debitEvaluation.monthlyQuotaM3} m³/bln)`
                  : ""}
              </span>
            </div>

            {detail.score.permitEvaluation.needsWarning && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <span>
                  Izin WP ini memerlukan perhatian perpanjangan (
                  {detail.score.permitEvaluation.label}).
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onSendReminder(
                      detail.business.id,
                      detail.business.businessName
                    )
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Kirim Pengingat WA
                </button>
              </div>
            )}

            {/* Admin Inline Input Form for Selected Indicator */}
            {inputIndicator && (
              <form
                onSubmit={handleSaveIndicator}
                className="rounded-xl border-2 border-sky-300 bg-sky-50/60 p-4 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sky-900">
                    Input Penilaian Kepatuhan Admin:{" "}
                    {INDICATORS_OVER_10.find((i) => i.key === inputIndicator)
                      ?.label || inputIndicator}{" "}
                    ({MONTH_NAMES_ID[month - 1]} {year})
                  </div>
                  <button
                    type="button"
                    onClick={() => setInputIndicator(null)}
                    className="text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {(inputIndicator === "TAX_PAYMENT" ||
                  inputIndicator === "DEBIT_MONTHLY") && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {inputIndicator === "TAX_PAYMENT"
                        ? "Nominal Pajak / NPAT Dibayar (Rp)"
                        : "Realisasi Volume Debit Bulan Ini (m³)"}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={numericVal}
                      onChange={(e) => setNumericVal(e.target.value)}
                      placeholder={
                        inputIndicator === "TAX_PAYMENT"
                          ? "Contoh: 750000"
                          : "Contoh: 240"
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Ringkasan / Catatan Pemeriksaan *
                  </label>
                  <input
                    type="text"
                    required={
                      inputIndicator !== "TAX_PAYMENT" &&
                      inputIndicator !== "DEBIT_MONTHLY"
                    }
                    value={summaryVal}
                    onChange={(e) => setSummaryVal(e.target.value)}
                    placeholder={
                      inputIndicator === "WATER_METER"
                        ? "Contoh: Water meter terpasang & bersegel (SN: WM-01)"
                        : inputIndicator === "INFILTRATION_WELL"
                        ? "Contoh: 1 Unit Sumur Resapan berfungsi baik"
                        : inputIndicator === "WATER_QUALITY"
                        ? "Contoh: pH 7.1 | TDS 190 mg/L — Memenuhi Baku Mutu"
                        : inputIndicator === "MAT_MONTHLY"
                        ? "Contoh: MAT Statis 10.2 m / Dinamis 14.5 m"
                        : "Contoh: SSPD lunas / catatan lapangan"
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                    {uploadingFile ? (
                      <span>Mengunggah...</span>
                    ) : attachmentUrl ? (
                      <>
                        <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">
                          {attachmentName}
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload Bukti (Opsional)</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={savingIndicator || uploadingFile}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                    {savingIndicator ? "Menyimpan..." : "Simpan & Terverifikasi"}
                  </button>
                </div>
              </form>
            )}

            {/* Indicator Breakdown + Direct Admin Input */}
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-3">
                Rincian Nilai Indikator — {MONTH_NAMES_ID[month - 1]} {year}
              </h4>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {detail.score.indicators.map((ind) => (
                  <div
                    key={ind.key}
                    className="rounded-xl border border-slate-200 p-3 text-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-slate-800">
                        {ind.label}
                      </span>
                      <span className="shrink-0 font-bold text-sky-700">
                        {ind.earnedScore}/{ind.maxScore}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <ReportStatusBadge status={ind.status} />
                      <div className="flex items-center gap-2">
                        {ind.latestReport?.attachmentUrl && (
                          <a
                            href={ind.latestReport.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-sky-700 font-semibold hover:underline"
                          >
                            Bukti <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {ind.key !== "PERMIT_VALIDITY" && (
                          <button
                            type="button"
                            onClick={() => {
                              setInputIndicator(ind.key as ReportIndicatorType);
                              setSummaryVal("");
                              setNumericVal("");
                              setAttachmentUrl(null);
                              setAttachmentName(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-sky-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-sky-800 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                            Input
                          </button>
                        )}
                      </div>
                    </div>
                    {ind.latestReport && (
                      <div className="text-slate-600">
                        {ind.latestReport.summaryText}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* All reports table */}
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-2">
                Riwayat Pencatatan Kepatuhan ({detail.business.reports.length})
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-3 py-2.5">Indikator</th>
                      <th className="px-3 py-2.5">Periode</th>
                      <th className="px-3 py-2.5">Ringkasan</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detail.business.reports.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-3 py-6 text-center text-slate-400"
                        >
                          Belum ada data kepatuhan yang dicatat. Klik tombol
                          &ldquo;+ Input&rdquo; pada indikator di atas.
                        </td>
                      </tr>
                    ) : (
                      detail.business.reports.map((r) => {
                        const def = INDICATORS_OVER_10.find(
                          (i) => i.key === r.indicatorType
                        );
                        return (
                          <tr key={r.id}>
                            <td className="px-3 py-2.5 font-semibold text-slate-800">
                              {def?.shortLabel || r.indicatorType}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                              {MONTH_NAMES_ID[r.periodMonth - 1]} {r.periodYear}
                            </td>
                            <td className="px-3 py-2.5 text-slate-700">
                              {r.summaryText}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              <ReportStatusBadge status={r.status} />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {showEditModal && editInitial && (
        <WpFormModal
          initial={editInitial}
          onClose={() => setShowEditModal(false)}
          onSuccess={(msg) => {
            setShowEditModal(false);
            setFeedback(msg);
            loadDetail();
            onChanged?.();
          }}
        />
      )}

      {showBaModal && detail && (
        <BeritaAcaraModal
          targetWp={{
            id: detail.business.id,
            businessName: detail.business.businessName,
            ownerName: detail.business.ownerName,
            nib: detail.business.nib,
            wellCount: detail.business.wellCount,
            wellNumber: detail.business.wellNumber,
            permitNumber: detail.business.permitNumber,
            permitDate: detail.business.permitDate,
            permitDebitM3PerDay: detail.business.permitDebitM3PerDay,
            registrationNumber: detail.business.registrationNumber,
            purpose: detail.business.purpose,
            addressDetail: detail.business.addressDetail,
            village: detail.business.village,
            district: detail.business.district,
            regency: detail.business.regency,
            latitude: detail.business.latitude,
            longitude: detail.business.longitude,
            phone: detail.business.user.phone,
          }}
          onClose={() => setShowBaModal(false)}
        />
      )}
    </div>
  );
}
