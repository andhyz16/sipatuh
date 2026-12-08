"use client";

import React, { useMemo, useState } from "react";
import { Calculator, BookOpen, CheckCircle2, Info } from "lucide-react";
import {
  AIR_TANAH_GUIDES,
  NPAT_USAGE_GROUPS,
  simulateNpat,
} from "@/lib/npat";
import { SULBAR_CAT_ZONES } from "@/lib/cat-zones";

function formatRp(amount: number): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(amount);
}

export function NpatSimulator() {
  const [volumeM3, setVolumeM3] = useState("450");
  const [groupId, setGroupId] = useState(NPAT_USAGE_GROUPS[0].id);
  const [catZoneName, setCatZoneName] = useState(SULBAR_CAT_ZONES[2].name);
  const [taxRate, setTaxRate] = useState("20");

  const selectedZone = useMemo(
    () => SULBAR_CAT_ZONES.find((z) => z.name === catZoneName),
    [catZoneName]
  );

  const result = useMemo(
    () =>
      simulateNpat({
        volumeM3: Number(volumeM3) || 0,
        groupId,
        zoneFactor: selectedZone?.npatZoneFactor ?? 1.0,
        taxRatePercent: Number(taxRate) || 20,
      }),
    [volumeM3, groupId, selectedZone, taxRate]
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Inputs */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Calculator className="h-5 w-5 text-sky-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Simulasi NPAT & Pajak Air Tanah
              </h3>
              <p className="text-xs text-slate-500">
                Estimasi Nilai Perolehan Air Tanah (NPAT) bulanan
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Volume Pengambilan Air Tanah (m³ / bulan)
            </label>
            <input
              type="number"
              min="0"
              step="10"
              value={volumeM3}
              onChange={(e) => setVolumeM3(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kelompok Usaha / Peruntukan
            </label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              {NPAT_USAGE_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Zona CAT Sulawesi Barat
              </label>
              <select
                value={catZoneName}
                onChange={(e) => setCatZoneName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium"
              >
                {SULBAR_CAT_ZONES.map((z) => (
                  <option key={z.id} value={z.name}>
                    {z.name} ({z.status})
                  </option>
                ))}
                <option value="Non-CAT">Non-CAT (Faktor 1.0)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tarif Pajak Air Tanah (%)
              </label>
              <input
                type="number"
                min="1"
                max="20"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-sky-50 border border-sky-200 p-3 text-[11px] text-sky-900">
            <Info className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
            <span>
              Simulasi ini membantu pelaku usaha memperkirakan kewajiban bulanan.
              Penetapan resmi tetap mengacu pada SKPD Bapenda & Pergub NPAT Provinsi
              Sulawesi Barat.
            </span>
          </div>
        </div>

        {/* Output Breakdown */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="grid gap-3 sm:grid-cols-2 mb-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="text-xs font-medium text-slate-500">
                  Estimasi Total NPAT
                </div>
                <div className="mt-1 text-xl font-extrabold text-slate-900">
                  {formatRp(result.totalNpatRp)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Faktor Zona: {result.zoneFactor}× • Volume: {result.volumeM3} m³
                </div>
              </div>

              <div className="rounded-xl bg-gradient-to-br from-sky-700 to-teal-700 p-4 text-white">
                <div className="text-xs font-medium text-sky-100">
                  Estimasi Pajak Air Tanah ({result.taxRatePercent}%)
                </div>
                <div className="mt-1 text-2xl font-extrabold">
                  {formatRp(result.estimatedTaxRp)}
                </div>
                <div className="text-[11px] text-sky-100 mt-0.5">
                  Perkiraan setoran pajak per bulan
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Lapisan Volume</th>
                    <th className="px-3 py-2.5 text-right">Volume (m³)</th>
                    <th className="px-3 py-2.5 text-right">HDA Efektif/m³</th>
                    <th className="px-3 py-2.5 text-right">Subtotal NPAT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.breakdown.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-6 text-center text-slate-400"
                      >
                        Masukkan volume pengambilan di atas 0 m³.
                      </td>
                    </tr>
                  ) : (
                    result.breakdown.map((row) => (
                      <tr key={row.rangeLabel}>
                        <td className="px-3 py-2 font-semibold text-slate-800">
                          {row.rangeLabel}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-700">
                          {row.volumeInTier}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-700">
                          {formatRp(row.effectiveRateRp)}
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-slate-900">
                          {formatRp(row.subtotalNpatRp)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Panduan Air Tanah */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="h-5 w-5 text-teal-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Panduan Pengusahaan & Konservasi Air Tanah
            </h3>
            <p className="text-xs text-slate-500">
              Referensi cepat kepatuhan izin, teknis meter air, sumur resapan, dan
              NPAT Sulawesi Barat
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
