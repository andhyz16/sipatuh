import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "WP") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const business = await prisma.businessProfile.findUnique({
    where: { userId: session.userId },
  });

  if (!business) {
    return NextResponse.json({ requests: [] });
  }

  const requests = await prisma.serviceRequest.findMany({
    where: { businessId: business.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ requests });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "WP") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const business = await prisma.businessProfile.findUnique({
      where: { userId: session.userId },
    });

    if (!business) {
      return NextResponse.json(
        { error: "Profil usaha tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const type = body.type === "KEBERATAN" ? "KEBERATAN" : "KONSULTASI";
    const subject = String(body.subject || "").trim();
    const message = String(body.message || "").trim();

    if (!subject || !message) {
      return NextResponse.json(
        { error: "Judul dan isi permohonan wajib diisi." },
        { status: 400 }
      );
    }

    const created = await prisma.serviceRequest.create({
      data: {
        businessId: business.id,
        type,
        subject,
        message,
        status: "OPEN",
      },
    });

    return NextResponse.json(
      {
        message:
          type === "KEBERATAN"
            ? "Pengajuan keberatan berhasil dikirim dan akan segera ditinjau oleh Admin."
            : "Permohonan konsultasi berhasil dikirim. Admin akan segera menanggapi.",
        request: created,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("WP service request error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim permohonan layanan." },
      { status: 500 }
    );
  }
}
