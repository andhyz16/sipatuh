"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  FileDown,
  FileArchive,
  CheckCircle2,
  ClipboardList,
  RotateCcw,
} from "lucide-react";
import { REGENCY_LIST } from "@/lib/sulbar-regions";
import { formatDateID } from "@/lib/scoring";

export interface BeritaAcaraTargetWp {
  id: string;
  businessName: string;
  ownerName: string;
  nib?: string | null;
  wellCount?: number | null;
  wellNumber?: string | null;
  permitNumber?: string | null;
  permitDate?: string | null;
  permitDebitM3PerDay?: number | null;
  registrationNumber?: string | null;
  purpose?: string | null;
  addressDetail?: string | null;
  village?: string | null;
  district?: string | null;
  regency?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
}

interface BeritaAcaraModalProps {
  /** Jika diisi -> download 1 file DOCX untuk WP tersebut. Jika null -> download bundel ZIP (semua / per kabupaten). */
  targetWp: BeritaAcaraTargetWp | null;
  defaultRegency?: string;
  totalWpCount?: number;
  onClose: () => void;
}

const STORAGE_KEY = "akuifer_ba_field_prefs_v1";

interface FieldPrefs {
  nomorBa: string;
  tanggal: string;
  suratTugasNo: string;
  suratTugasTgl: string;
  pengawas1Nama: string;
  pengawas1Nip: string;
  pengawas2Nama: string;
  pengawas2Nip: string;
}

const EMPTY_PREFS: FieldPrefs = {
  nomorBa: "",
  tanggal: "",
  suratTugasNo: "",
  suratTugasTgl: "",
  pengawas1Nama: "",
  pengawas1Nip: "",
  pengawas2Nama: "",
  pengawas2Nip: "",
};

