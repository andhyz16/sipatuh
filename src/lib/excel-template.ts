import type { ParsedGeoJsonFeature } from "./gis-parser";

export const TITIK_TEMPLATE_COLUMNS = [
  "No",
  "Kabupaten",
  "Kecamatan",
  "Periode Pengambilan Data",
  "Tahun Pengambilan Data",
  "Kode Sampel",
  "Nama Lokasi",
  "Kategori Sumur",
  "Longitude",
  "Latitude",
  "Warna",
  "Bau",
  "Rasa",
  "TDS",
  "pH",
  "DHL",
  "DO",
  "Kedalaman Sumur",
  "Tinggi Muka Air Tanah",
  "Elevasi (m)",
  "Kondisi_Li",
  "Ket",
] as const;

export const SAMPLE_TEMPLATE_ROWS: Array<Record<string, string | number>> = [
  {
    No: 1,
    Kabupaten: "Mamuju",
    Kecamatan: "Simboro",
    "Periode Pengambilan Data": "Maret",
    "Tahun Pengambilan Data": 2026,
    "Kode Sampel": "MMJ-01",
    "Nama Lokasi": "Kel. Simboro (Contoh Sumur Bor)",
    "Kategori Sumur": "Sumur Bor",
    Longitude: 118.8869,
    Latitude: -2.6775,
    Warna: "Jernih",
    Bau: "Tidak Berbau",
    Rasa: "Tawar",
    TDS: 185,
    pH: 7.2,
    DHL: 340,
    DO: 5.6,
    "Kedalaman Sumur": 42,
    "Tinggi Muka Air Tanah": 11.5,
    "Elevasi (m)": 14,
    Kondisi_Li: "Permukiman / Niaga",
    Ket: "Contoh data sumur bor — silakan ganti dengan data asli",
  },
  {
    No: 2,
    Kabupaten: "Polewali Mandar",
    Kecamatan: "Wonomulyo",
    "Periode Pengambilan Data": "Maret",
    "Tahun Pengambilan Data": 2026,
    "Kode Sampel": "PLM-02",
    "Nama Lokasi": "Desa Sidodadi (Contoh Sumur Gali)",
    "Kategori Sumur": "Sumur Gali",
    Longitude: 119.2542,
    Latitude: -3.4188,
    Warna: "Jernih",
    Bau: "Tidak Berbau",
    Rasa: "Tawar",
    TDS: 210,
    pH: 6.9,
    DHL: 412,
    DO: 5.2,
    "Kedalaman Sumur": 12,
    "Tinggi Muka Air Tanah": 4.2,
    "Elevasi (m)": 22,
    Kondisi_Li: "Pertanian / Permukiman",
    Ket: "Contoh data sumur gali — silakan ganti atau tambah baris",
  },
];

