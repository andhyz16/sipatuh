import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const requests = await prisma.serviceRequest.findMany({
    include: {
      business: {
        include: {
          user: { select: { id: true, phone: true, email: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ requests });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    const status = ["OPEN", "IN_PROGRESS", "RESOLVED"].includes(body.status)
      ? String(body.status)
      : "RESOLVED";
    const adminReply = String(body.adminReply || "").trim();

    if (!id || !adminReply) {
      return NextResponse.json(
        { error: "ID tiket dan tanggapan Admin wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await prisma.serviceRequest.findUnique({
      where: { id },
      include: { business: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Permohonan tidak ditemukan." },
        { status: 404 }
      );
    }

    const updated = await prisma.serviceRequest.update({
      where: { id },
      data: {
        status,
        adminReply,
        repliedAt: new Date(),
      },
    });

    if (existing.business.userId) {
      await prisma.notification.create({
        data: {
          userId: existing.business.userId,
          type: "INFO",
          title: `Tanggapan ${
            existing.type === "KEBERATAN" ? "Pengajuan Keberatan" : "Konsultasi"
          }: ${existing.subject}`,
          message: adminReply,
        },
      });
    }

    return NextResponse.json({
      message: "Tanggapan layanan fasilitasi berhasil dikirim ke pelaku usaha.",
      request: updated,
    });
  } catch (err) {
    console.error("Admin service reply error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim tanggapan." },
      { status: 500 }
    );
  }
}
