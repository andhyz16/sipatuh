"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Droplets,
  LogIn,
  AlertCircle,
  ArrowLeft,
  Shield,
  Building2,
} from "lucide-react";
import { PasswordInput } from "@/components/PasswordInput";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk. Periksa kembali akun Anda.");
        setLoading(false);
        return;
      }

      if (data.user?.role === "SUPER_ADMIN") {
        router.push("/admin");
      } else {
        router.push("/wp");
      }
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
      setLoading(false);
    }
  }

  function fillDemo(idVal: string, passVal: string) {
    setIdentifier(idVal);
    setPassword(passVal);
    setError("");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50/40 to-teal-50/40 flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-sky-700 mb-6 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Beranda
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-600 text-white shadow-sm">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Masuk ke SI-PATUH
              </h1>
              <p className="text-xs text-slate-500">
                Portal Wajib Pajak & Super Admin — Sulawesi Barat
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="identifier"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Alamat Email atau Nomor HP{" "}
                <span className="text-rose-500">*</span>
              </label>
              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="contoh@email.com atau 0812xxxxxxxx"
                required
                autoComplete="username"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 transition"
              />
            </div>

            <PasswordInput
              id="password"
              label="Password"
              value={password}
              onChange={setPassword}
              placeholder="Masukkan password Anda"
              required
              autoComplete="current-password"
            />

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-800 disabled:opacity-60 transition cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            Belum terdaftar sebagai Wajib Pajak?{" "}
            <Link
              href="/register"
              className="font-semibold text-sky-700 hover:text-sky-800 hover:underline"
            >
              Daftar WP di sini
            </Link>
          </div>
        </div>

        {/* Quick Demo Access Box */}
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Akun Demo Cepat (Klik untuk Isi Otomatis)
          </div>
          <div className="grid gap-2">
            <button
              type="button"
              onClick={() => fillDemo("admin@sulbarprov.go.id", "admin123")}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-sky-300 hover:bg-sky-50/50 transition cursor-pointer"
            >
              <span className="flex items-center gap-2 font-semibold text-slate-800">
                <Shield className="h-3.5 w-3.5 text-sky-700" />
                Super Admin Sulawesi Barat
              </span>
              <span className="text-slate-500">admin@sulbarprov.go.id</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("amdk.mandar@sulbar.id", "wp123456")}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-sky-300 hover:bg-sky-50/50 transition cursor-pointer"
            >
              <span className="flex items-center gap-2 font-semibold text-slate-800">
                <Building2 className="h-3.5 w-3.5 text-teal-700" />
                WP &gt;10 m³ (Izin ≤6 Bln)
              </span>
              <span className="text-slate-500">081342002002</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("depot.majene@sulbar.id", "wp123456")}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-sky-300 hover:bg-sky-50/50 transition cursor-pointer"
            >
              <span className="flex items-center gap-2 font-semibold text-slate-800">
                <Building2 className="h-3.5 w-3.5 text-emerald-700" />
                WP ≤10 m³ (Depot Majene)
              </span>
              <span className="text-slate-500">085242004004</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
