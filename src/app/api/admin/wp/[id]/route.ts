import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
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

  return NextResponse.json({
    business,
    score,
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

  const permitEvaluation = evaluatePermitStatus(business.permitExpiryDate);

  const inAppMessage =
    customMessage ||
    `Yth. ${business.ownerName} (${business.businessName}), masa berlaku izin pengusahaan air tanah Anda berakhir pada ${formatDateID(
      business.permitExpiryDate
    )}. Mohon segera mengajukan perpanjangan izin ke instansi terkait di Provinsi Sulawesi Barat.`;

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

  const waText =
    customMessage ||
    buildPermitWarningWaMessage({
      businessName: business.businessName,
      ownerName: business.ownerName,
      permitNumber: business.permitNumber,
      permitExpiryDate: business.permitExpiryDate,
      permitEvaluation,
    });

  const whatsapp = await sendWhatsAppMessage(business.user.phone, waText);

  return NextResponse.json({
    message: whatsapp.sentViaApi
      ? `Notifikasi aplikasi & pesan WhatsApp otomatis terkirim ke ${business.businessName} (${business.user.phone}).`
      : `Notifikasi aplikasi tersimpan untuk ${business.businessName}. Membuka WhatsApp untuk mengirim pesan ke ${business.user.phone}.`,
    whatsapp,
  });
}
