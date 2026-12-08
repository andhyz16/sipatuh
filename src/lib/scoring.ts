export type BusinessCategory = "OVER_10" | "UNDER_OR_EQUAL_10";

export type IndicatorKey =
  | "TAX_PAYMENT"
  | "DEBIT_MONTHLY"
  | "MAT_MONTHLY"
  | "INFILTRATION_WELL"
  | "WATER_METER"
  | "PERMIT_VALIDITY"
  | "WATER_QUALITY";

export type ReportIndicatorType = Exclude<IndicatorKey, "PERMIT_VALIDITY">;

// 3-Color AKUIFER Compliance Status
export type ComplianceLevel = "Patuh" | "Peringatan" | "Tidak Patuh";
export type ComplianceColor = "green" | "yellow" | "red";

export type PermitStatus = "ACTIVE" | "WARNING_6_MONTHS" | "EXPIRED";

export interface IndicatorDefinition {
  key: IndicatorKey;
  label: string;
  shortLabel: string;
  frequency: "MONTHLY" | "FACILITY" | "PERIODIC_6M" | "AUTOMATIC";
  weight: number;
  description: string;
}

export const INDICATORS_OVER_10: IndicatorDefinition[] = [
  {
    key: "TAX_PAYMENT",
    label: "Kewajiban Pembayaran Pajak / NPAT Bulanan",
    shortLabel: "Pajak / NPAT",
    frequency: "MONTHLY",
    weight: 15,
    description:
      "Pelaporan & unggah bukti setor SSPD / pembayaran pajak air tanah (NPAT) setiap bulan.",
  },
  {
    key: "WATER_METER",
    label: "Pemasangan Meteran Air (Water Meter)",
    shortLabel: "Water Meter",
    frequency: "FACILITY",
    weight: 15,
    description:
      "Pemasangan, nomor seri, segel, dan kalibrasi meteran air pada setiap titik sumur bor.",
  },
  {
    key: "INFILTRATION_WELL",
    label: "Kewajiban Sumur Resapan / Sumur Pantau",
    shortLabel: "Sumur Resapan/Pantau",
    frequency: "FACILITY",
    weight: 15,
    description:
      "Ketersediaan dan kondisi fisik sumur resapan dan/atau sumur pantau yang terverifikasi.",
  },
  {
    key: "WATER_QUALITY",
    label: "Pengukuran Uji Kualitas Air Tanah",
    shortLabel: "Uji Kualitas Air",
    frequency: "PERIODIC_6M",
    weight: 15,
    description:
      "Hasil uji laboratorium kualitas air tanah berkala (pH, TDS, kekeruhan, mikrobiologi) yang masih berlaku.",
  },
  {
    key: "DEBIT_MONTHLY",
    label: "Pelaporan Debit Perbulan",
    shortLabel: "Debit Bulanan",
    frequency: "MONTHLY",
    weight: 15,
    description:
      "Pencatatan dan pelaporan volume pengambilan air tanah (m³) per bulan dari meteran air.",
  },
  {
    key: "MAT_MONTHLY",
    label: "Pelaporan Muka Air Tanah (MAT) Bulanan",
    shortLabel: "Muka Air Tanah",
    frequency: "MONTHLY",
    weight: 15,
    description:
      "Pengukuran dan pelaporan kedalaman Muka Air Tanah (MAT) statis & dinamis tiap bulan.",
  },
  {
    key: "PERMIT_VALIDITY",
    label: "Masa Berlaku Izin WP",
    shortLabel: "Masa Berlaku Izin",
    frequency: "AUTOMATIC",
    weight: 10,
    description:
      "Status keberlakuan izin SIPA/pengusahaan air tanah beserta peringatan 6 bulan sebelum berakhir.",
  },
];

