"use client";

import React, { useState } from "react";
import { X, Save, AlertCircle } from "lucide-react";
import { REGENCY_LIST, SULBAR_REGENCIES } from "@/lib/sulbar-regions";
import { CAT_ZONE_OPTIONS, getDefaultCoordsForRegency } from "@/lib/cat-zones";

export interface WpFormInitialData {
  id?: string;
  businessName: string;
  ownerName: string;
  nib: string;
  regency: string;
  district: string;
  village: string;
  addressDetail: string;
  permitNumber: string;
  permitType: string;
  permitDate: string;
  permitExpiryDate: string;
  registrationNumber: string;
  wellCount: string;
  wellNumber: string;
  purpose: string;
  permitDebitM3PerDay: string;
  wellDepthM: string;
  wellDiameterInch: string;
  aquiferDepth: string;
  screenDepth: string;
  pumpType: string;
  pumpDepth: string;
  latitude: string;
  longitude: string;
  catZone: string;
  contactPhone: string;
  contactEmail: string;
}

interface WpFormModalProps {
  initial?: Partial<WpFormInitialData> | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function WpFormModal({ initial, onClose, onSuccess }: WpFormModalProps) {
  const isEdit = Boolean(initial?.id);
  const defaultReg = initial?.regency || REGENCY_LIST[0];
  const defaultGeo = getDefaultCoordsForRegency(defaultReg);

  const [form, setForm] = useState<WpFormInitialData>({
    id: initial?.id,
    businessName: initial?.businessName || "",
    ownerName: initial?.ownerName || "",
    nib: initial?.nib || "",
    regency: defaultReg,
    district: initial?.district || SULBAR_REGENCIES[defaultReg]?.[0] || "",
    village: initial?.village || "",
    addressDetail: initial?.addressDetail || "",
    permitNumber: initial?.permitNumber || "",
    permitType: initial?.permitType || "Penataan",
    permitDate: initial?.permitDate || "",
    permitExpiryDate: initial?.permitExpiryDate || "2031-12-31",
    registrationNumber: initial?.registrationNumber || "",
    wellCount: initial?.wellCount || "1",
    wellNumber: initial?.wellNumber || "SB-1",
    purpose: initial?.purpose || "",
    permitDebitM3PerDay: initial?.permitDebitM3PerDay || "10",
    wellDepthM: initial?.wellDepthM || "30",
    wellDiameterInch: initial?.wellDiameterInch || "",
    aquiferDepth: initial?.aquiferDepth || "",
    screenDepth: initial?.screenDepth || "",
    pumpType: initial?.pumpType || "Centrifugal",
    pumpDepth: initial?.pumpDepth || "",
    latitude: initial?.latitude || String(defaultGeo.lat),
    longitude: initial?.longitude || String(defaultGeo.lng),
    catZone: initial?.catZone || defaultGeo.defaultCat,
    contactPhone: initial?.contactPhone || "",
    contactEmail: initial?.contactEmail || "",
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const districts = SULBAR_REGENCIES[form.regency] || [];

  function handleRegencyChange(newReg: string) {
    const geo = getDefaultCoordsForRegency(newReg);
    const firstDist = SULBAR_REGENCIES[newReg]?.[0] || "";
    setForm((prev) => ({
      ...prev,
      regency: newReg,
      district: firstDist,
      catZone: geo.defaultCat,
      ...(isEdit
        ? {}
        : { latitude: String(geo.lat), longitude: String(geo.lng) }),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const url = isEdit ? `/api/admin/wp/${form.id}` : "/api/admin/wp";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan data WP.");
        setSaving(false);
        return;
      }
      onSuccess(json.message || "Data WP berhasil disimpan.");
    } catch {
      setError("Gagal terhubung ke server.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-3.5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              Kelola Data Pelaku Usaha &amp; SIPA — AKUIFER
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
              {isEdit ? "Edit Data WP Berizin (SIPA)" : "Tambah WP Berizin Baru"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Usaha / Wajib Pajak *
              </label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) =>
                  setForm({ ...form, businessName: e.target.value })
                }
                placeholder="Contoh: Hotel Diponegoro (a.n ...)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Pemegang Izin (Sesuai SIPA) *
              </label>
              <input
                type="text"
                required
                value={form.ownerName}
                onChange={(e) =>
                  setForm({ ...form, ownerName: e.target.value })
                }
                placeholder="Nama pelaku usaha di PB-UMKU"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIB
              </label>
              <input
                type="text"
                value={form.nib}
                onChange={(e) => setForm({ ...form, nib: e.target.value })}
                placeholder="13 digit NIB"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                No. Registrasi Sumur
              </label>
              <input
                type="text"
                value={form.registrationNumber}
                onChange={(e) =>
                  setForm({ ...form, registrationNumber: e.target.value })
                }
                placeholder="76.04.04.1006.0.002"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jml Sumur
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.wellCount}
                  onChange={(e) =>
                    setForm({ ...form, wellCount: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sumur Ke-
                </label>
                <input
                  type="text"
                  value={form.wellNumber}
                  onChange={(e) =>
                    setForm({ ...form, wellNumber: e.target.value })
                  }
                  placeholder="SB-1"
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Peruntukan / KBLI
            </label>
            <input
              type="text"
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              placeholder="Contoh: 55120 - Hotel Melati / 11051 - Industri Air Kemasan"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Lokasi Sumur (Jalan / Dusun)
              </label>
              <input
                type="text"
                value={form.addressDetail}
                onChange={(e) =>
                  setForm({ ...form, addressDetail: e.target.value })
                }
                placeholder="Contoh: Jl. Todilaling"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Desa / Kelurahan
              </label>
              <input
                type="text"
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                placeholder="Contoh: Pekkabata"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kabupaten (Sulawesi Barat) *
              </label>
              <select
                value={form.regency}
                onChange={(e) => handleRegencyChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {REGENCY_LIST.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kecamatan *
              </label>
              <input
                type="text"
                list="sulbar-districts"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <datalist id="sulbar-districts">
                {districts.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor IPAT / PB-UMKU
              </label>
              <input
                type="text"
                value={form.permitNumber}
                onChange={(e) =>
                  setForm({ ...form, permitNumber: e.target.value })
                }
                placeholder="150525006916100000001"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Izin
              </label>
              <select
                value={form.permitType}
                onChange={(e) =>
                  setForm({ ...form, permitType: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Penataan">Penataan</option>
                <option value="Izin Baru">Izin Baru</option>
                <option value="Perpanjangan">Perpanjangan</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tgl Terbit IPAT
              </label>
              <input
                type="date"
                value={form.permitDate}
                onChange={(e) =>
                  setForm({ ...form, permitDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Masa Berlaku *
              </label>
              <input
                type="date"
                required
                value={form.permitExpiryDate}
                onChange={(e) =>
                  setForm({ ...form, permitExpiryDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Debit (m³/hari) *
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={form.permitDebitM3PerDay}
                onChange={(e) =>
                  setForm({ ...form, permitDebitM3PerDay: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kedalaman (m)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={form.wellDepthM}
                onChange={(e) =>
                  setForm({ ...form, wellDepthM: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Diameter (inchi)
              </label>
              <input
                type="number"
                step="0.01"
                value={form.wellDiameterInch}
                onChange={(e) =>
                  setForm({ ...form, wellDiameterInch: e.target.value })
                }
                placeholder="1.5"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis/Daya Pompa
              </label>
              <input
                type="text"
                value={form.pumpType}
                onChange={(e) => setForm({ ...form, pumpType: e.target.value })}
                placeholder="Submersible 1 HP"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Akuifer Disadap
              </label>
              <input
                type="text"
                value={form.aquiferDepth}
                onChange={(e) =>
                  setForm({ ...form, aquiferDepth: e.target.value })
                }
                placeholder="15 - 45 m"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Saringan (mbmt)
              </label>
              <input
                type="text"
                value={form.screenDepth}
                onChange={(e) =>
                  setForm({ ...form, screenDepth: e.target.value })
                }
                placeholder="29 - 43 mbmt"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Latitude Sumur (Y)
              </label>
              <input
                type="number"
                step="0.00000001"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Longitude Sumur (X)
              </label>
              <input
                type="number"
                step="0.00000001"
                value={form.longitude}
                onChange={(e) =>
                  setForm({ ...form, longitude: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Zona CAT
              </label>
              <select
                value={form.catZone}
                onChange={(e) => setForm({ ...form, catZone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                {CAT_ZONE_OPTIONS.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                No. HP / WhatsApp Perusahaan (Opsional)
              </label>
              <input
                type="tel"
                value={form.contactPhone}
                onChange={(e) =>
                  setForm({ ...form, contactPhone: e.target.value })
                }
                placeholder="0812xxxxxxxx (untuk WA & Berita Acara)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Perusahaan (Opsional)
              </label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) =>
                  setForm({ ...form, contactEmail: e.target.value })
                }
                placeholder="usaha@email.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {saving
                ? "Menyimpan..."
                : isEdit
                ? "Simpan Perubahan"
                : "Tambah WP"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
