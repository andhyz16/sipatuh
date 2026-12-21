import JSZip from "jszip";
import { BERITA_ACARA_TEMPLATE_BASE64 } from "./berita-acara-template";

export interface BeritaAcaraBusinessData {
  businessName: string;
  ownerName: string;
  nib?: string | null;
  contactPhone?: string | null;
  wellCount?: number | null;
  wellNumber?: string | null;
  permitNumber?: string | null;
  permitDate?: Date | string | null;
  permitDebitM3PerDay?: number | null;
  registrationNumber?: string | null;
  purpose?: string | null;
  addressDetail?: string | null;
  village?: string | null;
  district?: string | null;
  regency?: string | null;
  province?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface BeritaAcaraOptions {
  nomorBa?: string | null;
  tanggalPengawasan?: string | null; // YYYY-MM-DD
  nomorSuratTugas?: string | null;
  tanggalSuratTugas?: string | null; // YYYY-MM-DD or free text
  pengawas1Nama?: string | null;
  pengawas1Nip?: string | null;
  pengawas2Nama?: string | null;
  pengawas2Nip?: string | null;
}

const HARI_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function formatIndonesianDate(value?: Date | string | null): string {
  if (!value) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "";
    // YYYY-MM-DD
    const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
      const y = parseInt(iso[1], 10);
      const m = parseInt(iso[2], 10);
      const d = parseInt(iso[3], 10);
      if (m >= 1 && m <= 12) {
        return `${d} ${BULAN_ID[m - 1]} ${y}`;
      }
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return `${parsed.getUTCDate()} ${BULAN_ID[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
    }
    return trimmed;
  }
  if (Number.isNaN(value.getTime())) return "";
  return `${value.getUTCDate()} ${BULAN_ID[value.getUTCMonth()]} ${value.getUTCFullYear()}`;
}

function parseDateParts(isoOrStr?: string | null): {
  hari: string;
  tanggal: string;
  bulan: string;
  tahun: string;
} | null {
  if (!isoOrStr) return null;
  const trimmed = isoOrStr.trim();
  const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!iso) return null;
  const y = parseInt(iso[1], 10);
  const m = parseInt(iso[2], 10);
  const d = parseInt(iso[3], 10);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return {
    hari: HARI_ID[dt.getUTCDay()],
    tanggal: String(d),
    bulan: BULAN_ID[m - 1],
    tahun: String(y),
  };
}

function formatHolderName(businessName: string, ownerName: string): string {
  const b = (businessName || "").trim();
  const o = (ownerName || "").trim();
  if (!o) return b;
  if (!b) return o;
  // Clean parenthetical "(a.n ...)" or "(CV. ...)" from businessName to avoid repetition
  const cleanB = b.replace(/\s*\((?:a\.?n\.?|an\.?)?\s*[^)]+\)\s*$/i, "").trim();
  const normO = o.toLowerCase().replace(/[^a-z0-9]/g, "");
  const normB = cleanB.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!cleanB || normB === normO || normO.includes(normB) || normB.includes(normO)) {
    return o;
  }
  return `${o} (${cleanB})`;
}

/**
 * Replaces the 3rd cell value (<w:tc>) of a 3-column table row whose 1st cell contains `labelText`.
 * Preserves exact Arial 10.5pt font, spacing, margins, and alignment of the official template.
 */
function fillTableRowByLabel(
  xml: string,
  labelText: string,
  value: string
): string {
  const trimmedVal = value.trim();
  if (!trimmedVal) return xml; // keep original dotted tab leader if empty

  const escapedLabel = labelText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Match a <w:tr>...</w:tr> containing <w:t>labelText</w:t> and having 3 <w:tc> cells
  const rowRegex = new RegExp(
    `(<w:tr>(?:(?!<w:tr>)[\\s\\S])*?<w:t[^>]*>${escapedLabel}<\\/w:t>[\\s\\S]*?<\\/w:tr>)`
  );

  return xml.replace(rowRegex, (rowXml) => {
    const cells = rowXml.match(/<w:tc>[\s\S]*?<\/w:tc>/g);
    if (!cells || cells.length < 3) return rowXml;
    const thirdCell = cells[2];

    // Replace the paragraph inside the 3rd cell cleanly (remove right-aligned dotted tab leader)
    const updatedThirdCell = thirdCell.replace(
      /<w:p>[\s\S]*?<\/w:p>/,
      `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="276" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve">${escapeXml(trimmedVal)}</w:t></w:r></w:p>`
    );

