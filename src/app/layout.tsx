import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AKUIFER — Aplikasi Kepatuhan Izin, Fasilitasi, dan Evaluasi Air Tanah",
  description:
    "Patuh Izinnya, Terfasilitasi Usahanya, Terjaga Airnya. Platform terpadu pengawasan kepatuhan, pemetaan CAT & sebaran sumur, fasilitasi NPAT, serta evaluasi air tanah Provinsi Sulawesi Barat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
