/**
 * Données géographiques vectorielles (NUTS-2) et projection.
 *
 * Sources (exportées par scripts/export_geo_data.R, lecture seule côté projet) :
 *   public/geo/nuts2.geojson        — contours NUTS-2 simplifiés (EPSG:3035 → WGS84)
 *   public/geo/panel_years.json     — PIB/hab., croissance g et ln y0 par région × année
 *   public/geo/weights_knn5.json    — graphe de voisinage k = 5 (arêtes + voisins)
 *   public/geo/lisa_clusters.json   — clusters LISA (07_lisa_clusters.csv)
 *
 * La projection est une azimutale équivalente centrée sur (10° E, 52° N),
 * c'est-à-dire l'équivalent d3 de la projection LAEA Europe EPSG:3035.
 */
import { geoAzimuthalEqualArea, geoGraticule10, geoPath } from 'd3-geo';
import { interpolateRgb, interpolateRgbBasis } from 'd3-interpolate';
import { staticFile } from 'remotion';

/** Côté du repère canonique (carré) dans lequel l'Europe est projetée. */
export const MAP_VB = 1000;

export type LisaCode = 'HH' | 'LL' | 'HL' | 'LH' | 'NS';
export type LisaEntry = { c: LisaCode; Ii: number; p: number };
export type LisaData = {
  lnGdp2021: Record<string, LisaEntry>;
  growthMean: Record<string, LisaEntry>;
};

export type PanelData = {
  years: number[];
  regions: Record<string, { gdp: (number | null)[]; g: (number | null)[]; lny0: (number | null)[] }>;
  centroids: Record<string, [number, number]>;
};

export type WeightsData = {
  k: number;
  weight: number;
  edges: [string, string][];
  neighbors: Record<string, string[]>;
};

export type RegionInfo = {
  id: string;
  name: string;
  country: string;
  d: string;
  /** centroïde projeté (repère canonique 0..1000) */
  x: number;
  y: number;
  lon: number;
  lat: number;
};

export type EdgeGeo = { a: string; b: string; ax: number; ay: number; bx: number; by: number };

export type GeoBundle = {
  years: number[];
  regions: RegionInfo[];
  byId: Record<string, RegionInfo>;
  edges: EdgeGeo[];
  neighbors: Record<string, string[]>;
  panel: PanelData;
  lisa: LisaData;
  weights: WeightsData;
  graticulePath: string;
  gdpMin: number;
  gdpMax: number;
};

/* ─────────────────────────── couleurs PIB ─────────────────────────── */

/** Rampe éditoriale sobre : off-white → or discret → acier → bleu profond. */
export const GDP_STOPS = ['#F1F5F9', '#E8CA8E', '#DFB460', '#B6C3D1', '#7EA3C4', '#3F6C93', '#1C3A57'] as const;
const gdpRamp = interpolateRgbBasis([...GDP_STOPS]);

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Couleur continue d'un PIB/hab. (échelle logarithmique sur [min, max]). */
export const gdpColor = (v: number, min: number, max: number): string => {
  const lo = Math.log(Math.max(1, min));
  const hi = Math.log(Math.max(min + 1, max));
  const t = clamp01((Math.log(Math.max(1, v)) - lo) / (hi - lo));
  return gdpRamp(t);
};

/** Interpolation linéaire de deux couleurs (morphing année n → n+1). */
export const mixColor = (a: string, b: string, t: number): string => interpolateRgb(a, b)(clamp01(t));

export const cssGdpGradient = (angle = '90deg') =>
  `linear-gradient(${angle}, ${GDP_STOPS.map((c, i) => `${c} ${((i / (GDP_STOPS.length - 1)) * 100).toFixed(1)}%`).join(', ')})`;

/* ─────────────────────── rampe sombre (film) ─────────────────────── */

/** Rampe « ardoise → bleu acier → or discret » pour la choroplèthe sobre. */
export const GDP_DARK_STOPS = [
  '#0F1A2B',
  '#16314D',
  '#204C70',
  '#356F98',
  '#6797BC',
  '#A6C3D9',
  '#DFB460',
] as const;
const gdpDarkRamp = interpolateRgbBasis([...GDP_DARK_STOPS]);

