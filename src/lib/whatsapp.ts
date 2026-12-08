import { formatDateID, type PermitEvaluation } from "./scoring";

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://akuifer.andhyz.my.id";

export function toWhatsAppNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return "62" + digits.slice(1);
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  if (digits.startsWith("8")) {
    return "62" + digits;
  }
  return digits;
}

export function buildWaMeUrl(phone: string, message: string): string {
  const waNumber = toWhatsAppNumber(phone);
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}

export function buildPermitWarningWaMessage(params: {
  businessName: string;
  ownerName: string;
  permitNumber?: string | null;
  permitExpiryDate: Date | string;
  permitEvaluation: PermitEvaluation;
}): string {
  const {
    businessName,
    ownerName,
    permitNumber,
    permitExpiryDate,
    permitEvaluation,
  } = params;

  const isExpired = permitEvaluation.status === "EXPIRED";
  const headerStatus = isExpired
    ? "PEMBERITAHUAN: MASA BERLAKU IZIN TELAH BERAKHIR (IZIN MATI)"
    : "PERINGATAN DINI: MASA BERLAKU IZIN ≤ 6 BULAN";

  return [
    "*AKUIFER — Aplikasi Kepatuhan Izin, Fasilitasi, dan Evaluasi Air Tanah*",
    "_Patuh Izinnya, Terfasilitasi Usahanya, Terjaga Airnya_",
    "",
    `Yth. ${ownerName}`,
    `Pimpinan *${businessName}*`,
    "",
    `*${headerStatus}*`,
    `• No. Izin: ${permitNumber || "-"}`,
    `• Berakhir pada: *${formatDateID(permitExpiryDate)}*`,
    `• Status: ${permitEvaluation.label}`,
    "",
    isExpired
      ? "Mohon segera mengurus perpanjangan izin pengusahaan air tanah dan memanfaatkan layanan konsultasi di portal AKUIFER agar status kepatuhan perusahaan dapat dipulihkan."
      : "Mohon segera mempersiapkan proses perpanjangan izin pengusahaan air tanah sebelum masa berlaku habis agar status kepatuhan tetap Hijau (Patuh).",
    "",
    `Portal AKUIFER: ${APP_URL}`,
  ].join("\n");
}

export function buildVerificationWaMessage(params: {
  businessName: string;
  ownerName: string;
  indicatorLabel: string;
  periodText: string;
  status: string;
  adminNotes?: string | null;
}): string {
  const {
    businessName,
    ownerName,
    indicatorLabel,
    periodText,
    status,
    adminNotes,
  } = params;

  const statusText =
    status === "APPROVED"
      ? "DISETUJUI (Terverifikasi)"
      : status === "REJECTED"
      ? "DITOLAK (Perlu Perbaikan / Kirim Ulang)"
      : "MENUNGGU VERIFIKASI";

  const lines = [
    "*AKUIFER — Provinsi Sulawesi Barat*",
    "_Patuh Izinnya, Terfasilitasi Usahanya, Terjaga Airnya_",
    "",
    `Yth. ${ownerName} (*${businessName}*)`,
    "",
    "Berikut hasil verifikasi laporan kewajiban air tanah Anda:",
    `• Indikator: *${indicatorLabel}*`,
    `• Periode: *${periodText}*`,
    `• Status: *${statusText}*`,
  ];

  if (adminNotes && adminNotes.trim()) {
    lines.push(`• Catatan Admin: ${adminNotes.trim()}`);
  }

  lines.push(
    "",
    status === "REJECTED"
      ? `Mohon segera melakukan perbaikan dan unggah ulang bukti melalui portal AKUIFER: ${APP_URL}/wp`
      : `Terima kasih atas kepatuhan Anda. Pantau status & skor kepatuhan di: ${APP_URL}/wp`
  );

  return lines.join("\n");
}

export interface WhatsAppSendResult {
  sentViaApi: boolean;
  provider: "fonnte" | "none";
  waMeUrl: string;
  phone: string;
  detail?: string;
}

export async function sendWhatsAppMessage(
  phone: string,
  message: string
): Promise<WhatsAppSendResult> {
  const waNumber = toWhatsAppNumber(phone);
  const waMeUrl = buildWaMeUrl(phone, message);
  const token = process.env.FONNTE_TOKEN?.trim();

  if (!token || !waNumber) {
    return {
      sentViaApi: false,
      provider: "none",
      waMeUrl,
      phone: waNumber,
      detail: !token ? "FONNTE_TOKEN belum dikonfigurasi" : "Nomor WA tidak valid",
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.append("target", waNumber);
    formData.append("message", message);
    formData.append("countryCode", "62");

    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    const data = await res.json().catch(() => ({}));
    const ok = res.ok && data?.status !== false;

    return {
      sentViaApi: ok,
      provider: "fonnte",
      waMeUrl,
      phone: waNumber,
      detail: ok ? "Terkirim otomatis via Fonnte" : String(data?.reason || "Gagal kirim via Fonnte"),
    };
  } catch (err) {
    console.error("Fonnte send error:", err);
    return {
      sentViaApi: false,
      provider: "fonnte",
      waMeUrl,
      phone: waNumber,
      detail: "Gagal menghubungi server Fonnte",
    };
  }
}
