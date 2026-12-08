export interface NpatUsageGroup {
  id: string;
  label: string;
  description: string;
  // Tarif dasar HDA progresif per m3 (Rp) sebagai simulasi edukatif Sulbar
  tiers: Array<{ maxM3: number | null; rateRp: number }>;
}

export const NPAT_USAGE_GROUPS: NpatUsageGroup[] = [
  {
    id: "niaga_kecil",
    label: "Niaga Kecil (Depot Air, Laundry, Cuci Mobil, Kafe)",
    description: "Usaha perdagangan/jasa skala kecil hingga menengah.",
    tiers: [
      { maxM3: 50, rateRp: 2200 },
      { maxM3: 500, rateRp: 2900 },
      { maxM3: 1000, rateRp: 3600 },
      { maxM3: null, rateRp: 4400 },
    ],
  },
  {
    id: "niaga_besar",
    label: "Niaga Besar (Hotel, Penginapan Besar, Mall, Rumah Sakit Swasta)",
    description: "Kegiatan komersial/perhotelan dengan volume pengambilan tinggi.",
    tiers: [
      { maxM3: 50, rateRp: 3200 },
      { maxM3: 500, rateRp: 4200 },
      { maxM3: 1000, rateRp: 5300 },
      { maxM3: null, rateRp: 6500 },
    ],
  },
  {
    id: "industri_kecil",
    label: "Industri Kecil & Menengah (IKM / Pengolahan Pangan)",
    description: "Pengolahan hasil pertanian/perikanan dan manufaktur kecil.",
    tiers: [
      { maxM3: 50, rateRp: 2800 },
      { maxM3: 500, rateRp: 3700 },
      { maxM3: 1000, rateRp: 4700 },
      { maxM3: null, rateRp: 5800 },
    ],
  },
  {
    id: "industri_besar",
    label: "Industri Besar (AMDK, Pabrik Sawit/CPO, Tambang/Batching Plant)",
    description: "Industri skala besar yang memanfaatkan air tanah sebagai bahan baku/proses utama.",
    tiers: [
      { maxM3: 50, rateRp: 4000 },
      { maxM3: 500, rateRp: 5200 },
      { maxM3: 1000, rateRp: 6600 },
      { maxM3: null, rateRp: 8200 },
    ],
  },
];

export interface NpatSimulationResult {
  volumeM3: number;
  zoneFactor: number;
  taxRatePercent: number;
  breakdown: Array<{
    rangeLabel: string;
    volumeInTier: number;
    effectiveRateRp: number;
    subtotalNpatRp: number;
  }>;
  totalNpatRp: number;
  estimatedTaxRp: number;
}

export function simulateNpat(params: {
  volumeM3: number;
  groupId: string;
  zoneFactor: number;
  taxRatePercent?: number;
}): NpatSimulationResult {
  const { volumeM3, groupId, zoneFactor, taxRatePercent = 20 } = params;
  const group =
    NPAT_USAGE_GROUPS.find((g) => g.id === groupId) || NPAT_USAGE_GROUPS[0];

  const safeVolume = Math.max(0, volumeM3);
  let remaining = safeVolume;
  let prevCap = 0;

  const breakdown: NpatSimulationResult["breakdown"] = [];
  let totalNpatRp = 0;

  for (const tier of group.tiers) {
    if (remaining <= 0) break;
    const tierCapacity =
      tier.maxM3 === null ? remaining : Math.max(0, tier.maxM3 - prevCap);
    const volumeInTier = Math.min(remaining, tierCapacity);
    const effectiveRateRp = Math.round(tier.rateRp * zoneFactor);
    const subtotalNpatRp = Math.round(volumeInTier * effectiveRateRp);

    breakdown.push({
      rangeLabel:
        tier.maxM3 === null
          ? `> ${prevCap} m³`
          : `${prevCap} – ${tier.maxM3} m³`,
      volumeInTier: Math.round(volumeInTier * 100) / 100,
      effectiveRateRp,
      subtotalNpatRp,
    });

    totalNpatRp += subtotalNpatRp;
    remaining -= volumeInTier;
    if (tier.maxM3 !== null) prevCap = tier.maxM3;
  }

  const estimatedTaxRp = Math.round((totalNpatRp * taxRatePercent) / 100);

  return {
    volumeM3: safeVolume,
    zoneFactor,
    taxRatePercent,
    breakdown,
    totalNpatRp,
    estimatedTaxRp,
  };
}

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
      "Pajak Air Tanah dihitung berdasarkan Nilai Perolehan Air Tanah (NPAT) dengan tarif paling tinggi 20% sesuai ketentuan daerah. Unggah SSPD bulanan agar terhindar dari status tunggakan.",
    steps: [
      "Gunakan fitur Simulasi NPAT di AKUIFER untuk memperkirakan kewajiban pajak bulanan Anda.",
      "Lakukan pembayaran pajak sebelum jatuh tempo dan unggah bukti setor di menu Pelaporan.",
      "Bila terdapat selisih pembacaan debit atau penetapan NPAT, gunakan menu Pengajuan Keberatan / Konsultasi di AKUIFER.",
    ],
  },
];
