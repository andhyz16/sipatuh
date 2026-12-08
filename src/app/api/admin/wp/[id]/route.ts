import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateComplianceScore, formatDateID } from "@/lib/scoring";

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
  const body = await request.json();
  const title =
    String(body.title || "").trim() ||
    "Pengingat Perpanjangan Masa Berlaku Izin Air Tanah";
  const customMessage = String(body.message || "").trim();

  const business = await prisma.businessProfile.findUnique({
    where: { id },
  });

  if (!business) {
    return NextResponse.json(
      { error: "Data Wajib Pajak tidak ditemukan." },
      { status: 404 }
    );
  }

  const message =
    customMessage ||
    `Yth. ${business.ownerName} (${business.businessName}), masa berlaku izin pengusahaan air tanah Anda berakhir pada ${formatDateID(
      business.permitExpiryDate
    )}. Mohon segera mengajukan perpanjangan izin ke instansi terkait di Provinsi Sulawesi Barat.`;

  await prisma.notification.create({
    data: {
      userId: business.userId,
      type: "PERMIT_WARNING",
      title,
      message,
    },
  });

  return NextResponse.json({
    message: `Notifikasi pengingat berhasil dikirim ke ${business.businessName}.`,
  });
}
