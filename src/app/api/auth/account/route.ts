import { NextResponse } from "next/server";
import {
  createSessionToken,
  getSession,
  hashPassword,
  normalizePhone,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const action = String(body.action || "profile");

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: { businessProfile: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
    }

    if (action === "password") {
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");
      const confirmPassword = String(body.confirmPassword || "");

      if (!currentPassword || !newPassword || !confirmPassword) {
        return NextResponse.json(
          { error: "Semua kolom password wajib diisi." },
          { status: 400 }
        );
      }

      const validCurrent = await verifyPassword(
        currentPassword,
        user.passwordHash
      );
      if (!validCurrent) {
        return NextResponse.json(
          { error: "Password lama tidak sesuai." },
          { status: 400 }
        );
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "Password baru minimal 6 karakter." },
          { status: 400 }
        );
      }

      if (newPassword !== confirmPassword) {
        return NextResponse.json(
          { error: "Konfirmasi password baru tidak cocok." },
          { status: 400 }
        );
      }

      const newHash = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });

      return NextResponse.json({
        message: "Password berhasil diperbarui!",
      });
    }

    // action === "profile"
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const phone = normalizePhone(String(body.phone || "").trim());

    if (!fullName || !email || !phone) {
      return NextResponse.json(
        { error: "Nama lengkap, email, dan nomor HP wajib diisi." },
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

    const emailConflict = await prisma.user.findFirst({
      where: { email, NOT: { id: user.id } },
    });
    if (emailConflict) {
      return NextResponse.json(
        { error: "Email tersebut sudah digunakan oleh akun lain." },
        { status: 409 }
      );
    }

    const phoneConflict = await prisma.user.findFirst({
      where: { phone, NOT: { id: user.id } },
    });
    if (phoneConflict) {
      return NextResponse.json(
        { error: "Nomor HP tersebut sudah digunakan oleh akun lain." },
        { status: 409 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        fullName,
        email,
        phone,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    if (user.businessProfile) {
      await prisma.businessProfile.update({
        where: { id: user.businessProfile.id },
        data: { ownerName: fullName },
      });
    }

    const role = updated.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "WP";
    const token = await createSessionToken({
      userId: updated.id,
      role,
      email: updated.email,
      fullName: updated.fullName,
      businessId: user.businessProfile?.id,
    });

    const response = NextResponse.json({
      message: "Profil akun berhasil diperbarui!",
      user: updated,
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
    console.error("Account update error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan pengaturan akun." },
      { status: 500 }
    );
  }
}
