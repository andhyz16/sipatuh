import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  hashPassword,
  normalizePhone,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { isValidSulbarRegency, SULBAR_PROVINCE } from "@/lib/sulbar-regions";
import { getDefaultCoordsForRegency } from "@/lib/cat-zones";
import { syncPermitNotificationForUser } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const businessName = String(body.businessName || "").trim();
    const ownerName = String(body.ownerName || "").trim();
    const regency = String(body.regency || "").trim();
    const district = String(body.district || "").trim();
    const addressDetail = String(body.addressDetail || "").trim();
    const category =
      body.category === "OVER_10" ? "OVER_10" : "UNDER_OR_EQUAL_10";
    const permitNumber = body.permitNumber
      ? String(body.permitNumber).trim()
      : null;
    const permitDebitM3PerDay =
      body.permitDebitM3PerDay !== undefined &&
      body.permitDebitM3PerDay !== "" &&
      body.permitDebitM3PerDay !== null
        ? Number(body.permitDebitM3PerDay)
        : null;
    const permitDateRaw = String(body.permitDate || "").trim();
    const permitExpiryDateRaw = String(body.permitExpiryDate || "").trim();
    const defaultGeo = getDefaultCoordsForRegency(regency);
    const latitude =
      body.latitude !== undefined && body.latitude !== "" && body.latitude !== null
        ? Number(body.latitude)
        : defaultGeo.lat;
    const longitude =
      body.longitude !== undefined && body.longitude !== "" && body.longitude !== null
        ? Number(body.longitude)
        : defaultGeo.lng;
    const catZone = body.catZone
      ? String(body.catZone).trim()
      : defaultGeo.defaultCat;
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const phone = normalizePhone(String(body.phone || "").trim());
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");

    if (
      !businessName ||
      !ownerName ||
      !regency ||
      !district ||
      !addressDetail ||
      !permitDateRaw ||
      !permitExpiryDateRaw ||
      !email ||
      !phone ||
      !password
    ) {
      return NextResponse.json(
        { error: "Semua kolom wajib diisi dengan lengkap." },
        { status: 400 }
      );
    }

    if (!isValidSulbarRegency(regency)) {
      return NextResponse.json(
        {
          error:
            "Alamat usaha khusus untuk wilayah Provinsi Sulawesi Barat (pilih Kabupaten yang valid).",
        },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Format alamat email tidak valid." },
        { status: 400 }
      );
    }

    if (phone.length < 9 || !/^[0-9]+$/.test(phone)) {
      return NextResponse.json(
        { error: "Format nomor HP tidak valid (minimal 9 digit angka)." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password minimal 6 karakter." },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "Konfirmasi password tidak cocok dengan password." },
        { status: 400 }
      );
    }

    const permitDate = new Date(permitDateRaw);
    const permitExpiryDate = new Date(permitExpiryDateRaw);

    if (
      Number.isNaN(permitDate.getTime()) ||
      Number.isNaN(permitExpiryDate.getTime())
    ) {
      return NextResponse.json(
        { error: "Tanggal izin atau masa berlaku izin tidak valid." },
        { status: 400 }
      );
    }

    if (permitExpiryDate <= permitDate) {
      return NextResponse.json(
        {
          error:
            "Masa berlaku izin (tanggal berakhir) harus setelah tanggal terbit izin.",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { phone }],
      },
    });

    if (existing) {
      if (existing.email === email) {
        return NextResponse.json(
          { error: "Alamat email sudah terdaftar. Silakan gunakan email lain atau login." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Nomor HP sudah terdaftar. Silakan gunakan nomor lain atau login." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const createdUser = await prisma.user.create({
      data: {
        email,
        phone,
        passwordHash,
        role: "WP",
        fullName: ownerName,
        businessProfile: {
          create: {
            businessName,
            ownerName,
            province: SULBAR_PROVINCE,
            regency,
            district,
            addressDetail,
            category,
            permitNumber,
            permitDebitM3PerDay:
              permitDebitM3PerDay !== null && !Number.isNaN(permitDebitM3PerDay)
                ? permitDebitM3PerDay
                : null,
            permitDate,
            permitExpiryDate,
            latitude: !Number.isNaN(latitude) ? latitude : defaultGeo.lat,
            longitude: !Number.isNaN(longitude) ? longitude : defaultGeo.lng,
            catZone,
          },
        },
      },
      include: { businessProfile: true },
    });

    await syncPermitNotificationForUser(
      createdUser.id,
      businessName,
      permitExpiryDate,
      {
        ownerName,
        phone,
        permitNumber,
      }
    );

    const token = await createSessionToken({
      userId: createdUser.id,
      role: "WP",
      email: createdUser.email,
      fullName: createdUser.fullName,
      businessId: createdUser.businessProfile?.id,
    });

    const response = NextResponse.json(
      {
        message: "Pendaftaran Wajib Pajak berhasil!",
        user: {
          id: createdUser.id,
          email: createdUser.email,
          phone: createdUser.phone,
          role: createdUser.role,
          fullName: createdUser.fullName,
          businessId: createdUser.businessProfile?.id,
        },
      },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mendaftarkan akun." },
      { status: 500 }
    );
  }
}
