export interface ParsedGeoJsonFeature {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: {
    type: string;
    coordinates: unknown;
  };
}

export interface ParsedGeoJsonCollection {
  type: "FeatureCollection";
  features: ParsedGeoJsonFeature[];
}

export interface GisParseResult {
  geojson: ParsedGeoJsonCollection;
  sourceFormat: "geojson" | "kml" | "kmz" | "shapefile";
  featureCount: number;
}

function roundCoords(coords: unknown): unknown {
  if (typeof coords === "number") {
    return Math.round(coords * 100000) / 100000; // ~1m precision
  }
  if (Array.isArray(coords)) {
    // Strip altitude (3rd coordinate) if present in [lng, lat, alt]
    if (
      coords.length >= 2 &&
      typeof coords[0] === "number" &&
      typeof coords[1] === "number"
    ) {
      return [
        Math.round(coords[0] * 100000) / 100000,
        Math.round(coords[1] * 100000) / 100000,
      ];
    }
    return coords.map(roundCoords);
  }
  return coords;
}

function normalizeGeoJson(raw: unknown): ParsedGeoJsonCollection {
  const features: ParsedGeoJsonFeature[] = [];

  function collect(obj: unknown) {
    if (!obj || typeof obj !== "object") return;
    if (Array.isArray(obj)) {
      obj.forEach(collect);
      return;
    }
    const rec = obj as Record<string, unknown>;
    if (rec.type === "FeatureCollection" && Array.isArray(rec.features)) {
      rec.features.forEach(collect);
    } else if (rec.type === "Feature" && rec.geometry) {
      const geom = rec.geometry as Record<string, unknown>;
      if (geom.type && geom.coordinates !== undefined) {
        features.push({
          type: "Feature",
          properties:
            rec.properties && typeof rec.properties === "object"
              ? (rec.properties as Record<string, unknown>)
              : {},
          geometry: {
            type: String(geom.type),
            coordinates: roundCoords(geom.coordinates),
          },
        });
      }
    } else if (
      typeof rec.type === "string" &&
      rec.coordinates !== undefined
    ) {
      features.push({
        type: "Feature",
        properties: {},
        geometry: {
          type: rec.type,
          coordinates: roundCoords(rec.coordinates),
        },
      });
    }
  }

  collect(raw);

  if (features.length === 0) {
    throw new Error(
      "File tidak mengandung poligon/fitur peta yang valid."
    );
  }

  return {
    type: "FeatureCollection",
    features,
  };
}

function parseKmlCoordString(text: string): Array<[number, number]> {
  return text
    .trim()
    .split(/\s+/)
    .map((tuple) => {
      const parts = tuple.split(",").map(Number);
      if (parts.length >= 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
        return [
          Math.round(parts[0] * 100000) / 100000,
          Math.round(parts[1] * 100000) / 100000,
        ] as [number, number];
      }
      return null;
    })
    .filter((p): p is [number, number] => p !== null);
}

function extractKmlGeometries(
  el: Element
): Array<{ type: string; coordinates: unknown }> {
  const results: Array<{ type: string; coordinates: unknown }> = [];

  const polygons = Array.from(el.getElementsByTagName("Polygon"));
  for (const poly of polygons) {
    const rings: Array<Array<[number, number]>> = [];
    const outer = poly.getElementsByTagName("outerBoundaryIs")[0];
    if (outer) {
      const coordEl = outer.getElementsByTagName("coordinates")[0];
      if (coordEl?.textContent) {
        const ring = parseKmlCoordString(coordEl.textContent);
        if (ring.length >= 3) rings.push(ring);
      }
    }
    const inners = Array.from(poly.getElementsByTagName("innerBoundaryIs"));
    for (const inner of inners) {
      const coordEl = inner.getElementsByTagName("coordinates")[0];
      if (coordEl?.textContent) {
        const ring = parseKmlCoordString(coordEl.textContent);
        if (ring.length >= 3) rings.push(ring);
      }
    }
    if (rings.length > 0) {
      results.push({ type: "Polygon", coordinates: rings });
    }
  }

  if (results.length === 0) {
    const lines = Array.from(el.getElementsByTagName("LineString"));
    for (const line of lines) {
      const coordEl = line.getElementsByTagName("coordinates")[0];
      if (coordEl?.textContent) {
        const pts = parseKmlCoordString(coordEl.textContent);
        if (pts.length >= 2) {
          results.push({ type: "LineString", coordinates: pts });
        }
      }
    }
  }

  if (results.length === 0) {
    const points = Array.from(el.getElementsByTagName("Point"));
    for (const pt of points) {
      const coordEl = pt.getElementsByTagName("coordinates")[0];
      if (coordEl?.textContent) {
        const pts = parseKmlCoordString(coordEl.textContent);
        if (pts.length >= 1) {
          results.push({ type: "Point", coordinates: pts[0] });
        }
      }
    }
  }

  return results;
}

