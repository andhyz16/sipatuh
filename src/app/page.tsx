import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Droplets,
  ShieldCheck,
  BellRing,
  BarChart3,
  CheckCircle2,
  ArrowRight,
  Building2,
  MapPin,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { INDICATORS_OVER_10, INDICATORS_UNDER_10 } from "@/lib/scoring";

export default async function HomePage() {
  const session = await getSession();
  if (session?.role === "SUPER_ADMIN") {
    redirect("/admin");
  }
  if (session?.role === "WP") {
    redirect("/wp");
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-600 text-white shadow-sm">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-900">
                SI-PATUH Air Tanah
              </div>
              <div className="text-xs text-slate-500">
                Provinsi Sulawesi Barat
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-800 transition"
            >
              Daftar WP
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-sky-950 to-teal-950 text-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-22">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/15 px-3.5 py-1 text-xs font-semibold text-sky-200 mb-5">
                  <MapPin className="h-3.5 w-3.5" />
                  Khusus Wajib Pajak Pengusahaan Air Tanah — Sulawesi Barat
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl leading-tight">
                  Pelaporan & Penilaian Tingkat Kepatuhan Pengusahaan Air Tanah
                </h1>
                <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-2xl">
                  Platform digital terpadu untuk pelaporan bulanan Wajib Pajak (WP),
                  verifikasi bukti oleh Super Admin, perhitungan skor kepatuhan otomatis
                  skala 0–100, serta peringatan dini 6 bulan sebelum masa berlaku izin berakhir.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-900/40 hover:bg-sky-400 transition"
                  >
                    Masuk ke Portal (WP / Admin)
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/15 transition"
                  >
                    <Building2 className="h-4 w-4" />
                    Pendaftaran WP Baru
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-sky-200 mb-4">
                    Keunggulan Sistem
                  </h2>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-emerald-500/20 p-2 text-emerald-300">
                        <BarChart3 className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold">
                          Skor Kepatuhan Otomatis (0–100)
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Pembobotan proporsional untuk kategori &gt;10 m³/hari dan ≤10 m³/hari
                          dengan 4 predikat kepatuhan.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-amber-500/20 p-2 text-amber-300">
                        <BellRing className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold">
                          Notifikasi Izin 6 Bulan Sebelum Berakhir
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Sistem otomatis memberi peringatan kepada WP & Super Admin saat sisa
                          masa berlaku izin ≤ 6 bulan.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-sky-500/20 p-2 text-sky-300">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold">
                          Verifikasi Bukti & Rekap Super Admin
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Super Admin memverifikasi bukti foto/PDF, memantau kepatuhan per kabupaten,
                          dan mengekspor rekapitulasi.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Scoring Breakdown Comparison */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl font-bold text-slate-900">
              Indikator Penilaian Kepatuhan Wajib Pajak
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Kewajiban pelaporan dan bobot nilai skor disesuaikan secara otomatis berdasarkan
              kategori debit pengusahaan air tanah.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* > 10 m3 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <div>
                  <span className="inline-block rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">
                    KATEGORI &gt; 10 KUBIK / HARI
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">
                    Pengusahaan Debit &gt; 10 m³/hari
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-sky-700">7</div>
                  <div className="text-xs text-slate-500">Indikator</div>
                </div>
              </div>
              <ul className="space-y-2.5">
                {INDICATORS_OVER_10.map((ind) => (
                  <li
                    key={ind.key}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2 text-slate-800 font-medium">
                      <CheckCircle2 className="h-4 w-4 text-sky-600 shrink-0" />
                      {ind.label}
                    </span>
                    <span className="ml-2 shrink-0 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700">
                      {ind.weight} poin
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* <= 10 m3 */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                  <div>
                    <span className="inline-block rounded-lg bg-teal-100 px-2.5 py-1 text-xs font-bold text-teal-800">
                      KATEGORI ≤ 10 KUBIK / HARI
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">
                      Pengusahaan Debit ≤ 10 m³/hari
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-extrabold text-teal-700">4</div>
                    <div className="text-xs text-slate-500">Indikator</div>
                  </div>
                </div>
                <ul className="space-y-2.5">
                  {INDICATORS_UNDER_10.map((ind) => (
                    <li
                      key={ind.key}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm"
                    >
                      <span className="flex items-center gap-2 text-slate-800 font-medium">
                        <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                        {ind.label}
                      </span>
                      <span className="ml-2 shrink-0 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700">
                        {ind.weight} poin
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Predikat Tingkat Kepatuhan (Skor 0 – 100)
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-800 font-semibold">
                    85 – 100 : Sangat Patuh
                  </div>
                  <div className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-sky-800 font-semibold">
                    70 – 84 : Patuh
                  </div>
                  <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-800 font-semibold">
                    50 – 69 : Cukup Patuh
                  </div>
                  <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800 font-semibold">
                    &lt; 50 : Tidak Patuh
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        SI-PATUH Air Tanah — Sistem Pelaporan Wajib Pajak Pengusahaan Air Tanah Provinsi Sulawesi Barat
      </footer>
    </div>
  );
}
