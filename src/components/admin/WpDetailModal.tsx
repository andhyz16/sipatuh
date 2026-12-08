"use client";

import React, { useEffect, useState } from "react";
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
} from "lucide-react";
import {
  ComplianceLevelBadge,
  PermitStatusPill,
  ReportStatusBadge,
  ScoreRing,
} from "@/components/ComplianceBadge";
import {
  formatDateID,
  getCategoryLabel,
  INDICATORS_OVER_10,
  MONTH_NAMES_ID,
  type ComplianceScoreResult,
} from "@/lib/scoring";

interface WpDetailModalProps {
  businessId: string;
  month: number;
  year: number;
  onClose: () => void;
  onSendReminder: (businessId: string, businessName: string) => void;
}

interface DetailResponse {
  business: {
    id: string;
    businessName: string;
    ownerName: string;
    province: string;
    regency: string;
    district: string;
    addressDetail: string;
    category: string;
    catZone: string | null;
    latitude: number | null;
    longitude: number | null;
    permitNumber: string | null;
    permitDebitM3PerDay: number | null;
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
  onSendReminder,
}: WpDetailModalProps) {
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/admin/wp/${businessId}?month=${month}&year=${year}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((json) => {
        if (active) setDetail(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [businessId, month, year]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              Detail Kepatuhan &amp; Evaluasi Pelaku Usaha — AKUIFER
            </span>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">
              {detail?.business.businessName || "Memuat..."}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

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
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                  <span>
                    {detail.business.addressDetail}, Kec.{" "}
                    {detail.business.district}, {detail.business.regency},{" "}
                    {detail.business.province}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-slate-600">
                  <span>
                    Zona CAT: <strong>{detail.business.catZone || "-"}</strong>
                  </span>
                  {detail.business.latitude && detail.business.longitude && (
                    <span>
                      Koordinat:{" "}
                      <strong>
                        {detail.business.latitude}, {detail.business.longitude}
                      </strong>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {detail.business.user.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {detail.business.user.phone}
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
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="rounded-md bg-sky-100 px-2 py-0.5 font-bold text-sky-800">
                    {getCategoryLabel(detail.business.category)}
                  </span>
                  {detail.business.permitNumber && (
                    <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 font-medium text-slate-700">
                      No. Izin: {detail.business.permitNumber}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-sky-600" />
                    Izin: {formatDateID(detail.business.permitDate)} s.d.{" "}
                    <strong>
                      {formatDateID(detail.business.permitExpiryDate)}
                    </strong>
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
              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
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
                  Kirim Pengingat &amp; WA
                </button>
              </div>
            )}

            {/* Indicator Breakdown */}
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-3">
                Rincian Nilai Indikator — {MONTH_NAMES_ID[month - 1]} {year}
              </h4>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {detail.score.indicators.map((ind) => (
                  <div
                    key={ind.key}
                    className="rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-slate-800">
                        {ind.label}
                      </span>
                      <span className="shrink-0 font-bold text-sky-700">
                        {ind.earnedScore}/{ind.maxScore}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <ReportStatusBadge status={ind.status} />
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
                    </div>
                    {ind.latestReport && (
                      <div className="mt-1.5 text-slate-600">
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
                Seluruh Riwayat Laporan ({detail.business.reports.length})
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
                          Belum ada laporan masuk.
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
    </div>
  );
}