export const INDICATORS_UNDER_10: IndicatorDefinition[] = [
  {
    key: "TAX_PAYMENT",
    label: "Kewajiban Pembayaran Pajak / NPAT Bulanan",
    shortLabel: "Pajak / NPAT",
    frequency: "MONTHLY",
    weight: 30,
    description:
      "Pelaporan & unggah bukti pembayaran pajak air tanah (NPAT) setiap bulan.",
  },
  {
    key: "WATER_METER",
    label: "Pemasangan Meteran Air (Water Meter)",
    shortLabel: "Water Meter",
    frequency: "FACILITY",
    weight: 25,
    description:
      "Pemasangan dan fungsi meteran air (water meter) yang terverifikasi.",
  },
  {
    key: "INFILTRATION_WELL",
    label: "Kewajiban Sumur Resapan",
    shortLabel: "Sumur Resapan",
    frequency: "FACILITY",
    weight: 25,
    description:
      "Pembangunan dan pemeliharaan sumur resapan yang dibuktikan foto/dokumen terverifikasi.",
  },
  {
    key: "PERMIT_VALIDITY",
    label: "Masa Berlaku Izin WP",
    shortLabel: "Masa Berlaku Izin",
    frequency: "AUTOMATIC",
    weight: 20,
    description:
      "Status keberlakuan izin WP beserta peringatan 6 bulan sebelum masa berlaku berakhir.",
  },
];

export function getIndicatorsForCategory(
  category: string
): IndicatorDefinition[] {
  return category === "OVER_10" ? INDICATORS_OVER_10 : INDICATORS_UNDER_10;
}

export function getCategoryLabel(category: string): string {
  return category === "OVER_10"
    ? "> 10 m³/hari (> 10 Kubik)"
    : "≤ 10 m³/hari (≤ 10 Kubik)";
}

export interface PermitEvaluation {
  status: PermitStatus;
  daysRemaining: number;
  monthsRemaining: number;
  label: string;
  needsWarning: boolean;
  scoreRatio: number; // 1 = full, 0.5 = warning (<=6 months), 0 = expired
}

export function evaluatePermitStatus(
  permitExpiryDate: Date | string,
  referenceDate: Date = new Date()
): PermitEvaluation {
  const expiry = new Date(permitExpiryDate);
  const ref = new Date(referenceDate);

  const expiryDay = Date.UTC(
    expiry.getFullYear(),
    expiry.getMonth(),
    expiry.getDate()
  );
  const refDay = Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysRemaining = Math.floor((expiryDay - refDay) / msPerDay);
  const monthsRemaining = Math.round((daysRemaining / 30.4375) * 10) / 10;

  if (daysRemaining <= 0) {
    return {
      status: "EXPIRED",
      daysRemaining,
      monthsRemaining,
      label: `Izin Mati (${Math.abs(daysRemaining)} hari lewat)`,
      needsWarning: true,
      scoreRatio: 0,
    };
  }

  if (daysRemaining <= 183) {
    return {
      status: "WARNING_6_MONTHS",
      daysRemaining,
      monthsRemaining,
      label: `Segera Berakhir (${daysRemaining} hari lagi / ~${Math.max(
        0.1,
        monthsRemaining
      )} bulan)`,
      needsWarning: true,
      scoreRatio: 0.5,
    };
  }

  return {
    status: "ACTIVE",
    daysRemaining,
    monthsRemaining,
    label: `Aktif (${daysRemaining} hari lagi)`,
    needsWarning: false,
    scoreRatio: 1,
  };
}

export interface ReportLike {
  id: string;
  indicatorType: string;
  periodMonth: number;
  periodYear: number;
  reportDate: Date | string;
  summaryText: string;
  detailsJson?: string;
  status: string; // PENDING | APPROVED | REJECTED
  adminNotes?: string | null;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
}

export interface IndicatorScoreItem {
  key: IndicatorKey;
  label: string;
  shortLabel: string;
  frequency: IndicatorDefinition["frequency"];
  maxScore: number;
  earnedScore: number;
  status:
    | "APPROVED"
    | "PENDING"
    | "REJECTED"
    | "MISSING"
    | "ACTIVE"
    | "WARNING_6_MONTHS"
    | "EXPIRED";
  statusLabel: string;
  latestReport?: ReportLike | null;
}

export interface DebitEvaluation {
  permitDebitM3PerDay: number | null;
  monthlyQuotaM3: number | null;
  reportedDebitM3: number | null;
  utilizationPct: number | null;
  isExceeded: boolean;
  isNearLimit: boolean;
  statusLabel: string;
}

