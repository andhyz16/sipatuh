import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  buildBeritaAcaraFilename,
  generateBeritaAcaraDocx,
} from "@/lib/berita-acara";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Akses khusus Admin." }, { status: 403 });
    }

    const { id } = await context.params;
    const business = await prisma.businessProfile.findUnique({
      where: { id },
      include: { user: { select: { phone: true } } },
    });

    if (!business) {
      return NextResponse.json({ error: "Data WP tidak ditemukan." }, { status: 404 });
    }

    const sp = req.nextUrl.searchParams;
    const docxBuffer = await generateBeritaAcaraDocx(
      {
        businessName: business.businessName,
        ownerName: business.ownerName,
        nib: business.nib,
        contactPhone: business.contactPhone || business.user?.phone || null,
        wellCount: business.wellCount,
        wellNumber: business.wellNumber,
        permitNumber: business.permitNumber,
        permitDate: business.permitDate,
        permitDebitM3PerDay: business.permitDebitM3PerDay,
        registrationNumber: business.registrationNumber,
        purpose: business.purpose,
        addressDetail: business.addressDetail,
        village: business.village,
        district: business.district,
        regency: business.regency,
        province: business.province,
        latitude: business.latitude,
        longitude: business.longitude,
      },
      {
        nomorBa: sp.get("nomorBa"),
        tanggalPengawasan: sp.get("tanggal"),
        nomorSuratTugas: sp.get("suratTugasNo"),
        tanggalSuratTugas: sp.get("suratTugasTgl"),
        pengawas1Nama: sp.get("pengawas1Nama"),
        pengawas1Nip: sp.get("pengawas1Nip"),
        pengawas2Nama: sp.get("pengawas2Nama"),
        pengawas2Nip: sp.get("pengawas2Nip"),
      }
    );

    const filename = buildBeritaAcaraFilename({
      businessName: business.businessName,
      wellNumber: business.wellNumber,
    });

    return new NextResponse(new Uint8Array(docxBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Berita Acara download error:", err);
    return NextResponse.json(
      { error: "Gagal membuat dokumen Berita Acara." },
      { status: 500 }
    );
  }
}
