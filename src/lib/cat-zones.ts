export interface CatZoneInfo {
  id: string;
  name: string;
  luasHa: number;
  regencies: string[];
  description: string;
  color: string;
}

export const REGENCY_DEFAULT_COORDS: Record<
  string,
  { lat: number; lng: number; defaultCat: string }
> = {
  "Kabupaten Mamuju": { lat: -2.6775, lng: 118.8869, defaultCat: "CAT Sampaga" },
  "Kabupaten Majene": { lat: -3.5403, lng: 118.9707, defaultCat: "Non-CAT (Luar Cekungan Air Tanah)" },
  "Kabupaten Polewali Mandar": { lat: -3.4325, lng: 119.3435, defaultCat: "CAT Polewali" },
  "Kabupaten Mamasa": { lat: -2.9364, lng: 119.3812, defaultCat: "Non-CAT (Luar Cekungan Air Tanah)" },
  "Kabupaten Mamuju Tengah": { lat: -2.0491, lng: 119.3364, defaultCat: "CAT Sampaga" },
  "Kabupaten Pasangkayu": { lat: -1.1743, lng: 119.3665, defaultCat: "CAT Pasangkayu" },
};

// 4 Cekungan Air Tanah (CAT) Resmi Provinsi Sulawesi Barat (Dinas ESDM Sulbar)
export const SULBAR_CAT_ZONES: CatZoneInfo[] = [
  {
    id: "cat-pasangkayu",
    name: "CAT Pasangkayu",
    luasHa: 56734.1,
    regencies: ["Kabupaten Pasangkayu"],
    description:
      "Cekungan Air Tanah wilayah utara Kabupaten Pasangkayu seluas 56.734,1 Ha.",
    color: "#0284c7",
  },
  {
    id: "cat-dapurang",
    name: "CAT Dapurang",
    luasHa: 27903.7,
    regencies: ["Kabupaten Pasangkayu"],
    description:
      "Cekungan Air Tanah Dapurang wilayah selatan Kabupaten Pasangkayu seluas 27.903,7 Ha.",
    color: "#7c3aed",
  },
  {
    id: "cat-sampaga",
    name: "CAT Sampaga",
    luasHa: 92585.1,
    regencies: ["Kabupaten Mamuju", "Kabupaten Mamuju Tengah"],
    description:
      "Cekungan Air Tanah terluas di Sulawesi Barat (92.585,1 Ha) meliputi Mamuju dan Mamuju Tengah.",
    color: "#0d9488",
  },
  {
    id: "cat-polewali",
    name: "CAT Polewali",
    luasHa: 32383.8,
    regencies: ["Kabupaten Polewali Mandar"],
    description:
      "Cekungan Air Tanah Polewali seluas 32.383,8 Ha di Kabupaten Polewali Mandar.",
    color: "#ea580c",
  },
];

export const CAT_ZONE_OPTIONS = [
  ...SULBAR_CAT_ZONES.map((z) => z.name),
  "Non-CAT (Luar Cekungan Air Tanah)",
];

export function getDefaultCoordsForRegency(regency: string) {
  return (
    REGENCY_DEFAULT_COORDS[regency] || {
      lat: -2.6775,
      lng: 118.8869,
      defaultCat: "CAT Sampaga",
    }
  );
}
