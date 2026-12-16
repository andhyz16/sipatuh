import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getIndicatorsForCategory } from "@/lib/scoring";

/**
 * Allows Admin to directly record verified compliance reports/assessments
 * for any licensed WP (since WP accounts do not self-login).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    const business = await prisma.businessProfile.findUnique({ where: { id } });
    if (!business) {
      return NextResponse.json(
        { error: "Data WP tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const indicatorType = String(body.indicatorType || "").trim();
    const periodMonth = Number(body.periodMonth);
    const periodYear = Number(body.periodYear);
    const summaryText = String(body.summaryText || "").trim();
    const details =
      body.details && typeof body.details === "object" ? body.details : {};
    const attachmentUrl = body.attachmentUrl ? String(body.attachmentUrl) : null;
    const attachmentName = body.attachmentName
      ? String(body.attachmentName)
      : null;
    const adminNotes = body.adminNotes ? String(body.adminNotes).trim() : null;

    const allowed = getIndicatorsForCategory(business.category)
      .filter((i) => i.key !== "PERMIT_VALIDITY")
      .map((i) => i.key);

    if (!allowed.includes(indicatorType as never)) {
      return NextResponse.json(
        { error: "Indikator ini tidak berlaku untuk kategori debit WP tersebut." },
        { status: 400 }
      );
    }

    if (!summaryText) {
      return NextResponse.json(
        { error: "Ringkasan / nilai laporan wajib diisi." },
        { status: 400 }
      );
    }

    const created = await prisma.complianceReport.create({
      data: {
        businessId: business.id,
        indicatorType,
        periodMonth: Number.isInteger(periodMonth) ? periodMonth : new Date().getMonth() + 1,
        periodYear: Number.isInteger(periodYear) ? periodYear : new Date().getFullYear(),
        summaryText,
        detailsJson: JSON.stringify(details),
        attachmentUrl,
        attachmentName,
        status: "APPROVED",
        adminNotes: adminNotes || "Diinput & diverifikasi langsung oleh Admin ESDM",
        verifiedAt: new Date(),
        verifiedById: session.userId,
      },
    });

    return NextResponse.json(
      {
        message: "Data kepatuhan WP berhasil disimpan dan langsung masuk skor!",
        report: created,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Admin record compliance error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan data kepatuhan WP." },
      { status: 500 }
    );
  }
}
