"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Droplets,
  MapPin,
  AlertCircle,
  ArrowLeft,
  UserPlus,
  CheckCircle2,
  AlertTriangle,
  Calendar,
} from "lucide-react";
import { PasswordInput } from "@/components/PasswordInput";
import {
  REGENCY_LIST,
  SULBAR_PROVINCE,
  SULBAR_REGENCIES,
} from "@/lib/sulbar-regions";
import { CAT_ZONE_OPTIONS, getDefaultCoordsForRegency } from "@/lib/cat-zones";
import { evaluatePermitStatus, MONTH_NAMES_ID } from "@/lib/scoring";

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const CURRENT_YEAR = new Date().getFullYear();
const PERMIT_YEARS = Array.from({ length: 20 }, (_, i) => CURRENT_YEAR - 10 + i);
const EXPIRY_YEARS = Array.from({ length: 20 }, (_, i) => CURRENT_YEAR - 2 + i);

function buildIsoDate(year: number, month: number, day: number): string {
  const maxDay = new Date(year, month, 0).getDate();
  const safeDay = Math.min(day, maxDay);
  return `${year}-${String(month).padStart(2, "0")}-${String(safeDay).padStart(
    2,
    "0"
  )}`;
}

export default function RegisterPage() {
  const router = useRouter();

  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [regency, setRegency] = useState(REGENCY_LIST[0]);
  const [district, setDistrict] = useState(SULBAR_REGENCIES[REGENCY_LIST[0]][0]);
  const [addressDetail, setAddressDetail] = useState("");
  const [catZone, setCatZone] = useState(
    getDefaultCoordsForRegency(REGENCY_LIST[0]).defaultCat
  );
  const [latitude, setLatitude] = useState(
    String(getDefaultCoordsForRegency(REGENCY_LIST[0]).lat)
  );
  const [longitude, setLongitude] = useState(
    String(getDefaultCoordsForRegency(REGENCY_LIST[0]).lng)
  );
  const [category, setCategory] = useState<"OVER_10" | "UNDER_OR_EQUAL_10">(
    "OVER_10"
  );
  const [permitNumber, setPermitNumber] = useState("");
  const [permitDebitM3PerDay, setPermitDebitM3PerDay] = useState("");

  // Tanggal, Bulan, dan Tahun Izin
  const [permitDay, setPermitDay] = useState(1);
  const [permitMonth, setPermitMonth] = useState(1);
  const [permitYear, setPermitYear] = useState(CURRENT_YEAR);

  // Masa Berlaku Izin (Tanggal, Bulan, Tahun Berakhir)
  const [expiryDay, setExpiryDay] = useState(1);
  const [expiryMonth, setExpiryMonth] = useState(1);
  const [expiryYear, setExpiryYear] = useState(CURRENT_YEAR + 3);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const districtsForRegency = useMemo(
    () => SULBAR_REGENCIES[regency] || [],
    [regency]
  );

  const permitDateIso = useMemo(
    () => buildIsoDate(permitYear, permitMonth, permitDay),
    [permitYear, permitMonth, permitDay]
  );

  const expiryDateIso = useMemo(
    () => buildIsoDate(expiryYear, expiryMonth, expiryDay),
    [expiryYear, expiryMonth, expiryDay]
  );

  const permitPreview = useMemo(
    () => evaluatePermitStatus(expiryDateIso),
    [expiryDateIso]
  );

  function handleRegencyChange(newRegency: string) {
    setRegency(newRegency);
    const list = SULBAR_REGENCIES[newRegency] || [];
    setDistrict(list[0] || "");
    const geo = getDefaultCoordsForRegency(newRegency);
    setCatZone(geo.defaultCat);
    setLatitude(String(geo.lat));
    setLongitude(String(geo.lng));
  }

  function applyDurationYears(years: number) {
    setExpiryDay(permitDay);
    setExpiryMonth(permitMonth);
    setExpiryYear(permitYear + years);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak sama dengan password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          ownerName,
          regency,
          district,
          addressDetail,
          catZone,
          latitude,
          longitude,
          category,
          permitNumber,
          permitDebitM3PerDay,
          permitDate: permitDateIso,
          permitExpiryDate: expiryDateIso,
          email,
          phone,
          password,
          confirmPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Pendaftaran gagal. Periksa kembali isian Anda.");
        setLoading(false);
        return;
      }

      router.push("/wp");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
      setLoading(false);
    }
  }

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50/40 to-teal-50/40 py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-sky-700 mb-5 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Beranda
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 pb-6 border-b border-slate-100">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-600 text-white shadow-sm">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Pendaftaran Pelaku Usaha — AKUIFER
              </h1>
              <p className="text-xs text-slate-500">
                Patuh Izinnya, Terfasilitasi Usahanya, Terjaga Airnya • Khusus Provinsi Sulawesi Barat
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            {/* Section 1: Data Usaha */}
            <div className="space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-sky-800">
                1. Identitas Usaha
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nama Usaha <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Contoh: PT Tirta Mandar Sejahtera"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nama Pemilik Usaha <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Nama lengkap pemilik / penanggung jawab"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                  />
                </div>
              </div>

              {/* Alamat Khusus Sulawesi Barat */}
              <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-900">
                    <MapPin className="h-4 w-4 text-sky-600" />
                    Alamat Usaha (Khusus Provinsi Sulawesi Barat)
                  </span>
                  <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                    Provinsi: {SULBAR_PROVINCE}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Kabupaten (Sulawesi Barat){" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={regency}
                      onChange={(e) => handleRegencyChange(e.target.value)}
                      required
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                    >
                      {REGENCY_LIST.map((reg) => (
                        <option key={reg} value={reg}>
                          {reg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Kecamatan <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      required
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                    >
                      {districtsForRegency.map((d) => (
                        <option key={d} value={d}>
                          Kec. {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Alamat Lengkap (Jalan / Desa / Kelurahan){" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={addressDetail}
                    onChange={(e) => setAddressDetail(e.target.value)}
                    placeholder="Contoh: Jl. Yos Sudarso No. 12, Kel. Binanga"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Zona Cekungan Air Tanah (CAT)
                    </label>
                    <select
                      value={catZone}
                      onChange={(e) => setCatZone(e.target.value)}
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
                      Latitude Sumur (Opsional)
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="-2.6775"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Longitude Sumur (Opsional)
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="118.8869"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Kategori & Data Izin */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h2 className="text-sm font-bold uppercase tracking-wider text-sky-800">
                2. Kategori Pengusahaan & Masa Berlaku Izin
              </h2>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Kategori Debit Pengusahaan Air Tanah{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setCategory("OVER_10")}
                    className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      category === "OVER_10"
                        ? "border-sky-600 bg-sky-50 ring-2 ring-sky-600/20"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900">
                      Di atas 10 Kubik (&gt; 10 m³/hari)
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      7 indikator: Pajak, Debit, MAT, Sumur Resapan/Pantau, Water
                      Meter, Masa Izin, Uji Kualitas Air.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategory("UNDER_OR_EQUAL_10")}
                    className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      category === "UNDER_OR_EQUAL_10"
                        ? "border-teal-600 bg-teal-50 ring-2 ring-teal-600/20"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900">
                      Di bawah / sama dengan 10 Kubik (≤ 10 m³/hari)
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      4 indikator: Pajak Bulanan, Sumur Resapan, Water Meter,
                      dan Masa Berlaku Izin.
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nomor Izin (SIPA / SIPAT)
                  </label>
                  <input
                    type="text"
                    value={permitNumber}
                    onChange={(e) => setPermitNumber(e.target.value)}
                    placeholder="Opsional, misal: SIPA/76.02/2025/001"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Debit Izin (m³/hari)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={permitDebitM3PerDay}
                    onChange={(e) => setPermitDebitM3PerDay(e.target.value)}
                    placeholder={category === "OVER_10" ? "Misal: 25" : "Misal: 8"}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                  />
                </div>
              </div>

              {/* Tanggal, Bulan, dan Tahun Izin */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 mb-2">
                    <Calendar className="h-4 w-4 text-sky-600" />
                    Tanggal, Bulan, dan Tahun Izin{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">
                        Tanggal
                      </span>
                      <select
                        value={permitDay}
                        onChange={(e) => setPermitDay(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        {DAYS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">
                        Bulan
                      </span>
                      <select
                        value={permitMonth}
                        onChange={(e) => setPermitMonth(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        {MONTH_NAMES_ID.map((m, idx) => (
                          <option key={m} value={idx + 1}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">
                        Tahun
                      </span>
                      <select
                        value={permitYear}
                        onChange={(e) => setPermitYear(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        {PERMIT_YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Masa Berlaku Izin */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <label className="text-sm font-semibold text-slate-800">
                      Masa Berlaku Izin (Tanggal Berakhir){" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-500">Hitung cepat:</span>
                      {[3, 5].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => applyDurationYears(yr)}
                          className="rounded-md border border-sky-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 cursor-pointer"
                        >
                          +{yr} Tahun
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">
                        Tanggal
                      </span>
                      <select
                        value={expiryDay}
                        onChange={(e) => setExpiryDay(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        {DAYS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">
                        Bulan
                      </span>
                      <select
                        value={expiryMonth}
                        onChange={(e) => setExpiryMonth(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        {MONTH_NAMES_ID.map((m, idx) => (
                          <option key={m} value={idx + 1}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">
                        Tahun
                      </span>
                      <select
                        value={expiryYear}
                        onChange={(e) => setExpiryYear(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      >
                        {EXPIRY_YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Live Permit Warning Preview */}
                  <div
                    className={`mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                      permitPreview.status === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : permitPreview.status === "WARNING_6_MONTHS"
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-rose-50 text-rose-800 border border-rose-200"
                    }`}
                  >
                    {permitPreview.status === "ACTIVE" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                    )}
                    <span>
                      Status Izin: <strong>{permitPreview.label}</strong>
                      {permitPreview.status === "WARNING_6_MONTHS" &&
                        " — Peringatan 6 bulan akan aktif otomatis di dashboard Anda."}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Akun Login */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h2 className="text-sm font-bold uppercase tracking-wider text-sky-800">
                3. Informasi Akun Login
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Alamat Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="usaha@email.com"
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nomor HP / WhatsApp <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    autoComplete="tel"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <PasswordInput
                  id="register-password"
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  placeholder="Minimal 6 karakter"
                  required
                  autoComplete="new-password"
                />
                <div>
                  <PasswordInput
                    id="register-confirm-password"
                    label="Konfirmasi Password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder="Ulangi password Anda"
                    required
                    autoComplete="new-password"
                  />
                  {passwordsMatch && (
                    <p className="mt-1 text-xs font-medium text-emerald-600">
                      Password cocok.
                    </p>
                  )}
                  {passwordsMismatch && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      Konfirmasi password belum cocok.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-sky-800 disabled:opacity-60 transition cursor-pointer"
            >
              <UserPlus className="h-4.5 w-4.5" />
              {loading ? "Mendaftarkan Akun WP..." : "Daftar Sebagai Wajib Pajak"}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            Sudah memiliki akun Wajib Pajak?{" "}
            <Link
              href="/login"
              className="font-semibold text-sky-700 hover:text-sky-800 hover:underline"
            >
              Masuk di sini
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
