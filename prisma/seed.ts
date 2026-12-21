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
  console.log("Seeding database AKUIFER — 41 WP Berizin & Data SIPA Lengkap Dinas ESDM Sulbar...");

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

  // 3. Sinkronkan 41 WP Berizin Resmi + Data Lengkap SIPA (idempotent & non-destruktif terhadap laporan kepatuhan)
  let inserted = 0;
  let enriched = 0;

  for (const item of OFFICIAL_SULBAR_WP_LIST) {
    const lookupNumbers = item.legacyPermitNumber
      ? [item.permitNumber, item.legacyPermitNumber]
      : [item.permitNumber];

    const existing = await prisma.businessProfile.findFirst({
      where: { permitNumber: { in: lookupNumbers } },
    });

    const permitDate = new Date(item.permitDate);
    const expiryDate = new Date(item.permitExpiryDate);
    const category =
      item.permitDebitM3PerDay > 10 ? "OVER_10" : "UNDER_OR_EQUAL_10";

    const sipaData = {
      businessName: item.businessName,
      ownerName: item.ownerName,
      nib: item.nib,
      province: "Sulawesi Barat",
      regency: item.regency,
      district: item.district,
      village: item.village,
      addressDetail: item.addressDetail,
      category,
      permitNumber: item.permitNumber,
      permitType: item.permitType,
      permitAuthority: item.permitAuthority,
      permitDurationYears: item.permitDurationYears,
      registrationNumber: item.registrationNumber,
      wellCount: item.wellCount,
      wellNumber: item.wellNumber,
      purpose: item.purpose,
      permitDebitM3PerDay: item.permitDebitM3PerDay,
      wellDepthM: item.wellDepthM,
      wellDiameterInch: item.wellDiameterInch,
      aquiferDepth: item.aquiferDepth,
      screenDepth: item.screenDepth,
      pumpType: item.pumpType,
      pumpDepth: item.pumpDepth,
      permitDate,
      permitExpiryDate: expiryDate,
      latitude: item.latitude,
      longitude: item.longitude,
      catZone: item.catZone,
    };

    if (existing) {
      await prisma.businessProfile.update({
        where: { id: existing.id },
        data: {
          ...sipaData,
          // Jangan timpa nomor HP yang mungkin sudah diedit manual Admin jika SIPA kosong
          contactPhone: existing.contactPhone || item.contactPhone || null,
        },
      });
      enriched += 1;
    } else {
      await prisma.businessProfile.create({
        data: {
          ...sipaData,
          contactPhone: item.contactPhone || null,
        },
      });
      inserted += 1;
    }
  }

  console.log(
    `Seed selesai! ${inserted} WP baru ditambahkan, ${enriched} WP diperbarui dengan data SIPA lengkap (total 41 WP resmi).`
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
