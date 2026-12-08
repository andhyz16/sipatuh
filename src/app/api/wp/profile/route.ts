import { NextResponse } from "next/server";
import { getSession, normalizePhone } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isValidSulbarRegency } from "@/lib/sulbar-regions";
import { syncPermitNotificationForUser } from "@/lib/notifications";

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "WP") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const businessName = String(body.businessName || "").trim();
    const ownerName = String(body.ownerName || "").trim();
    const regency = String(body.regency || "").trim();
    const district = String(body.district || "").trim();
    const addressDetail = String(body.addressDetail || "").trim();
    const permitNumber = body.permitNumber
      ? String(body.permitNumber).trim()
      : null;
    const permitDebitM3PerDay =
      body.permitDebitM3PerDay !== undefined &&
      body.permitDebitM3PerDay !== "" &&
      body.permitDebitM3PerDay !== null
        ? Number(body.permitDebitM3PerDay)
        : null;
    const permitDate = new Date(String(body.permitDate || ""));
    const permitExpiryDate = new Date(String(body.permitExpiryDate || ""));
    const latitude =
      body.latitude !== undefined && body.latitude !== "" && body.latitude !== null
        ? Number(body.latitude)
        : undefined;
    const longitude =
      body.longitude !== undefined && body.longitude !== "" && body.longitude !== null
        ? Number(body.longitude)
        : undefined;
    const catZone = body.catZone ? String(body.catZone).trim() : undefined;
    const phone = body.phone ? normalizePhone(String(body.phone)) : null;

    if (
      !businessName ||
      !ownerName ||
      !regency ||
      !district ||
      !addressDetail ||
      Number.isNaN(permitDate.getTime()) ||
      Number.isNaN(permitExpiryDate.getTime())
    ) {
      return NextResponse.json(
        { error: "Data profil usaha tidak lengkap atau tidak valid." },
        { status: 400 }
      );
    }

    if (!isValidSulbarRegency(regency)) {
      return NextResponse.json(
        { error: "Wilayah harus berada di Provinsi Sulawesi Barat." },
        { status: 400 }
      );
    }

    if (permitExpiryDate <= permitDate) {
      return NextResponse.json(
        { error: "Masa berlaku izin harus setelah tanggal terbit izin." },
        { status: 400 }
      );
    }

    if (phone) {
      const conflict = await prisma.user.findFirst({
        where: { phone, NOT: { id: session.userId } },
      });
      if (conflict) {
        return NextResponse.json(
          { error: "Nomor HP sudah digunakan oleh akun lain." },
          { status: 409 }
        );
      }
      await prisma.user.update({
        where: { id: session.userId },
        data: { phone, fullName: ownerName },
      });
    }

    const updated = await prisma.businessProfile.update({
      where: { userId: session.userId },
      data: {
        businessName,
        ownerName,
        regency,
        district,
        addressDetail,
        permitNumber,
        permitDebitM3PerDay:
          permitDebitM3PerDay !== null && !Number.isNaN(permitDebitM3PerDay)
            ? permitDebitM3PerDay
            : null,
        permitDate,
        permitExpiryDate,
        ...(latitude !== undefined && !Number.isNaN(latitude) ? { latitude } : {}),
        ...(longitude !== undefined && !Number.isNaN(longitude) ? { longitude } : {}),
        ...(catZone !== undefined ? { catZone } : {}),
      },
    });

    const userRecord = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { phone: true },
    });

    await syncPermitNotificationForUser(
      session.userId,
      updated.businessName,
      updated.permitExpiryDate,
      {
        ownerName: updated.ownerName,
        phone: userRecord?.phone,
        permitNumber: updated.permitNumber,
      }
    );

    return NextResponse.json({
      message: "Profil usaha dan data izin berhasil diperbarui.",
      business: updated,
    });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui profil usaha." },
      { status: 500 }
    );
  }
}
