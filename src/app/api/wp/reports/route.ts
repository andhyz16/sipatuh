import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getIndicatorsForCategory } from "@/lib/scoring";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "WP") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const business = await prisma.businessProfile.findUnique({
      where: { userId: session.userId },
    });

    if (!business) {
      return NextResponse.json(
        { error: "Profil usaha tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const indicatorType = String(body.indicatorType || "").trim();
    const periodMonth = Number(body.periodMonth);
    const periodYear = Number(body.periodYear);
    const summaryText = String(body.summaryText || "").trim();
    const details = body.details && typeof body.details === "object" ? body.details : {};
    const attachmentUrl = body.attachmentUrl ? String(body.attachmentUrl) : null;
    const attachmentName = body.attachmentName ? String(body.attachmentName) : null;

    const allowedIndicators = getIndicatorsForCategory(business.category)
      .filter((i) => i.key !== "PERMIT_VALIDITY")
      .map((i) => i.key);

    if (!allowedIndicators.includes(indicatorType as never)) {
      return NextResponse.json(
        { error: "Jenis indikator tidak berlaku untuk kategori usaha Anda." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(periodMonth) ||
      periodMonth < 1 ||
      periodMonth > 12 ||
      !Number.isInteger(periodYear) ||
      periodYear < 2020 ||
      periodYear > 2100
    ) {
      return NextResponse.json(
        { error: "Periode bulan dan tahun tidak valid." },
        { status: 400 }
      );
    }

    if (!summaryText) {
      return NextResponse.json(
        { error: "Ringkasan/nilai laporan wajib diisi." },
        { status: 400 }
      );
    }

    const created = await prisma.complianceReport.create({
      data: {
        businessId: business.id,
        indicatorType,
        periodMonth,
        periodYear,
        summaryText,
        detailsJson: JSON.stringify(details),
        attachmentUrl,
        attachmentName,
        status: "PENDING",
      },
    });

    return NextResponse.json(
      {
        message: "Laporan berhasil dikirim dan menunggu verifikasi Super Admin.",
        report: created,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create report error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan laporan." },
      { status: 500 }
    );
  }
}
