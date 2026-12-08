import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SI-PATUH Air Tanah — Provinsi Sulawesi Barat",
  description:
    "Sistem Pelaporan & Penilaian Tingkat Kepatuhan Wajib Pajak Pengusahaan Air Tanah Provinsi Sulawesi Barat",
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
