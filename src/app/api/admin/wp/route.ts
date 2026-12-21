import { NextResponse } from "next/server";
import { getSession, normalizePhone } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isValidSulbarRegency, SULBAR_PROVINCE } from "@/lib/sulbar-regions";
import { getDefaultCoordsForRegency } from "@/lib/cat-zones";

interface WpInputItem {
  businessName?: string;
  ownerName?: string;
  nib?: string;
  regency?: string;
  district?: string;
  village?: string;
  addressDetail?: string;
  permitNumber?: string;
  permitType?: string;
  permitAuthority?: string;
  permitDurationYears?: number | string | null;
  registrationNumber?: string;
  wellCount?: number | string | null;
  wellNumber?: string;
  purpose?: string;
  permitDate?: string;
  permitExpiryDate?: string;
  permitDebitM3PerDay?: number | string | null;
  wellDepthM?: number | string | null;
  wellDiameterInch?: number | string | null;
  aquiferDepth?: string;
  screenDepth?: string;
  pumpType?: string;
  pumpDepth?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  catZone?: string;
  contactPhone?: string;
  contactEmail?: string;
}

async function upsertSingleWp(item: WpInputItem) {
  const businessName = String(item.businessName || "").trim();
  if (!businessName) throw new Error("Nama usaha wajib diisi.");

  const regency = String(item.regency || "Kabupaten Mamuju").trim();
  if (!isValidSulbarRegency(regency)) {
    throw new Error(`Kabupaten tidak valid untuk Sulawesi Barat: ${regency}`);
  }
  const district = String(item.district || "").trim() || "Mamuju";
  const ownerName = String(item.ownerName || "").trim() || businessName;
  const addressDetail =
    String(item.addressDetail || "").trim() ||
    `Kec. ${district}, ${regency}, ${SULBAR_PROVINCE}`;

  const debitNum =
    item.permitDebitM3PerDay !== undefined &&
    item.permitDebitM3PerDay !== "" &&
    item.permitDebitM3PerDay !== null
      ? Number(item.permitDebitM3PerDay)
      : 5;
  const safeDebit = Number.isFinite(debitNum) ? debitNum : 5;
  const category = safeDebit > 10 ? "OVER_10" : "UNDER_OR_EQUAL_10";

  const depthNum =
    item.wellDepthM !== undefined &&
    item.wellDepthM !== "" &&
    item.wellDepthM !== null
      ? Number(item.wellDepthM)
      : null;

  const permitExpiryDate = new Date(
    String(item.permitExpiryDate || "2031-01-01")
  );
  if (Number.isNaN(permitExpiryDate.getTime())) {
    throw new Error(`Tanggal masa berlaku izin tidak valid untuk ${businessName}.`);
  }

  let permitDate = item.permitDate ? new Date(String(item.permitDate)) : null;
  if (!permitDate || Number.isNaN(permitDate.getTime())) {
    permitDate = new Date(permitExpiryDate);
    permitDate.setFullYear(permitDate.getFullYear() - 5);
  }

  const geoDefault = getDefaultCoordsForRegency(regency);
  const latNum =
    item.latitude !== undefined && item.latitude !== "" && item.latitude !== null
      ? Number(item.latitude)
      : geoDefault.lat;
  const lngNum =
    item.longitude !== undefined && item.longitude !== "" && item.longitude !== null
      ? Number(item.longitude)
      : geoDefault.lng;

  const permitNumber = item.permitNumber
    ? String(item.permitNumber).trim()
    : null;
  const contactPhone = item.contactPhone
    ? normalizePhone(String(item.contactPhone).trim())
    : null;
  const contactEmail = item.contactEmail
    ? String(item.contactEmail).trim().toLowerCase()
    : null;

  const wellCountNum =
    item.wellCount !== undefined && item.wellCount !== "" && item.wellCount !== null
      ? Math.max(1, Math.round(Number(item.wellCount)))
      : 1;
  const diameterNum =
    item.wellDiameterInch !== undefined &&
    item.wellDiameterInch !== "" &&
    item.wellDiameterInch !== null
      ? Number(item.wellDiameterInch)
      : null;
  const durationNum =
    item.permitDurationYears !== undefined &&
    item.permitDurationYears !== "" &&
    item.permitDurationYears !== null
      ? Math.max(1, Math.round(Number(item.permitDurationYears)))
      : null;

  const payload = {
    businessName,
    ownerName,
    nib: item.nib ? String(item.nib).trim() : null,
    contactPhone,
    contactEmail,
    province: SULBAR_PROVINCE,
    regency,
    district,
    village: item.village ? String(item.village).trim() : null,
    addressDetail,
    category,
    permitNumber,
    permitType: item.permitType ? String(item.permitType).trim() : "Penataan",
    permitAuthority: item.permitAuthority ? String(item.permitAuthority).trim() : null,
    permitDurationYears:
      durationNum !== null && Number.isFinite(durationNum) ? durationNum : null,
    registrationNumber: item.registrationNumber
      ? String(item.registrationNumber).trim()
      : null,
    wellCount: Number.isFinite(wellCountNum) ? wellCountNum : 1,
    wellNumber: item.wellNumber ? String(item.wellNumber).trim() : "SB-1",
    purpose: item.purpose ? String(item.purpose).trim() : null,
    permitDebitM3PerDay: safeDebit,
    wellDepthM: depthNum !== null && Number.isFinite(depthNum) ? depthNum : null,
    wellDiameterInch:
      diameterNum !== null && Number.isFinite(diameterNum) ? diameterNum : null,
    aquiferDepth: item.aquiferDepth ? String(item.aquiferDepth).trim() : null,
    screenDepth: item.screenDepth ? String(item.screenDepth).trim() : null,
    pumpType: item.pumpType ? String(item.pumpType).trim() : "Centrifugal",
    pumpDepth: item.pumpDepth ? String(item.pumpDepth).trim() : null,
    permitDate,
    permitExpiryDate,
    latitude: Number.isFinite(latNum) ? latNum : geoDefault.lat,
    longitude: Number.isFinite(lngNum) ? lngNum : geoDefault.lng,
    catZone: item.catZone ? String(item.catZone).trim() : geoDefault.defaultCat,
  };

  if (permitNumber) {
    const existing = await prisma.businessProfile.findFirst({
      where: { permitNumber },
    });
    if (existing) {
      const updated = await prisma.businessProfile.update({
        where: { id: existing.id },
        data: payload,
      });
      return { record: updated, mode: "updated" as const };
    }
  }

  const created = await prisma.businessProfile.create({ data: payload });
  return { record: created, mode: "created" as const };
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await request.json();

    // Bulk Excel Import
    if (Array.isArray(body.items)) {
      let createdCount = 0;
      let updatedCount = 0;
      for (const item of body.items as WpInputItem[]) {
        const res = await upsertSingleWp(item);
        if (res.mode === "created") createdCount += 1;
        else updatedCount += 1;
      }
      return NextResponse.json(
        {
          message: `Impor WP Berizin selesai: ${createdCount} WP baru ditambahkan, ${updatedCount} WP diperbarui.`,
          createdCount,
          updatedCount,
        },
        { status: 201 }
      );
    }

    // Single WP creation
    const res = await upsertSingleWp(body as WpInputItem);
    return NextResponse.json(
      {
        message:
          res.mode === "created"
            ? `WP "${res.record.businessName}" berhasil ditambahkan.`
            : `WP "${res.record.businessName}" (Nomor SK sama) berhasil diperbarui.`,
        business: res.record,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Admin create/import WP error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menyimpan data WP berizin.",
      },
      { status: 400 }
    );
  }
}
