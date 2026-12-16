import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { OFFICIAL_SULBAR_WP_LIST } from "../src/lib/official-wp-sulbar";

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

const OLD_DEMO_EMAILS = [
  "hotel.maleo@sulbar.id",
  "amdk.mandar@sulbar.id",
  "sawit.pasangkayu@sulbar.id",
  "depot.majene@sulbar.id",
  "villa.mamasa@sulbar.id",
  "cucimobil.mateng@sulbar.id",
];

async function main() {
  console.log("Seeding database AKUIFER — 41 WP Berizin Resmi Dinas ESDM Sulbar...");

  const adminPassword = await bcrypt.hash("admin123", 10);

  // 1. Pastikan akun Admin selalu tersedia (Admin-only login)
  await prisma.user.upsert({
    where: { email: "admin@sulbarprov.go.id" },
    update: {},
    create: {
      email: "admin@sulbarprov.go.id",
      phone: "08114100001",
      passwordHash: adminPassword,
      role: "SUPER_ADMIN",
      fullName: "Admin ESDM Sulawesi Barat",
    },
  });

  // 2. Bersihkan 6 akun dummy lama (jika masih ada dari seed awal)
  const oldDemoUsers = await prisma.user.findMany({
    where: { email: { in: OLD_DEMO_EMAILS } },
    select: { id: true },
  });
  if (oldDemoUsers.length > 0) {
    const ids = oldDemoUsers.map((u) => u.id);
    await prisma.businessProfile.deleteMany({
      where: { userId: { in: ids } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: ids } },
    });
    console.log(`Membersihkan ${oldDemoUsers.length} data contoh dummy lama.`);
  }

  // 3. Masukkan 41 WP Berizin Resmi dari PDF Dinas ESDM Sulbar (idempotent berdasarkan permitNumber)
  let inserted = 0;
  for (const item of OFFICIAL_SULBAR_WP_LIST) {
    const existing = await prisma.businessProfile.findFirst({
      where: { permitNumber: item.permitNumber },
    });
    if (existing) continue;

    const expiryDate = new Date(item.permitExpiryDate);
    // Estimasi tanggal terbit 5 tahun sebelum masa berlaku berakhir (bisa diedit Admin kapan saja)
    const permitDate = new Date(expiryDate);
    permitDate.setFullYear(permitDate.getFullYear() - 5);

    const category =
      item.permitDebitM3PerDay > 10 ? "OVER_10" : "UNDER_OR_EQUAL_10";

    await prisma.businessProfile.create({
      data: {
        businessName: item.businessName,
        ownerName: item.ownerName,
        province: "Sulawesi Barat",
        regency: item.regency,
        district: item.district,
        addressDetail: `Kec. ${item.district}, ${item.regency}, Sulawesi Barat`,
        category,
        permitNumber: item.permitNumber,
        permitType: item.permitType,
        permitDebitM3PerDay: item.permitDebitM3PerDay,
        wellDepthM: item.wellDepthM,
        pumpType: item.pumpType,
        permitDate,
        permitExpiryDate: expiryDate,
        latitude: item.latitude,
        longitude: item.longitude,
        catZone: item.catZone,
      },
    });
    inserted += 1;
  }

  console.log(
    `Seed selesai! ${inserted} WP berizin resmi baru ditambahkan (total referensi 41 WP Dinas ESDM Sulbar).`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
