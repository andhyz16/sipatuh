export interface CatZoneDefinition {
  id: string;
  name: string;
  regencies: string[];
  status: "Aman" | "Rawan" | "Kritis";
  potentialMillionM3PerYear: number;
  npatZoneFactor: number;
  description: string;
  color: string;
  polygon: Array<[number, number]>;
}

export const REGENCY_DEFAULT_COORDS: Record<string, { lat: number; lng: number; defaultCat: string }> = {
  "Kabupaten Mamuju": { lat: -2.6775, lng: 118.8869, defaultCat: "CAT Mamuju" },
  "Kabupaten Majene": { lat: -3.5403, lng: 118.9707, defaultCat: "CAT Majene" },
  "Kabupaten Polewali Mandar": { lat: -3.4325, lng: 119.3435, defaultCat: "CAT Polewali" },
  "Kabupaten Mamasa": { lat: -2.9364, lng: 119.3812, defaultCat: "Non-CAT Dataran Tinggi Mamasa" },
  "Kabupaten Mamuju Tengah": { lat: -2.0491, lng: 119.3364, defaultCat: "CAT Karossa–Topoyo" },
  "Kabupaten Pasangkayu": { lat: -1.1743, lng: 119.3665, defaultCat: "CAT Pasangkayu" },
};

export const SULBAR_CAT_ZONES: CatZoneDefinition[] = [
  {
    id: "cat-pasangkayu",
    name: "CAT Pasangkayu",
    regencies: ["Kabupaten Pasangkayu"],
    status: "Rawan",
    potentialMillionM3PerYear: 185,
    npatZoneFactor: 1.15,
    description:
      "Cekungan air tanah pesisir utara Sulawesi Barat dengan dominasi pemanfaatan perkebunan, industri pengolahan kelapa sawit, dan permukiman.",
    color: "#0284c7",
    polygon: [
      [-0.95, 119.22],
      [-0.98, 119.52],
      [-1.58, 119.48],
      [-1.62, 119.18],
    ],
  },
  {
    id: "cat-karossa-topoyo",
    name: "CAT Karossa–Topoyo",
    regencies: ["Kabupaten Mamuju Tengah"],
    status: "Aman",
    potentialMillionM3PerYear: 210,
    npatZoneFactor: 1.0,
    description:
      "Cekungan aluvial dataran rendah wilayah Mamuju Tengah (Karossa, Topoyo, Budong-Budong) dengan imbuhan curah hujan tinggi.",
    color: "#0d9488",
    polygon: [
      [-1.72, 119.15],
      [-1.75, 119.54],
      [-2.30, 119.48],
      [-2.28, 119.08],
    ],
  },
  {
    id: "cat-mamuju",
    name: "CAT Mamuju",
    regencies: ["Kabupaten Mamuju"],
    status: "Rawan",
    potentialMillionM3PerYear: 164,
    npatZoneFactor: 1.2,
    description:
      "Cekungan air tanah ibu kota provinsi (Mamuju, Simboro, Kalukku) dengan konsentrasi hotel, perkantoran, dan niaga yang tinggi.",
    color: "#2563eb",
    polygon: [
      [-2.42, 118.80],
      [-2.46, 119.18],
      [-2.92, 119.12],
      [-2.88, 118.75],
    ],
  },
  {
    id: "cat-majene",
    name: "CAT Majene",
    regencies: ["Kabupaten Majene"],
    status: "Rawan",
    potentialMillionM3PerYear: 98,
    npatZoneFactor: 1.15,
    description:
      "Cekungan air tanah pesisir selatan (Banggae, Pamboang, Sendana) yang rentan intrusi air laut jika pengambilan melebihi kuota izin.",
    color: "#7c3aed",
    polygon: [
      [-3.18, 118.80],
      [-3.20, 119.08],
      [-3.58, 119.06],
      [-3.56, 118.82],
    ],
  },
  {
    id: "cat-polewali",
    name: "CAT Polewali",
    regencies: ["Kabupaten Polewali Mandar"],
    status: "Kritis",
    potentialMillionM3PerYear: 142,
    npatZoneFactor: 1.3,
    description:
      "Cekungan air tanah terpadat di Sulawesi Barat (Polewali, Wonomulyo, Campalagian) dengan aktivitas AMDK, niaga, dan industri intensif.",
    color: "#ea580c",
    polygon: [
      [-3.22, 119.14],
      [-3.24, 119.50],
      [-3.52, 119.46],
      [-3.50, 119.12],
    ],
  },
];

export const CAT_ZONE_OPTIONS = [
  ...SULBAR_CAT_ZONES.map((z) => z.name),
  "Non-CAT Dataran Tinggi Mamasa",
];

export function getDefaultCoordsForRegency(regency: string) {
  return (
    REGENCY_DEFAULT_COORDS[regency] || {
      lat: -2.6775,
      lng: 118.8869,
      defaultCat: "CAT Mamuju",
    }
  );
}
