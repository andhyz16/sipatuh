"use client";

import React, { useMemo, useState } from "react";
import {
  Calculator,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Printer,
  Table2,
  Scale,
  FileDown,
} from "lucide-react";
import {
  AIR_TANAH_GUIDES,
  HAB_BPH_RP,
  HAB_BPL_RP,
  HAB_TOTAL_RP,
  OFFICIAL_NPA_MATRIX,
  PERGUB_KEY_ARTICLES,
  SDA_CRITERIA_LIST,
  simulatePergubNpa,
  USER_GROUP_LIST,
  VOLUME_BLOCKS,
  type SdaCriteriaCode,
  type UserGroupCode,
} from "@/lib/npat";

function formatRp(amount: number): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(amount);
}

function formatNum(val: number, decimals = 2): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function NpatSimulator() {
  const [subTab, setSubTab] = useState<"calc" | "matrix" | "regulasi">("calc");

  // Defaults match SIMAWAI' (Kriteria B, Kelompok 3 => B3, Tarif 20%, Volume 500 m3)
  const [criteria, setCriteria] = useState<SdaCriteriaCode>("B");
  const [group, setGroup] = useState<UserGroupCode>(3);
  const [volumeM3, setVolumeM3] = useState("500");
  const [taxRate, setTaxRate] = useState("20");
  const [matrixFilter, setMatrixFilter] = useState<"ALL" | SdaCriteriaCode>(
    "ALL"
  );

  const selectedCriteria = useMemo(
    () => SDA_CRITERIA_LIST.find((c) => c.code === criteria)!,
    [criteria]
  );

  const selectedGroup = useMemo(
    () => USER_GROUP_LIST.find((g) => g.code === group)!,
    [group]
  );

  const result = useMemo(
    () =>
      simulatePergubNpa({
        criteria,
        group,
        volumeM3: Number(volumeM3) || 0,
        taxRatePercent: Number(taxRate) || 0,
      }),
    [criteria, group, volumeM3, taxRate]
  );

  const matrixKeys = useMemo(() => {
    const all = Object.keys(OFFICIAL_NPA_MATRIX);
    if (matrixFilter === "ALL") return all;
    return all.filter((k) => k.startsWith(matrixFilter));
  }, [matrixFilter]);

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs referencing SIMAWAI' & Pergub Sulbar No 3/2025 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4 overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-800">
                <Calculator className="h-3.5 w-3.5" />
                SIMULASI NPAT — PERGUB SULBAR NO. 3 TAHUN 2025
              </span>
              <span className="rounded-lg bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                HAB = {formatRp(HAB_TOTAL_RP)}/m³
              </span>
            </div>
            <h3 className="mt-2 text-base font-bold text-slate-900">
              Kalkulator Simulasi Volume &amp; Rincian NPA Progresif (Mengacu
              SIMAWAI&apos;)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Perhitungan progresif 5 blok kubikasi untuk 20 Golongan (A1–D5)
              sesuai Lampiran I, II &amp; III Peraturan Gubernur Sulawesi Barat
              Nomor 3 Tahun 2025.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <a
              href="https://simawai.andhyz.my.id/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition"
            >
              Buka SIMAWAI&apos;
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / PDF
            </button>
          </div>
        </div>

        {/* Disclaimer Banner (Sesuai SIMAWAI') */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-[11px] text-amber-950">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>Catatan Penting:</strong> Hasil perhitungan ini hanya
            perkiraan berdasarkan input pengguna, tidak mengikat secara hukum,
            dan Dinas ESDM dibebaskan dari tuntutan atas perbedaan angka pada
            penetapan resmi.
          </span>
        </div>

        {/* Sub-navigation */}
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-1.5 border-b border-slate-100 pb-2 print:hidden">
          {[
            { id: "calc", label: "Kalkulator Simulasi", icon: Calculator },
            {
              id: "matrix",
              label: "Matriks BAT & Tarif NPA (Lampiran III)",
              icon: Table2,
            },
            {
              id: "regulasi",
              label: "Dasar Hukum Pergub & Panduan",
              icon: Scale,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as "calc" | "matrix" | "regulasi")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-sky-700 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* SUB-TAB 1: KALKULATOR SIMULASI */}
        {subTab === "calc" && (
          <div className="grid gap-5 lg:grid-cols-12 pt-1 min-w-0">
            {/* Form Inputs */}
            <div className="lg:col-span-5 space-y-4 min-w-0">
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kriteria Sumber Daya Alam (SDA)
                </label>
                <select
                  value={criteria}
                  onChange={(e) =>
                    setCriteria(e.target.value as SdaCriteriaCode)
                  }
                  className="w-full max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium focus:border-sky-600 focus:outline-none truncate"
                >
                  {SDA_CRITERIA_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  Nilai S = {selectedCriteria.sValue} → Komponen SDA (60% × S) ={" "}
                  <strong>{formatNum(selectedCriteria.weightedS, 1)}</strong>
                </p>
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kelompok Pengguna (Pasal 5)
                </label>
                <select
                  value={group}
                  onChange={(e) =>
                    setGroup(Number(e.target.value) as UserGroupCode)
                  }
                  className="w-full max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium focus:border-sky-600 focus:outline-none truncate"
                >
                  {USER_GROUP_LIST.map((g) => (
                    <option key={g.code} value={g.code}>
                      {g.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500 break-words">
                  Contoh usaha: {selectedGroup.examples}
                </p>
              </div>

              {/* Golongan Badge + Volume + % Tarif Pajak */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="col-span-2 sm:col-span-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 flex sm:flex-col justify-between sm:justify-center items-center">
                  <span className="text-[11px] sm:text-[10px] font-bold uppercase text-sky-700">
                    Golongan Terbentuk
                  </span>
                  <span className="text-xl font-extrabold text-sky-900">
                    {result.golongan}
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Volume (m³)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={volumeM3}
                    onChange={(e) => setVolumeM3(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    % Tarif Pajak
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    placeholder="20"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600 space-y-1">
                <div>
                  <strong>Formula Resmi (Pergub Sulbar No. 3/2025):</strong>
                </div>
                <div>
                  • NPA = HAB ({formatRp(HAB_TOTAL_RP)}) × BAT
                </div>
                <div>
                  • BAT = (60% × S) + (40% × P progresif per blok)
                </div>
                <div>
                  • Pajak Air Tanah Terutang = Total NPA × {result.taxRatePercent}%
                </div>
              </div>
            </div>

            {/* Output Summary & 5-Block Progressive Table */}
            <div className="lg:col-span-7 space-y-4 min-w-0">
              <div className="grid gap-3 sm:grid-cols-2 min-w-0">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 min-w-0">
                  <div className="text-xs font-medium text-slate-500">
                    Total NPA Progresif (Golongan {result.golongan})
                  </div>
                  <div className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900 break-words">
                    {formatRp(result.totalNpaRp)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Total Volume: <strong>{formatNum(result.volumeM3)} m³</strong>
                  </div>
                </div>

                <div className="rounded-xl bg-gradient-to-br from-sky-700 to-teal-700 p-4 text-white min-w-0">
                  <div className="text-xs font-medium text-sky-100">
                    Pajak Air Tanah Terutang (Total NPA ×{" "}
                    {formatNum(result.taxRatePercent, 1)}%)
                  </div>
                  <div className="mt-1 text-xl sm:text-2xl font-extrabold break-words">
                    {formatRp(result.estimatedTaxRp)}
                  </div>
                  <div className="text-[11px] text-sky-100 mt-0.5">
                    Perkiraan setoran pajak air tanah bulanan
                  </div>
                </div>
              </div>

              {/* Mobile Card View for 5 Progressive Blocks */}
              <div className="sm:hidden space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Rincian 5 Blok Kubikasi Progresif
                </div>
                {result.breakdown.map((row) => (
                  <div
                    key={row.blockLabel}
                    className={`rounded-xl border p-3 text-xs ${
                      row.volumeInBlock > 0
                        ? "border-slate-200 bg-white"
                        : "border-slate-100 bg-slate-50/70 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">
                        Blok {row.blockLabel}
                      </span>
                      <span className="font-extrabold text-slate-900">
                        {formatRp(row.subtotalNpaRp)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {formatNum(row.volumeInBlock)} m³ × {formatRp(row.rateRp)}
                      </span>
                      <span>BAT {formatNum(row.bat)}</span>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-bold text-sky-950">
                  <span>Total ({formatNum(result.volumeM3)} m³)</span>
                  <span className="text-sm text-sky-800">
                    {formatRp(result.totalNpaRp)}
                  </span>
                </div>
              </div>

              {/* Desktop Table View for 5 Progressive Blocks */}
              <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-3 py-2.5">Blok Kubikasi</th>
                      <th className="px-3 py-2.5 text-right">Volume (m³)</th>
                      <th className="px-3 py-2.5 text-right">BAT</th>
                      <th className="px-3 py-2.5 text-right">
                        Tarif NPA / m³
                      </th>
                      <th className="px-3 py-2.5 text-right">Total NPA Blok</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.breakdown.map((row) => (
                      <tr
                        key={row.blockLabel}
                        className={
                          row.volumeInBlock > 0 ? "bg-white" : "bg-slate-50/50 text-slate-400"
                        }
                      >
                        <td className="px-3 py-2 font-semibold">
                          {row.blockLabel}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {formatNum(row.volumeInBlock)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {formatNum(row.bat)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {formatRp(row.rateRp)}
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-slate-900">
                          {formatRp(row.subtotalNpaRp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-sky-50/80 border-t border-sky-200 font-bold text-slate-900">
                    <tr>
                      <td className="px-3 py-2.5">Total</td>
                      <td className="px-3 py-2.5 text-right">
                        {formatNum(result.volumeM3)} m³
                      </td>
                      <td colSpan={2} className="px-3 py-2.5 text-right text-slate-600">
                        Total NPA Progresif
                      </td>
                      <td className="px-3 py-2.5 text-right text-sky-800">
                        {formatRp(result.totalNpaRp)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: MATRIKS BAT & TARIF NPA (LAMPIRAN III) */}
        {subTab === "matrix" && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-600">
                Menampilkan <strong>BAT</strong> dan{" "}
                <strong>Tarif NPA Resmi (Rp/m³)</strong> untuk HAB ={" "}
                <strong>{formatRp(HAB_TOTAL_RP)}/m³</strong> (Lampiran III
                Pergub Sulbar No. 3/2025).
              </div>
              <select
                value={matrixFilter}
                onChange={(e) =>
                  setMatrixFilter(e.target.value as "ALL" | SdaCriteriaCode)
                }
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
              >
                <option value="ALL">Semua Kriteria (A1 – D5)</option>
                <option value="A">Kriteria A (A1 – A5)</option>
                <option value="B">Kriteria B (B1 – B5)</option>
                <option value="C">Kriteria C (C1 – C5)</option>
                <option value="D">Kriteria D (D1 – D5)</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Gol</th>
                    {VOLUME_BLOCKS.map((b) => (
                      <th key={b.label} className="px-3 py-2.5 text-right">
                        {b.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matrixKeys.map((gol) => {
                    const isSelected = gol === result.golongan;
                    return (
                      <tr
                        key={gol}
                        className={
                          isSelected
                            ? "bg-sky-50 font-semibold"
                            : "hover:bg-slate-50/70"
                        }
                      >
                        <td className="px-3 py-2 font-extrabold text-sky-800">
                          {gol}
                        </td>
                        {OFFICIAL_NPA_MATRIX[gol].map((cell, idx) => (
                          <td
                            key={idx}
                            className="px-3 py-2 text-right whitespace-nowrap"
                          >
                            <div className="font-bold text-slate-900">
                              {formatRp(cell.rateRp)}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              BAT {formatNum(cell.bat)}
                            </div>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: DASAR HUKUM PERGUB & PANDUAN */}
        {subTab === "regulasi" && (
          <div className="space-y-5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Peraturan Gubernur Sulawesi Barat Nomor 3 Tahun 2025
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Tentang Penetapan Nilai Perolehan Air Tanah (ditetapkan 10
                  Januari 2025) • HAB = BPH ({formatRp(HAB_BPH_RP)}) + BPL (
                  {formatRp(HAB_BPL_RP)}) ={" "}
                  <strong>{formatRp(HAB_TOTAL_RP)}/m³</strong>
                </p>
              </div>
              <a
                href="https://simawai.andhyz.my.id/Pergub_Sulbar_No_3_Tahun_2025.pdf"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 transition"
              >
                <FileDown className="h-4 w-4" />
                Unduh PDF Pergub Resmi
              </a>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PERGUB_KEY_ARTICLES.map((item) => (
                <div
                  key={item.article}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-1.5"
                >
                  <span className="inline-block rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                    {item.article}
                  </span>
                  <div className="text-xs font-bold text-slate-900">
                    {item.title}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Panduan Pengusahaan & Konservasi Air Tanah */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs overflow-hidden">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="h-5 w-5 text-teal-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Panduan Pengusahaan &amp; Konservasi Air Tanah
            </h3>
            <p className="text-xs text-slate-500">
              Referensi cepat kepatuhan izin, teknis meter air, sumur resapan,
              dan NPAT Sulawesi Barat
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {AIR_TANAH_GUIDES.map((g) => (
            <div
              key={g.title}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5"
            >
              <span className="inline-block rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                {g.category}
              </span>
              <h4 className="text-sm font-bold text-slate-900">{g.title}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {g.summary}
              </p>
              <ul className="space-y-1.5 pt-1">
                {g.steps.map((s) => (
                  <li
                    key={s}
                    className="flex items-start gap-2 text-xs text-slate-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
