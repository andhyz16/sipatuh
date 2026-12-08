"use client";

import React, { useState } from "react";
import { X, Upload, FileCheck2, AlertCircle, Send } from "lucide-react";
import {
  INDICATORS_OVER_10,
  MONTH_NAMES_ID,
  type ReportIndicatorType,
} from "@/lib/scoring";

interface ReportFormModalProps {
  indicatorType: ReportIndicatorType;
  category: string;
  defaultMonth: number;
  defaultYear: number;
  onClose: () => void;
  onSuccess: () => void;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1];

export function ReportFormModal({
  indicatorType,
  category,
  defaultMonth,
  defaultYear,
  onClose,
  onSuccess,
}: ReportFormModalProps) {
  const [periodMonth, setPeriodMonth] = useState(defaultMonth);
  const [periodYear, setPeriodYear] = useState(defaultYear);

  // Indicator-specific fields
  const [nominalRp, setNominalRp] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [receiptNumber, setReceiptNumber] = useState("");

  const [meterStart, setMeterStart] = useState("");
  const [meterEnd, setMeterEnd] = useState("");
  const [volumeM3, setVolumeM3] = useState("");

  const [staticDepthM, setStaticDepthM] = useState("");
  const [dynamicDepthM, setDynamicDepthM] = useState("");
  const [measurementMethod, setMeasurementMethod] = useState(
    "Water Level Meter"
  );

  const [wellType, setWellType] = useState(
    category === "OVER_10"
      ? "Sumur Resapan & Sumur Pantau"
      : "Sumur Resapan"
  );
  const [wellCount, setWellCount] = useState("1");
  const [wellCondition, setWellCondition] = useState("Berfungsi Baik");

  const [meterBrand, setMeterBrand] = useState("");
  const [meterSerial, setMeterSerial] = useState("");
  const [calibrationStatus, setCalibrationStatus] = useState("Terkalibrasi");

  const [labName, setLabName] = useState("");
  const [phValue, setPhValue] = useState("");
  const [tdsValue, setTdsValue] = useState("");
  const [qualityResult, setQualityResult] = useState("Memenuhi Baku Mutu");

  const [notes, setNotes] = useState("");

  // Upload state
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const def = INDICATORS_OVER_10.find((i) => i.key === indicatorType);
  const titleLabel =
    indicatorType === "INFILTRATION_WELL" && category !== "OVER_10"
      ? "Kewajiban Sumur Resapan"
      : def?.label || indicatorType;

  function handleMeterCalc(startVal: string, endVal: string) {
    setMeterStart(startVal);
    setMeterEnd(endVal);
    const s = Number(startVal);
    const e = Number(endVal);
    if (!Number.isNaN(s) && !Number.isNaN(e) && e >= s && startVal && endVal) {
      setVolumeM3(String(Math.round((e - s) * 100) / 100));
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengunggah lampiran.");
      } else {
        setAttachmentUrl(data.url);
        setAttachmentName(data.fileName);
      }
    } catch {
      setError("Gagal mengunggah file bukti.");
    } finally {
      setUploading(false);
    }
  }

  function buildPayload(): { summaryText: string; details: Record<string, unknown> } | null {
    switch (indicatorType) {
      case "TAX_PAYMENT": {
        const nom = Number(nominalRp);
        if (!nominalRp || Number.isNaN(nom) || nom <= 0) {
          setError("Masukkan nominal pembayaran pajak (Rp) yang valid.");
          return null;
        }
        const formattedRp = new Intl.NumberFormat("id-ID").format(nom);
        return {
          summaryText: `Rp ${formattedRp}${receiptNumber ? ` — ${receiptNumber}` : ""}`,
          details: {
            nominalRp: nom,
            paymentDate,
            receiptNumber,
            notes,
          },
        };
      }
      case "DEBIT_MONTHLY": {
        const vol = Number(volumeM3);
        if (!volumeM3 || Number.isNaN(vol) || vol < 0) {
          setError("Masukkan volume debit bulanan (m³) yang valid.");
          return null;
        }
        return {
          summaryText: `${vol} m³${
            meterStart && meterEnd ? ` (Meter ${meterStart} → ${meterEnd})` : ""
          }`,
          details: {
            meterStart: meterStart ? Number(meterStart) : null,
            meterEnd: meterEnd ? Number(meterEnd) : null,
            volumeM3: vol,
            notes,
          },
        };
      }
      case "MAT_MONTHLY": {
        if (!staticDepthM || !dynamicDepthM) {
          setError("Masukkan kedalaman MAT Statis dan MAT Dinamis (meter).");
          return null;
        }
        return {
          summaryText: `MAT Statis ${staticDepthM} m / MAT Dinamis ${dynamicDepthM} m`,
          details: {
            staticDepthM: Number(staticDepthM),
            dynamicDepthM: Number(dynamicDepthM),
            measurementMethod,
            notes,
          },
        };
      }
      case "INFILTRATION_WELL": {
        if (!wellCount || Number(wellCount) <= 0) {
          setError("Masukkan jumlah sumur yang valid.");
          return null;
        }
        return {
          summaryText: `${wellCount} Unit ${wellType} (${wellCondition})`,
          details: {
            wellType,
            wellCount: Number(wellCount),
            condition: wellCondition,
            notes,
          },
        };
      }
      case "WATER_METER": {
        if (!meterSerial.trim()) {
          setError("Masukkan nomor seri meteran air (water meter).");
          return null;
        }
        return {
          summaryText: `SN: ${meterSerial.trim()} (${calibrationStatus})`,
          details: {
            brand: meterBrand.trim(),
            serialNumber: meterSerial.trim(),
            calibrationStatus,
            notes,
          },
        };
      }
      case "WATER_QUALITY": {
        if (!labName.trim() || !phValue) {
          setError("Masukkan nama laboratorium dan nilai pH hasil uji.");
          return null;
        }
        return {
          summaryText: `pH ${phValue}${tdsValue ? ` | TDS ${tdsValue} mg/L` : ""} — ${qualityResult} (${labName.trim()})`,
          details: {
            labName: labName.trim(),
            ph: Number(phValue),
            tdsMgL: tdsValue ? Number(tdsValue) : null,
            resultStatus: qualityResult,
            notes,
          },
        };
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const built = buildPayload();
    if (!built) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/wp/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          indicatorType,
          periodMonth,
          periodYear,
          summaryText: built.summaryText,
          details: built.details,
          attachmentUrl,
          attachmentName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim laporan.");
        setSubmitting(false);
        return;
      }
      onSuccess();
    } catch {
      setError("Terjadi kesalahan jaringan saat mengirim laporan.");
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              Form Pelaporan Wajib Pajak
            </span>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">
              {titleLabel}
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

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Period selector */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Periode Bulan
              </label>
              <select
                value={periodMonth}
                onChange={(e) => setPeriodMonth(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {MONTH_NAMES_ID.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Periode Tahun
              </label>
              <select
                value={periodYear}
                onChange={(e) => setPeriodYear(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Indicator-specific inputs */}
          {indicatorType === "TAX_PAYMENT" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nominal Pembayaran Pajak (Rp) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={nominalRp}
                  onChange={(e) => setNominalRp(e.target.value)}
                  placeholder="Contoh: 1500000"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Bayar *
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. SSPD / Kwitansi
                  </label>
                  <input
                    type="text"
                    value={receiptNumber}
                    onChange={(e) => setReceiptNumber(e.target.value)}
                    placeholder="SSPD-2026-xxxx"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {indicatorType === "DEBIT_MONTHLY" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Angka Meter Awal (m³)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={meterStart}
                    onChange={(e) => handleMeterCalc(e.target.value, meterEnd)}
                    placeholder="Contoh: 14200"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Angka Meter Akhir (m³)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={meterEnd}
                    onChange={(e) => handleMeterCalc(meterStart, e.target.value)}
                    placeholder="Contoh: 15440"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Total Volume Debit Bulanan (m³) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={volumeM3}
                  onChange={(e) => setVolumeM3(e.target.value)}
                  placeholder="Terisi otomatis atau ketik manual"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </>
          )}

          {indicatorType === "MAT_MONTHLY" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    MAT Statis (meter) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={staticDepthM}
                    onChange={(e) => setStaticDepthM(e.target.value)}
                    placeholder="Contoh: 11.5"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    MAT Dinamis (meter) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={dynamicDepthM}
                    onChange={(e) => setDynamicDepthM(e.target.value)}
                    placeholder="Contoh: 16.2"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alat / Metode Pengukuran
                </label>
                <input
                  type="text"
                  value={measurementMethod}
                  onChange={(e) => setMeasurementMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </>
          )}

          {indicatorType === "INFILTRATION_WELL" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jenis Fasilitas Sumur *
                </label>
                <select
                  value={wellType}
                  onChange={(e) => setWellType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Sumur Resapan">Sumur Resapan</option>
                  {category === "OVER_10" && (
                    <>
                      <option value="Sumur Pantau">Sumur Pantau</option>
                      <option value="Sumur Resapan & Sumur Pantau">
                        Sumur Resapan & Sumur Pantau
                      </option>
                    </>
                  )}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jumlah Unit *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={wellCount}
                    onChange={(e) => setWellCount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kondisi Fisik
                  </label>
                  <select
                    value={wellCondition}
                    onChange={(e) => setWellCondition(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Berfungsi Baik">Berfungsi Baik</option>
                    <option value="Baru Dibangun">Baru Dibangun</option>
                    <option value="Perlu Perawatan">Perlu Perawatan</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {indicatorType === "WATER_METER" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Merk / Tipe Meteran
                  </label>
                  <input
                    type="text"
                    value={meterBrand}
                    onChange={(e) => setMeterBrand(e.target.value)}
                    placeholder="Misal: Itron DN50"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor Seri Water Meter *
                  </label>
                  <input
                    type="text"
                    required
                    value={meterSerial}
                    onChange={(e) => setMeterSerial(e.target.value)}
                    placeholder="SN: WM-xxxx"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Kalibrasi & Segel
                </label>
                <select
                  value={calibrationStatus}
                  onChange={(e) => setCalibrationStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Terkalibrasi & Bersegel">
                    Terkalibrasi & Bersegel
                  </option>
                  <option value="Terpasang (Menunggu Tera)">
                    Terpasang (Menunggu Tera)
                  </option>
                  <option value="Perlu Kalibrasi Ulang">
                    Perlu Kalibrasi Ulang
                  </option>
                </select>
              </div>
            </>
          )}

          {indicatorType === "WATER_QUALITY" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Laboratorium Penguji *
                </label>
                <input
                  type="text"
                  required
                  value={labName}
                  onChange={(e) => setLabName(e.target.value)}
                  placeholder="Contoh: UPTD Labkesda Provinsi Sulawesi Barat"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nilai pH *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={phValue}
                    onChange={(e) => setPhValue(e.target.value)}
                    placeholder="Contoh: 7.2"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    TDS (mg/L)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={tdsValue}
                    onChange={(e) => setTdsValue(e.target.value)}
                    placeholder="Contoh: 210"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kesimpulan Hasil Uji
                </label>
                <select
                  value={qualityResult}
                  onChange={(e) => setQualityResult(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Memenuhi Baku Mutu">Memenuhi Baku Mutu</option>
                  <option value="Perlu Pengolahan Tambahan">
                    Perlu Pengolahan Tambahan
                  </option>
                </select>
              </div>
            </>
          )}

          {/* File upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Unggah Bukti Pendukung (Foto JPG/PNG atau PDF, maks 5 MB)
            </label>
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center hover:border-sky-400 hover:bg-sky-50/30 transition cursor-pointer">
              {uploading ? (
                <span className="text-xs font-medium text-sky-700">
                  Mengunggah file...
                </span>
              ) : attachmentUrl ? (
                <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold">
                  <FileCheck2 className="h-4.5 w-4.5" />
                  <span>Terunggah: {attachmentName}</span>
                </div>
              ) : (
                <>
                  <Upload className="h-5 w-5 text-slate-400 mb-1" />
                  <span className="text-xs font-medium text-slate-600">
                    Klik untuk memilih file bukti (kwitansi, foto meteran, hasil lab)
                  </span>
                </>
              )}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Keterangan tambahan untuk verifikator Super Admin..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Mengirim..." : "Kirim Laporan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
