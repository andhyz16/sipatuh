import { prisma } from "./prisma";
import { evaluatePermitStatus, formatDateID } from "./scoring";

/**
 * Ensures a WP user has an up-to-date notification if their permit is within 6 months
 * of expiring or already expired. Avoids spamming duplicates within 7 days.
 */
export async function syncPermitNotificationForUser(
  userId: string,
  businessName: string,
  permitExpiryDate: Date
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
}
