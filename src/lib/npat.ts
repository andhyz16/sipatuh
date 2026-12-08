/**
 * Perhitungan Simulasi Nilai Perolehan Air Tanah (NPA / NPAT) & Pajak Air Tanah
 * Mengacu pada Peraturan Gubernur Sulawesi Barat Nomor 3 Tahun 2025 (SIMAWAI')
 */

export const HAB_BPH_RP = 1479; // Biaya Perolehan Hulu
export const HAB_BPL_RP = 1600; // Biaya Pemeliharaan Lingkungan
export const HAB_TOTAL_RP = 3079; // Harga Air Baku (HAB = BPH + BPL)

export type SdaCriteriaCode = "A" | "B" | "C" | "D";
export type UserGroupCode = 1 | 2 | 3 | 4 | 5;

export interface SdaCriteriaDefinition {
  code: SdaCriteriaCode;
  roman: string;
  label: string;
  sValue: number;
  weightedS: number; // 60% * S
}

export interface UserGroupDefinition {
  code: UserGroupCode;
  label: string;
  examples: string;
  baseP: number; // Nilai P pada Blok 1 (0 - 50 m3)
}

export interface VolumeBlockDefinition {
  index: number;
  label: string;
  capacityM3: number | null; // null = tak terbatas (> 2.500 m3)
}

export const SDA_CRITERIA_LIST: SdaCriteriaDefinition[] = [
  {
    code: "A",
    roman: "I",
    label: "Kriteria A — Kualitas Baik, Ada Sumber Alternatif",
    sValue: 16,
    weightedS: 9.6,
  },
  {
    code: "B",
    roman: "II",
    label: "Kriteria B — Kualitas Baik, Tidak Ada Sumber Alternatif",
    sValue: 9,
    weightedS: 5.4,
  },
  {
    code: "C",
    roman: "III",
    label: "Kriteria C — Kualitas Tidak Baik, Ada Sumber Alternatif",
    sValue: 4,
    weightedS: 2.4,
  },
  {
    code: "D",
    roman: "IV",
    label: "Kriteria D — Kualitas Tidak Baik, Tidak Ada Sumber Alternatif",
    sValue: 1,
    weightedS: 0.6,
  },
];

export const USER_GROUP_LIST: UserGroupDefinition[] = [
  {
    code: 1,
    label: "Kelompok 1: Produk Berupa Air",
    examples: "AMDK, Pabrik Es, Depot Air Minum Isi Ulang",
    baseP: 9,
  },
  {
    code: 2,
    label: "Kelompok 2: Risiko Tinggi",
    examples:
      "Carwash risiko tinggi, industri kimia, manufaktur tekstil, hotel bintang 3, 4, 5",
    baseP: 7,
  },
  {
    code: 3,
    label: "Kelompok 3: Risiko Menengah",
    examples:
      "Carwash risiko menengah, restoran/rumah makan, hotel bintang 1–2, pabrik makanan olahan, pertokoan besar",
    baseP: 5,
  },
  {
    code: 4,
    label: "Kelompok 4: Risiko Rendah",
    examples:
      "Carwash risiko rendah, usaha mikro & kecil, agro industri kecil, ruko",
    baseP: 3,
  },
  {
    code: 5,
    label: "Kelompok 5: BUMD SPAM / PDAM / Sosial",
    examples:
      "BUMD SPAM/PDAM, pemanfaatan panas bumi langsung, kegiatan sosial, pendidikan, faskes dasar, pemerintah",
    baseP: 1,
  },
];

export const VOLUME_BLOCKS: VolumeBlockDefinition[] = [
  { index: 0, label: "0 – 50 m³", capacityM3: 50 },
  { index: 1, label: "51 – 500 m³", capacityM3: 450 },
  { index: 2, label: "501 – 1.000 m³", capacityM3: 500 },
  { index: 3, label: "1.001 – 2.500 m³", capacityM3: 1500 },
  { index: 4, label: "> 2.500 m³", capacityM3: null },
];

// Matriks Resmi Lampiran III Pergub Sulbar No. 3 Tahun 2025: [BAT tampil, Tarif NPA Rp/m3]
export const OFFICIAL_NPA_MATRIX: Record<
  string,
  Array<{ bat: number; rateRp: number }>
