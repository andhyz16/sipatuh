import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  generateBeritaAcaraDocx,
  sanitizeFilenamePart,
} from "@/lib/berita-acara";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Akses khusus Admin." }, { status: 403 });
    }

    const sp = req.nextUrl.searchParams;
    const regency = sp.get("regency")?.trim() || "";
    const idsParam = sp.get("ids")?.trim() || "";
    const idList = idsParam
      ? idsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const whereClause: {
      regency?: string;
      id?: { in: string[] };
    } = {};
    if (regency && regency !== "ALL") {
      whereClause.regency = regency;
    }
    if (idList.length > 0) {
      whereClause.id = { in: idList };
    }

    const businesses = await prisma.businessProfile.findMany({
      where: whereClause,
      include: { user: { select: { phone: true } } },
      orderBy: [{ regency: "asc" }, { businessName: "asc" }],
    });

    if (businesses.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada data WP untuk dibuatkan Berita Acara." },
        { status: 404 }
      );
    }

    const options = {
      nomorBa: sp.get("nomorBa"),
      tanggalPengawasan: sp.get("tanggal"),
      nomorSuratTugas: sp.get("suratTugasNo"),
      tanggalSuratTugas: sp.get("suratTugasTgl"),
      pengawas1Nama: sp.get("pengawas1Nama"),
      pengawas1Nip: sp.get("pengawas1Nip"),
      pengawas2Nama: sp.get("pengawas2Nama"),
      pengawas2Nip: sp.get("pengawas2Nip"),
    };

    const bundle = new JSZip();
    const usedNames = new Set<string>();

    for (let i = 0; i < businesses.length; i++) {
      const b = businesses[i];
      const docxBuf = await generateBeritaAcaraDocx(
        {
          businessName: b.businessName,
          ownerName: b.ownerName,
          nib: b.nib,
          contactPhone: b.contactPhone || b.user?.phone || null,
          wellCount: b.wellCount,
          wellNumber: b.wellNumber,
          permitNumber: b.permitNumber,
          permitDate: b.permitDate,
          permitDebitM3PerDay: b.permitDebitM3PerDay,
          registrationNumber: b.registrationNumber,
          purpose: b.purpose,
          addressDetail: b.addressDetail,
          village: b.village,
          district: b.district,
          regency: b.regency,
          province: b.province,
          latitude: b.latitude,
          longitude: b.longitude,
        },
        options
      );

      const folderName = sanitizeFilenamePart(
        b.regency.replace(/^Kabupaten\s+/i, "")
      );
      const baseName = `${String(i + 1).padStart(2, "0")}_BA_${sanitizeFilenamePart(
        b.businessName
      )}${b.wellNumber ? "_" + sanitizeFilenamePart(b.wellNumber) : ""}`;
      let filePath = `${folderName}/${baseName}.docx`;
      let dup = 2;
      while (usedNames.has(filePath)) {
        filePath = `${folderName}/${baseName}_${dup++}.docx`;
      }
      usedNames.add(filePath);
      bundle.file(filePath, docxBuf);
    }

    const zipBuf = await bundle.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });

    const scopeLabel =
      regency && regency !== "ALL"
        ? sanitizeFilenamePart(regency.replace(/^Kabupaten\s+/i, ""))
        : "Sulawesi_Barat";
    const zipFilename = `Berita_Acara_Pengawasan_${scopeLabel}_${businesses.length}_WP.zip`;

    return new NextResponse(new Uint8Array(zipBuf), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${zipFilename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Bulk Berita Acara download error:", err);
    return NextResponse.json(
      { error: "Gagal membuat bundel ZIP Berita Acara." },
      { status: 500 }
    );
  }
}
