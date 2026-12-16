import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { INDICATORS_OVER_10, MONTH_NAMES_ID } from "@/lib/scoring";
import { buildVerificationWaMessage, buildWaMeUrl } from "@/lib/whatsapp";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "ALL";
  const indicatorType = searchParams.get("indicatorType") || "ALL";

  const where: Record<string, unknown> = {};
  if (status !== "ALL") where.status = status;
  if (indicatorType !== "ALL") where.indicatorType = indicatorType;

  const reports = await prisma.complianceReport.findMany({
    where,
    include: {
      business: {
        include: {
          user: {
            select: { id: true, email: true, phone: true },
          },
        },
      },
    },
    orderBy: [{ status: "desc" }, { createdAt: "desc" }],
  });

  // Sort PENDING first, then newest
  reports.sort((a, b) => {
    if (a.status === "PENDING" && b.status !== "PENDING") return -1;
    if (a.status !== "PENDING" && b.status === "PENDING") return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return NextResponse.json({ reports });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const reportId = String(body.reportId || "");
    const decision = String(body.status || "");
    const adminNotes = body.adminNotes ? String(body.adminNotes).trim() : null;

    if (!reportId || !["APPROVED", "REJECTED"].includes(decision)) {
      return NextResponse.json(
        { error: "Data verifikasi tidak valid." },
        { status: 400 }
      );
    }

    if (decision === "REJECTED" && !adminNotes) {
      return NextResponse.json(
        { error: "Mohon isi alasan penolakan agar WP dapat memperbaiki laporan." },
        { status: 400 }
      );
    }

    const report = await prisma.complianceReport.findUnique({
      where: { id: reportId },
      include: {
        business: {
          include: {
            user: { select: { phone: true } },
          },
        },
      },
    });

    if (!report) {
      return NextResponse.json(
        { error: "Laporan tidak ditemukan." },
        { status: 404 }
      );
    }

    const updated = await prisma.complianceReport.update({
      where: { id: reportId },
      data: {
        status: decision,
        adminNotes,
        verifiedAt: new Date(),
        verifiedById: session.userId,
      },
    });

    const indicatorDef = INDICATORS_OVER_10.find(
      (i) => i.key === report.indicatorType
    );
    const indicatorLabel = indicatorDef?.label || report.indicatorType;
    const periodText = `${MONTH_NAMES_ID[report.periodMonth - 1] || ""} ${report.periodYear}`;

    if (report.business.userId) {
      await prisma.notification.create({
        data: {
          userId: report.business.userId,
          type: decision === "APPROVED" ? "REPORT_APPROVED" : "REPORT_REJECTED",
          title:
            decision === "APPROVED"
              ? `Laporan Disetujui: ${indicatorDef?.shortLabel || indicatorLabel}`
              : `Laporan Perlu Perbaikan: ${indicatorDef?.shortLabel || indicatorLabel}`,
          message:
            decision === "APPROVED"
              ? `Laporan ${indicatorLabel} periode ${periodText} telah diverifikasi dan disetujui oleh Admin.${adminNotes ? ` Catatan: ${adminNotes}` : ""}`
              : `Laporan ${indicatorLabel} periode ${periodText} ditolak. Alasan: ${adminNotes}. Silakan kirim ulang laporan dengan bukti yang sesuai.`,
        },
      });
    }

    const wpPhone =
      report.business.contactPhone || report.business.user?.phone || "";
    const waMessage = buildVerificationWaMessage({
      businessName: report.business.businessName,
      ownerName: report.business.ownerName,
      indicatorLabel,
      periodText,
      status: decision,
      adminNotes,
    });

    return NextResponse.json({
      message:
        decision === "APPROVED"
          ? "Laporan berhasil disetujui dan masuk ke skor kepatuhan WP."
          : "Laporan ditolak dan catatan perbaikan tersimpan.",
      report: updated,
      whatsappPreview: wpPhone
        ? {
            reportId: updated.id,
            businessName: report.business.businessName,
            phone: wpPhone,
            waMeUrl: buildWaMeUrl(wpPhone, waMessage),
            fonnteConfigured: Boolean(process.env.FONNTE_TOKEN),
          }
        : null,
    });
  } catch (err) {
    console.error("Verify report error:", err);
    return NextResponse.json(
      { error: "Gagal memproses verifikasi laporan." },
      { status: 500 }
    );
  }
}
