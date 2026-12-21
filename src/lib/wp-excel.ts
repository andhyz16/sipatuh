import { getDefaultCoordsForRegency } from "./cat-zones";

export const WP_EXCEL_COLUMNS = [
  "Nama Usaha",
  "Pemilik",
  "NIB",
  "No. Registrasi Sumur",
  "Jumlah Sumur",
  "Sumur Ke",
  "Peruntukan / KBLI",
  "Alamat Sumur",
  "Desa/Kelurahan",
  "Kecamatan",
  "Kabupaten",
  "Nomor SK",
  "Jenis Izin",
  "Tanggal Terbit",
  "Masa Berlaku",
  "Latitude",
  "Longitude",
  "Kedalaman Sumur (m)",
  "Debit Maksimal (m3/hari)",
  "Jenis Pompa",
  "No. HP / WA",
  "Email",
  "Zona CAT",
] as const;

const ID_MONTHS: Record<string, number> = {
  januari: 0,
  jan: 0,
  februari: 1,
  feb: 1,
  maret: 2,
  mar: 2,
  april: 3,
  apr: 3,
  mei: 4,
  may: 4,
  juni: 5,
  jun: 5,
  juli: 6,
  jul: 6,
  agustus: 7,
  agu: 7,
  aug: 7,
  september: 8,
  sep: 8,
  oktober: 9,
  okt: 9,
  oct: 9,
  november: 10,
  nov: 10,
  desember: 11,
  des: 11,
  dec: 11,
};

export function normalizeSulbarRegency(raw: string): string {
  const s = raw.trim().toLowerCase();
  if (s.includes("polman") || s.includes("polewali"))
    return "Kabupaten Polewali Mandar";
  if (s.includes("mamuju tengah") || s.includes("mateng"))
    return "Kabupaten Mamuju Tengah";
  if (s.includes("mamuju")) return "Kabupaten Mamuju";
  if (s.includes("majene")) return "Kabupaten Majene";
  if (s.includes("mamasa")) return "Kabupaten Mamasa";
  if (s.includes("pasangkayu") || s.includes("mamuju utara"))
    return "Kabupaten Pasangkayu";
  return "Kabupaten Mamuju";
}

function parseFlexibleNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const cleaned = String(raw).trim().replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseFlexibleDate(raw: unknown): string {
  // Excel serial date number
  if (typeof raw === "number" && raw > 25000 && raw < 70000) {
    const utcDays = Math.floor(raw - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }

  const text = String(raw || "").trim();
  if (!text) {
    const fallback = new Date();
    fallback.setFullYear(fallback.getFullYear() + 5);
    return fallback.toISOString().slice(0, 10);
  }

  // ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    return text.slice(0, 10);
  }

  // Format "18-Nov-29" or "4 Maret 2031" or "04 Maret 2031"
  const parts = text.replace(/,/g, " ").split(/[\s\-\/]+/).filter(Boolean);
  if (parts.length === 3) {
    const day = Number(parts[0]);
    const monthIdx = ID_MONTHS[parts[1].toLowerCase()];
    let year = Number(parts[2]);
    if (year < 100) year += 2000;
    if (
      !Number.isNaN(day) &&
      monthIdx !== undefined &&
      !Number.isNaN(year) &&
      year >= 2000
    ) {
      const m = String(monthIdx + 1).padStart(2, "0");
      const d = String(day).padStart(2, "0");
      return `${year}-${m}-${d}`;
    }
  }

  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  const fallback = new Date();
  fallback.setFullYear(fallback.getFullYear() + 5);
  return fallback.toISOString().slice(0, 10);
}

function pickCol(row: Record<string, unknown>, names: string[]): unknown {
  const keys = Object.keys(row);
  for (const name of names) {
    const found = keys.find(
      (k) => k.trim().toLowerCase() === name.trim().toLowerCase()
    );
    if (found !== undefined && row[found] !== undefined && row[found] !== "") {
      return row[found];
    }
  }
  return "";
}

export interface ParsedWpImportRow {
  businessName: string;
  ownerName: string;
  nib: string;
  registrationNumber: string;
  wellCount: number;
  wellNumber: string;
  purpose: string;
  addressDetail: string;
  village: string;
  district: string;
  regency: string;
  permitNumber: string;
  permitType: string;
  permitDate: string;
  permitExpiryDate: string;
  latitude: number;
  longitude: number;
  wellDepthM: number | null;
  permitDebitM3PerDay: number;
  pumpType: string;
  contactPhone: string;
  contactEmail: string;
  catZone: string;
}