export function BeritaAcaraModal({
  targetWp,
  defaultRegency = "ALL",
  totalWpCount = 41,
  onClose,
}: BeritaAcaraModalProps) {
  const [prefs, setPrefs] = useState<FieldPrefs>(EMPTY_PREFS);
  const [bulkRegency, setBulkRegency] = useState<string>(defaultRegency || "ALL");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<FieldPrefs>;
        setPrefs({
          nomorBa: parsed.nomorBa || "",
          tanggal: parsed.tanggal || "",
          suratTugasNo: parsed.suratTugasNo || "",
          suratTugasTgl: parsed.suratTugasTgl || "",
          pengawas1Nama: parsed.pengawas1Nama || "",
          pengawas1Nip: parsed.pengawas1Nip || "",
          pengawas2Nama: parsed.pengawas2Nama || "",
          pengawas2Nip: parsed.pengawas2Nip || "",
        });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function updateField<K extends keyof FieldPrefs>(key: K, val: string) {
    setPrefs((prev) => {
      const next = { ...prev, [key]: val };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  function handleResetOptional() {
    setPrefs(EMPTY_PREFS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function buildQueryParams() {
    const params = new URLSearchParams();
    if (prefs.nomorBa.trim()) params.set("nomorBa", prefs.nomorBa.trim());
    if (prefs.tanggal.trim()) params.set("tanggal", prefs.tanggal.trim());
    if (prefs.suratTugasNo.trim())
      params.set("suratTugasNo", prefs.suratTugasNo.trim());
    if (prefs.suratTugasTgl.trim())
      params.set("suratTugasTgl", prefs.suratTugasTgl.trim());
    if (prefs.pengawas1Nama.trim())
      params.set("pengawas1Nama", prefs.pengawas1Nama.trim());
    if (prefs.pengawas1Nip.trim())
      params.set("pengawas1Nip", prefs.pengawas1Nip.trim());
    if (prefs.pengawas2Nama.trim())
      params.set("pengawas2Nama", prefs.pengawas2Nama.trim());
    if (prefs.pengawas2Nip.trim())
      params.set("pengawas2Nip", prefs.pengawas2Nip.trim());
    return params;
  }

  async function handleDownload(e: React.FormEvent) {
    e.preventDefault();
    setDownloading(true);
    try {
      const params = buildQueryParams();
      let url = "";
      if (targetWp) {
        const qs = params.toString();
        url = `/api/admin/wp/${targetWp.id}/berita-acara${qs ? `?${qs}` : ""}`;
      } else {
        if (bulkRegency && bulkRegency !== "ALL") {
          params.set("regency", bulkRegency);
        }
        const qs = params.toString();
        url = `/api/admin/berita-acara/bulk${qs ? `?${qs}` : ""}`;
      }

      const res = await fetch(url);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Gagal mengunduh Berita Acara.");
        return;
      }

      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition") || "";
      const match = cd.match(/filename="([^"]+)"/i);
      const filename =
        match?.[1] ||
        (targetWp
          ? "Berita_Acara_Pengawasan.docx"
          : "Berita_Acara_Pengawasan_Sulbar.zip");

      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              <ClipboardList className="h-3.5 w-3.5" />
              Siapkan Berita Acara Pengawasan Lapangan
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
              {targetWp
                ? targetWp.businessName
                : "Unduh Bundel Berita Acara (ZIP — Siap Cetak)"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleDownload} className="mt-4 space-y-4">
          {/* Kop Surat Resmi Preview Banner */}
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-center shadow-2xs">
            <div className="text-[11px] font-bold tracking-wide text-slate-800">
              PEMERINTAH PROVINSI SULAWESI BARAT
            </div>
            <div className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950">
              DINAS ENERGI DAN SUMBER DAYA MINERAL
            </div>
            <div className="text-[10px] text-slate-600 mt-0.5">
              Jalan H. Abd. Malik Pattana Endeng, Rangas, Simboro dan Kepulauan,
              Mamuju 91512
            </div>
            <div className="text-[10px] text-slate-500">
              Laman: www.esdm.sulbarprov.go.id, Pos-el: esdm@sulbarprov.go.id
            </div>
            <div className="mt-2 border-t-2 border-b border-slate-900 h-1" />
            <div className="mt-1.5 text-[10px] font-semibold text-emerald-700">
              ✓ Template Word (.docx) sudah dilengkapi Kop Surat &amp; Logo Resmi
              Provinsi Sulawesi Barat
            </div>
          </div>

          {/* Preview data SIPA yang otomatis terisi */}
          {targetWp ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                Data Identitas &amp; Lokasi Sumur Terisi Otomatis dari SIPA:
              </div>
              <div className="rounded-lg bg-white/90 border border-emerald-200/80 divide-y divide-emerald-100 text-[11px] overflow-hidden">
                {[
                  { label: "Pemegang Izin", value: targetWp.ownerName },
                  { label: "NIB", value: targetWp.nib || "-" },
                  {
                    label: "Jumlah Sumur / Sumur Ke-",
                    value: `${targetWp.wellCount || 1} Sumur (${
                      targetWp.wellNumber || "SB-1"
                    })`,
                  },
                  { label: "Nomor IPAT", value: targetWp.permitNumber || "-" },
                  {
                    label: "Tgl Terbit IPAT",
                    value: targetWp.permitDate
                      ? formatDateID(targetWp.permitDate)
                      : "-",
                  },
                  {
                    label: "Debit IPAT",
                    value: `${targetWp.permitDebitM3PerDay ?? "-"} m³/hari`,
                  },
                  {
                    label: "Nomor Registrasi",
                    value: targetWp.registrationNumber || "-",
                  },
                  { label: "Peruntukan / KBLI", value: targetWp.purpose || "-" },
                  {
                    label: "Lokasi Sumur",
                    value: [
                      targetWp.addressDetail,
                      targetWp.village ? `Desa/Kel. ${targetWp.village}` : "",
                      targetWp.district ? `Kec. ${targetWp.district}` : "",
                      targetWp.regency,
                    ]
                      .filter(Boolean)
                      .join(", "),
                  },
                  {
                    label: "Koordinat",
                    value: `X: ${targetWp.longitude ?? "-"} ; Y: ${
                      targetWp.latitude ?? "-"
                    } ; Z: (diisi lapangan)`,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-0.5 sm:gap-2 px-2.5 py-1"
                  >
                    <span className="sm:col-span-4 text-slate-500">
                      {row.label}
                    </span>
                    <span className="sm:col-span-8 font-semibold text-slate-800 break-words">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-emerald-800 pt-1 border-t border-emerald-200/80">
                Poin 1–10 hasil pengawasan lapangan, kotak centang, keterangan,
                dan kesimpulan dibiarkan kosong agar tinggal diisi di lapangan.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs space-y-2.5">
              <div className="font-bold text-indigo-950">
                Pilih Cakupan Wilayah Bundel Berita Acara (.ZIP):
              </div>
              <select
                value={bulkRegency}
                onChange={(e) => setBulkRegency(e.target.value)}
                className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                <option value="ALL">
                  Seluruh Provinsi Sulawesi Barat ({totalWpCount} WP Berizin —
                  dikelompokkan per folder Kabupaten)
                </option>
                {REGENCY_LIST.map((r) => (
                  <option key={r} value={r}>
                    Khusus {r}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-indigo-800">
                Setiap WP menghasilkan 1 file Word (.docx) sesuai template resmi
                Dinas ESDM dengan data perusahaan, NIB, IPAT, registrasi sumur,
                dan koordinat X/Y sudah terisi otomatis.
              </p>
            </div>
          )}

          {/* Optional Field Trip Header Info */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-800">
                  Isian Surat Tugas &amp; Tim Pengawas (Opsional)
                </div>
                <p className="text-[11px] text-slate-500">
                  Boleh dikosongkan bila ingin ditulis tangan di lapangan. Jika
                  diisi, tersimpan otomatis di browser Anda untuk WP berikutnya.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetOptional}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Kosongkan
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {targetWp && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Nomor Berita Acara (Opsional)
                  </label>
                  <input
                    type="text"
                    value={prefs.nomorBa}
                    onChange={(e) => updateField("nomorBa", e.target.value)}
                    placeholder="Contoh: 540/12/BA-ESDM/XII/2026"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Tanggal Pengawasan Lapangan
                </label>
                <input
                  type="date"
                  value={prefs.tanggal}
                  onChange={(e) => updateField("tanggal", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Nomor Surat Tugas
                </label>
                <input
                  type="text"
                  value={prefs.suratTugasNo}
                  onChange={(e) => updateField("suratTugasNo", e.target.value)}
                  placeholder="Contoh: 094/105/ST/ESDM/2026"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Tanggal Surat Tugas
                </label>
                <input
                  type="date"
                  value={prefs.suratTugasTgl}
                  onChange={(e) => updateField("suratTugasTgl", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Nama Tim Pengawas I
                </label>
                <input
                  type="text"
                  value={prefs.pengawas1Nama}
                  onChange={(e) => updateField("pengawas1Nama", e.target.value)}
                  placeholder="Nama lengkap & gelar"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  NIP Tim Pengawas I
                </label>
                <input
                  type="text"
                  value={prefs.pengawas1Nip}
                  onChange={(e) => updateField("pengawas1Nip", e.target.value)}
                  placeholder="19xxxxxxxxxxxxxxxx"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Nama Tim Pengawas II
                </label>
                <input
                  type="text"
                  value={prefs.pengawas2Nama}
                  onChange={(e) => updateField("pengawas2Nama", e.target.value)}
                  placeholder="Nama lengkap & gelar"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  NIP Tim Pengawas II
                </label>
                <input
                  type="text"
                  value={prefs.pengawas2Nip}
                  onChange={(e) => updateField("pengawas2Nip", e.target.value)}
                  placeholder="19xxxxxxxxxxxxxxxx"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-60 cursor-pointer shadow-xs"
            >
              {targetWp ? (
                <FileDown className="h-4 w-4" />
              ) : (
                <FileArchive className="h-4 w-4" />
              )}
              {downloading
                ? "Menyiapkan Dokumen..."
                : targetWp
                ? "Download Berita Acara (.docx)"
                : "Download Bundel Berita Acara (.zip)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
