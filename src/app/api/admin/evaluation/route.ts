import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateComplianceScore, safeParseDetails } from "@/lib/scoring";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const defaultQuarter = Math.floor(now.getMonth() / 3) + 1;
  const quarter = Math.min(4, Math.max(1, Number(searchParams.get("quarter")) || defaultQuarter));
  const year = Number(searchParams.get("year")) || now.getFullYear();

  const quarterMonths = [
    (quarter - 1) * 3 + 1,
    (quarter - 1) * 3 + 2,
    (quarter - 1) * 3 + 3,
  ];
  const refMonth = Math.min(quarterMonths[2], year === now.getFullYear() ? now.getMonth() + 1 : quarterMonths[2]);

  const businesses = await prisma.businessProfile.findMany({
    include: {
      user: { select: { phone: true, email: true } },
      reports: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { businessName: "asc" },
  });

  let totalQuarterlyDebitM3 = 0;
  let totalQuarterlyQuotaM3 = 0;
  let totalQuarterlyTaxRp = 0;
  let exceededCount = 0;

  const rows = businesses.map((biz) => {
    const score = calculateComplianceScore({
      category: biz.category,
      permitExpiryDate: biz.permitExpiryDate,
      permitDebitM3PerDay: biz.permitDebitM3PerDay,
      reports: biz.reports,
      periodMonth: refMonth,
      periodYear: year,
    });

    const quarterReports = biz.reports.filter(
      (r) => r.periodYear === year && quarterMonths.includes(r.periodMonth)
    );

    const debitM3 = quarterReports
      .filter((r) => r.indicatorType === "DEBIT_MONTHLY" && r.status !== "REJECTED")
      .reduce((sum, r) => {
        const d = safeParseDetails(r.detailsJson);
        return sum + (typeof d.volumeM3 === "number" ? d.volumeM3 : 0);
      }, 0);

    const taxPaidRp = quarterReports
      .filter((r) => r.indicatorType === "TAX_PAYMENT" && r.status === "APPROVED")
      .reduce((sum, r) => {
        const d = safeParseDetails(r.detailsJson);
        return sum + (typeof d.nominalRp === "number" ? d.nominalRp : 0);
      }, 0);

    const quarterlyQuotaM3 =
      biz.permitDebitM3PerDay && biz.permitDebitM3PerDay > 0
        ? Math.round(biz.permitDebitM3PerDay * 90)
        : null;

    totalQuarterlyDebitM3 += debitM3;
    if (quarterlyQuotaM3) totalQuarterlyQuotaM3 += quarterlyQuotaM3;
    totalQuarterlyTaxRp += taxPaidRp;
    if (score.debitEvaluation.isExceeded) exceededCount += 1;

    return {
      id: biz.id,
      businessName: biz.businessName,
      ownerName: biz.ownerName,
      regency: biz.regency,
      catZone: biz.catZone,
      category: biz.category,
      phone: biz.contactPhone || biz.user?.phone || "",
      permitNumber: biz.permitNumber,
      permitDebitM3PerDay: biz.permitDebitM3PerDay,
      monthlyQuotaM3: score.debitEvaluation.monthlyQuotaM3,
      reportedDebitM3: score.debitEvaluation.reportedDebitM3,
      utilizationPct: score.debitEvaluation.utilizationPct,
      debitStatusLabel: score.debitEvaluation.statusLabel,
      isDebitExceeded: score.debitEvaluation.isExceeded,
      quarterlyDebitM3: Math.round(debitM3 * 10) / 10,
      quarterlyQuotaM3,
      quarterlyTaxRp: Math.round(taxPaidRp),
      totalScore: score.totalScore,
      complianceLevel: score.complianceLevel,
      statusColor: score.statusColor,
      reasons: score.reasons,
      recommendations: score.recommendations,
    };
  });

  return NextResponse.json({
    quarter,
    year,
    quarterMonths,
    summary: {
      totalWP: rows.length,
      patuhCount: rows.filter((r) => r.statusColor === "green").length,
      peringatanCount: rows.filter((r) => r.statusColor === "yellow").length,
      tidakPatuhCount: rows.filter((r) => r.statusColor === "red").length,
      exceededCount,
      totalQuarterlyDebitM3: Math.round(totalQuarterlyDebitM3 * 10) / 10,
      totalQuarterlyQuotaM3,
      totalQuarterlyTaxRp: Math.round(totalQuarterlyTaxRp),
    },
    rows,
  });
}