export async function downloadWpExcelTemplate() {
  const XLSX = await import("xlsx");
  const sampleRows = [
    {
      "Nama Usaha": "Hotel Contoh Mamuju (PT. Contoh Sejahtera)",
      Pemilik: "PT. CONTOH SEJAHTERA",
      NIB: "1505250069161",
      "No. Registrasi Sumur": "76.02.01.1012.0.001",
      "Jumlah Sumur": 1,
      "Sumur Ke": "SB-1",
      "Peruntukan / KBLI": "55120 - Hotel Melati",
      "Alamat Sumur": "Jl. Diponegoro No. 10",
      "Desa/Kelurahan": "Karema",
      Kecamatan: "Mamuju",
      Kabupaten: "Mamuju",
      "Nomor SK": "150525006916100099991",
      "Jenis Izin": "Penataan",
      "Tanggal Terbit": "4 Maret 2026",
      "Masa Berlaku": "4 Maret 2031",
      Latitude: -2.689343,
      Longitude: 118.873448,
      "Kedalaman Sumur (m)": 30,
      "Debit Maksimal (m3/hari)": 10,
      "Jenis Pompa": "Submersible",
      "No. HP / WA": "081242009999",
      Email: "contoh@usaha.id",
      "Zona CAT": "CAT Sampaga",
    },
    {
      "Nama Usaha": "AMDK Contoh Polman",
      Pemilik: "CV CONTOH MANDAR",
      NIB: "1107250100517",
      "No. Registrasi Sumur": "76.04.03.1001.0.001",
      "Jumlah Sumur": 2,
      "Sumur Ke": "SB-2",
      "Peruntukan / KBLI": "11051 - Industri Air Kemasan",
      "Alamat Sumur": "Dusun Pakkamisang",
      "Desa/Kelurahan": "Sidodadi",
      Kecamatan: "Wonomulyo",
      Kabupaten: "Polman",
      "Nomor SK": "110725010051700099992",
      "Jenis Izin": "Izin Baru",
      "Tanggal Terbit": "13 April 2026",
      "Masa Berlaku": "13 April 2031",
      Latitude: -3.39538,
      Longitude: 119.211501,
      "Kedalaman Sumur (m)": 60,
      "Debit Maksimal (m3/hari)": 20,
      "Jenis Pompa": "Submersible",
      "No. HP / WA": "081342008888",
      Email: "",
      "Zona CAT": "CAT Polewali",
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows, {
    header: [...WP_EXCEL_COLUMNS],
  });
  ws["!cols"] = WP_EXCEL_COLUMNS.map((c) => ({
    wch: c === "Nama Usaha" || c === "Nomor SK" ? 28 : 18,
  }));

  const guide = XLSX.utils.json_to_sheet([
    {
      Kolom: "Nama Usaha & Nomor SK",
      Keterangan:
        "Wajib diisi. Jika Nomor SK sudah ada di database AKUIFER, data WP tersebut akan diperbarui otomatis (tidak duplikat).",
    },
    {
      Kolom: "Kabupaten",
      Keterangan:
        "Mamuju, Mamuju Tengah, Pasangkayu, Majene, Polman (Polewali Mandar), atau Mamasa.",
    },
    {
      Kolom: "Masa Berlaku",
      Keterangan:
        "Bisa format Indonesia (contoh: 4 Maret 2031, 18-Nov-29) atau format tanggal Excel (YYYY-MM-DD).",
    },
    {
      Kolom: "Debit Maksimal (m3/hari)",
      Keterangan:
        "Otomatis menentukan kategori kepatuhan: > 10 m3/hari (7 indikator) atau <= 10 m3/hari (4 indikator).",
    },
  ]);
  guide["!cols"] = [{ wch: 24 }, { wch: 80 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Daftar_WP_Berizin");
  XLSX.utils.book_append_sheet(wb, guide, "Panduan");
  XLSX.writeFile(wb, "Template-WP-Berizin-AKUIFER-Sulbar.xlsx");
}

export async function parseWpSpreadsheet(
  file: File
): Promise<{ items: ParsedWpImportRow[]; skipped: number }> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });
  const sheetName =
    wb.SheetNames.find((n) => !n.toLowerCase().includes("panduan")) ||
    wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    wb.Sheets[sheetName],
    { defval: "" }
  );

  const items: ParsedWpImportRow[] = [];
  let skipped = 0;

  for (const row of rows) {
    const businessName = String(
      pickCol(row, ["Nama Usaha", "Nama", "Nama Wajib Pajak"])
    ).trim();
    if (!businessName) {
      skipped += 1;
      continue;
    }

    const regency = normalizeSulbarRegency(
      String(pickCol(row, ["Kabupaten", "Kab"]))
    );
    const district =
      String(pickCol(row, ["Kecamatan", "Kec"])).trim() || "Mamuju";
    const geoDefault = getDefaultCoordsForRegency(regency);

    const ownerRaw = String(pickCol(row, ["Pemilik", "Nama Pemilik"])).trim();
    const matchOwner = businessName.match(/\((?:a\.?n\.?\s*)?([^)]+)\)/i);
    const ownerName = ownerRaw || matchOwner?.[1]?.trim() || businessName;

    const lat = parseFlexibleNumber(pickCol(row, ["Latitude", "Lat"])) ?? geoDefault.lat;
    const lng = parseFlexibleNumber(pickCol(row, ["Longitude", "Lon", "Lng"])) ?? geoDefault.lng;
    const debit =
      parseFlexibleNumber(
        pickCol(row, [
          "Debit Maksimal (m3/hari)",
          "Debit maksimal (m3/hari)",
          "Debit Maksimal",
          "Debit",
        ])
      ) ?? 5;
    const depth = parseFlexibleNumber(
      pickCol(row, [
        "Kedalaman Sumur (m)",
        "Kedalaman Sumur (meter)",
        "Kedalaman Sumur",
        "Kedalaman",
      ])
    );

    const wellCountVal =
      parseFlexibleNumber(pickCol(row, ["Jumlah Sumur", "Jml Sumur"])) ?? 1;
    const rawIssue = pickCol(row, ["Tanggal Terbit", "Tgl Terbit", "Tanggal Terbit IPAT"]);

    items.push({
      businessName,
      ownerName,
      nib: String(pickCol(row, ["NIB", "Nomor Induk Berusaha"])).trim(),
      registrationNumber: String(
        pickCol(row, ["No. Registrasi Sumur", "Nomor Registrasi", "No Registrasi"])
      ).trim(),
      wellCount: Math.max(1, Math.round(wellCountVal)),
      wellNumber:
        String(pickCol(row, ["Sumur Ke", "Nomor Urut Sumur", "No Urut Sumur"])).trim() ||
        "SB-1",
      purpose: String(pickCol(row, ["Peruntukan / KBLI", "Peruntukan", "KBLI"])).trim(),
      addressDetail: String(
        pickCol(row, ["Alamat Sumur", "Alamat", "Alamat Lokasi Sumur"])
      ).trim(),
      village: String(
        pickCol(row, ["Desa/Kelurahan", "Desa", "Kelurahan"])
      ).trim(),
      district,
      regency,
      permitNumber: String(
        pickCol(row, ["Nomor SK", "No SK", "Nomor IPAT", "PB-UMKU", "Nomor Izin", "No. Izin"])
      ).trim(),
      permitType:
        String(pickCol(row, ["Jenis Izin"])).trim() || "Penataan",
      permitDate: rawIssue ? parseFlexibleDate(rawIssue) : "",
      permitExpiryDate: parseFlexibleDate(
        pickCol(row, ["Masa Berlaku", "Tanggal Berakhir", "Berakhir"])
      ),
      latitude: Math.round(lat * 1000000) / 1000000,
      longitude: Math.round(lng * 1000000) / 1000000,
      wellDepthM: depth,
      permitDebitM3PerDay: debit,
      pumpType:
        String(pickCol(row, ["Jenis Pompa", "Pompa"])).trim() || "Centrifugal",
      contactPhone: String(
        pickCol(row, ["No. HP / WA", "No HP", "Nomor HP", "WA", "Telepon"])
      ).trim(),
      contactEmail: String(pickCol(row, ["Email"])).trim(),
      catZone:
        String(pickCol(row, ["Zona CAT", "CAT"])).trim() ||
        geoDefault.defaultCat,
    });
  }

  if (items.length === 0) {
    throw new Error("Tidak ada baris WP valid di file Excel/CSV.");
  }

  return { items, skipped };
}