function parseKmlText(kmlText: string): ParsedGeoJsonCollection {
  const parser = new DOMParser();
  const xml = parser.parseFromString(kmlText, "application/xml");
  const parseErr = xml.getElementsByTagName("parsererror")[0];
  if (parseErr) {
    throw new Error("Format XML pada file KML tidak valid.");
  }

  const placemarks = Array.from(xml.getElementsByTagName("Placemark"));
  const features: ParsedGeoJsonFeature[] = [];

  for (const pm of placemarks) {
    const properties: Record<string, unknown> = {};
    const nameEl = pm.getElementsByTagName("name")[0];
    if (nameEl?.textContent?.trim()) {
      properties.name = nameEl.textContent.trim();
    }
    const descEl = pm.getElementsByTagName("description")[0];
    if (descEl?.textContent?.trim()) {
      properties.description = descEl.textContent
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 300);
    }

    // Parse SimpleData (QGIS/ArcGIS KML export)
    const simpleDatas = Array.from(pm.getElementsByTagName("SimpleData"));
    for (const sd of simpleDatas) {
      const key = sd.getAttribute("name");
      if (key && sd.textContent?.trim()) {
        properties[key] = sd.textContent.trim();
      }
    }

    // Parse Data/value pairs
    const dataEls = Array.from(pm.getElementsByTagName("Data"));
    for (const d of dataEls) {
      const key = d.getAttribute("name");
      const val = d.getElementsByTagName("value")[0]?.textContent?.trim();
      if (key && val) {
        properties[key] = val;
      }
    }

    const geometries = extractKmlGeometries(pm);
    if (geometries.length === 1) {
      features.push({
        type: "Feature",
        properties,
        geometry: geometries[0],
      });
    } else if (geometries.length > 1) {
      const allPolys = geometries.every((g) => g.type === "Polygon");
      if (allPolys) {
        features.push({
          type: "Feature",
          properties,
          geometry: {
            type: "MultiPolygon",
            coordinates: geometries.map((g) => g.coordinates),
          },
        });
      } else {
        for (const g of geometries) {
          features.push({
            type: "Feature",
            properties,
            geometry: g,
          });
        }
      }
    }
  }

  if (features.length === 0) {
    throw new Error("Tidak ditemukan poligon atau fitur peta di dalam file KML.");
  }

  return { type: "FeatureCollection", features };
}

/**
 * Parses uploaded GIS file (.geojson, .json, .kml, .kmz, or Shapefile .zip)
 * in the browser and outputs a normalized GeoJSON FeatureCollection.
 */
export async function parseGisFileToGeoJson(
  file: File
): Promise<GisParseResult> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".geojson") || lower.endsWith(".json")) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const geojson = normalizeGeoJson(parsed);
    return {
      geojson,
      sourceFormat: "geojson",
      featureCount: geojson.features.length,
    };
  }

  if (lower.endsWith(".kml")) {
    const text = await file.text();
    const geojson = parseKmlText(text);
    return {
      geojson,
      sourceFormat: "kml",
      featureCount: geojson.features.length,
    };
  }

  if (lower.endsWith(".kmz")) {
    const JSZip = (await import("jszip")).default;
    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);
    const kmlFileName = Object.keys(zip.files).find((name) =>
      name.toLowerCase().endsWith(".kml")
    );
    if (!kmlFileName) {
      throw new Error("File .kmz tidak mengandung file .kml di dalamnya.");
    }
    const kmlText = await zip.files[kmlFileName].async("string");
    const geojson = parseKmlText(kmlText);
    return {
      geojson,
      sourceFormat: "kmz",
      featureCount: geojson.features.length,
    };
  }

  if (lower.endsWith(".zip")) {
    const shpModule = await import("shpjs");
    const shp = shpModule.default || shpModule;
    const buffer = await file.arrayBuffer();
    const parsed = await shp(buffer);
    const geojson = normalizeGeoJson(parsed);
    return {
      geojson,
      sourceFormat: "shapefile",
      featureCount: geojson.features.length,
    };
  }

  throw new Error(
    "Format file tidak didukung. Gunakan file .geojson, .json, .kml, .kmz, atau Shapefile .zip."
  );
}