> = {
  A1: [
    { bat: 13.2, rateRp: 40643 },
    { bat: 15.0, rateRp: 46185 },
    { bat: 17.7, rateRp: 54498 },
    { bat: 21.75, rateRp: 66974 },
    { bat: 27.82, rateRp: 85670 },
  ],
  A2: [
    { bat: 12.4, rateRp: 38180 },
    { bat: 13.8, rateRp: 42490 },
    { bat: 15.9, rateRp: 48956 },
    { bat: 19.05, rateRp: 58661 },
    { bat: 23.78, rateRp: 73206 },
  ],
  A3: [
    { bat: 11.6, rateRp: 35716 },
    { bat: 12.6, rateRp: 38795 },
    { bat: 14.1, rateRp: 43414 },
    { bat: 16.35, rateRp: 50348 },
    { bat: 19.72, rateRp: 60730 },
  ],
  A4: [
    { bat: 10.8, rateRp: 33253 },
    { bat: 11.4, rateRp: 35101 },
    { bat: 12.3, rateRp: 37872 },
    { bat: 13.65, rateRp: 42035 },
    { bat: 15.68, rateRp: 48266 },
  ],
  A5: [
    { bat: 10.0, rateRp: 30790 },
    { bat: 10.2, rateRp: 31406 },
    { bat: 10.5, rateRp: 32330 },
    { bat: 10.95, rateRp: 33721 },
    { bat: 11.62, rateRp: 35790 },
  ],
  B1: [
    { bat: 9.0, rateRp: 27711 },
    { bat: 10.8, rateRp: 33253 },
    { bat: 13.5, rateRp: 41567 },
    { bat: 17.55, rateRp: 54043 },
    { bat: 23.62, rateRp: 72738 },
  ],
  B2: [
    { bat: 8.2, rateRp: 25248 },
    { bat: 9.6, rateRp: 29558 },
    { bat: 11.7, rateRp: 36024 },
    { bat: 14.85, rateRp: 45729 },
    { bat: 19.58, rateRp: 60275 },
  ],
  B3: [
    { bat: 7.4, rateRp: 22785 },
    { bat: 8.4, rateRp: 25864 },
    { bat: 9.9, rateRp: 30482 },
    { bat: 12.15, rateRp: 37416 },
    { bat: 15.52, rateRp: 47798 },
  ],
  B4: [
    { bat: 6.6, rateRp: 20321 },
    { bat: 7.2, rateRp: 22169 },
    { bat: 8.1, rateRp: 24940 },
    { bat: 9.45, rateRp: 29103 },
    { bat: 11.48, rateRp: 35335 },
  ],
  B5: [
    { bat: 5.8, rateRp: 17858 },
    { bat: 6.0, rateRp: 18474 },
    { bat: 6.3, rateRp: 19398 },
    { bat: 6.75, rateRp: 20789 },
    { bat: 7.42, rateRp: 22858 },
  ],
  C1: [
    { bat: 6.0, rateRp: 18474 },
    { bat: 7.8, rateRp: 24016 },
    { bat: 10.5, rateRp: 32330 },
    { bat: 14.55, rateRp: 44806 },
    { bat: 20.62, rateRp: 63501 },
  ],
  C2: [
    { bat: 5.2, rateRp: 16011 },
    { bat: 6.6, rateRp: 20321 },
    { bat: 8.7, rateRp: 26787 },
    { bat: 11.85, rateRp: 36492 },
    { bat: 16.58, rateRp: 51038 },
  ],
  C3: [
    { bat: 4.4, rateRp: 13548 },
    { bat: 5.4, rateRp: 16627 },
    { bat: 6.9, rateRp: 21245 },
    { bat: 9.15, rateRp: 28179 },
    { bat: 12.52, rateRp: 38561 },
  ],
  C4: [
    { bat: 3.6, rateRp: 11084 },
    { bat: 4.2, rateRp: 12932 },
    { bat: 5.1, rateRp: 15703 },
    { bat: 6.45, rateRp: 19866 },
    { bat: 8.48, rateRp: 26098 },
  ],
  C5: [
    { bat: 2.8, rateRp: 8621 },
    { bat: 3.0, rateRp: 9237 },
    { bat: 3.3, rateRp: 10161 },
    { bat: 3.75, rateRp: 11552 },
    { bat: 4.42, rateRp: 13621 },
  ],
  D1: [
    { bat: 4.2, rateRp: 12932 },
    { bat: 6.0, rateRp: 18474 },
    { bat: 8.7, rateRp: 26787 },
    { bat: 12.75, rateRp: 39263 },
    { bat: 18.82, rateRp: 57959 },
  ],
  D2: [
    { bat: 3.4, rateRp: 10469 },
    { bat: 4.8, rateRp: 14779 },
    { bat: 6.9, rateRp: 21245 },
    { bat: 10.05, rateRp: 30950 },
    { bat: 14.78, rateRp: 45495 },
  ],
  D3: [
    { bat: 2.6, rateRp: 8005 },
    { bat: 3.6, rateRp: 11084 },
    { bat: 5.1, rateRp: 15703 },
    { bat: 7.35, rateRp: 22637 },
    { bat: 10.72, rateRp: 33019 },
  ],
  D4: [
    { bat: 1.8, rateRp: 5542 },
    { bat: 2.4, rateRp: 7390 },
    { bat: 3.3, rateRp: 10161 },
    { bat: 4.65, rateRp: 14324 },
    { bat: 6.68, rateRp: 20555 },
  ],
  D5: [
    { bat: 1.0, rateRp: 3079 },
    { bat: 1.2, rateRp: 3695 },
    { bat: 1.5, rateRp: 4619 },
    { bat: 1.95, rateRp: 6010 },
    { bat: 2.62, rateRp: 8079 },
  ],
};