export async function downloadTitikExcelTemplate(
  existingFeatures?: ParsedGeoJsonFeature[]
) {
  const XLSX = await import("xlsx");

  const dataRows =
    existingFeatures && existingFeatures.length > 0
      ? existingFeatures.map((f, idx) => {
          const p = f.properties || {};
          const coords = Array.isArray(f.geometry?.coordinates)
            ? (f.geometry.coordinates as number[])
            : [];
          return {
            No: p["No"] ?? idx + 1,
            Kabupaten: p["Kabupaten"] ?? "",
            Kecamatan: p["Kecamatan"] ?? "",
            "Periode Pengambilan Data": p["Periode Pengambilan Data"] ?? "",
            "Tahun Pengambilan Data": p["Tahun Pengambilan Data"] ?? "",
            "Kode Sampel": p["Kode Sampel"] ?? "",
            "Nama Lokasi": p["Nama Lokasi"] ?? "",
            "Kategori Sumur": p["Kategori Sumur"] ?? "Sumur Bor",
            Longitude: p["Longitude"] ?? coords[0] ?? "",
            Latitude: p["Latitude"] ?? coords[1] ?? "",
            Warna: p["Warna"] ?? "",
            Bau: p["Bau"] ?? "",
            Rasa: p["Rasa"] ?? "",
            TDS: p["TDS"] ?? "",
            pH: p["pH"] ?? "",
            DHL: p["DHL"] ?? "",
            DO: p["DO"] ?? "",
            "Kedalaman Sumur": p["Kedalaman Sumur"] ?? "",
            "Tinggi Muka Air Tanah": p["Tinggi Muka Air Tanah"] ?? "",
            "Elevasi (m)": p["Elevasi (m)"] ?? "",
            Kondisi_Li: p["Kondisi_Li"] ?? "",
            Ket: p["Ket"] ?? "",
          };
        })
      : SAMPLE_TEMPLATE_ROWS;

  const wsData = XLSX.utils.json_to_sheet(dataRows, {
    header: [...TITIK_TEMPLATE_COLUMNS],
  });

  // Set readable column widths
  wsData["!cols"] = TITIK_TEMPLATE_COLUMNS.map((col) => ({
    wch:
      col === "Nama Lokasi" || col === "Ket"
        ? 30
        : col === "Periode Pengambilan Data" || col === "Tahun Pengambilan Data"
        ? 22
        : 16,
  }));

  const guideRows = [
    {
      Kolom: "WAJIB: Longitude & Latitude",
      Keterangan:
        "Gunakan format derajat desimal WGS84 (contoh Sulawesi Barat: Longitude sekitar 118.7 s.d. 119.6, Latitude sekitar -0.8 s.d. -3.6). Pakai tanda titik (.) untuk desimal.",
    },
    {
      Kolom: "Kategori Sumur",
      Keterangan:
        "Pilih salah satu: Sumur Bor, Sumur Gali, Mata Air, atau Air Permukaan.",
    },
    {
      Kolom: "Kabupaten",
      Keterangan:
        "Mamuju, Majene, Polewali Mandar, Mamasa, Mamuju Tengah, atau Pasangkayu.",
    },
    {
      Kolom: "Cara Import ke AKUIFER",
      Keterangan:
        "Setelah selesai mengisi atau menambah baris di sheet 'Data_Titik_Air_Tanah', simpan file (.xlsx atau .csv), lalu klik tombol 'Import Excel/CSV' pada Peta AKUIFER di Dashboard Admin.",
    },
    {
      Kolom: "Mode Import",
      Keterangan:
        "Pilih 'Tambahkan ke Peta' untuk menambah titik baru tanpa menghapus 666 data ESDM lama, atau pilih 'Ganti Semua Data' jika Anda mengedit file hasil ekspor lengkap.",
    },
  ];

  const wsGuide = XLSX.utils.json_to_sheet(guideRows);
  wsGuide["!cols"] = [{ wch: 28 }, { wch: 90 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsData, "Data_Titik_Air_Tanah");
  XLSX.utils.book_append_sheet(wb, wsGuide, "Panduan_Pengisian");

  const fileName =
    existingFeatures && existingFeatures.length > 0
      ? "Database-Titik-Air-Tanah-Sulbar-AKUIFER.xlsx"
      : "Template-Import-Titik-Air-Tanah-AKUIFER.xlsx";
  XLSX.writeFile(wb, fileName);
}

function parseFlexibleNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const cleaned = String(raw).trim().replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function pickField(
  row: Record<string, unknown>,
  candidates: string[]
): unknown {
  const keys = Object.keys(row);
  for (const c of candidates) {
    const found = keys.find(
      (k) => k.trim().toLowerCase() === c.trim().toLowerCase()
    );
    if (found !== undefined && row[found] !== undefined && row[found] !== "") {
      return row[found];
    }
  }
  return null;
}

export interface ParsedExcelPointsResult {
  features: ParsedGeoJsonFeature[];
  skippedRows: number;
  totalRows: number;
}

export async function parseTitikSpreadsheet(
  file: File
): Promise<ParsedExcelPointsResult> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });

  // Prefer "Data_Titik_Air_Tanah" sheet if present, else first sheet
  const sheetName =
    wb.SheetNames.find((n) => n.toLowerCase().includes("data")) ||
    wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  if (!sheet) {
    throw new Error("Sheet data tidak ditemukan di dalam file spreadsheet.");
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });

  if (rows.length === 0) {
    throw new Error("File spreadsheet kosong (tidak ada baris data).");
  }

  const features: ParsedGeoJsonFeature[] = [];
  let skippedRows = 0;

  rows.forEach((row, idx) => {
    const lng = parseFlexibleNumber(
      pickField(row, ["Longitude", "Lon", "Lng", "X", "Bujur"])
    );
    const lat = parseFlexibleNumber(
      pickField(row, ["Latitude", "Lat", "Y", "Lintang"])
    );

    if (
      lng === null ||
      lat === null ||
      lat < -15 ||
      lat > 10 ||
      lng < 90 ||
      lng > 145
    ) {
      skippedRows += 1;
      return;
    }

    const rLng = Math.round(lng * 100000) / 100000;
    const rLat = Math.round(lat * 100000) / 100000;

    const props: Record<string, unknown> = {
      No: pickField(row, ["No"]) ?? idx + 1,
      Kabupaten: pickField(row, ["Kabupaten", "Kab"]) ?? "-",
      Kecamatan: pickField(row, ["Kecamatan", "Kec"]) ?? "-",
      "Periode Pengambilan Data":
        pickField(row, ["Periode Pengambilan Data", "Periode", "Bulan"]) ??
        null,
      "Tahun Pengambilan Data":
        parseFlexibleNumber(
          pickField(row, ["Tahun Pengambilan Data", "Tahun"])
        ) ?? null,
      "Kode Sampel": pickField(row, ["Kode Sampel", "Kode"]) ?? null,
      "Nama Lokasi":
        pickField(row, ["Nama Lokasi", "Lokasi", "Nama Usaha", "Nama"]) ??
        `Titik #${idx + 1}`,
      "Kategori Sumur":
        pickField(row, ["Kategori Sumur", "Kategori", "Jenis Sumur"]) ??
        "Sumur Bor",
      Longitude: rLng,
      Latitude: rLat,
      Warna: pickField(row, ["Warna"]) ?? "-",
      Bau: pickField(row, ["Bau"]) ?? "-",
      Rasa: pickField(row, ["Rasa"]) ?? "-",
      TDS: pickField(row, ["TDS"]) ?? "-",
      pH: parseFlexibleNumber(pickField(row, ["pH", "PH"])) ?? "-",
      DHL: parseFlexibleNumber(pickField(row, ["DHL"])) ?? "-",
      DO: pickField(row, ["DO"]) ?? "-",
      "Kedalaman Sumur":
        parseFlexibleNumber(
          pickField(row, ["Kedalaman Sumur", "Kedalaman"])
        ) ?? "-",
      "Tinggi Muka Air Tanah":
        pickField(row, ["Tinggi Muka Air Tanah", "MAT", "Muka Air Tanah"]) ??
        "-",
      "Elevasi (m)":
        parseFlexibleNumber(pickField(row, ["Elevasi (m)", "Elevasi"])) ?? "-",
      Kondisi_Li: pickField(row, ["Kondisi_Li", "Kondisi Lingkungan"]) ?? null,
      Ket: pickField(row, ["Ket", "Keterangan"]) ?? null,
    };

    features.push({
      type: "Feature",
      properties: props,
      geometry: {
        type: "Point",
        coordinates: [rLng, rLat],
      },
    });
  });

  if (features.length === 0) {
    throw new Error(
      "Tidak ada baris dengan koordinat Longitude & Latitude Indonesia yang valid. Pastikan kolom Longitude & Latitude terisi dengan angka desimal."
    );
  }

  return {
    features,
    skippedRows,
    totalRows: rows.length,
  };
}
