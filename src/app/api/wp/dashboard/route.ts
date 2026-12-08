import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateComplianceScore } from "@/lib/scoring";
import { syncPermitNotificationForUser } from "@/lib/notifications";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "WP") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const periodMonth = Number(searchParams.get("month")) || now.getMonth() + 1;
  const periodYear = Number(searchParams.get("year")) || now.getFullYear();

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      businessProfile: {
        include: {
          reports: {
            orderBy: { createdAt: "desc" },
          },
        },
      },
      notifications: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!user || !user.businessProfile) {
    return NextResponse.json(
      { error: "Profil usaha tidak ditemukan." },
      { status: 404 }
    );
  }

  await syncPermitNotificationForUser(
    user.id,
    user.businessProfile.businessName,
    user.businessProfile.permitExpiryDate,
    {
      ownerName: user.businessProfile.ownerName,
      phone: user.phone,
      permitNumber: user.businessProfile.permitNumber,
    }
  );

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const score = calculateComplianceScore({
    category: user.businessProfile.category,
    permitExpiryDate: user.businessProfile.permitExpiryDate,
    permitDebitM3PerDay: user.businessProfile.permitDebitM3PerDay,
    reports: user.businessProfile.reports,
    periodMonth,
    periodYear,
  });

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
    },
    business: {
      id: user.businessProfile.id,
      businessName: user.businessProfile.businessName,
      ownerName: user.businessProfile.ownerName,
      province: user.businessProfile.province,
      regency: user.businessProfile.regency,
      district: user.businessProfile.district,
      addressDetail: user.businessProfile.addressDetail,
      category: user.businessProfile.category,
      permitNumber: user.businessProfile.permitNumber,
      permitDebitM3PerDay: user.businessProfile.permitDebitM3PerDay,
      permitDate: user.businessProfile.permitDate,
      permitExpiryDate: user.businessProfile.permitExpiryDate,
      latitude: user.businessProfile.latitude,
      longitude: user.businessProfile.longitude,
      catZone: user.businessProfile.catZone,
    },
    score,
    reports: user.businessProfile.reports,
    notifications,
  });
}
