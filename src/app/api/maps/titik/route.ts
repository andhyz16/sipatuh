import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const LAYER_KEY = "TITIK_AIR_TANAH_SULBAR";
const MAX_GEOJSON_BYTES = 10 * 1024 * 1024; // 10 MB

async function loadBundledTitik() {
  const staticPath = path.join(
    process.cwd(),
    "public",
    "maps",
    "titik-air-tanah-sulbar.geojson"
  );
  const raw = await readFile(staticPath, "utf8");
  return JSON.parse(raw);
}

export async function GET() {
  try {
    const dbLayer = await prisma.mapLayer.findUnique({
      where: { key: LAYER_KEY },
    });

    if (dbLayer) {
      return NextResponse.json({
        layer: {
          name: dbLayer.name,
          fileName: dbLayer.fileName,
          sourceFormat: dbLayer.sourceFormat,
          featureCount: dbLayer.featureCount,
          updatedAt: dbLayer.updatedAt,
          source: "database",
          geojson: JSON.parse(dbLayer.geojsonText),
        },
      });
    }

    const bundled = await loadBundledTitik();
    return NextResponse.json({
      layer: {
        name: "Database Titik Air Tanah ESDM Sulawesi Barat",
        fileName: "titik-air-tanah-sulbar.geojson",
        sourceFormat: "geojson",
        featureCount: Array.isArray(bundled?.features)
          ? bundled.features.length
          : 0,
        updatedAt: null,
        source: "bundled",
        geojson: bundled,
      },
    });
  } catch (err) {
    console.error("Load Titik Air Tanah error:", err);
    return NextResponse.json({ layer: null });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat mengimpor data titik peta." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const mode = body.mode === "replace" ? "replace" : "append";
    const fileName = String(body.fileName || "import-titik.xlsx").trim();
    const incomingFeatures = Array.isArray(body.features) ? body.features : [];

    if (incomingFeatures.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada data titik valid yang dikirim." },
        { status: 400 }
      );
    }

    let finalFeatures = incomingFeatures;

    if (mode === "append") {
      const existingDb = await prisma.mapLayer.findUnique({
        where: { key: LAYER_KEY },
      });
      let baseFeatures: unknown[] = [];
      if (existingDb) {
        const parsed = JSON.parse(existingDb.geojsonText);
        baseFeatures = Array.isArray(parsed?.features) ? parsed.features : [];
      } else {
        try {
          const bundled = await loadBundledTitik();
          baseFeatures = Array.isArray(bundled?.features)
            ? bundled.features
            : [];
        } catch {
          baseFeatures = [];
        }
      }
      finalFeatures = [...baseFeatures, ...incomingFeatures];
    }

    const collection = {
      type: "FeatureCollection",
      features: finalFeatures,
    };

    const geojsonText = JSON.stringify(collection);
    if (Buffer.byteLength(geojsonText, "utf8") > MAX_GEOJSON_BYTES) {
      return NextResponse.json(
        { error: "Total ukuran data titik melebihi batas 10 MB." },
        { status: 413 }
      );
    }

    const saved = await prisma.mapLayer.upsert({
      where: { key: LAYER_KEY },
      update: {
        name: "Database Titik Air Tanah Sulawesi Barat (Updated)",
        fileName,
        sourceFormat: fileName.toLowerCase().endsWith(".csv") ? "csv" : "xlsx",
        featureCount: finalFeatures.length,
        geojsonText,
        updatedById: session.userId,
      },
      create: {
        key: LAYER_KEY,
        name: "Database Titik Air Tanah Sulawesi Barat (Updated)",
        fileName,
        sourceFormat: fileName.toLowerCase().endsWith(".csv") ? "csv" : "xlsx",
        featureCount: finalFeatures.length,
        geojsonText,
        updatedById: session.userId,
      },
    });

    return NextResponse.json({
      message:
        mode === "append"
          ? `Berhasil menambahkan ${incomingFeatures.length} titik baru ke peta! Total sekarang ${saved.featureCount} titik air tanah.`
          : `Berhasil mengganti database peta dengan ${saved.featureCount} titik air tanah dari ${fileName}.`,
      featureCount: saved.featureCount,
    });
  } catch (err) {
    console.error("Import Titik Air Tanah error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan data titik air tanah ke database." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  await prisma.mapLayer.deleteMany({ where: { key: LAYER_KEY } });
  return NextResponse.json({
    message:
      "Data titik peta dikembalikan ke 666 titik bawaan Dinas ESDM Sulawesi Barat.",
  });
}
