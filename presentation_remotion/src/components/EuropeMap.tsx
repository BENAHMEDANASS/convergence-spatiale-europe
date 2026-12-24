import React from 'react';
import { clamp01 } from '../geo/geo';
import type { GeoBundle } from '../geo/geo';
import { EASE_INOUT, EASE_OUT, clamp01 as c01, mix, useEase } from '../anim';
import { C, F } from '../theme';

/* ─────────────────────────── caméra ─────────────────────────── */

export type Cam = { fx: number; fy: number; zoom: number };

/** Caméra pleine Europe (repère canonique 0..1000). */
export const FULL_CAM: Cam = { fx: 500, fy: 500, zoom: 1 };

/** Borne la caméra pour que le cadre reste toujours à l'intérieur de la carte. */
export const clampCam = (cam: Cam): Cam => {
  const zoom = Math.max(0.85, Math.min(8, cam.zoom));
  if (zoom <= 1) return { fx: 500, fy: 500, zoom };
  const half = 500 / zoom;
  return {
    zoom,
    fx: Math.max(half, Math.min(1000 - half, cam.fx)),
    fy: Math.max(half, Math.min(1000 - half, cam.fy)),
  };
};

export const lerpCam = (a: Cam, b: Cam, t: number): Cam =>
  clampCam({ fx: mix(a.fx, b.fx, t), fy: mix(a.fy, b.fy, t), zoom: mix(a.zoom, b.zoom, t) });

/** Zoom cinématographique : interpolation à ratio de zoom constant (log-scale). */
export const lerpCamLog = (a: Cam, b: Cam, t: number): Cam => {
  const k = clamp01(t);
  const zoom = a.zoom * Math.pow(b.zoom / a.zoom, k);
  return clampCam({ fx: mix(a.fx, b.fx, k), fy: mix(a.fy, b.fy, k), zoom });
};

/** Caméra cadrée sur un centroïde régional (avec zoom donné). */
export const focusCam = (geo: GeoBundle, regionId: string, zoom: number, offsetX = 0, offsetY = 0): Cam => {
  const r = geo.byId[regionId];
  return clampCam({ fx: r.x + offsetX, fy: r.y + offsetY, zoom });
};

/** Position (repère viewBox 0..1000) d'un point canonique après caméra. */
export const toView = (cam: Cam, x: number, y: number): [number, number] => [
  (x - cam.fx) * cam.zoom + 500,
  (y - cam.fy) * cam.zoom + 500,
];

/* ─────────────────────────── carte ─────────────────────────── */

export type MapRegionLook = { fill?: string; opacity?: number };

export type MapEdge = {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  color: string;
  /** épaisseur « écran » (px au repère 1000) — divisée par le zoom pour rester constante */
  width: number;
  opacity?: number;
  /** 0→1 : progression du tracé (stroke-dashoffset) */
  progress?: number;
  dashed?: boolean;
};

export type MapOutline = {
  geo: string;
  color: string;
  width: number;
  opacity?: number;
  fill?: string;
  fillOpacity?: number;
};

export type MapRipple = { x: number; y: number; r: number; color: string; opacity: number; width?: number };
export type MapDot = { x: number; y: number; r: number; color: string; opacity?: number };

export type OverlayApi = {
  /** Convertit un point canonique (0..1000) en pixels dans le carré de la carte. */
  toPx: (gx: number, gy: number) => [number, number];
  cam: Cam;
  size: number;
  geo: GeoBundle;
};

type EuropeMapProps = {
  geo: GeoBundle;
  x: number;
  y: number;
  size: number;
  cam: Cam;
  idPrefix: string;
  background?: string;
  rounded?: number;
  border?: string | false;
  shadow?: boolean;
  landShadow?: boolean;
  mapOpacity?: number;
  showGraticule?: boolean;
  graticuleColor?: string;
  graticuleOpacity?: number;
  regionStyle?: (geoId: string) => MapRegionLook | undefined;
  defaultFill?: string;
  regionStroke?: string;
  regionStrokeWidth?: number;
  regionStrokeOpacity?: number;
  /** 0→1 : tracé progressif du contour de chaque région (stroke-dashoffset) */
  regionOutline?: (geoId: string) => number | undefined;
  /** multiplicateur (0→1) d'opacité du remplissage de chaque région */
  regionFillOpacity?: (geoId: string) => number | undefined;
  edges?: MapEdge[];
  outlines?: MapOutline[];
  ripples?: MapRipple[];
  dots?: MapDot[];
  overlay?: (api: OverlayApi) => React.ReactNode;
  style?: React.CSSProperties;
};

