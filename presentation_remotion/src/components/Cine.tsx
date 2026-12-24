import React from 'react';
import { EASE_OUT, clamp01, mix } from '../anim';
import { C, F, editorialAccent, tabNum } from '../theme';

/* ─────────────────────────── maths d'animation ─────────────────────────── */

/** Progression 0→1 entre `start` et `start + dur` (version non-hook). */
export const easeAt = (
  frame: number,
  start: number,
  dur: number,
  easing: (t: number) => number = EASE_OUT,
): number => easing(clamp01((frame - start) / Math.max(1, dur)));

/** Première image où la progression atténuée atteint `frac` (0..1). */
export const frameAtFrac = (
  start: number,
  dur: number,
  frac: number,
  easing: (t: number) => number = EASE_OUT,
): number => {
  for (let f = start; f <= start + dur; f++) {
    if (easing(clamp01((f - start) / Math.max(1, dur))) >= frac) return f;
  }
  return start + dur;
};

/** Convertit une liste de points en chemin SVG. */
export const pathFromPts = (pts: [number, number][]): string =>
  pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ');

/** Échelle linéaire valeur → pixel. */
export const lin = (d0: number, d1: number, r0: number, r1: number) => (v: number): number =>
  r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

/** Valeur interpolée d'une série en fonction de la progression 0..1. */
export const valueAt = (vals: number[], p: number): number => {
  const n = vals.length - 1;
  const x = clamp01(p) * n;
  const i = Math.floor(x);
  const f = x - i;
  return mix(vals[i], vals[Math.min(n, i + 1)], f);
};

/** Point d'une polyligne à la progression p (x régulièrement espacé). */
export const pointAt = (pts: [number, number][], p: number): [number, number] => {
  const n = pts.length - 1;
  const x = clamp01(p) * n;
  const i = Math.floor(x);
  const f = x - i;
  const a = pts[i];
  const b = pts[Math.min(n, i + 1)];
  return [mix(a[0], b[0], f), mix(a[1], b[1], f)];
};

/* ─────────────────────────── étiquettes ─────────────────────────── */

/** Surtitre net et bien contrasté (lisible en fond de salle). */
export const Kicker: React.FC<{ children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties }> = ({
  children,
  color = C.inkSoft,
  size = 22,
  style,
}) => (
  <div
    style={{
      fontFamily: F.sans,
      fontSize: size,
      fontWeight: 680,
      letterSpacing: '0.13em',
      color,
      lineHeight: 1.35,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Grande accroche nette et structurée (Plus Jakarta Sans SemiBold/Bold). */
export const Headline: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  style?: React.CSSProperties;
}> = ({ children, size = 62, color = C.ink, weight = 680, style }) => (
  <div
    style={{
      fontFamily: F.sans,
      fontSize: size,
      fontWeight: weight,
      letterSpacing: '-0.02em',
      lineHeight: 1.12,
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Mot d'accroche éditorial en italique serif lumineux (style Claude / The Economist). */
export const AccentWord: React.FC<{
  children: React.ReactNode;
  color?: string;
  weight?: number;
  style?: React.CSSProperties;
}> = ({ children, color = C.goldBright, weight = 520, style }) => (
  <span style={{ ...editorialAccent(color), fontWeight: weight, ...style }}>{children}</span>
);

/** Pastille fine haute lisibilité (badge, tag). */
export const Chip: React.FC<{
  children: React.ReactNode;
  color?: string;
  bg?: string;
  border?: string;
  size?: number;
  mono?: boolean;
  style?: React.CSSProperties;
}> = ({ children, color = C.goldBright, bg = 'rgba(240,195,109,0.14)', border = 'rgba(240,195,109,0.44)', size = 20, mono = false, style }) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      padding: '7px 17px',
      borderRadius: 999,
      backgroundColor: bg,
      border: `1.5px solid ${border}`,
      color,
      fontFamily: mono ? F.mono : F.sans,
      fontSize: size,
      fontWeight: 650,
      letterSpacing: mono ? 0.5 : 0.15,
      lineHeight: 1.2,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </span>
);

/* ─────────────────────────── étiquette vitrée haute lisibilité sur carte ─────────────────────────── */

export const DarkCallout: React.FC<{
  ax: number;
  ay: number;
  bx: number;
  by: number;
  size: number;
  w: number;
  h: number;
  progress: number;
  accent?: string;
  children: React.ReactNode;
}> = ({ ax, ay, bx, by, size, w, h, progress, accent = C.gold, children }) => {
  const p = clamp01(progress);
  const bw = Math.min(w, size - 24);
  const x = Math.max(12, Math.min(size - bw - 12, bx));
  const y = Math.max(12, Math.min(size - h - 12, by));

  const insideX = ax >= x && ax <= x + bw;
  const insideY = ay >= y && ay <= y + h;
  let tx: number;
  let ty: number;
  let pathD: string;
  if (!insideX && !insideY) {
    tx = ax < x ? x : x + bw;
    ty = ay < y ? y : y + h;
    pathD = `M ${ax} ${ay} L ${tx} ${ay} L ${tx} ${ty}`;
  } else if (insideX) {
    tx = ax;
    ty = ay < y ? y : y + h;
    pathD = `M ${ax} ${ay} L ${ax} ${ty}`;
  } else {
    tx = ax < x ? x : x + bw;
    ty = Math.max(y + 18, Math.min(y + h - 18, ay));
    const midX = tx + (ax < x ? -16 : 16);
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
        <path d={pathD} fill="none" stroke={accent} strokeWidth={8} strokeOpacity={0.22 * p} strokeLinejoin="round" strokeLinecap="round" />
        <path
          d={pathD}
          fill="none"
          stroke={accent}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - p}
        />
        <circle cx={ax} cy={ay} r={22 * p} fill={accent} fillOpacity={0.20} />
        <circle cx={ax} cy={ay} r={13 * p} fill="none" stroke={accent} strokeWidth={2.2} strokeOpacity={0.85} />
        <circle cx={ax} cy={ay} r={6 * p} fill={accent} stroke={C.bg} strokeWidth={2.4} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: bw,
          height: h,
          boxSizing: 'border-box',
          padding: '20px 24px 18px 26px',
          backgroundColor: 'rgba(9, 15, 26, 0.94)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid rgba(255,255,255,0.22)',
          borderLeft: `4px solid ${accent}`,
          boxShadow: '0 18px 44px rgba(0, 0, 0, 0.62)',
          borderRadius: 14,
          fontFamily: F.sans,
          opacity: p,
          transform: `translateY(${(1 - p) * 10}px) scale(${0.985 + 0.015 * p})`,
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

/** Ligne de chiffres tabulaires (mono). */
export const Mono: React.FC<{ children: React.ReactNode; size?: number; color?: string; weight?: number; style?: React.CSSProperties }> = ({
  children,
  size = 24,
  color = C.ink,
  weight = 500,
  style,
}) => (
  <span style={{ ...tabNum, fontFamily: F.mono, fontSize: size, fontWeight: weight, color, ...style }}>{children}</span>
);
