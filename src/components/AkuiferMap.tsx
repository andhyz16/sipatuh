"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Layers,
  MapPin,
  Upload,
  Trash2,
  Focus,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";
import { getDefaultCoordsForRegency } from "@/lib/cat-zones";
import {
  parseGisFileToGeoJson,
  type ParsedGeoJsonCollection,
} from "@/lib/gis-parser";
import type { ComplianceColor, ComplianceLevel } from "@/lib/scoring";

export interface WellMapPoint {
  id: string;
  businessName: string;
  ownerName: string;
  regency: string;
  district: string;
  category: string;
  catZone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  totalScore: number;
  complianceLevel: ComplianceLevel;
  statusColor: ComplianceColor;
  reasons: string[];
  debitLabel?: string;
}

interface CatLayerMeta {
  name: string;
  fileName: string;
  sourceFormat: string;
  featureCount: number;
  updatedAt: string | null;
  source: "database" | "bundled";
  geojson: ParsedGeoJsonCollection;
}

interface AkuiferMapProps {
  wells: WellMapPoint[];
  height?: string;
  allowCatUpload?: boolean;
  onSelectWell?: (businessId: string) => void;
}

const CAT_COLORS = [
  "#0284c7",
  "#0d9488",
  "#2563eb",
  "#7c3aed",
  "#ea580c",
  "#0891b2",
  "#059669",
  "#4f46e5",
  "#d97706",
];

function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getFeatureTitle(props: Record<string, unknown>, idx: number): string {
  const candidates = [
    "NAMA_CAT",
    "Nama_CAT",
    "nama_cat",
    "NAMOBJ",
    "CAT",
    "NAMA",
    "Nama",
    "Name",
    "name",
    "TITLE",
    "title",
    "WILAYAH",
  ];
  for (const key of candidates) {
    if (props[key] && String(props[key]).trim()) {
      return String(props[key]).trim();
    }
  }
  return `Zona CAT #${idx + 1}`;
}

