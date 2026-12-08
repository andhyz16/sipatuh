"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Layers,
  MapPin,
  Upload,
  Focus,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Download,
  Globe,
  RotateCcw,
  X,
  Activity,
  SlidersHorizontal,
} from "lucide-react";
import { getDefaultCoordsForRegency } from "@/lib/cat-zones";
import {
  parseGisFileToGeoJson,
  type ParsedGeoJsonCollection,
  type ParsedGeoJsonFeature,
} from "@/lib/gis-parser";
import {
  downloadTitikExcelTemplate,
  parseTitikSpreadsheet,
} from "@/lib/excel-template";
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

interface LayerPayload {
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

const CAT_COLORS = ["#0284c7", "#0d9488", "#ea580c", "#7c3aed", "#2563eb", "#059669"];

function escapeHtml(raw: unknown): string {
  return String(raw ?? "-")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getCatFeatureTitle(props: Record<string, unknown>, idx: number): string {
  const candidates = ["Nama", "NAMA_CAT", "Nama_CAT", "NAMOBJ", "CAT", "NAMA", "Name", "name"];
  for (const key of candidates) {
    if (props[key] && String(props[key]).trim()) {
      return String(props[key]).trim();
    }
  }
  return `Zona CAT #${idx + 1}`;
}

function getTitikColor(kategori: unknown): string {
  const k = String(kategori || "").toLowerCase();
  if (k.includes("bor")) return "#2563eb"; // Biru — Sumur Bor
  if (k.includes("gali")) return "#06b6d4"; // Cyan — Sumur Gali
  if (k.includes("mata air")) return "#9333ea"; // Ungu — Mata Air
  if (k.includes("permukaan")) return "#0d9488"; // Teal — Air Permukaan
  return "#d97706"; // Oranye — Lainnya
}

export function AkuiferMap({
  wells,
  height = "500px",
  allowCatUpload = false,
  onSelectWell,
}: AkuiferMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const osmTileRef = useRef<import("leaflet").TileLayer | null>(null);
  const satTileRef = useRef<import("leaflet").TileLayer | null>(null);

  const kabLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const catLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const geoListrikLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const titikLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const wpLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const geoJsonBoundsRef = useRef<import("leaflet").LatLngBounds | null>(null);

  // Basemap & layer toggles
  const [basemap, setBasemap] = useState<"osm" | "satellite">("satellite");
  const [showMobileControls, setShowMobileControls] = useState(false);
  const [showCatZones, setShowCatZones] = useState(true);
  const [showKabupaten, setShowKabupaten] = useState(true);
  const [showWpWells, setShowWpWells] = useState(true);
  const [showTitikEsdm, setShowTitikEsdm] = useState(true);
  const [showGeolistrik, setShowGeolistrik] = useState(false);

  // Filter for 666+ ESDM groundwater points
  const [filterKab, setFilterKab] = useState("ALL");
  const [filterKategori, setFilterKategori] = useState("ALL");

  const [ready, setReady] = useState(false);

  // Loaded layers
  const [catLayer, setCatLayer] = useState<LayerPayload | null>(null);
  const [titikLayer, setTitikLayer] = useState<LayerPayload | null>(null);
  const [kabGeoJson, setKabGeoJson] = useState<ParsedGeoJsonCollection | null>(null);
  const [geolistrikGeoJson, setGeolistrikGeoJson] =
    useState<ParsedGeoJsonCollection | null>(null);

  // Upload & Import states
  const [uploadingCat, setUploadingCat] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Excel/CSV import modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importMode, setImportMode] = useState<"append" | "replace">("append");
  const [importFileName, setImportFileName] = useState("");
  const [parsedImport, setParsedImport] = useState<{
    features: ParsedGeoJsonFeature[];
    skippedRows: number;
    totalRows: number;
  } | null>(null);
  const [importing, setImporting] = useState(false);

  const loadAllLayers = useCallback(async () => {
    const [catRes, titikRes, kabRes, geoRes] = await Promise.all([
      fetch("/api/maps/cat", { cache: "no-store" }),
      fetch("/api/maps/titik", { cache: "no-store" }),
      fetch("/maps/kabupaten-sulbar.geojson"),
      fetch("/maps/geolistrik-sulbar.geojson"),
    ]);

    if (catRes.ok) {
      const d = await catRes.json();
      setCatLayer(d.layer || null);
    }
    if (titikRes.ok) {
      const d = await titikRes.json();
      setTitikLayer(d.layer || null);
    }
    if (kabRes.ok) {
      setKabGeoJson(await kabRes.json());
    }
    if (geoRes.ok) {
      setGeolistrikGeoJson(await geoRes.json());
    }
  }, []);

  useEffect(() => {
    loadAllLayers();
  }, [loadAllLayers]);

  // Initialize Leaflet map once
  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: [-2.45, 119.15],
        zoom: 8,
        scrollWheelZoom: true,
        preferCanvas: true,
      });

      const osm = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution: "&copy; OpenStreetMap | AKUIFER Sulbar",
          maxZoom: 18,
        }
      );

      const sat = L.tileLayer(
        "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
        {
          attribution: "&copy; Google Satellite | Dinas ESDM Sulbar & AKUIFER",
          maxZoom: 19,
        }
      );

      sat.addTo(map);
      osmTileRef.current = osm;
      satTileRef.current = sat;

      kabLayerRef.current = L.layerGroup().addTo(map);
      catLayerRef.current = L.layerGroup().addTo(map);
      geoListrikLayerRef.current = L.layerGroup().addTo(map);
      titikLayerRef.current = L.layerGroup().addTo(map);
      wpLayerRef.current = L.layerGroup().addTo(map);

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

  // Switch basemap dynamically
  useEffect(() => {
    if (!ready || !mapRef.current || !osmTileRef.current || !satTileRef.current)
      return;
    const map = mapRef.current;
    if (basemap === "satellite") {
      if (map.hasLayer(osmTileRef.current)) map.removeLayer(osmTileRef.current);
      if (!map.hasLayer(satTileRef.current)) satTileRef.current.addTo(map);
    } else {
      if (map.hasLayer(satTileRef.current)) map.removeLayer(satTileRef.current);
      if (!map.hasLayer(osmTileRef.current)) osmTileRef.current.addTo(map);
    }
  }, [ready, basemap]);

  // Filtered ESDM points
  const filteredTitikFeatures = useMemo(() => {
    const all = titikLayer?.geojson?.features || [];
    return all.filter((f) => {
      const p = f.properties || {};
      if (filterKab !== "ALL") {
        const kab = String(p["Kabupaten"] || "").toLowerCase();
        if (!kab.includes(filterKab.toLowerCase())) return false;
      }
      if (filterKategori !== "ALL") {
        const kat = String(p["Kategori Sumur"] || "Lainnya").toLowerCase();
        if (filterKategori === "Lainnya") {
          if (
            kat.includes("bor") ||
            kat.includes("gali") ||
            kat.includes("mata air") ||
            kat.includes("permukaan")
          ) {
            return false;
          }
        } else if (!kat.includes(filterKategori.toLowerCase())) {
          return false;
        }
      }
      return true;
    });
  }, [titikLayer, filterKab, filterKategori]);

  // Render all vector layers
  useEffect(() => {
    if (!ready || !mapRef.current) return;

    let active = true;
    import("leaflet").then(({ default: L }) => {
      if (
        !active ||
        !kabLayerRef.current ||
        !catLayerRef.current ||
        !geoListrikLayerRef.current ||
        !titikLayerRef.current ||
        !wpLayerRef.current
      )
        return;

      kabLayerRef.current.clearLayers();
      catLayerRef.current.clearLayers();
      geoListrikLayerRef.current.clearLayers();
      titikLayerRef.current.clearLayers();
      wpLayerRef.current.clearLayers();
      geoJsonBoundsRef.current = null;

      // 1. Batas Kabupaten Sulawesi Barat
      if (showKabupaten && kabGeoJson) {
        L.geoJSON(kabGeoJson as unknown as GeoJSON.GeoJsonObject, {
          style: {
            color: basemap === "satellite" ? "#fde047" : "#334155",
            weight: 1.5,
            dashArray: "5 4",
            fillOpacity: 0.03,
          },
          onEachFeature: (feature, layer) => {
            const p = (feature.properties || {}) as Record<string, unknown>;
            if (p.NAMA) {
              layer.bindTooltip(String(p.NAMA), { sticky: true });
            }
          },
        }).addTo(kabLayerRef.current);
      }

      // 2. Cekungan Air Tanah (CAT) Resmi
      if (showCatZones && catLayer?.geojson) {
        let idx = 0;
        const geoLayer = L.geoJSON(
          catLayer.geojson as unknown as GeoJSON.GeoJsonObject,
          {
            style: () => {
              const color = CAT_COLORS[idx % CAT_COLORS.length];
              idx += 1;
              return {
                color,
                weight: 2.5,
                fillColor: color,
                fillOpacity: 0.28,
              };
            },
            onEachFeature: (feature, layer) => {
              const props = (feature.properties || {}) as Record<
                string,
                unknown
              >;
              const title = getCatFeatureTitle(props, idx);
              const luasVal = props.Luas ?? props.LUAS;
              const luasText =
                typeof luasVal === "number"
                  ? `${new Intl.NumberFormat("id-ID").format(luasVal)} Ha`
                  : luasVal
                  ? `${escapeHtml(luasVal)} Ha`
                  : null;

              const detailRows = Object.entries(props)
                .filter(
                  ([k, v]) =>
                    v !== null &&
                    v !== undefined &&
                    String(v).trim() !== "" &&
                    !["OBJECTID", "FID", "Shape_Leng", "Shape_Area"].includes(k)
                )
                .slice(0, 8)
                .map(([k, v]) => {
                  const label = k === "Luas" ? "Luas (Ha)" : k;
                  const val =
                    k === "Luas" && typeof v === "number"
                      ? new Intl.NumberFormat("id-ID").format(v)
                      : v;
                  return `<tr><td style="padding:2px 8px 2px 0;color:#64748b;font-weight:600">${escapeHtml(
                    label
                  )}</td><td style="padding:2px 0;color:#0f172a;font-weight:600">${escapeHtml(
                    val
                  )}</td></tr>`;
                })
                .join("");

              layer.bindTooltip(
                luasText ? `${title} (${luasText})` : title,
                { sticky: true }
              );
              layer.bindPopup(`
                <div style="font-family:Inter,sans-serif;min-width:210px">
                  <div style="font-size:13px;font-weight:700;color:#0369a1;margin-bottom:4px">${escapeHtml(
                    title
                  )}</div>
                  <table style="font-size:11px;border-collapse:collapse;width:100%">${detailRows}</table>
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

      // 3. Data Geolistrik (117 titik berkoordinat valid)
      if (showGeolistrik && geolistrikGeoJson) {
        for (const f of geolistrikGeoJson.features) {
          const coords = f.geometry?.coordinates as unknown[] | undefined;
          if (
            !coords ||
            coords.length < 2 ||
            typeof coords[0] !== "number" ||
            typeof coords[1] !== "number" ||
            !Number.isFinite(coords[0]) ||
            !Number.isFinite(coords[1]) ||
            coords[0] === 0 ||
            coords[1] === 0
          ) {
            continue;
          }
          const p = f.properties || {};
          const marker = L.circleMarker([coords[1], coords[0]], {
            radius: 5.5,
            color: "#ffffff",
            weight: 1.5,
            fillColor: "#f97316",
            fillOpacity: 0.92,
          });
          marker.bindPopup(`
            <div style="font-family:Inter,sans-serif;min-width:200px;font-size:11px">
              <div style="font-size:12px;font-weight:700;color:#c2410c;margin-bottom:4px">Titik Geolistrik — ${escapeHtml(
                p["Kode Linta"] || p["Lokasi"] || "-"
              )}</div>
              <div><strong>Lokasi:</strong> ${escapeHtml(p["Lokasi"])}</div>
              <div><strong>Wilayah:</strong> Kec. ${escapeHtml(
                p["Kecamatan"]
              )}, ${escapeHtml(p["Kabupaten"])}</div>
              <div><strong>Tahun:</strong> ${escapeHtml(p["Tahun"])} • <strong>Jenis:</strong> ${escapeHtml(
                p["Jenis Data"]
              )}</div>
              <div><strong>Panjang Lintasan:</strong> ${escapeHtml(
                p["Panjang Li"]
              )} • <strong>Arah:</strong> ${escapeHtml(p["Arah Benta"])}</div>
            </div>
          `);
          marker.addTo(geoListrikLayerRef.current);
        }
      }

      // 4. Titik Database Air Tanah ESDM (666+ titik)
      if (showTitikEsdm && filteredTitikFeatures.length > 0) {
        for (const f of filteredTitikFeatures) {
          const coords = f.geometry?.coordinates as unknown[] | undefined;
          if (
            !coords ||
            coords.length < 2 ||
            typeof coords[0] !== "number" ||
            typeof coords[1] !== "number" ||
            !Number.isFinite(coords[0]) ||
            !Number.isFinite(coords[1]) ||
            coords[0] === 0 ||
            coords[1] === 0
          ) {
            continue;
          }
          const p = f.properties || {};
          const kat = p["Kategori Sumur"] || "Lainnya";
          const fillColor = getTitikColor(kat);

          const marker = L.circleMarker([coords[1], coords[0]], {
            radius: 5.5,
            color: "#ffffff",
            weight: 1.2,
            fillColor,
            fillOpacity: 0.9,
          });

          marker.bindPopup(`
            <div style="font-family:Inter,sans-serif;min-width:230px;font-size:11px">
              <div style="font-size:12px;font-weight:700;color:#0f172a">${escapeHtml(
                p["Nama Lokasi"] || "Titik Air Tanah"
              )}</div>
              <div style="color:#0369a1;font-weight:600;margin-top:2px">${escapeHtml(
                kat
              )} • ${escapeHtml(p["Kabupaten"])} (${escapeHtml(
            p["Tahun Pengambilan Data"]
          )})</div>
              <table style="margin-top:6px;width:100%;border-collapse:collapse">
                <tr><td style="color:#64748b;padding:1px 6px 1px 0">Kecamatan</td><td>${escapeHtml(p["Kecamatan"])}</td></tr>
                <tr><td style="color:#64748b;padding:1px 6px 1px 0">Fisik</td><td>Warna: ${escapeHtml(p["Warna"])}, Bau: ${escapeHtml(p["Bau"])}, Rasa: ${escapeHtml(p["Rasa"])}</td></tr>
                <tr><td style="color:#64748b;padding:1px 6px 1px 0">pH / TDS / DHL</td><td>pH ${escapeHtml(p["pH"])} • TDS ${escapeHtml(p["TDS"])} • DHL ${escapeHtml(p["DHL"])}</td></tr>
                <tr><td style="color:#64748b;padding:1px 6px 1px 0">DO / Kedalaman</td><td>DO ${escapeHtml(p["DO"])} • Kedalaman ${escapeHtml(p["Kedalaman Sumur"])} m</td></tr>
                <tr><td style="color:#64748b;padding:1px 6px 1px 0">Tinggi MAT / Elev</td><td>MAT ${escapeHtml(p["Tinggi Muka Air Tanah"])} • Elev ${escapeHtml(p["Elevasi (m)"])} m</td></tr>
              </table>
            </div>
          `);
          marker.addTo(titikLayerRef.current);
        }
      }

      // 5. Sumur Pelaku Usaha / WP AKUIFER (Hijau / Kuning / Merah)
      if (showWpWells) {
        wells.forEach((w, idx) => {
          const fallback = getDefaultCoordsForRegency(w.regency);
          const jitter = ((idx % 5) - 2) * 0.01;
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
            radius: 10,
            color: "#ffffff",
            weight: 3,
            fillColor,
            fillOpacity: 1,
          });

          const reasonHtml = w.reasons
            .slice(0, 3)
            .map((r) => `<li style="margin-bottom:2px">• ${escapeHtml(r)}</li>`)
            .join("");

          const popupEl = document.createElement("div");
          popupEl.style.fontFamily = "Inter, sans-serif";
          popupEl.style.minWidth = "235px";
          popupEl.innerHTML = `
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#0369a1">Pelaku Usaha (WP AKUIFER)</div>
            <div style="font-size:13px;font-weight:700;color:#0f172a;margin-top:1px">${escapeHtml(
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
          marker.addTo(wpLayerRef.current!);
        });
      }
    });

    return () => {
      active = false;
    };
  }, [
    ready,
    basemap,
    kabGeoJson,
    geolistrikGeoJson,
    catLayer,
    filteredTitikFeatures,
    wells,
    showKabupaten,
    showCatZones,
    showGeolistrik,
    showTitikEsdm,
    showWpWells,
    onSelectWell,
  ]);

  function handleFitToCat() {
    if (mapRef.current && geoJsonBoundsRef.current?.isValid()) {
      mapRef.current.fitBounds(geoJsonBoundsRef.current, { padding: [24, 24] });
    }
  }

  async function handleCatFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setNotice(null);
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
        setNotice({ type: "error", text: json.error || "Gagal menyimpan peta CAT." });
      } else {
        setNotice({ type: "success", text: json.message });
        setShowCatZones(true);
        await loadAllLayers();
        setTimeout(() => handleFitToCat(), 350);
      }
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal membaca file peta CAT.",
      });
    } finally {
      setUploadingCat(false);
    }
  }

  async function handleSelectSpreadsheet(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setNotice(null);
    setParsedImport(null);
    setImportFileName(file.name);
    try {
      const result = await parseTitikSpreadsheet(file);
      setParsedImport(result);
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Gagal membaca file Excel / CSV.",
      });
    }
  }

  async function handleConfirmImport() {
    if (!parsedImport || parsedImport.features.length === 0) return;
    setImporting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/maps/titik", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: importMode,
          fileName: importFileName,
          features: parsedImport.features,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: json.error || "Gagal mengimpor titik." });
      } else {
        setNotice({ type: "success", text: json.message });
        setShowImportModal(false);
        setParsedImport(null);
        setShowTitikEsdm(true);
        await loadAllLayers();
      }
    } finally {
      setImporting(false);
    }
  }

  async function handleResetTitik() {
    const res = await fetch("/api/maps/titik", { method: "DELETE" });
    const json = await res.json();
    if (res.ok) {
      setNotice({ type: "success", text: json.message });
      await loadAllLayers();
    }
  }

  return (
    <div className="space-y-3">
      {notice && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Admin Template & Import Bar */}
      {allowCatUpload && (
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 sm:px-3.5 sm:py-2.5 text-xs space-y-2 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:justify-between gap-2">
          <div className="font-semibold text-sky-950">
            Kelola Data Peta (ESDM Sulbar):
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => downloadTitikExcelTemplate()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-white px-2.5 py-2 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-sky-800 hover:bg-sky-100 transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Template Excel</span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadTitikExcelTemplate(titikLayer?.geojson?.features)
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-300 bg-white px-2.5 py-2 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-teal-800 hover:bg-teal-50 transition cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Ekspor ({titikLayer?.featureCount || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setParsedImport(null);
                setImportFileName("");
                setShowImportModal(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-2 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-white hover:bg-emerald-700 transition cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Import Excel/CSV</span>
            </button>

            <label className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-700 px-2.5 py-2 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-white hover:bg-sky-800 transition cursor-pointer">
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {uploadingCat ? "Memproses..." : "Ganti CAT"}
              </span>
              <input
                type="file"
                accept=".geojson,.json,.kml,.kmz,.zip"
                disabled={uploadingCat}
                onChange={handleCatFileUpload}
                className="hidden"
              />
            </label>

            {titikLayer?.source === "database" && (
              <button
                type="button"
                onClick={handleResetTitik}
                title="Kembalikan ke 666 titik bawaan ESDM"
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Bawaan
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Compact Map Bar */}
      <div className="sm:hidden flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <button
          type="button"
          onClick={() => setShowMobileControls((v) => !v)}
          className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-sky-600" />
          {showMobileControls ? "Sembunyikan Layer" : "Layer & Filter Peta"}
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setBasemap((b) => (b === "satellite" ? "osm" : "satellite"))
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
          >
            <Globe className="h-3 w-3 text-sky-600" />
            {basemap === "satellite" ? "Peta Jalan" : "Satelit"}
          </button>
          {catLayer && (
            <button
              type="button"
              onClick={handleFitToCat}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
            >
              <Focus className="h-3 w-3" />
              CAT
            </button>
          )}
        </div>
      </div>

      {/* Layer Toggles & Filters */}
      <div
        className={`${
          showMobileControls ? "block" : "hidden"
        } sm:block rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs space-y-2.5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showCatZones}
                onChange={(e) => setShowCatZones(e.target.checked)}
                className="rounded border-slate-300 text-sky-600"
              />
              <Layers className="h-3.5 w-3.5 text-sky-600" />
              CAT Resmi ({catLayer?.featureCount || 0})
            </label>

            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showKabupaten}
                onChange={(e) => setShowKabupaten(e.target.checked)}
                className="rounded border-slate-300 text-sky-600"
              />
              Batas Kabupaten
            </label>

            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showWpWells}
                onChange={(e) => setShowWpWells(e.target.checked)}
                className="rounded border-slate-300 text-sky-600"
              />
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              WP AKUIFER ({wells.length})
            </label>

            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showTitikEsdm}
                onChange={(e) => setShowTitikEsdm(e.target.checked)}
                className="rounded border-slate-300 text-sky-600"
              />
              Titik Air Tanah ESDM ({filteredTitikFeatures.length})
            </label>

            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showGeolistrik}
                onChange={(e) => setShowGeolistrik(e.target.checked)}
                className="rounded border-slate-300 text-sky-600"
              />
              <Activity className="h-3.5 w-3.5 text-orange-600" />
              Geolistrik ({geolistrikGeoJson?.features.length || 0})
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setBasemap((b) => (b === "satellite" ? "osm" : "satellite"))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-sky-600" />
              {basemap === "satellite" ? "Peta Jalan" : "Citra Satelit"}
            </button>
            {catLayer && (
              <button
                type="button"
                onClick={handleFitToCat}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Focus className="h-3 w-3" />
                Zoom CAT
              </button>
            )}
          </div>
        </div>

        {/* Filter & Legend Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterKab}
              onChange={(e) => setFilterKab(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium"
            >
              <option value="ALL">Filter ESDM: Semua Kabupaten</option>
              <option value="Mamuju">Mamuju</option>
              <option value="Majene">Majene</option>
              <option value="Polewali">Polewali Mandar</option>
              <option value="Mamasa">Mamasa</option>
              <option value="Mamuju Tengah">Mamuju Tengah</option>
              <option value="Pasangkayu">Pasangkayu</option>
            </select>

            <select
              value={filterKategori}
              onChange={(e) => setFilterKategori(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium"
            >
              <option value="ALL">Semua Kategori Sumur</option>
              <option value="Sumur Bor">Sumur Bor</option>
              <option value="Sumur Gali">Sumur Gali</option>
              <option value="Mata Air">Mata Air</option>
              <option value="Air Permukaan">Air Permukaan</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              WP Patuh
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              WP Peringatan
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              WP Tidak Patuh
            </span>
            <span className="text-slate-300">|</span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
              Sumur Bor
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-cyan-500" />
              Sumur Gali
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-purple-600" />
              Mata Air
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Geolistrik
            </span>
          </div>
        </div>
      </div>

      {/* Map Canvas */}
      <div
        ref={containerRef}
        style={{ ["--map-h" as string]: height }}
        className="w-full h-[350px] sm:h-[var(--map-h)] rounded-2xl border border-slate-200 overflow-hidden z-10 relative"
      />

      {/* Modal Import Excel / CSV */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Import Data Titik ke Peta AKUIFER
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  Import Excel (.xlsx) atau CSV
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-900 flex items-center justify-between gap-2">
              <span>
                Belum punya template? Unduh format resmi 22 kolom terlebih
                dahulu.
              </span>
              <button
                type="button"
                onClick={() => downloadTitikExcelTemplate()}
                className="shrink-0 rounded-lg bg-sky-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-800 cursor-pointer"
              >
                Unduh Template
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mode Import
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setImportMode("append")}
                  className={`rounded-xl border p-2.5 text-left text-xs cursor-pointer ${
                    importMode === "append"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  <div>Tambahkan ke Peta</div>
                  <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                    Gabung dengan {titikLayer?.featureCount || 0} titik yang ada
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode("replace")}
                  className={`rounded-xl border p-2.5 text-left text-xs cursor-pointer ${
                    importMode === "replace"
                      ? "border-amber-600 bg-amber-50 text-amber-950 font-semibold"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  <div>Ganti Semua Titik</div>
                  <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                    Timpa seluruh database titik ESDM
                  </div>
                </button>
              </div>
            </div>

            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center hover:border-emerald-400 hover:bg-emerald-50/30 transition cursor-pointer">
              <FileSpreadsheet className="h-7 w-7 text-emerald-600 mb-1.5" />
              <span className="text-xs font-semibold text-slate-700">
                {importFileName
                  ? `File dipilih: ${importFileName}`
                  : "Klik untuk memilih file .xlsx, .xls, atau .csv"}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                Pastikan kolom Longitude &amp; Latitude terisi koordinat desimal
              </span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleSelectSpreadsheet}
                className="hidden"
              />
            </label>

            {parsedImport && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 space-y-1">
                <div className="font-bold">
                  ✓ Siap diimpor: {parsedImport.features.length} titik koordinat
                  valid (dari {parsedImport.totalRows} baris)
                </div>
                {parsedImport.skippedRows > 0 && (
                  <div className="text-amber-800">
                    {parsedImport.skippedRows} baris dilewati karena koordinat
                    Longitude/Latitude kosong atau di luar wilayah Indonesia.
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!parsedImport || importing}
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                {importing ? "Menyimpan ke Peta..." : "Simpan ke Peta"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
