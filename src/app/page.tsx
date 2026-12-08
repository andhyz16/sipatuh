import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Droplets,
  ShieldCheck,
  Map,
  HandHelping,
  ClipboardCheck,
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
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-600 text-white shadow-sm">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-900 leading-none">
                AKUIFER
              </div>
              <div className="text-[11px] font-medium text-teal-700 mt-0.5">
                Patuh, Mudah, Terjaga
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
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/15 px-3.5 py-1 text-xs font-semibold text-sky-200 mb-4">
                  <MapPin className="h-3.5 w-3.5" />
                  Provinsi Sulawesi Barat — ESDM &amp; Bapenda
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl leading-tight">
                  AKUIFER
                </h1>
                <p className="mt-2 text-lg font-semibold text-sky-200">
                  Aplikasi Kepatuhan Izin, Fasilitasi, dan Evaluasi Air Tanah
                </p>
                <p className="mt-2 text-sm italic text-teal-200 font-medium">
                  &ldquo;Patuh Izinnya, Terfasilitasi Usahanya, Terjaga Airnya&rdquo;
                </p>
                <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                  Aplikasi AKUIFER hadir bukan hanya untuk mengawasi, tetapi juga
                  untuk memfasilitasi pelaku usaha dan mengevaluasi kelestarian
                  air tanah di Provinsi Sulawesi Barat secara transparan.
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

              {/* 4 Pilar AKUIFER */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-sky-200">
                    4 Pilar Layanan AKUIFER
                  </h2>

                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-sky-500/20 p-2 text-sky-300 shrink-0">
                      <Map className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Aplikasi &amp; Peta CAT</div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Dashboard utama, peta Cekungan Air Tanah (CAT), peta sebaran
                        sumur, dan notifikasi jatuh tempo + WhatsApp.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-emerald-500/20 p-2 text-emerald-300 shrink-0">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Kepatuhan 3 Warna + Alasan Jelas</div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Status Hijau (Patuh), Kuning (Peringatan), Merah (Tidak Patuh)
                        dengan penyebab rinci: izin mati, meter air tidak lapor, debit
                        melebihi izin, hingga tunggakan NPAT.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-amber-500/20 p-2 text-amber-300 shrink-0">
                      <HandHelping className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Fasilitasi Pelaku Usaha</div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Simulasi NPAT, pengingat izin 6 bulan sebelum berakhir, layanan
                        konsultasi, pengajuan keberatan, dan panduan air tanah.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-teal-500/20 p-2 text-teal-300 shrink-0">
                      <ClipboardCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Evaluasi ESDM – Bapenda</div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Evaluasi realisasi debit vs kuota izin, laporan triwulan terpadu
                        ESDM – Bapenda, dan rekomendasi tindak lanjut otomatis.
                      </p>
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
              Indikator Penilaian &amp; Status Kepatuhan AKUIFER
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Bobot nilai skor disesuaikan berdasarkan kategori debit pengusahaan
              air tanah dan dikelompokkan dalam 3 status warna yang transparan.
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

              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Status Kepatuhan Pelaku Usaha (3 Warna)
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-800 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>
                      <strong>Hijau (Patuh):</strong> Skor ≥ 80, izin aktif, NPAT &amp; meter air patuh.
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-amber-900 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
                    <span>
                      <strong>Kuning (Peringatan):</strong> Skor 50–79, izin ≤ 6 bln, atau ada kewajiban tertunda.
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800 font-semibold">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shrink-0" />
                    <span>
                      <strong>Merah (Tidak Patuh):</strong> Skor &lt; 50, izin mati, debit melebihi izin, atau tunggakan NPAT.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <strong>AKUIFER</strong> — Aplikasi Kepatuhan Izin, Fasilitasi, dan Evaluasi Air Tanah Provinsi Sulawesi Barat • <em>Patuh Izinnya, Terfasilitasi Usahanya, Terjaga Airnya</em>
      </footer>
    </div>
  );
}
