import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const LAYER_KEY = "CAT_SULBAR";
const MAX_GEOJSON_BYTES = 8 * 1024 * 1024; // 8 MB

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

    // Optional fallback: bundled official file at public/maps/cat-sulbar.geojson
    try {
      const staticPath = path.join(
        process.cwd(),
        "public",
        "maps",
        "cat-sulbar.geojson"
      );
      const raw = await readFile(staticPath, "utf8");
      const parsed = JSON.parse(raw);
      return NextResponse.json({
        layer: {
          name: "Peta Cekungan Air Tanah (CAT) Sulawesi Barat",
          fileName: "cat-sulbar.geojson",
          sourceFormat: "geojson",
          featureCount: Array.isArray(parsed?.features)
            ? parsed.features.length
            : 0,
          updatedAt: null,
          source: "bundled",
          geojson: parsed,
        },
      });
    } catch {
      return NextResponse.json({ layer: null });
    }
  } catch (err) {
    console.error("Load CAT map layer error:", err);
    return NextResponse.json({ layer: null });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat memperbarui Peta CAT." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const name =
      String(body.name || "").trim() ||
      "Peta Cekungan Air Tanah (CAT) Sulawesi Barat";
    const fileName = String(body.fileName || "cat-sulbar.geojson").trim();
    const sourceFormat = String(body.sourceFormat || "geojson").trim();
    const geojson = body.geojson;

    if (
      !geojson ||
      geojson.type !== "FeatureCollection" ||
      !Array.isArray(geojson.features) ||
      geojson.features.length === 0
    ) {
      return NextResponse.json(
        { error: "Data GeoJSON tidak valid atau kosong." },
        { status: 400 }
      );
    }

    const geojsonText = JSON.stringify(geojson);
    if (Buffer.byteLength(geojsonText, "utf8") > MAX_GEOJSON_BYTES) {
      return NextResponse.json(
        {
          error:
            "Ukuran peta terlalu besar (> 8 MB). Silakan sederhanakan geometri (simplify) di QGIS atau mapshaper.org terlebih dahulu.",
        },
        { status: 413 }
      );
    }

    const saved = await prisma.mapLayer.upsert({
      where: { key: LAYER_KEY },
      update: {
        name,
        fileName,
        sourceFormat,
        featureCount: geojson.features.length,
        geojsonText,
        updatedById: session.userId,
      },
      create: {
        key: LAYER_KEY,
        name,
        fileName,
        sourceFormat,
        featureCount: geojson.features.length,
        geojsonText,
        updatedById: session.userId,
      },
    });

    return NextResponse.json({
      message: `Peta CAT resmi (${saved.featureCount} poligon dari ${saved.fileName}) berhasil disimpan dan langsung aktif di seluruh aplikasi!`,
      layer: {
        name: saved.name,
        fileName: saved.fileName,
        sourceFormat: saved.sourceFormat,
        featureCount: saved.featureCount,
        updatedAt: saved.updatedAt,
      },
    });
  } catch (err) {
    console.error("Save CAT map layer error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan peta CAT ke database." },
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
    message: "Layer Peta CAT kustom telah dihapus.",
  });
}
