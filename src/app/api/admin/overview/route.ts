import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateComplianceScore } from "@/lib/scoring";
import { REGENCY_LIST } from "@/lib/sulbar-regions";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Hanya Super Admin yang dapat mengakses halaman ini." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const periodMonth = Number(searchParams.get("month")) || now.getMonth() + 1;
  const periodYear = Number(searchParams.get("year")) || now.getFullYear();

  const businesses = await prisma.businessProfile.findMany({
    include: {
      user: {
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
        },
      },
      reports: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const wpRecap = businesses.map((biz) => {
    const score = calculateComplianceScore({
      category: biz.category,
      permitExpiryDate: biz.permitExpiryDate,
      reports: biz.reports,
      periodMonth,
      periodYear,
    });

    const pendingReportsCount = biz.reports.filter(
      (r) => r.status === "PENDING"
    ).length;

    return {
      id: biz.id,
      userId: biz.userId,
      businessName: biz.businessName,
      ownerName: biz.ownerName,
      email: biz.user.email,
      phone: biz.user.phone,
      province: biz.province,
      regency: biz.regency,
      district: biz.district,
      addressDetail: biz.addressDetail,
      category: biz.category,
      permitNumber: biz.permitNumber,
      permitDebitM3PerDay: biz.permitDebitM3PerDay,
      permitDate: biz.permitDate,
      permitExpiryDate: biz.permitExpiryDate,
      score,
      pendingReportsCount,
      totalReportsCount: biz.reports.length,
    };
  });

  const totalWP = wpRecap.length;
  const over10Count = wpRecap.filter((w) => w.category === "OVER_10").length;
  const under10Count = totalWP - over10Count;
  const averageScore =
    totalWP > 0
      ? Math.round(
          (wpRecap.reduce((acc, w) => acc + w.score.totalScore, 0) / totalWP) *
            10
        ) / 10
      : 0;

  const complianceDistribution = {
    "Sangat Patuh": wpRecap.filter(
      (w) => w.score.complianceLevel === "Sangat Patuh"
    ).length,
    Patuh: wpRecap.filter((w) => w.score.complianceLevel === "Patuh").length,
    "Cukup Patuh": wpRecap.filter(
      (w) => w.score.complianceLevel === "Cukup Patuh"
    ).length,
    "Tidak Patuh": wpRecap.filter(
      (w) => w.score.complianceLevel === "Tidak Patuh"
    ).length,
  };

  const permitWarnings = wpRecap
    .filter((w) => w.score.permitEvaluation.needsWarning)
    .sort(
      (a, b) =>
        a.score.permitEvaluation.daysRemaining -
        b.score.permitEvaluation.daysRemaining
    );

  const pendingReportsTotal = await prisma.complianceReport.count({
    where: { status: "PENDING" },
  });

  const byRegency = REGENCY_LIST.map((regency) => {
    const items = wpRecap.filter((w) => w.regency === regency);
    const avg =
      items.length > 0
        ? Math.round(
            (items.reduce((acc, w) => acc + w.score.totalScore, 0) /
              items.length) *
              10
          ) / 10
        : 0;
    return {
      regency,
      count: items.length,
      averageScore: avg,
      warningPermits: items.filter((w) => w.score.permitEvaluation.needsWarning)
        .length,
    };
  });

  return NextResponse.json({
    periodMonth,
    periodYear,
    stats: {
      totalWP,
      over10Count,
      under10Count,
      averageScore,
      pendingReportsTotal,
      expiringSoonCount: permitWarnings.filter(
        (w) => w.score.permitEvaluation.status === "WARNING_6_MONTHS"
      ).length,
      expiredCount: permitWarnings.filter(
        (w) => w.score.permitEvaluation.status === "EXPIRED"
      ).length,
      complianceDistribution,
      byRegency,
    },
    wpRecap,
    permitWarnings,
  });
}