/**
 * Carte vectorielle de l'Europe NUTS-2 : 236 régions réelles, projection LAEA,
 * caméra zoom/pan continue, tracés d'arêtes animés (stroke-dashoffset).
 * Le wrapper est carré (size × size) pour correspondre au repère canonique.
 */
export const EuropeMap: React.FC<EuropeMapProps> = ({
  geo,
  x,
  y,
  size,
  cam,
  idPrefix,
  background,
  rounded = 0,
  border = false,
  shadow = false,
  landShadow = false,
  mapOpacity = 1,
  showGraticule = true,
  graticuleColor = C.rule,
  graticuleOpacity = 0.55,
  regionStyle,
  defaultFill = '#111A28',
  regionStroke = C.paper,
  regionStrokeWidth = 1.15,
  regionStrokeOpacity = 0.92,
  regionOutline,
  regionFillOpacity,
  edges = [],
  outlines = [],
  ripples = [],
  dots = [],
  overlay,
  style,
}) => {
  const z = cam.zoom;
  const half = 500;
  const groupTransform = `translate(${half - cam.fx * z} ${half - cam.fy * z}) scale(${z})`;
  const k = size / 1000;

  const toPx = (gx: number, gy: number): [number, number] => {
    const [sx, sy] = toView(cam, gx, gy);
    return [sx * k, sy * k];
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: size,
        height: size,
        backgroundColor: background,
        borderRadius: rounded,
        border: border ? `1px solid ${border}` : undefined,
        overflow: 'hidden',
        ...style,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 1000 1000"
        shapeRendering="geometricPrecision"
        style={{ display: 'block', width: size, height: size }}
      >
        <g transform={groupTransform} opacity={mapOpacity}>
          {/* Graticule (méridiens / parallèles) */}
          {showGraticule && (
            <path
              d={geo.graticulePath}
              fill="none"
              stroke={graticuleColor}
              strokeWidth={0.75 / z}
              strokeOpacity={graticuleOpacity}
            />
          )}

          {/* Régions NUTS-2 */}
          <g>
            {geo.regions.map((r) => {
              const look = regionStyle?.(r.id);
              const fillMul = regionFillOpacity?.(r.id);
              const outlineP = regionOutline?.(r.id);
              const dashed = outlineP !== undefined;
              const op = clamp01(outlineP ?? 1);
              return (
                <path
                  key={`${idPrefix}-${r.id}`}
                  d={r.d}
                  fill={look?.fill ?? defaultFill}
                  fillOpacity={(look?.opacity ?? 1) * (fillMul ?? 1)}
                  stroke={regionStroke}
                  strokeWidth={regionStrokeWidth / z}
                  strokeOpacity={dashed ? regionStrokeOpacity * (op > 0.002 ? 1 : 0) : regionStrokeOpacity}
                  strokeDasharray={dashed ? 1 : undefined}
                  strokeDashoffset={dashed ? 1 - op : undefined}
                  pathLength={dashed ? 1 : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              );
            })}
          </g>

          {/* Contours / remplissages de mise en avant */}
          {outlines.map((o, i) => {
            const r = geo.byId[o.geo];
            if (!r) return null;
            return (
              <path
                key={`${idPrefix}-outline-${o.geo}-${i}`}
                d={r.d}
                fill={o.fill ?? 'none'}
                fillOpacity={o.fillOpacity ?? 0}
                stroke={o.color}
                strokeWidth={o.width / z}
                strokeOpacity={o.opacity ?? 1}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            );
          })}

          {/* Arêtes du graphe de voisinage */}
          {edges.map((e, i) => {
            const p = clamp01(e.progress ?? 1);
            if (p <= 0) return null;
            return (
              <line
                key={`${idPrefix}-edge-${i}`}
                x1={e.ax}
                y1={e.ay}
                x2={e.bx}
                y2={e.by}
                pathLength={1}
                strokeDasharray={e.dashed ? '0.012 0.012' : 1}
                strokeDashoffset={e.dashed ? 0 : 1 - p}
                stroke={e.color}
                strokeWidth={e.width / z}
                strokeOpacity={e.opacity ?? 1}
                strokeLinecap={e.dashed ? 'butt' : 'round'}
                fill="none"
                opacity={p}
              />
            );
          })}

          {/* Ondes / pulses */}
          {ripples.map((rp, i) =>
            rp.opacity > 0.005 ? (
              <circle
                key={`${idPrefix}-ripple-${i}`}
                cx={rp.x}
                cy={rp.y}
                r={rp.r}
                fill="none"
                stroke={rp.color}
                strokeWidth={(rp.width ?? 2.4) / z}
                strokeOpacity={rp.opacity}
              />
            ) : null,
          )}

          {/* Points (pulsations le long des arêtes, marqueurs) */}
          {dots.map((d, i) =>
            (d.opacity ?? 1) > 0.005 ? (
              <circle
                key={`${idPrefix}-dot-${i}`}
                cx={d.x}
                cy={d.y}
                r={d.r}
                fill={d.color}
                fillOpacity={d.opacity ?? 1}
              />
            ) : null,
          )}
        </g>
      </svg>

      {/* Calques HTML (étiquettes, lignes de rappel) en pixels */}
      {overlay ? overlay({ toPx, cam, size, geo }) : null}
    </div>
  );
};

/* ─────────────────────────── ligne de rappel ─────────────────────────── */

/**
 * Étiquette HTML reliée à un point de la carte par une ligne de rappel animée.
 * L'étiquette est maintenue à l'intérieur du carré de la carte.
 */
export const MapCallout: React.FC<{
  ax: number;
  ay: number;
  bx: number;
  by: number;
  size: number;
  w: number;
  h: number;
  progress: number;
  accent?: string;
  /** 0..1 : opacité de la boîte (par défaut = progression) */
  boxOpacity?: number;
  children: React.ReactNode;
}> = ({ ax, ay, bx, by, size, w, h, progress, accent = C.amber, boxOpacity, children }) => {
  const p = c01(progress);
  const bw = Math.min(w, size - 16);
  const x = Math.max(8, Math.min(size - bw - 8, bx));
  const y = Math.max(8, Math.min(size - h - 8, by));

  // Point d'accroche sur le bord de l'étiquette, le plus proche de l'ancre.
  const insideX = ax >= x && ax <= x + bw;
  const insideY = ay >= y && ay <= y + h;
  let tx: number;
  let ty: number;
  let pathD: string;
  if (!insideX && !insideY) {
    // diagonale : on rejoint le côté vertical puis le côté horizontal
    tx = ax < x ? x : x + bw;
    ty = ay < y ? y : y + h;
    pathD = `M ${ax} ${ay} L ${tx} ${ay} L ${tx} ${ty}`;
  } else if (insideX) {
    // l'ancre est à la verticale de l'étiquette : on arrive par le haut/bas
    tx = ax;
    ty = ay < y ? y : y + h;
    pathD = `M ${ax} ${ay} L ${ax} ${ty}`;
  } else {
    // l'ancre est à l'horizontale de l'étiquette : on arrive par le côté
    tx = ax < x ? x : x + bw;
    ty = Math.max(y + 14, Math.min(y + h - 14, ay));
    const midX = tx + (ax < x ? -14 : 14);
    pathD = `M ${ax} ${ay} L ${midX} ${ay} L ${tx} ${ty}`;
  }

  return (
    <>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' }}
      >
        <path
          d={pathD}
          fill="none"
          stroke={C.paper}
          strokeWidth={5}
          strokeOpacity={0.85 * p}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={pathD}
          fill="none"
          stroke={accent}
          strokeWidth={2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - p}
        />
        <circle cx={ax} cy={ay} r={11 * p} fill={accent} fillOpacity={0.18} />
        <circle cx={ax} cy={ay} r={5.5 * p} fill={accent} stroke={C.paper} strokeWidth={2.2} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: bw,
          height: h,
          boxSizing: 'border-box',
          padding: '10px 14px',
          backgroundColor: C.paper,
          border: `1px solid ${C.rule}`,
          borderLeft: `3px solid ${accent}`,
          borderRadius: 7,
          fontFamily: F.sans,
          opacity: p * (boxOpacity ?? 1),
          transform: `translateY(${(1 - p) * 6}px)`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
    </>
  );
};

/** Petit utilitaire : fenêtre d'éclat 0→1→0 (pour surligner un terme). */
export const useGlow = (start: number, holdUntil: number, fadeIn = 10, fadeOut = 12) => {
  const inP = useEase(start, fadeIn, EASE_OUT);
  const outP = useEase(holdUntil, fadeOut, EASE_INOUT);
  return clamp01(inP - outP);
};
