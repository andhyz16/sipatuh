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

export type ComplianceLevel =
  | "Sangat Patuh"
  | "Patuh"
  | "Cukup Patuh"
  | "Tidak Patuh";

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
    label: "Kewajiban Pembayaran Pajak Bulanan",
    shortLabel: "Pajak Bulanan",
    frequency: "MONTHLY",
    weight: 20,
    description:
      "Pelaporan & unggah bukti setor SSPD / pembayaran pajak air tanah setiap bulan.",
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
    label: "Pelaporan Muka Air Tanah Bulanan",
    shortLabel: "Muka Air Tanah",
    frequency: "MONTHLY",
    weight: 15,
    description:
      "Pengukuran dan pelaporan kedalaman Muka Air Tanah (MAT) statis & dinamis tiap bulan.",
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
    key: "WATER_METER",
    label: "Pemasangan Meteran Air (Water Meter)",
    shortLabel: "Water Meter",
    frequency: "FACILITY",
    weight: 10,
    description:
      "Pemasangan, nomor seri, segel, dan kalibrasi meteran air pada setiap titik sumur bor.",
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
  {
    key: "WATER_QUALITY",
    label: "Pengukuran Uji Kualitas Air Tanah",
    shortLabel: "Uji Kualitas Air",
    frequency: "PERIODIC_6M",
    weight: 15,
    description:
      "Hasil uji laboratorium kualitas air tanah berkala (pH, TDS, kekeruhan, mikrobiologi) yang masih berlaku.",
  },
];

export const INDICATORS_UNDER_10: IndicatorDefinition[] = [
  {
    key: "TAX_PAYMENT",
    label: "Kewajiban Pembayaran Pajak Bulanan",
    shortLabel: "Pajak Bulanan",
    frequency: "MONTHLY",
    weight: 35,
    description:
      "Pelaporan & unggah bukti pembayaran pajak air tanah setiap bulan.",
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
    key: "WATER_METER",
    label: "Pemasangan Meteran Air (Water Meter)",
    shortLabel: "Water Meter",
    frequency: "FACILITY",
    weight: 20,
    description:
      "Pemasangan dan fungsi meteran air (water meter) yang terverifikasi.",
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

export function getComplianceLevel(score: number): ComplianceLevel {
  if (score >= 85) return "Sangat Patuh";
  if (score >= 70) return "Patuh";
  if (score >= 50) return "Cukup Patuh";
  return "Tidak Patuh";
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

  // Strip time to compare calendar days cleanly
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
      label: `Kadaluarsa (${Math.abs(daysRemaining)} hari lalu)`,
      needsWarning: true,
      scoreRatio: 0,
    };
  }

  // 6 bulan = 183 hari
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

export interface ComplianceScoreResult {
  totalScore: number;
  maxScore: number;
  complianceLevel: ComplianceLevel;
  permitEvaluation: PermitEvaluation;
  indicators: IndicatorScoreItem[];
  verifiedCount: number;
  pendingCount: number;
  periodMonth: number;
  periodYear: number;
}

export function calculateComplianceScore(params: {
  category: string;
  permitExpiryDate: Date | string;
  reports: ReportLike[];
  periodMonth: number;
  periodYear: number;
  referenceDate?: Date;
}): ComplianceScoreResult {
  const {
    category,
    permitExpiryDate,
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

  // Sort reports newest first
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
      // Valid if submitted within the last 12 months relative to selected period end
      const periodEnd = new Date(periodYear, periodMonth, 0);
      const twelveMonthsAgo = new Date(periodEnd);
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
      relevantReports = matchingByType.filter((r) => {
        const d = new Date(r.periodYear, r.periodMonth - 1, 15);
        return d >= twelveMonthsAgo && d <= periodEnd;
      });
    } else {
      // FACILITY (Water meter / Sumur resapan & pantau): valid once approved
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

  return {
    totalScore,
    maxScore: 100,
    complianceLevel: getComplianceLevel(totalScore),
    permitEvaluation,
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