export interface NpatBlockBreakdown {
  blockLabel: string;
  volumeInBlock: number;
  bat: number;
  rateRp: number;
  subtotalNpaRp: number;
}

export interface NpatSimulationResult {
  golongan: string;
  criteria: SdaCriteriaCode;
  group: UserGroupCode;
  volumeM3: number;
  taxRatePercent: number;
  breakdown: NpatBlockBreakdown[];
  totalNpaRp: number;
  estimatedTaxRp: number;
}

export function simulatePergubNpa(params: {
  criteria: SdaCriteriaCode;
  group: UserGroupCode;
  volumeM3: number;
  taxRatePercent: number;
}): NpatSimulationResult {
  const { criteria, group, volumeM3, taxRatePercent } = params;
  const golongan = `${criteria}${group}`;
  const matrix = OFFICIAL_NPA_MATRIX[golongan] || OFFICIAL_NPA_MATRIX.B3;

  const safeVolume = Math.max(0, Number.isFinite(volumeM3) ? volumeM3 : 0);
  const safeTaxRate = Math.max(
    0,
    Math.min(100, Number.isFinite(taxRatePercent) ? taxRatePercent : 0)
  );

  let remaining = safeVolume;
  let totalNpaRp = 0;

  const breakdown: NpatBlockBreakdown[] = VOLUME_BLOCKS.map((blk, idx) => {
    const volumeInBlock =
      remaining <= 0
        ? 0
        : blk.capacityM3 === null
        ? remaining
        : Math.min(remaining, blk.capacityM3);

    remaining = Math.max(0, remaining - volumeInBlock);
    const { bat, rateRp } = matrix[idx];
    const subtotalNpaRp = Math.round(volumeInBlock * rateRp);
    totalNpaRp += subtotalNpaRp;

    return {
      blockLabel: blk.label,
      volumeInBlock: Math.round(volumeInBlock * 100) / 100,
      bat,
      rateRp,
      subtotalNpaRp,
    };
  });

  const estimatedTaxRp = Math.round((totalNpaRp * safeTaxRate) / 100);

  return {
    golongan,
    criteria,
    group,
    volumeM3: safeVolume,
    taxRatePercent: safeTaxRate,
    breakdown,
    totalNpaRp,
    estimatedTaxRp,
  };
}