    return rowXml.replace(thirdCell, updatedThirdCell);
  });
}

export function sanitizeFilenamePart(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9\s\-_]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 60);
}

export function buildBeritaAcaraFilename(
  business: Pick<BeritaAcaraBusinessData, "businessName" | "wellNumber">
): string {
  const namePart = sanitizeFilenamePart(business.businessName || "WP");
  const wellPart = business.wellNumber
    ? `_${sanitizeFilenamePart(business.wellNumber)}`
    : "";
  return `Berita_Acara_${namePart}${wellPart}.docx`;
}

export async function generateBeritaAcaraDocx(
  business: BeritaAcaraBusinessData,
  options: BeritaAcaraOptions = {}
): Promise<Buffer> {
  const templateBuffer = Buffer.from(BERITA_ACARA_TEMPLATE_BASE64, "base64");
  const zip = await JSZip.loadAsync(templateBuffer);
  const docFile = zip.file("word/document.xml");
  if (!docFile) {
    throw new Error("Template Berita Acara tidak valid (word/document.xml hilang).");
  }

  let xml = await docFile.async("string");

  // 1. Optional header fields (NOMOR BA, Tanggal Pengawasan, Surat Tugas)
  const nomorBa = options.nomorBa?.trim();
  if (nomorBa) {
    xml = xml.replace(
      "NOMOR : ..................................................................................",
      `NOMOR : ${escapeXml(nomorBa)}`
    );
  }

  const dateParts = parseDateParts(options.tanggalPengawasan);
  const stNo = options.nomorSuratTugas?.trim();
  const stTgl = options.tanggalSuratTugas
    ? formatIndonesianDate(options.tanggalSuratTugas)
    : "";

  if (dateParts || stNo || stTgl) {
    const hariStr = dateParts ? dateParts.hari : ".............................";
    const tglStr = dateParts ? dateParts.tanggal : ".................";
    const blnStr = dateParts ? dateParts.bulan : ".............................";
    const thnStr = dateParts ? dateParts.tahun : "...................";
    const stNoStr = stNo
      ? escapeXml(stNo)
      : ".............................................................";
    const stTglStr = stTgl
      ? escapeXml(stTgl)
      : "........................................................";

    xml = xml.replace(
      "Pada hari ini ............................. tanggal ................. bulan ............................. tahun ................... dengan ini, kami Tim Teknis Pengawasan Perizinan Air Tanah melaksanakan pengawasan sumur bor/gali kepada pengguna air tanah berdasarkan Surat Tugas Nomor ............................................................. Tanggal ........................................................ dengan hasil pengawasan sebagai berikut :",
      `Pada hari ini ${hariStr} tanggal ${tglStr} bulan ${blnStr} tahun ${thnStr} dengan ini, kami Tim Teknis Pengawasan Perizinan Air Tanah melaksanakan pengawasan sumur bor/gali kepada pengguna air tanah berdasarkan Surat Tugas Nomor ${stNoStr} Tanggal ${stTglStr} dengan hasil pengawasan sebagai berikut :`
    );
  }

  // 2. Identitas Pemegang Izin (Table 1)
  const holderName = formatHolderName(business.businessName, business.ownerName);
  const wellCountStr =
    business.wellCount && business.wellCount > 0
      ? `${business.wellCount} Sumur`
      : "";
  const debitStr =
    typeof business.permitDebitM3PerDay === "number" &&
    Number.isFinite(business.permitDebitM3PerDay)
      ? `${business.permitDebitM3PerDay} m³/hari`
      : "";
  const issueDateStr = formatIndonesianDate(business.permitDate);

  xml = fillTableRowByLabel(
    xml,
    "Nama Pemegang Izin Pengusahaan Air Tanah (IPAT) atau Pengguna Air Tanah",
    holderName
  );
  xml = fillTableRowByLabel(xml, "NIB", business.nib || "");
  xml = fillTableRowByLabel(xml, "Jumlah Sumur yang dimiliki", wellCountStr);
  xml = fillTableRowByLabel(xml, "Sumur Ke -", business.wellNumber || "");
  xml = fillTableRowByLabel(xml, "Nomor IPAT", business.permitNumber || "");
  xml = fillTableRowByLabel(xml, "Tanggal Terbit IPAT", issueDateStr);
  xml = fillTableRowByLabel(xml, "Debit IPAT", debitStr);
  xml = fillTableRowByLabel(
    xml,
    "Nomor Registrasi",
    business.registrationNumber || ""
  );
  xml = fillTableRowByLabel(xml, "Peruntukan", business.purpose || "");

  // 3. Lokasi Sumur (Table 2)
  xml = fillTableRowByLabel(xml, "Alamat", business.addressDetail || "");
  xml = fillTableRowByLabel(xml, "Desa/Kelurahan", business.village || "");
  xml = fillTableRowByLabel(xml, "Kecamatan", business.district || "");
  xml = fillTableRowByLabel(xml, "Kabupaten/Kota", business.regency || "");
  xml = fillTableRowByLabel(
    xml,
    "Provinsi",
    business.province || "Sulawesi Barat"
  );

  // Koordinat: X = Longitude (Bujur), Y = Latitude (Lintang), Z = Elevasi (diisi di lapangan)
  const xStr =
    typeof business.longitude === "number" && Number.isFinite(business.longitude)
      ? String(business.longitude)
      : "...........................";
  const yStr =
    typeof business.latitude === "number" && Number.isFinite(business.latitude)
      ? String(business.latitude)
      : "...........................";
  xml = xml.replace(
    "X : ........................... ; Y : ........................... ; Z : ............ (m)",
    `X : ${xStr} ; Y : ${yStr} ; Z : ............ (m)`
  );

  // 4. Blok Tanda Tangan (No. HP Pemegang Izin & opsional Tim Pengawas I/II)
  const phone = business.contactPhone?.trim();
  if (phone) {
    xml = xml.replace(
      "No. HP ............................................",
      `No. HP ${escapeXml(phone)}`
    );
  }

  // Replace Tim Pengawas I (2nd occurrence of signature placeholder) & Tim Pengawas II (3rd occurrence)
  const p1Nama = options.pengawas1Nama?.trim();
  const p1Nip = options.pengawas1Nip?.trim();
  const p2Nama = options.pengawas2Nama?.trim();
  const p2Nip = options.pengawas2Nip?.trim();

  if (p1Nama || p1Nip || p2Nama || p2Nip) {
    let sigIdx = 0;
    xml = xml.replace(
      /<w:t>\(\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\)<\/w:t><w:br\/><w:t>NIP\. \.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.<\/w:t>/g,
      (match) => {
        sigIdx += 1;
        if (sigIdx === 1 && (p1Nama || p1Nip)) {
          const nama = p1Nama
            ? `(${escapeXml(p1Nama)})`
            : "(....................................................)";
          const nip = p1Nip
            ? `NIP. ${escapeXml(p1Nip)}`
            : "NIP. ................................................";
          return `<w:t>${nama}</w:t><w:br/><w:t>${nip}</w:t>`;
        }
        if (sigIdx === 2 && (p2Nama || p2Nip)) {
          const nama = p2Nama
            ? `(${escapeXml(p2Nama)})`
            : "(....................................................)";
          const nip = p2Nip
            ? `NIP. ${escapeXml(p2Nip)}`
            : "NIP. ................................................";
          return `<w:t>${nama}</w:t><w:br/><w:t>${nip}</w:t>`;
        }
        return match;
      }
    );
  }

  zip.file("word/document.xml", xml);
  return zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}