/** Couleur PIB/hab. sur fond sombre (échelle logarithmique [min, max]). */
export const gdpDarkColor = (v: number, min: number, max: number): string => {
  const lo = Math.log(Math.max(1, min));
  const hi = Math.log(Math.max(min + 1, max));
  const t = clamp01((Math.log(Math.max(1, v)) - lo) / (hi - lo));
  return gdpDarkRamp(t);
};

export const cssGdpDarkGradient = (angle = '90deg') =>
  `linear-gradient(${angle}, ${GDP_DARK_STOPS.map((c, i) => `${c} ${((i / (GDP_DARK_STOPS.length - 1)) * 100).toFixed(1)}%`).join(', ')})`;

/* ─────────────────────────── chargement ─────────────────────────── */

/** GeoJSON produit par sf avec RFC7946 (anneaux extérieurs anti-horaires).
 *  d3-geo attend l'orientation opposée sur la sphère : on inverse chaque anneau. */
const rewindGeometry = (g: any): any => {
  if (!g) return g;
  if (g.type === 'Polygon') {
    return { ...g, coordinates: g.coordinates.map((ring: number[][]) => [...ring].reverse()) };
  }
  if (g.type === 'MultiPolygon') {
    return {
      ...g,
      coordinates: g.coordinates.map((poly: number[][][]) => poly.map((ring: number[][]) => [...ring].reverse())),
    };
  }
  return g;
};

const buildBundle = (rawGeo: any, panel: PanelData, weights: WeightsData, lisa: LisaData): GeoBundle => {
  const fc: any = {
    type: 'FeatureCollection',
    features: rawGeo.features.map((f: any) => ({ ...f, geometry: rewindGeometry(f.geometry) })),
  };

  // Azimutale équivalente centrée sur 10° E / 52° N (EPSG:3035), ajustée au carré canonique.
  const projection = geoAzimuthalEqualArea()
    .rotate([-10, -52])
    .fitExtent(
      [
        [0, 0],
        [MAP_VB, MAP_VB],
      ],
      fc,
    );
  const path = geoPath(projection);

  const regions: RegionInfo[] = fc.features.map((f: any) => {
    const id: string = f.properties.NUTS_ID;
    const cen = panel.centroids[id] ?? [0, 0];
    const proj = projection(cen as [number, number]) ?? [MAP_VB / 2, MAP_VB / 2];
    return {
      id,
      name: f.properties.NUTS_NAME,
      country: f.properties.CNTR_CODE,
      d: path(f as any) ?? '',
      x: proj[0],
      y: proj[1],
      lon: cen[0],
      lat: cen[1],
    };
  });
  const byId: Record<string, RegionInfo> = {};
  regions.forEach((r) => {
    byId[r.id] = r;
  });

  const edges: EdgeGeo[] = weights.edges.map(([a, b]) => {
    const ra = byId[a];
    const rb = byId[b];
    return { a, b, ax: ra.x, ay: ra.y, bx: rb.x, by: rb.y };
  });

  let gdpMin = Infinity;
  let gdpMax = -Infinity;
  Object.values(panel.regions).forEach((r) => {
    r.gdp.forEach((v) => {
      if (v != null && Number.isFinite(v)) {
        if (v < gdpMin) gdpMin = v;
        if (v > gdpMax) gdpMax = v;
      }
    });
  });

  return {
    years: panel.years,
    regions,
    byId,
    edges,
    neighbors: weights.neighbors,
    panel,
    lisa,
    weights,
    graticulePath: path(geoGraticule10() as any) ?? '',
    gdpMin,
    gdpMax,
  };
};

let cached: GeoBundle | null = null;
let pending: Promise<GeoBundle> | null = null;

const loadJson = async <T,>(name: string): Promise<T> => {
  const res = await fetch(staticFile(`geo/${name}`));
  if (!res.ok) throw new Error(`Chargement impossible : public/geo/${name} (${res.status})`);
  return (await res.json()) as T;
};

export const getCachedGeo = (): GeoBundle | null => cached;

export const loadGeoBundle = (): Promise<GeoBundle> => {
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = Promise.all([
      loadJson<any>('nuts2.geojson'),
      loadJson<PanelData>('panel_years.json'),
      loadJson<WeightsData>('weights_knn5.json'),
      loadJson<LisaData>('lisa_clusters.json'),
    ]).then(([rawGeo, panel, weights, lisa]) => {
      cached = buildBundle(rawGeo, panel, weights, lisa);
      return cached;
    });
  }
  return pending;
};
