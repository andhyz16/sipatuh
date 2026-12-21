import { NextResponse } from "next/server";
import { getSession, normalizePhone } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  calculateComplianceScore,
  evaluatePermitStatus,
  formatDateID,
} from "@/lib/scoring";
import {
  buildPermitWarningWaMessage,
  sendWhatsAppMessage,
} from "@/lib/whatsapp";
import { isValidSulbarRegency } from "@/lib/sulbar-regions";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const now = new Date();
  const periodMonth = Number(searchParams.get("month")) || now.getMonth() + 1;
  const periodYear = Number(searchParams.get("year")) || now.getFullYear();

  const business = await prisma.businessProfile.findUnique({
    where: { id },
    include: {
      user: {
        select: { id: true, email: true, phone: true, fullName: true },
      },
      reports: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!business) {
    return NextResponse.json(
      { error: "Data Wajib Pajak tidak ditemukan." },
      { status: 404 }
    );
  }

  const score = calculateComplianceScore({
    category: business.category,
    permitExpiryDate: business.permitExpiryDate,
    permitDebitM3PerDay: business.permitDebitM3PerDay,
    reports: business.reports,
    periodMonth,
    periodYear,
  });

  const resolvedPhone = business.contactPhone || business.user?.phone || "";
  const resolvedEmail = business.contactEmail || business.user?.email || "";

  return NextResponse.json({
    business: {
      ...business,
      user: {
        email: resolvedEmail,
        phone: resolvedPhone,
      },
    },
    score,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const businessName = String(body.businessName || "").trim();
    const ownerName = String(body.ownerName || "").trim();
    const regency = String(body.regency || "").trim();
    const district = String(body.district || "").trim();
    const addressDetail = String(body.addressDetail || "").trim();

    if (!businessName || !ownerName || !regency || !district) {
      return NextResponse.json(
        { error: "Nama usaha, pemilik, kabupaten, dan kecamatan wajib diisi." },
        { status: 400 }
      );
    }
    if (!isValidSulbarRegency(regency)) {
      return NextResponse.json(
        { error: "Kabupaten harus berada di wilayah Provinsi Sulawesi Barat." },
        { status: 400 }
      );
    }

    const debit =
      body.permitDebitM3PerDay !== undefined &&
      body.permitDebitM3PerDay !== "" &&
      body.permitDebitM3PerDay !== null
        ? Number(body.permitDebitM3PerDay)
        : 5;
    const safeDebit = Number.isFinite(debit) ? debit : 5;
    const category = safeDebit > 10 ? "OVER_10" : "UNDER_OR_EQUAL_10";

    const wellDepthM =
      body.wellDepthM !== undefined &&
      body.wellDepthM !== "" &&
      body.wellDepthM !== null
        ? Number(body.wellDepthM)
        : null;
    const latitude =
      body.latitude !== undefined &&
      body.latitude !== "" &&
      body.latitude !== null
        ? Number(body.latitude)
        : null;
    const longitude =
      body.longitude !== undefined &&
      body.longitude !== "" &&
      body.longitude !== null
        ? Number(body.longitude)
        : null;

    const permitExpiryDate = new Date(String(body.permitExpiryDate || ""));
    if (Number.isNaN(permitExpiryDate.getTime())) {
      return NextResponse.json(
        { error: "Tanggal masa berlaku izin tidak valid." },
        { status: 400 }
      );
    }

    const permitDateRaw = body.permitDate
      ? new Date(String(body.permitDate))
      : null;

    const wellCountRaw =
      body.wellCount !== undefined && body.wellCount !== "" && body.wellCount !== null
        ? Math.max(1, Math.round(Number(body.wellCount)))
        : null;
    const wellDiameterRaw =
      body.wellDiameterInch !== undefined &&
      body.wellDiameterInch !== "" &&
      body.wellDiameterInch !== null
        ? Number(body.wellDiameterInch)
        : null;
    const durationRaw =
      body.permitDurationYears !== undefined &&
      body.permitDurationYears !== "" &&
      body.permitDurationYears !== null
        ? Math.max(1, Math.round(Number(body.permitDurationYears)))
        : null;

    const updated = await prisma.businessProfile.update({
      where: { id },
      data: {
        businessName,
        ownerName,
        nib: body.nib ? String(body.nib).trim() : null,
        regency,
        district,
        village: body.village ? String(body.village).trim() : null,
        addressDetail:
          addressDetail || `Kec. ${district}, ${regency}, Sulawesi Barat`,
        category,
        permitNumber: body.permitNumber
          ? String(body.permitNumber).trim()
          : null,
        permitType: body.permitType ? String(body.permitType).trim() : null,
        permitAuthority: body.permitAuthority
          ? String(body.permitAuthority).trim()
          : null,
        permitDurationYears:
          durationRaw !== null && Number.isFinite(durationRaw) ? durationRaw : null,
        registrationNumber: body.registrationNumber
          ? String(body.registrationNumber).trim()
          : null,
        wellCount:
          wellCountRaw !== null && Number.isFinite(wellCountRaw) ? wellCountRaw : 1,
        wellNumber: body.wellNumber ? String(body.wellNumber).trim() : null,
        purpose: body.purpose ? String(body.purpose).trim() : null,
        permitDebitM3PerDay: safeDebit,
        wellDepthM:
          wellDepthM !== null && Number.isFinite(wellDepthM) ? wellDepthM : null,
        wellDiameterInch:
          wellDiameterRaw !== null && Number.isFinite(wellDiameterRaw)
            ? wellDiameterRaw
            : null,
        aquiferDepth: body.aquiferDepth ? String(body.aquiferDepth).trim() : null,
        screenDepth: body.screenDepth ? String(body.screenDepth).trim() : null,
        pumpType: body.pumpType ? String(body.pumpType).trim() : null,
        pumpDepth: body.pumpDepth ? String(body.pumpDepth).trim() : null,
        ...(permitDateRaw && !Number.isNaN(permitDateRaw.getTime())
          ? { permitDate: permitDateRaw }
          : {}),
        permitExpiryDate,
        latitude:
          latitude !== null && Number.isFinite(latitude) ? latitude : null,
        longitude:
          longitude !== null && Number.isFinite(longitude) ? longitude : null,
        catZone: body.catZone ? String(body.catZone).trim() : null,
        contactPhone: body.contactPhone
          ? normalizePhone(String(body.contactPhone).trim())
          : null,
        contactEmail: body.contactEmail
          ? String(body.contactEmail).trim().toLowerCase()
          : null,
      },
    });

    return NextResponse.json({
      message: `Data WP "${updated.businessName}" berhasil diperbarui.`,
      business: updated,
    });
  } catch (err) {
    console.error("Update WP error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data WP." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  await prisma.businessProfile.delete({ where: { id } });
  return NextResponse.json({
    message: "Data WP berizin berhasil dihapus.",
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const title =
    String(body.title || "").trim() ||
    "Pengingat Perpanjangan Masa Berlaku Izin Air Tanah";
  const customMessage = String(body.message || "").trim();

  const business = await prisma.businessProfile.findUnique({
    where: { id },
    include: {
      user: { select: { phone: true, email: true } },
    },
  });

  if (!business) {
    return NextResponse.json(
      { error: "Data Wajib Pajak tidak ditemukan." },
      { status: 404 }
    );
  }

  const phone = business.contactPhone || business.user?.phone || "";
  const permitEvaluation = evaluatePermitStatus(business.permitExpiryDate);

  const inAppMessage =
    customMessage ||
    `Yth. ${business.ownerName} (${business.businessName}), masa berlaku izin pengusahaan air tanah Anda berakhir pada ${formatDateID(
      business.permitExpiryDate
    )}. Mohon segera mengajukan perpanjangan izin ke Dinas ESDM Provinsi Sulawesi Barat.`;

  if (business.userId) {
    await prisma.notification.create({
      data: {
        userId: business.userId,
        type:
          permitEvaluation.status === "EXPIRED"
            ? "PERMIT_EXPIRED"
            : "PERMIT_WARNING",
        title,
        message: inAppMessage,
      },
    });
  }

  if (!phone) {
    return NextResponse.json(
      {
        error:
          "Nomor HP/WA perusahaan belum diisi. Klik Edit Data WP terlebih dahulu untuk mengisi nomor WhatsApp.",
      },
      { status: 400 }
    );
  }

  const waText =
    customMessage ||
    buildPermitWarningWaMessage({
      businessName: business.businessName,
      ownerName: business.ownerName,
      permitNumber: business.permitNumber,
      permitExpiryDate: business.permitExpiryDate,
      permitEvaluation,
    });

  const whatsapp = await sendWhatsAppMessage(phone, waText);

  return NextResponse.json({
    message: whatsapp.sentViaApi
      ? `Pesan WhatsApp otomatis terkirim ke ${business.businessName} (${phone}).`
      : `Membuka WhatsApp untuk mengirim pengingat ke ${business.businessName} (${phone}).`,
    whatsapp,
  });
}