export const PERGUB_KEY_ARTICLES = [
  {
    article: "Pasal 1 angka 6",
    title: "Rumus Dasar NPA",
    content: "Nilai Perolehan Air Tanah (NPA) = Harga Air Baku (HAB) × Bobot Air Tanah (BAT).",
  },
  {
    article: "Pasal 5",
    title: "Klasifikasi Kelompok Pengguna",
    content:
      "Pengguna air tanah dikelompokkan dalam 5 kelompok (Kelompok 1 s.d. Kelompok 5) berdasarkan jenis usaha dan tingkat risiko pemanfaatan.",
  },
  {
    article: "Pasal 6 ayat (1)",
    title: "Perhitungan Progresif 5 Blok",
    content:
      "Volume pengambilan air tanah dihitung secara progresif pada 5 blok kubikasi: 0–50 m³, 51–500 m³, 501–1.000 m³, 1.001–2.500 m³, dan > 2.500 m³.",
  },
  {
    article: "Pasal 7 ayat (3)",
    title: "Formula Bobot Air Tanah (BAT)",
    content:
      "BAT = (60% × Komponen SDA [S]) + (40% × Komponen Peruntukan & Pengelolaan [P]), dengan nilai P progresif naik 1,5× di setiap blok volume.",
  },
  {
    article: "Pasal 11 & Lampiran II",
    title: "Harga Air Baku (HAB)",
    content:
      "Standar HAB Provinsi Sulawesi Barat ditetapkan sebesar Rp 3.079/m³ (terdiri atas Biaya Perolehan Hulu Rp 1.479/m³ dan Biaya Pemeliharaan Lingkungan Rp 1.600/m³).",
  },
];

export const AIR_TANAH_GUIDES = [
  {
    title: "Perizinan Pengusahaan Air Tanah (SIPA / SIPAT)",
    category: "Perizinan",
    summary:
      "Setiap pelaku usaha yang memanfaatkan air tanah di Provinsi Sulawesi Barat wajib memiliki izin sah dan mengajukan perpanjangan paling lambat 6 bulan sebelum masa berlaku berakhir.",
    steps: [
      "Siapkan dokumen identitas usaha, titik koordinat sumur, dan spesifikasi konstruksi sumur bor.",
      "Pastikan lokasi berada dalam zona Cekungan Air Tanah (CAT) yang diperbolehkan.",
      "Pantau pengingat otomatis AKUIFER 6 bulan sebelum jatuh tempo agar status tetap Hijau (Patuh).",
    ],
  },
  {
    title: "Pemasangan Water Meter & Pelaporan Debit Bulanan",
    category: "Teknis & Pelaporan",
    summary:
      "Meteran air bersegel wajib terpasang pada pipa keluar sumur bor. Pengusaha kategori > 10 m³/hari wajib melaporkan pembacaan meter dan total debit (m³) tiap bulan.",
    steps: [
      "Catat angka meter awal dan akhir pada akhir bulan beserta foto angka meteran yang jelas.",
      "Pastikan realisasi pengambilan bulanan tidak melebihi kuota izin (Debit Izin/hari × 30 hari).",
      "Lakukan tera/kalibrasi berkala bila meteran rusak atau segel terlepas.",
    ],
  },
  {
    title: "Kewajiban Sumur Resapan, Sumur Pantau & Muka Air Tanah (MAT)",
    category: "Konservasi",
    summary:
      "Untuk menjaga keberlanjutan akuifer Sulawesi Barat, pelaku usaha wajib membangun sumur resapan (dan sumur pantau serta pelaporan MAT bulanan bagi > 10 m³/hari).",
    steps: [
      "Bangun minimal 1 sumur resapan yang berfungsi baik untuk mengembalikan imbuhan air hujan ke tanah.",
      "Ukur kedalaman MAT statis (saat pompa mati) dan MAT dinamis (saat pompa beroperasi) secara rutin.",
      "Lakukan uji kualitas air tanah berkala di laboratorium terakreditasi (mis. UPTD Labkesda Sulbar).",
    ],
  },
  {
    title: "Pembayaran Pajak Air Tanah (NPAT) & Layanan Keberatan",
    category: "Pajak & Fasilitasi",
    summary:
      "Pajak Air Tanah dihitung berdasarkan Nilai Perolehan Air Tanah (NPA) sesuai Pergub Sulbar No. 3 Tahun 2025 dikalikan tarif pajak daerah. Unggah SSPD bulanan agar terhindar dari status tunggakan.",
    steps: [
      "Gunakan kalkulator Simulasi NPAT (mengacu SIMAWAI' / Pergub Sulbar No. 3 Tahun 2025) di atas untuk memperkirakan kewajiban bulanan.",
      "Lakukan pembayaran pajak sebelum jatuh tempo dan unggah bukti setor di menu Pelaporan.",
      "Bila terdapat selisih pembacaan debit atau penetapan NPAT, ajukan melalui menu Pengajuan Keberatan / Konsultasi di AKUIFER.",
    ],
  },
];
