"use client";

import React, { useEffect, useRef, useState } from "react";
import { Layers, MapPin } from "lucide-react";
import {
  getDefaultCoordsForRegency,
  SULBAR_CAT_ZONES,
} from "@/lib/cat-zones";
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

interface AkuiferMapProps {
  wells: WellMapPoint[];
  height?: string;
  onSelectWell?: (businessId: string) => void;
}

export function AkuiferMap({
  wells,
  height = "460px",
  onSelectWell,
}: AkuiferMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const catLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const wellLayerRef = useRef<import("leaflet").LayerGroup | null>(null);

  const [showCatZones, setShowCatZones] = useState(true);
  const [showWells, setShowWells] = useState(true);
  const [ready, setReady] = useState(false);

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

  // Render CAT polygons & well markers whenever data/toggles change
  useEffect(() => {
    if (!ready || !mapRef.current) return;

    let active = true;
    import("leaflet").then(({ default: L }) => {
      if (!active || !catLayerRef.current || !wellLayerRef.current) return;

      catLayerRef.current.clearLayers();
      wellLayerRef.current.clearLayers();

      if (showCatZones) {
        for (const zone of SULBAR_CAT_ZONES) {
          const poly = L.polygon(zone.polygon, {
            color: zone.color,
            weight: 2,
            fillColor: zone.color,
            fillOpacity: 0.16,
          });
          poly.bindPopup(`
            <div style="font-family:Inter,sans-serif;min-width:210px">
              <div style="font-size:13px;font-weight:700;color:#0f172a">${zone.name}</div>
              <div style="font-size:11px;margin-top:3px;color:#475569">
                Status Zona: <strong>${zone.status}</strong> • Potensi: <strong>${zone.potentialMillionM3PerYear} jt m³/thn</strong>
              </div>
              <p style="font-size:11px;margin-top:6px;color:#334155;line-height:1.4">${zone.description}</p>
            </div>
          `);
          poly.addTo(catLayerRef.current);
        }
      }

      if (showWells) {
        wells.forEach((w, idx) => {
          const fallback = getDefaultCoordsForRegency(w.regency);
          const jitter = ((idx % 5) - 2) * 0.012;
          const lat = typeof w.latitude === "number" ? w.latitude : fallback.lat + jitter;
          const lng = typeof w.longitude === "number" ? w.longitude : fallback.lng + jitter;

          const fillColor =
            w.statusColor === "green"
              ? "#10b981"
              : w.statusColor === "yellow"
              ? "#f59e0b"
              : "#f43f5e";

          const marker = L.circleMarker([lat, lng], {
            radius: 10,
            color: "#ffffff",
            weight: 2.5,
            fillColor,
            fillOpacity: 0.95,
          });

          const reasonHtml = w.reasons
            .slice(0, 3)
            .map((r) => `<li style="margin-bottom:2px">• ${r}</li>`)
            .join("");

          const popupEl = document.createElement("div");
          popupEl.style.fontFamily = "Inter, sans-serif";
          popupEl.style.minWidth = "230px";
          popupEl.innerHTML = `
            <div style="font-size:13px;font-weight:700;color:#0f172a">${w.businessName}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px">${w.ownerName} • ${w.regency}</div>
            <div style="font-size:11px;color:#0369a1;margin-top:3px;font-weight:600">
              ${w.catZone || fallback.defaultCat} • Skor: ${w.totalScore}/100 (${w.complianceLevel})
            </div>
            ${
              w.debitLabel
                ? `<div style="font-size:11px;color:#334155;margin-top:3px">Debit vs Izin: <strong>${w.debitLabel}</strong></div>`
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
  }, [ready, wells, showCatZones, showWells, onSelectWell]);

  return (
    <div className="space-y-3">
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
            Peta Cekungan Air Tanah (CAT)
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
        </div>

        <div className="flex flex-wrap items-center gap-3 font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-emerald-500 border border-white shadow-xs" />
            Hijau: Patuh
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-amber-500 border border-white shadow-xs" />
            Kuning: Peringatan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-rose-500 border border-white shadow-xs" />
            Merah: Tidak Patuh
          </span>
        </div>
      </div>

      {/* Map Canvas */}
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full rounded-2xl border border-slate-200 overflow-hidden z-10 relative"
      />
    </div>
  );
}
