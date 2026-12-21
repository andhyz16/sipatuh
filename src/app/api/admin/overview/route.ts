import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateComplianceScore } from "@/lib/scoring";
import { REGENCY_LIST } from "@/lib/sulbar-regions";
import { getDefaultCoordsForRegency } from "@/lib/cat-zones";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat mengakses halaman ini." },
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
    orderBy: [{ regency: "asc" }, { businessName: "asc" }],
  });

  const wpRecap = businesses.map((biz) => {
    const score = calculateComplianceScore({
      category: biz.category,
      permitExpiryDate: biz.permitExpiryDate,
      permitDebitM3PerDay: biz.permitDebitM3PerDay,
      reports: biz.reports,
      periodMonth,
      periodYear,
    });

    const fallbackGeo = getDefaultCoordsForRegency(biz.regency);
    const pendingReportsCount = biz.reports.filter(
      (r) => r.status === "PENDING"
    ).length;

    return {
      id: biz.id,
      userId: biz.userId,
      businessName: biz.businessName,
      ownerName: biz.ownerName,
      nib: biz.nib,
      email: biz.contactEmail || biz.user?.email || "",
      phone: biz.contactPhone || biz.user?.phone || "",
      province: biz.province,
      regency: biz.regency,
      district: biz.district,
      village: biz.village,
      addressDetail: biz.addressDetail,
      category: biz.category,
      permitNumber: biz.permitNumber,
      permitType: biz.permitType,
      permitAuthority: biz.permitAuthority,
      permitDurationYears: biz.permitDurationYears,
      registrationNumber: biz.registrationNumber,
      wellCount: biz.wellCount,
      wellNumber: biz.wellNumber,
      purpose: biz.purpose,
      permitDebitM3PerDay: biz.permitDebitM3PerDay,
      wellDepthM: biz.wellDepthM,
      wellDiameterInch: biz.wellDiameterInch,
      aquiferDepth: biz.aquiferDepth,
      screenDepth: biz.screenDepth,
      pumpType: biz.pumpType,
      pumpDepth: biz.pumpDepth,
      permitDate: biz.permitDate,
      permitExpiryDate: biz.permitExpiryDate,
      latitude: biz.latitude ?? fallbackGeo.lat,
      longitude: biz.longitude ?? fallbackGeo.lng,
      catZone: biz.catZone ?? fallbackGeo.defaultCat,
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
    Patuh: wpRecap.filter((w) => w.score.statusColor === "green").length,
    Peringatan: wpRecap.filter((w) => w.score.statusColor === "yellow").length,
    "Tidak Patuh": wpRecap.filter((w) => w.score.statusColor === "red").length,
  };

  const permitWarnings = wpRecap
    .filter((w) => w.score.permitEvaluation.needsWarning)
    .sort(
      (a, b) =>
        a.score.permitEvaluation.daysRemaining -
        b.score.permitEvaluation.daysRemaining
    );

  const [pendingReportsTotal, openServiceRequestsTotal] = await Promise.all([
    prisma.complianceReport.count({ where: { status: "PENDING" } }),
    prisma.serviceRequest.count({ where: { status: { not: "RESOLVED" } } }),
  ]);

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
      patuhCount: items.filter((w) => w.score.statusColor === "green").length,
      warningCount: items.filter((w) => w.score.statusColor === "yellow").length,
      redCount: items.filter((w) => w.score.statusColor === "red").length,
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
      openServiceRequestsTotal,
      expiringSoonCount: permitWarnings.filter(
        (w) => w.score.permitEvaluation.status === "WARNING_6_MONTHS"
      ).length,
      expiredCount: permitWarnings.filter(
        (w) => w.score.permitEvaluation.status === "EXPIRED"
      ).length,
      debitExceededCount: wpRecap.filter((w) => w.score.debitEvaluation.isExceeded)
        .length,
      complianceDistribution,
      byRegency,
    },
    wpRecap,
    permitWarnings,
  });
}
