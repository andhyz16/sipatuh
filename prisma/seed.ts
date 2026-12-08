import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

// Load .env.local or .env automatically when running seed standalone
for (const envFile of [".env.local", ".env"]) {
  const fullPath = path.join(process.cwd(), envFile);
  if (fs.existsSync(fullPath)) {
    const lines = fs.readFileSync(fullPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const prisma = new PrismaClient();

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log("Seeding database Laporan WP Pengusahaan Air Tanah Sulawesi Barat...");

  const adminPassword = await bcrypt.hash("admin123", 10);
  const wpPassword = await bcrypt.hash("wp123456", 10);

  // 1. Admin (selalu dipastikan ada)
  await prisma.user.upsert({
    where: { email: "admin@sulbarprov.go.id" },
    update: { fullName: "Admin ESDM Sulawesi Barat" },
    create: {
      email: "admin@sulbarprov.go.id",
      phone: "08114100001",
      passwordHash: adminPassword,
      role: "SUPER_ADMIN",
      fullName: "Admin ESDM Sulawesi Barat",
    },
  });

  // Hanya isi data contoh 6 WP jika belum ada data usaha di database
  const existingBusinessCount = await prisma.businessProfile.count();
  if (existingBusinessCount > 0) {
    // Backfill koordinat & zona CAT untuk data lama yang belum punya
    const geoDefaults: Record<string, { lat: number; lng: number; cat: string }> = {
      "Kabupaten Mamuju": { lat: -2.6775, lng: 118.8869, cat: "CAT Sampaga" },
      "Kabupaten Majene": { lat: -3.5403, lng: 118.9707, cat: "Non-CAT (Luar Cekungan Air Tanah)" },
      "Kabupaten Polewali Mandar": { lat: -3.4325, lng: 119.3435, cat: "CAT Polewali" },
      "Kabupaten Mamasa": { lat: -2.9364, lng: 119.3812, cat: "Non-CAT (Luar Cekungan Air Tanah)" },
      "Kabupaten Mamuju Tengah": { lat: -2.0491, lng: 119.3364, cat: "CAT Sampaga" },
      "Kabupaten Pasangkayu": { lat: -1.1743, lng: 119.3665, cat: "CAT Pasangkayu" },
    };
    const withoutGeo = await prisma.businessProfile.findMany({
      where: { OR: [{ latitude: null }, { catZone: null }] },
    });
    for (const b of withoutGeo) {
      const g = geoDefaults[b.regency] || geoDefaults["Kabupaten Mamuju"];
      await prisma.businessProfile.update({
        where: { id: b.id },
        data: {
          latitude: b.latitude ?? g.lat,
          longitude: b.longitude ?? g.lng,
          catZone: b.catZone ?? g.cat,
        },
      });
    }

    const reqCount = await prisma.serviceRequest.count();
    if (reqCount === 0) {
      const firstBiz = await prisma.businessProfile.findFirst({
        orderBy: { createdAt: "asc" },
      });
      if (firstBiz) {
        await prisma.serviceRequest.create({
          data: {
            businessId: firstBiz.id,
            type: "KONSULTASI",
            subject: "Konsultasi Persyaratan Perpanjangan SIPA & Sumur Pantau",
            message:
              "Mohon arahan mengenai kelengkapan berkas perpanjangan izin air tanah 6 bulan sebelum masa berlaku habis.",
            status: "OPEN",
          },
        });
      }
    }

    console.log(
      `Seed selesai: Admin & koordinat CAT diperbarui (sudah ada ${existingBusinessCount} WP terdaftar).`
    );
    return;
  }

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const sampleWPs = [
    {
      email: "hotel.maleo@sulbar.id",
      phone: "081242001001",
      businessName: "PT Maleo Grand Hotel Mamuju",
      ownerName: "H. Andi Syahrul",
      regency: "Kabupaten Mamuju",
      district: "Simboro",
      addressDetail: "Jl. Yos Sudarso No. 51, Kel. Simboro",
      category: "OVER_10",
      permitNumber: "SIPA/76.02/2024/0014",
      permitDebitM3PerDay: 45,
      permitDate: new Date(currentYear - 2, 2, 15),
      permitExpiryDate: addDays(now, 420), // Aktif (>6 bulan)
      reports: [
        {
          indicatorType: "TAX_PAYMENT",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "Rp 3.850.000 — SSPD #2026-00412",
          detailsJson: JSON.stringify({
            nominalRp: 3850000,
            paymentDate: `${currentYear}-${String(currentMonth).padStart(2, "0")}-04`,
            receiptNumber: "SSPD-2026-00412",
          }),
          status: "APPROVED",
          adminNotes: "Bukti setor pajak sesuai dengan perhitungan debit.",
        },
        {
          indicatorType: "DEBIT_MONTHLY",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "1.240 m³ (Meter 14.200 → 15.440)",
          detailsJson: JSON.stringify({
            meterStart: 14200,
            meterEnd: 15440,
            volumeM3: 1240,
          }),
          status: "APPROVED",
          adminNotes: "Foto angka water meter jelas dan cocok.",
        },
        {
          indicatorType: "MAT_MONTHLY",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "MAT Statis 11.4 m / MAT Dinamis 16.2 m",
          detailsJson: JSON.stringify({
            staticDepthM: 11.4,
            dynamicDepthM: 16.2,
            measurementMethod: "Water Level Meter Digital",
          }),
          status: "APPROVED",
          adminNotes: "Kondisi muka air tanah stabil.",
        },
        {
          indicatorType: "INFILTRATION_WELL",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "3 Sumur Resapan + 1 Sumur Pantau (Baik)",
          detailsJson: JSON.stringify({
            wellType: "Sumur Resapan & Sumur Pantau",
            wellCount: 4,
            condition: "Berfungsi Baik & Terawat",
          }),
          status: "APPROVED",
          adminNotes: "Terverifikasi lapangan.",
        },
        {
          indicatorType: "WATER_METER",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "SN: WM-SULBAR-8821 (Terkalibrasi & Bersegel)",
          detailsJson: JSON.stringify({
            brand: "Itron DN50",
            serialNumber: "WM-SULBAR-8821",
            calibrationStatus: "Terkalibrasi",
          }),
          status: "APPROVED",
          adminNotes: "Segel utuh.",
        },
        {
          indicatorType: "WATER_QUALITY",
          periodMonth: Math.max(1, currentMonth - 1),
          periodYear: currentYear,
          summaryText: "pH 7.2 | TDS 210 mg/L — Memenuhi Baku Mutu (Labkesda Sulbar)",
          detailsJson: JSON.stringify({
            labName: "UPTD Labkesda Provinsi Sulawesi Barat",
            ph: 7.2,
            tdsMgL: 210,
            turbidityNTU: 1.1,
            resultStatus: "Memenuhi Baku Mutu",
          }),
          status: "APPROVED",
          adminNotes: "Hasil lab lengkap dan masih berlaku.",
        },
      ],
    },
    {
      email: "amdk.mandar@sulbar.id",
      phone: "081342002002",
      businessName: "CV Tirta Mandar Sejahtera (AMDK)",
      ownerName: "Muhammad Rusli",
      regency: "Kabupaten Polewali Mandar",
      district: "Wonomulyo",
      addressDetail: "Jl. Poros Trans Sulawesi Km 14, Kec. Wonomulyo",
      category: "OVER_10",
      permitNumber: "SIPA/76.04/2023/0089",
      permitDebitM3PerDay: 60,
      permitDate: new Date(currentYear - 3, 5, 10),
      permitExpiryDate: addDays(now, 115), // Peringatan <= 6 bulan!
      reports: [
        {
          indicatorType: "TAX_PAYMENT",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "Rp 5.120.000 — SSPD #2026-00588",
          detailsJson: JSON.stringify({
            nominalRp: 5120000,
            paymentDate: `${currentYear}-${String(currentMonth).padStart(2, "0")}-03`,
            receiptNumber: "SSPD-2026-00588",
          }),
          status: "APPROVED",
        },
        {
          indicatorType: "DEBIT_MONTHLY",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "1.680 m³ (Meter 32.100 → 33.780)",
          detailsJson: JSON.stringify({
            meterStart: 32100,
            meterEnd: 33780,
            volumeM3: 1680,
          }),
          status: "APPROVED",
        },
        {
          indicatorType: "MAT_MONTHLY",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "MAT Statis 9.8 m / MAT Dinamis 14.5 m",
          detailsJson: JSON.stringify({
            staticDepthM: 9.8,
            dynamicDepthM: 14.5,
          }),
          status: "PENDING",
        },
        {
          indicatorType: "INFILTRATION_WELL",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "4 Sumur Resapan + 1 Sumur Pantau",
          detailsJson: JSON.stringify({
            wellType: "Sumur Resapan & Sumur Pantau",
            wellCount: 5,
            condition: "Baik",
          }),
          status: "APPROVED",
        },
        {
          indicatorType: "WATER_METER",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "SN: WM-PM-4410 (Aktif & Bersegel)",
          detailsJson: JSON.stringify({
            brand: "Onda Industrial DN65",
            serialNumber: "WM-PM-4410",
            calibrationStatus: "Terkalibrasi",
          }),
          status: "APPROVED",
        },
        {
          indicatorType: "WATER_QUALITY",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "pH 7.0 | TDS 185 mg/L — Menunggu Verifikasi Lab",
          detailsJson: JSON.stringify({
            labName: "Balai Besar Lab Kesehatan Makassar",
            ph: 7.0,
            tdsMgL: 185,
            resultStatus: "Memenuhi Baku Mutu",
          }),
          status: "PENDING",
        },
      ],
    },
    {
      email: "sawit.pasangkayu@sulbar.id",
      phone: "082142003003",
      businessName: "PT Surya Agro Pasangkayu",
      ownerName: "Ir. Hendra Wijaya",
      regency: "Kabupaten Pasangkayu",
      district: "Bambalamotu",
      addressDetail: "Poros Pasangkayu–Palu Km 22, Kec. Bambalamotu",
      category: "OVER_10",
      permitNumber: "SIPA/76.01/2021/0031",
      permitDebitM3PerDay: 85,
      permitDate: new Date(currentYear - 5, 1, 20),
      permitExpiryDate: addDays(now, -18), // Kadaluarsa!
      reports: [
        {
          indicatorType: "TAX_PAYMENT",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "Rp 6.400.000 — Menunggu Verifikasi",
          detailsJson: JSON.stringify({
            nominalRp: 6400000,
            paymentDate: `${currentYear}-${String(currentMonth).padStart(2, "0")}-06`,
          }),
          status: "PENDING",
        },
        {
          indicatorType: "WATER_METER",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "SN: WM-PSK-1092",
          detailsJson: JSON.stringify({
            brand: "Sensus DN80",
            serialNumber: "WM-PSK-1092",
            calibrationStatus: "Perlu Kalibrasi Ulang",
          }),
          status: "APPROVED",
        },
        {
          indicatorType: "DEBIT_MONTHLY",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "2.150 m³",
          detailsJson: JSON.stringify({
            meterStart: 88000,
            meterEnd: 90150,
            volumeM3: 2150,
          }),
          status: "REJECTED",
          adminNotes: "Foto angka water meter buram dan tidak terbaca. Mohon unggah foto yang jelas.",
        },
      ],
    },
    {
      email: "depot.majene@sulbar.id",
      phone: "085242004004",
      businessName: "Depot Air Minum Murni Banggae",
      ownerName: "Hj. St. Rahmawati",
      regency: "Kabupaten Majene",
      district: "Banggae",
      addressDetail: "Jl. Jenderal Sudirman No. 18, Kel. Pangali-Ali",
      category: "UNDER_OR_EQUAL_10",
      permitNumber: "SIPA-K/76.05/2024/0112",
      permitDebitM3PerDay: 6.5,
      permitDate: new Date(currentYear - 1, 7, 5),
      permitExpiryDate: addDays(now, 650), // Aktif
      reports: [
        {
          indicatorType: "TAX_PAYMENT",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "Rp 425.000 — Lunas Bank Sulselbar",
          detailsJson: JSON.stringify({
            nominalRp: 425000,
            paymentDate: `${currentYear}-${String(currentMonth).padStart(2, "0")}-02`,
            receiptNumber: "BSSB-99182",
          }),
          status: "APPROVED",
        },
        {
          indicatorType: "INFILTRATION_WELL",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "1 Sumur Resapan Buis Beton (Diameter 1m)",
          detailsJson: JSON.stringify({
            wellType: "Sumur Resapan",
            wellCount: 1,
            condition: "Berfungsi Baik",
          }),
          status: "APPROVED",
        },
        {
          indicatorType: "WATER_METER",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "SN: WM-MJN-0341 (Aktif)",
          detailsJson: JSON.stringify({
            brand: "BR Water Meter 1/2 inch",
            serialNumber: "WM-MJN-0341",
            calibrationStatus: "Terkalibrasi",
          }),
          status: "APPROVED",
        },
      ],
    },
    {
      email: "villa.mamasa@sulbar.id",
      phone: "085342005005",
      businessName: "Penginapan & Kafe Lembah Mamasa",
      ownerName: "Yohanis Demmaroa",
      regency: "Kabupaten Mamasa",
      district: "Mamasa",
      addressDetail: "Jl. Demmatande No. 27, Kel. Mamasa",
      category: "UNDER_OR_EQUAL_10",
      permitNumber: "SIPA-K/76.03/2023/0045",
      permitDebitM3PerDay: 8,
      permitDate: new Date(currentYear - 3, 4, 12),
      permitExpiryDate: addDays(now, 148), // Peringatan <= 6 bulan!
      reports: [
        {
          indicatorType: "TAX_PAYMENT",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "Rp 510.000 — SSPD #2026-00321",
          detailsJson: JSON.stringify({
            nominalRp: 510000,
            paymentDate: `${currentYear}-${String(currentMonth).padStart(2, "0")}-05`,
          }),
          status: "APPROVED",
        },
        {
          indicatorType: "WATER_METER",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "SN: WM-MMS-2201 (Aktif)",
          detailsJson: JSON.stringify({
            brand: "Onda 3/4 inch",
            serialNumber: "WM-MMS-2201",
            calibrationStatus: "Terkalibrasi",
          }),
          status: "APPROVED",
        },
        {
          indicatorType: "INFILTRATION_WELL",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "1 Sumur Resapan — Menunggu Verifikasi",
          detailsJson: JSON.stringify({
            wellType: "Sumur Resapan",
            wellCount: 1,
            condition: "Baru Dibangun",
          }),
          status: "PENDING",
        },
      ],
    },
    {
      email: "cucimobil.mateng@sulbar.id",
      phone: "082242006006",
      businessName: "Usaha Cuci Kendaraan & Laundry Topoyo",
      ownerName: "Arman Jaya",
      regency: "Kabupaten Mamuju Tengah",
      district: "Topoyo",
      addressDetail: "Jl. Poros Topoyo–Tobadak No. 9, Kec. Topoyo",
      category: "UNDER_OR_EQUAL_10",
      permitNumber: "SIPA-K/76.06/2024/0019",
      permitDebitM3PerDay: 7,
      permitDate: new Date(currentYear - 2, 1, 8),
      permitExpiryDate: addDays(now, 310), // Aktif
      reports: [
        {
          indicatorType: "WATER_METER",
          periodMonth: currentMonth,
          periodYear: currentYear,
          summaryText: "SN: WM-MTG-0912",
          detailsJson: JSON.stringify({
            brand: "Amico 3/4 inch",
            serialNumber: "WM-MTG-0912",
            calibrationStatus: "Terkalibrasi",
          }),
          status: "APPROVED",
        },
      ],
    },
  ];

  for (const item of sampleWPs) {
    const existing = await prisma.user.findUnique({
      where: { email: item.email },
    });
    if (existing) continue;

    const user = await prisma.user.create({
      data: {
        email: item.email,
        phone: item.phone,
        passwordHash: wpPassword,
        role: "WP",
        fullName: item.ownerName,
        businessProfile: {
          create: {
            businessName: item.businessName,
            ownerName: item.ownerName,
            province: "Sulawesi Barat",
            regency: item.regency,
            district: item.district,
            addressDetail: item.addressDetail,
            category: item.category,
            permitNumber: item.permitNumber,
            permitDebitM3PerDay: item.permitDebitM3PerDay,
            permitDate: item.permitDate,
            permitExpiryDate: item.permitExpiryDate,
            reports: {
              create: item.reports.map((r) => ({
                indicatorType: r.indicatorType,
                periodMonth: r.periodMonth,
                periodYear: r.periodYear,
                summaryText: r.summaryText,
                detailsJson: r.detailsJson,
                status: r.status,
                adminNotes: r.adminNotes ?? null,
                verifiedAt: r.status === "APPROVED" ? now : null,
              })),
            },
          },
        },
      },
    });

    // Add initial permit warning notifications if expiring <= 183 days
    const daysLeft = Math.floor(
      (item.permitExpiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysLeft <= 0) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: "PERMIT_EXPIRED",
          title: "Masa Berlaku Izin Air Tanah Telah Berakhir",
          message: `Izin pengusahaan air tanah ${item.businessName} telah kadaluarsa. Segera lakukan perpanjangan izin.`,
        },
      });
    } else if (daysLeft <= 183) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: "PERMIT_WARNING",
          title: "Peringatan: Masa Berlaku Izin Kurang dari 6 Bulan",
          message: `Izin pengusahaan air tanah ${item.businessName} akan berakhir dalam ${daysLeft} hari. Mohon segera mengurus perpanjangan izin.`,
        },
      });
    }
  }

  console.log("Seed selesai! Akun Admin & 6 WP Sulawesi Barat siap digunakan.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
