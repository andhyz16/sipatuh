import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  normalizePhone,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { syncPermitNotificationForUser } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawIdentifier = String(body.identifier || "").trim();
    const password = String(body.password || "");

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { error: "Email / Nomor HP dan password wajib diisi." },
        { status: 400 }
      );
    }

    const emailCandidate = rawIdentifier.toLowerCase();
    const phoneCandidate = normalizePhone(rawIdentifier);

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: emailCandidate }, { phone: phoneCandidate }],
      },
      include: { businessProfile: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Email / Nomor HP atau password tidak sesuai." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Email / Nomor HP atau password tidak sesuai." },
        { status: 401 }
      );
    }

    if (user.role === "WP" && user.businessProfile) {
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
    }

    const role = user.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "WP";
    const token = await createSessionToken({
      userId: user.id,
      role,
      email: user.email,
      fullName: user.fullName,
      businessId: user.businessProfile?.id,
    });

    const response = NextResponse.json({
      message: "Login berhasil.",
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role,
        fullName: user.fullName,
        businessId: user.businessProfile?.id,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat login." },
      { status: 500 }
    );
  }
}
