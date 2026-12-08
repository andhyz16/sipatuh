import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { getSession } from "@/lib/auth";

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".pdf"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "File bukti tidak ditemukan." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Ukuran file maksimal 5 MB." },
        { status: 400 }
      );
    }

    const originalName = file.name || "lampiran";
    const ext = path.extname(originalName).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { error: "Format file hanya mendukung JPG, PNG, WEBP, atau PDF." },
        { status: 400 }
      );
    }

    const safeBase = path
      .basename(originalName, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 48);
    const uniqueFileName = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}-${safeBase}${ext}`;

    // Use Vercel Blob when configured (production/preview on Vercel)
    if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
      const blob = await put(`bukti-wp/${uniqueFileName}`, file, {
        access: "public",
      });
      return NextResponse.json({
        url: blob.url,
        fileName: originalName,
      });
    }

    // Prevent writing to ephemeral filesystem on Vercel without Blob configured
    if (process.env.VERCEL) {
      return NextResponse.json(
        {
          error:
            "Vercel Blob Storage belum terhubung. Aktifkan Vercel Blob di menu Storage proyek Vercel Anda.",
        },
        { status: 500 }
      );
    }

    // Local development fallback
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(path.join(uploadDir, uniqueFileName), buffer);

    return NextResponse.json({
      url: `/uploads/${uniqueFileName}`,
      fileName: originalName,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Gagal mengunggah file lampiran." },
      { status: 500 }
    );
  }
}