export interface ComplianceScoreResult {
  totalScore: number;
  maxScore: number;
  complianceLevel: ComplianceLevel;
  statusColor: ComplianceColor;
  reasons: string[];
  recommendations: string[];
  permitEvaluation: PermitEvaluation;
  debitEvaluation: DebitEvaluation;
  indicators: IndicatorScoreItem[];
  verifiedCount: number;
  pendingCount: number;
  periodMonth: number;
  periodYear: number;
}

export function safeParseDetails(json?: string): Record<string, unknown> {
  if (!json) return {};
  try {
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function calculateComplianceScore(params: {
  category: string;
  permitExpiryDate: Date | string;
  permitDebitM3PerDay?: number | null;
  reports: ReportLike[];
  periodMonth: number;
  periodYear: number;
  referenceDate?: Date;
}): ComplianceScoreResult {
  const {
    category,
    permitExpiryDate,
    permitDebitM3PerDay = null,
    reports,
    periodMonth,
    periodYear,
    referenceDate = new Date(),
  } = params;

  const definitions = getIndicatorsForCategory(category);
  const permitEvaluation = evaluatePermitStatus(
    permitExpiryDate,
    referenceDate
  );

  const sortedReports = [...reports].sort(
    (a, b) =>
      new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime()
  );

  let totalScore = 0;
  let verifiedCount = 0;
  let pendingCount = 0;

  const indicators: IndicatorScoreItem[] = definitions.map((def) => {
    if (def.key === "PERMIT_VALIDITY") {
      const earned = Math.round(def.weight * permitEvaluation.scoreRatio);
      totalScore += earned;
      if (permitEvaluation.status === "ACTIVE") verifiedCount += 1;
      return {
        key: def.key,
        label: def.label,
        shortLabel: def.shortLabel,
        frequency: def.frequency,
        maxScore: def.weight,
        earnedScore: earned,
        status: permitEvaluation.status,
        statusLabel: permitEvaluation.label,
        latestReport: null,
      };
    }

    const matchingByType = sortedReports.filter(
      (r) => r.indicatorType === def.key
    );

    let relevantReports: ReportLike[] = [];

    if (def.frequency === "MONTHLY") {
      relevantReports = matchingByType.filter(
        (r) => r.periodMonth === periodMonth && r.periodYear === periodYear
      );
    } else if (def.frequency === "PERIODIC_6M") {
      const periodEnd = new Date(periodYear, periodMonth, 0);
      const twelveMonthsAgo = new Date(periodEnd);
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
      relevantReports = matchingByType.filter((r) => {
        const d = new Date(r.periodYear, r.periodMonth - 1, 15);
        return d >= twelveMonthsAgo && d <= periodEnd;
      });
    } else {
      relevantReports = matchingByType;
    }

    const approved = relevantReports.find((r) => r.status === "APPROVED");
    const pending = relevantReports.find((r) => r.status === "PENDING");
    const rejected = relevantReports.find((r) => r.status === "REJECTED");

    if (approved) {
      totalScore += def.weight;
      verifiedCount += 1;
      return {
        key: def.key,
        label: def.label,
        shortLabel: def.shortLabel,
        frequency: def.frequency,
        maxScore: def.weight,
        earnedScore: def.weight,
        status: "APPROVED",
        statusLabel: "Terverifikasi",
        latestReport: approved,
      };
    }

    if (pending) {
      pendingCount += 1;
      return {
        key: def.key,
        label: def.label,
        shortLabel: def.shortLabel,
        frequency: def.frequency,
        maxScore: def.weight,
        earnedScore: 0,
        status: "PENDING",
        statusLabel: "Menunggu Verifikasi",
        latestReport: pending,
      };
    }

    if (rejected) {
      return {
        key: def.key,
        label: def.label,
        shortLabel: def.shortLabel,
        frequency: def.frequency,
        maxScore: def.weight,
        earnedScore: 0,
        status: "REJECTED",
        statusLabel: "Ditolak (Perlu Perbaikan)",
        latestReport: rejected,
      };
    }

    return {
      key: def.key,
      label: def.label,
      shortLabel: def.shortLabel,
      frequency: def.frequency,
      maxScore: def.weight,
      earnedScore: 0,
      status: "MISSING",
      statusLabel: "Belum Dilaporkan",
      latestReport: null,
    };
  });

  // Evaluate Debit vs Izin (monthly quota = permitDebitM3PerDay * 30)
  const monthlyQuotaM3 =
    permitDebitM3PerDay && permitDebitM3PerDay > 0
      ? Math.round(permitDebitM3PerDay * 30 * 10) / 10
      : null;

  const debitReportForPeriod = sortedReports.find(
    (r) =>
      r.indicatorType === "DEBIT_MONTHLY" &&
      r.periodMonth === periodMonth &&
      r.periodYear === periodYear
  );
  const debitDetails = safeParseDetails(debitReportForPeriod?.detailsJson);
  const reportedDebitM3 =
    typeof debitDetails.volumeM3 === "number" && !Number.isNaN(debitDetails.volumeM3)
      ? debitDetails.volumeM3
      : null;

  const utilizationPct =
    monthlyQuotaM3 && reportedDebitM3 !== null
      ? Math.round((reportedDebitM3 / monthlyQuotaM3) * 1000) / 10
      : null;
  const isExceeded = utilizationPct !== null && utilizationPct > 100;
  const isNearLimit =
    utilizationPct !== null && utilizationPct >= 85 && utilizationPct <= 100;

  const debitEvaluation: DebitEvaluation = {
    permitDebitM3PerDay,
    monthlyQuotaM3,
    reportedDebitM3,
    utilizationPct,
    isExceeded,
    isNearLimit,
    statusLabel:
      reportedDebitM3 === null
        ? category === "OVER_10"
          ? "Belum ada laporan debit"
          : "Tidak wajib lapor debit bulanan"
        : isExceeded
        ? `Melebihi izin (${utilizationPct}%)`
        : isNearLimit
        ? `Mendekati batas izin (${utilizationPct}%)`
        : utilizationPct !== null
        ? `Sesuai izin (${utilizationPct}%)`
        : `${reportedDebitM3} m³ (kuota izin belum diisi)`,
  };

  // Determine explicit reasons & recommendations
  const reasons: string[] = [];
  const recommendations: string[] = [];
  let hasRedFlag = false;
  let hasYellowFlag = false;

  if (permitEvaluation.status === "EXPIRED") {
    hasRedFlag = true;
    reasons.push("Izin mati (kadaluarsa)");
    recommendations.push(
      "Terbitkan surat teguran ESDM & fasilitasi segera pengurusan perpanjangan SIPA sebelum operasional dilanjutkan."
    );
  } else if (permitEvaluation.status === "WARNING_6_MONTHS") {
    hasYellowFlag = true;
    reasons.push(
      `Izin segera berakhir (${permitEvaluation.daysRemaining} hari lagi / ≤ 6 bulan)`
    );
    recommendations.push(
      "Kirim pengingat jatuh tempo & jadwalkan fasilitasi pendampingan perpanjangan izin."
    );
  }

  if (isExceeded) {
    hasRedFlag = true;
    reasons.push(
      `Debit melebihi izin (${reportedDebitM3} m³ vs kuota ${monthlyQuotaM3} m³/bulan)`
    );
    recommendations.push(
      "Lakukan inspeksi lapangan bersama ESDM, evaluasi kapasitas pompa, atau arahkan penyesuaian debit izin."
    );
  } else if (isNearLimit) {
    hasYellowFlag = true;
    reasons.push(`Pemakaian debit mendekati batas izin (${utilizationPct}%)`);
    recommendations.push(
      "Pantau pencatatan meter air bulan berikutnya agar tidak melampaui kuota izin."
    );
  }

  const indByKey = Object.fromEntries(indicators.map((i) => [i.key, i])) as Partial<
    Record<IndicatorKey, IndicatorScoreItem>
  >;

  const taxInd = indByKey.TAX_PAYMENT;
  if (taxInd && (taxInd.status === "MISSING" || taxInd.status === "REJECTED")) {
    hasRedFlag = true;
    reasons.push("Tunggakan NPAT (pajak bulanan belum lunas/terverifikasi)");
    recommendations.push(
      "Koordinasikan dengan Bapenda untuk klarifikasi & penagihan tunggakan Pajak Air Tanah (NPAT)."
    );
  } else if (taxInd && taxInd.status === "PENDING") {
    hasYellowFlag = true;
    reasons.push("Bukti pembayaran NPAT menunggu verifikasi Admin");
  }

  const meterInd = indByKey.WATER_METER;
  if (meterInd && meterInd.status !== "APPROVED") {
    hasYellowFlag = true;
    if (meterInd.status === "MISSING" || meterInd.status === "REJECTED") {
      reasons.push("Meter air tidak lapor / belum terverifikasi");
      recommendations.push(
        "Wajibkan pemasangan/kalibrasi water meter bersegel dan unggah dokumentasi foto meteran."
      );
    } else {
      reasons.push("Laporan meter air menunggu verifikasi Admin");
    }
  }

  const debitInd = indByKey.DEBIT_MONTHLY;
  if (debitInd && debitInd.status !== "APPROVED") {
    hasYellowFlag = true;
    if (debitInd.status === "MISSING" || debitInd.status === "REJECTED") {
      reasons.push("Meter air / debit bulanan tidak lapor");
      recommendations.push(
        "Kirim pengingat pelaporan angka water meter & debit bulanan sebelum tanggal 10."
      );
    } else {
      reasons.push("Laporan debit bulanan menunggu verifikasi");
    }
  }

  const matInd = indByKey.MAT_MONTHLY;
  if (matInd && matInd.status !== "APPROVED") {
    hasYellowFlag = true;
    reasons.push(
      matInd.status === "PENDING"
        ? "Laporan Muka Air Tanah (MAT) menunggu verifikasi"
        : "Pelaporan Muka Air Tanah (MAT) bulanan belum dilakukan"
    );
  }

  const wellInd = indByKey.INFILTRATION_WELL;
  if (wellInd && wellInd.status !== "APPROVED") {
    hasYellowFlag = true;
    reasons.push(
      wellInd.status === "PENDING"
        ? "Laporan sumur resapan/pantau menunggu verifikasi"
        : "Kewajiban sumur resapan / sumur pantau belum terpenuhi"
    );
    if (wellInd.status !== "PENDING") {
      recommendations.push(
        "Berikan fasilitasi panduan teknis pembangunan sumur resapan/pantau untuk menjaga imbuhan CAT."
      );
    }
  }

  const qualityInd = indByKey.WATER_QUALITY;
  if (qualityInd && qualityInd.status !== "APPROVED") {
    hasYellowFlag = true;
    reasons.push(
      qualityInd.status === "PENDING"
        ? "Hasil uji kualitas air tanah menunggu verifikasi"
        : "Uji kualitas air tanah berkala belum dilaporkan"
    );
  }

  // Final 3-color compliance determination
  let complianceLevel: ComplianceLevel = "Patuh";
  let statusColor: ComplianceColor = "green";

  if (totalScore < 50 || hasRedFlag) {
    complianceLevel = "Tidak Patuh";
    statusColor = "red";
  } else if (totalScore < 80 || hasYellowFlag) {
    complianceLevel = "Peringatan";
    statusColor = "yellow";
  }

  if (reasons.length === 0) {
    reasons.push("Seluruh kewajiban izin, meter air, debit, dan NPAT terpenuhi");
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "Pertahankan kepatuhan pelaporan rutin & jaga konservasi air tanah di zona CAT."
    );
  }

  return {
    totalScore,
    maxScore: 100,
    complianceLevel,
    statusColor,
    reasons,
    recommendations,
    permitEvaluation,
    debitEvaluation,
    indicators,
    verifiedCount,
    pendingCount,
    periodMonth,
    periodYear,
  };
}

export const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function formatDateID(dateInput: Date | string): string {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "-";
  return `${d.getDate()} ${MONTH_NAMES_ID[d.getMonth()]} ${d.getFullYear()}`;
}