export function AkuiferMap({
  wells,
  height = "460px",
  allowCatUpload = false,
  onSelectWell,
}: AkuiferMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const catLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const wellLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const geoJsonBoundsRef = useRef<import("leaflet").LatLngBounds | null>(null);

  const [showCatZones, setShowCatZones] = useState(true);
  const [showWells, setShowWells] = useState(true);
  const [ready, setReady] = useState(false);

  const [catLayer, setCatLayer] = useState<CatLayerMeta | null>(null);
  const [loadingCat, setLoadingCat] = useState(true);
  const [uploadingCat, setUploadingCat] = useState(false);
  const [catNotice, setCatNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchCatLayer = useCallback(async () => {
    setLoadingCat(true);
    try {
      const res = await fetch("/api/maps/cat", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCatLayer(data.layer || null);
      }
    } finally {
      setLoadingCat(false);
    }
  }, []);

  useEffect(() => {
    fetchCatLayer();
  }, [fetchCatLayer]);

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: [-2.55, 119.12],
        zoom: 8,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors | AKUIFER Sulbar",
        maxZoom: 18,
      }).addTo(map);

      catLayerRef.current = L.layerGroup().addTo(map);
      wellLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setReady(true);
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Render official CAT GeoJSON & well markers
  useEffect(() => {
    if (!ready || !mapRef.current) return;

    let active = true;
    import("leaflet").then(({ default: L }) => {
      if (!active || !catLayerRef.current || !wellLayerRef.current) return;

      catLayerRef.current.clearLayers();
      wellLayerRef.current.clearLayers();
      geoJsonBoundsRef.current = null;

      if (showCatZones && catLayer?.geojson) {
        let featureIdx = 0;
        const geoLayer = L.geoJSON(
          catLayer.geojson as unknown as GeoJSON.GeoJsonObject,
          {
            style: () => {
              const color = CAT_COLORS[featureIdx % CAT_COLORS.length];
              featureIdx += 1;
              return {
                color,
                weight: 2,
                fillColor: color,
                fillOpacity: 0.22,
              };
            },
            onEachFeature: (feature, layer) => {
              const props = (feature.properties || {}) as Record<
                string,
                unknown
              >;
              const title = getFeatureTitle(props, featureIdx);
              const detailRows = Object.entries(props)
                .filter(
                  ([k, v]) =>
                    v !== null &&
                    v !== undefined &&
                    String(v).trim() !== "" &&
                    !["OBJECTID", "FID", "Shape_Leng", "Shape_Area"].includes(k)
                )
                .slice(0, 8)
                .map(
                  ([k, v]) =>
                    `<tr><td style="padding:2px 8px 2px 0;color:#64748b;font-weight:600">${escapeHtml(
                      k
                    )}</td><td style="padding:2px 0;color:#0f172a">${escapeHtml(
                      v
                    )}</td></tr>`
                )
                .join("");

              layer.bindTooltip(title, { sticky: true });
              layer.bindPopup(`
                <div style="font-family:Inter,sans-serif;min-width:210px;max-width:290px">
                  <div style="font-size:13px;font-weight:700;color:#0369a1;margin-bottom:4px">${escapeHtml(
                    title
                  )}</div>
                  ${
                    detailRows
                      ? `<table style="font-size:11px;border-collapse:collapse;width:100%">${detailRows}</table>`
                      : `<div style="font-size:11px;color:#475569">Zona Cekungan Air Tanah (CAT)</div>`
                  }
                </div>
              `);
            },
          }
        );

        geoLayer.addTo(catLayerRef.current);
        const bounds = geoLayer.getBounds();
        if (bounds.isValid()) {
          geoJsonBoundsRef.current = bounds;
        }
      }

      if (showWells) {
        wells.forEach((w, idx) => {
          const fallback = getDefaultCoordsForRegency(w.regency);
          const jitter = ((idx % 5) - 2) * 0.012;
          const lat =
            typeof w.latitude === "number" ? w.latitude : fallback.lat + jitter;
          const lng =
            typeof w.longitude === "number"
              ? w.longitude
              : fallback.lng + jitter;

          const fillColor =
            w.statusColor === "green"
              ? "#10b981"
              : w.statusColor === "yellow"
              ? "#f59e0b"
              : "#f43f5e";

          const marker = L.circleMarker([lat, lng], {
            radius: 9,
            color: "#ffffff",
            weight: 2.5,
            fillColor,
            fillOpacity: 0.96,
          });

          const reasonHtml = w.reasons
            .slice(0, 3)
            .map((r) => `<li style="margin-bottom:2px">• ${escapeHtml(r)}</li>`)
            .join("");

          const popupEl = document.createElement("div");
          popupEl.style.fontFamily = "Inter, sans-serif";
          popupEl.style.minWidth = "230px";
          popupEl.innerHTML = `
            <div style="font-size:13px;font-weight:700;color:#0f172a">${escapeHtml(
              w.businessName
            )}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px">${escapeHtml(
              w.ownerName
            )} • ${escapeHtml(w.regency)}</div>
            <div style="font-size:11px;color:#0369a1;margin-top:3px;font-weight:600">
              ${escapeHtml(w.catZone || fallback.defaultCat)} • Skor: ${
            w.totalScore
          }/100 (${escapeHtml(w.complianceLevel)})
            </div>
            ${
              w.debitLabel
                ? `<div style="font-size:11px;color:#334155;margin-top:3px">Debit vs Izin: <strong>${escapeHtml(
                    w.debitLabel
                  )}</strong></div>`
                : ""
            }
            <ul style="font-size:11px;color:#334155;margin:6px 0 0;padding:0;list-style:none">${reasonHtml}</ul>
          `;

          if (onSelectWell) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = "Buka Detail Pelaku Usaha";
            btn.style.cssText =
              "margin-top:8px;width:100%;padding:6px 10px;border-radius:8px;border:none;background:#0369a1;color:white;font-size:11px;font-weight:600;cursor:pointer;";
            btn.onclick = () => onSelectWell(w.id);
            popupEl.appendChild(btn);
          }

          marker.bindPopup(popupEl);
          marker.addTo(wellLayerRef.current!);
        });
      }
    });

    return () => {
      active = false;
    };
  }, [ready, wells, catLayer, showCatZones, showWells, onSelectWell]);

  function handleFitToCat() {
    if (mapRef.current && geoJsonBoundsRef.current?.isValid()) {
      mapRef.current.fitBounds(geoJsonBoundsRef.current, { padding: [24, 24] });
    }
  }

  async function handleCatFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCatNotice(null);
    setUploadingCat(true);
    try {
      const parsed = await parseGisFileToGeoJson(file);
      const res = await fetch("/api/maps/cat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `Peta CAT Sulawesi Barat (${file.name})`,
          fileName: file.name,
          sourceFormat: parsed.sourceFormat,
          geojson: parsed.geojson,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCatNotice({
          type: "error",
          text: json.error || "Gagal menyimpan peta CAT.",
        });
      } else {
        setCatNotice({
          type: "success",
          text: json.message,
        });
        setShowCatZones(true);
        await fetchCatLayer();
        setTimeout(() => handleFitToCat(), 350);
      }
    } catch (err) {
      setCatNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Gagal membaca file peta. Pastikan format GeoJSON/KML/KMZ/Shapefile .zip valid.",
      });
    } finally {
      setUploadingCat(false);
    }
  }

  async function handleDeleteCatLayer() {
    setCatNotice(null);
    const res = await fetch("/api/maps/cat", { method: "DELETE" });
    if (res.ok) {
      setCatNotice({
        type: "success",
        text: "Layer peta CAT kustom dihapus.",
      });
      await fetchCatLayer();
    }
  }

  return (
    <div className="space-y-3">
      {/* Status / Upload Feedback */}
      {catNotice && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            catNotice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {catNotice.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{catNotice.text}</span>
        </div>
      )}

      {/* Missing official CAT notice */}
      {!loadingCat && !catLayer && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-900">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
            <span>
              <strong>Batas Peta CAT Resmi belum diunggah.</strong>{" "}
              {allowCatUpload
                ? "Klik tombol Upload Peta CAT di bawah untuk mengunggah file batas CAT resmi (.geojson, .kml, .kmz, atau Shapefile .zip dari QGIS/ArcGIS/Badan Geologi)."
                : "Saat ini peta menampilkan titik sebaran sumur. Batas poligon CAT resmi akan tampil otomatis setelah diunggah oleh Admin."}
            </span>
          </div>
        </div>
      )}

      {/* Controls & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showCatZones}
              onChange={(e) => setShowCatZones(e.target.checked)}
              className="rounded border-slate-300 text-sky-600"
            />
            <Layers className="h-3.5 w-3.5 text-sky-600" />
            Peta CAT{" "}
            {catLayer
              ? `(${catLayer.featureCount} poligon)`
              : "(belum diunggah)"}
          </label>
          <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showWells}
              onChange={(e) => setShowWells(e.target.checked)}
              className="rounded border-slate-300 text-sky-600"
            />
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            Sebaran Sumur ({wells.length} titik)
          </label>

          {catLayer && (
            <button
              type="button"
              onClick={handleFitToCat}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Focus className="h-3 w-3" />
              Zoom ke CAT
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-3 font-medium text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Patuh
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Peringatan
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              Tidak Patuh
            </span>
          </div>

          {allowCatUpload && (
            <div className="flex items-center gap-1.5">
              <label className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-800 transition cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                {uploadingCat
                  ? "Memproses Peta..."
                  : catLayer
                  ? "Ganti Peta CAT"
                  : "Upload Peta CAT"}
                <input
                  type="file"
                  accept=".geojson,.json,.kml,.kmz,.zip"
                  disabled={uploadingCat}
                  onChange={handleCatFileUpload}
                  className="hidden"
                />
              </label>

              {catLayer?.source === "database" && (
                <button
                  type="button"
                  onClick={handleDeleteCatLayer}
                  title="Hapus Layer CAT"
                  className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Active CAT metadata bar */}
      {catLayer && (
        <div className="text-[11px] text-slate-500 px-1">
          Layer CAT aktif: <strong>{catLayer.fileName}</strong> (
          {catLayer.sourceFormat.toUpperCase()} • {catLayer.featureCount} fitur
          poligon)
        </div>
      )}

      {/* Map Canvas */}
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full rounded-2xl border border-slate-200 overflow-hidden z-10 relative"
      />
    </div>
  );
}
