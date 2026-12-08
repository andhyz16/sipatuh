import { prisma } from "./prisma";
import { evaluatePermitStatus, formatDateID } from "./scoring";
import { buildPermitWarningWaMessage, sendWhatsAppMessage } from "./whatsapp";

export interface PermitNotifOptions {
  ownerName?: string;
  phone?: string;
  permitNumber?: string | null;
}

/**
 * Ensures a WP user has an up-to-date notification if their permit is within 6 months
 * of expiring or already expired. Avoids spamming duplicates within 7 days.
 * If FONNTE_TOKEN is configured and phone is provided, also sends the permit warning
 * directly to the company's WhatsApp automatically.
 */
export async function syncPermitNotificationForUser(
  userId: string,
  businessName: string,
  permitExpiryDate: Date,
  options?: PermitNotifOptions
) {
  const evaluation = evaluatePermitStatus(permitExpiryDate);
  if (!evaluation.needsWarning) return;

  const type =
    evaluation.status === "EXPIRED" ? "PERMIT_EXPIRED" : "PERMIT_WARNING";

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const existing = await prisma.notification.findFirst({
    where: {
      userId,
      type,
      createdAt: { gte: sevenDaysAgo },
    },
  });

  if (existing) return;

  const formattedExpiry = formatDateID(permitExpiryDate);

  if (evaluation.status === "EXPIRED") {
    await prisma.notification.create({
      data: {
        userId,
        type,
        title: "Masa Berlaku Izin Air Tanah Telah Berakhir",
        message: `Izin pengusahaan air tanah untuk ${businessName} telah berakhir pada ${formattedExpiry}. Segera ajukan perpanjangan izin agar skor kepatuhan tidak berkurang.`,
      },
    });
  } else {
    await prisma.notification.create({
      data: {
        userId,
        type,
        title: "Peringatan: Masa Berlaku Izin Kurang dari 6 Bulan",
        message: `Izin pengusahaan air tanah untuk ${businessName} akan berakhir pada ${formattedExpiry} (sisa ${evaluation.daysRemaining} hari). Segera persiapkan proses perpanjangan izin Anda.`,
      },
    });
  }

  // Auto-send WhatsApp permit warning via Fonnte if configured
  if (options?.phone && process.env.FONNTE_TOKEN) {
    const waMessage = buildPermitWarningWaMessage({
      businessName,
      ownerName: options.ownerName || businessName,
      permitNumber: options.permitNumber,
      permitExpiryDate,
      permitEvaluation: evaluation,
    });
    await sendWhatsAppMessage(options.phone, waMessage);
  }
}
