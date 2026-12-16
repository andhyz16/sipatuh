import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { INDICATORS_OVER_10, MONTH_NAMES_ID } from "@/lib/scoring";
import {
  buildVerificationWaMessage,
  sendWhatsAppMessage,
} from "@/lib/whatsapp";

/**
 * Allows Admin to explicitly send a WhatsApp notification for a verified report
 * (Approve / Reject). Uses Fonnte API when FONNTE_TOKEN is configured, and always
 * returns a pre-filled wa.me link as instant fallback.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const reportId = String(body.reportId || "").trim();

    if (!reportId) {
      return NextResponse.json(
        { error: "ID laporan tidak valid." },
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

    const indicatorDef = INDICATORS_OVER_10.find(
      (i) => i.key === report.indicatorType
    );
    const indicatorLabel = indicatorDef?.label || report.indicatorType;
    const periodText = `${MONTH_NAMES_ID[report.periodMonth - 1] || ""} ${
      report.periodYear
    }`;

    const waMessage = buildVerificationWaMessage({
      businessName: report.business.businessName,
      ownerName: report.business.ownerName,
      indicatorLabel,
      periodText,
      status: report.status,
      adminNotes: report.adminNotes,
    });

    const phone =
      report.business.contactPhone || report.business.user?.phone || "";
    if (!phone) {
      return NextResponse.json(
        {
          error:
            "Nomor HP/WA perusahaan belum diisi. Silakan lengkapi di Detail → Edit Data WP.",
        },
        { status: 400 }
      );
    }

    const whatsapp = await sendWhatsAppMessage(phone, waMessage);

    return NextResponse.json({
      message: whatsapp.sentViaApi
        ? `Hasil verifikasi berhasil dikirim via WhatsApp (Fonnte) ke ${report.business.businessName}.`
        : `Membuka WhatsApp untuk mengirim hasil verifikasi ke ${report.business.businessName}.`,
      whatsapp,
    });
  } catch (err) {
    console.error("Admin WhatsApp send error:", err);
    return NextResponse.json(
      { error: "Gagal menyiapkan pengiriman WhatsApp." },
      { status: 500 }
    );
  }
}
