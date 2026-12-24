import React, { useId } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT, clamp01 } from '../anim';
import { C, F, HEIGHT, WIDTH } from '../theme';

/* ─────────────────────────── texture ─────────────────────────── */

const NOISE_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
const NOISE_URL = `url("data:image/svg+xml;utf8,${encodeURIComponent(NOISE_SVG)}")`;

/**
 * Fond sobre commun : ardoise profonde #0B111C, lueur radiale neutre très
 * discrète, grille spatiale fine en dérive lente, grain discret, vignettage.
 * Aucun halo coloré, aucun bandeau, aucun cartouche : plein cadre.
 */
export const DarkStage: React.FC<{
  glowCyan?: number;
  glowGold?: number;
  glowCoral?: number;
  grid?: boolean;
  vignette?: number;
}> = ({ glowCyan = 1, glowGold = 0.7, glowCoral = 0, grid = true, vignette = 1 }) => {
  const frame = useCurrentFrame();
  const patId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const dx = (frame * 0.18) % 96;
  const dy = (frame * 0.09) % 96;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      {/* Lueur centrale ardoise, neutre */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(1180px 860px at 58% 42%, rgba(20,30,45,0.72) 0%, rgba(15,23,36,0.36) 46%, rgba(11,17,28,0) 76%)',
        }}
      />
      {/* Variations de teinte à peine perceptibles, sans piscine colorée */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 700px at 82% 14%, rgba(126,163,196,${0.028 * glowCyan}), rgba(11,17,28,0) 70%),
            radial-gradient(820px 660px at 10% 92%, rgba(223,180,100,${0.022 * glowGold}), rgba(11,17,28,0) 72%)`,
          opacity: 1 - 0.4 * glowCoral,
        }}
      />

      {/* Grille spatiale fine en dérive permanente */}
      {grid && (
        <AbsoluteFill style={{ opacity: 0.9 }}>
          <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
            <defs>
              <pattern id={`grid-${patId}`} width={96} height={96} patternUnits="userSpaceOnUse">
                <path d="M 96 0 L 0 0 0 96" fill="none" stroke="rgba(148,163,184,0.065)" strokeWidth={1} />
                <path
                  d="M 48 43.5 V 52.5 M 43.5 48 H 52.5"
                  stroke="rgba(148,163,184,0.13)"
                  strokeWidth={1}
                  strokeLinecap="round"
                />
              </pattern>
            </defs>
            <rect
              x={-96 + dx}
              y={-96 + dy}
              width={WIDTH + 192}
              height={HEIGHT + 192}
              fill={`url(#grid-${patId})`}
            />
          </svg>
        </AbsoluteFill>
      )}

      {/* Grain délicat */}
      <AbsoluteFill
        style={{
          backgroundImage: NOISE_URL,
          backgroundSize: '220px 220px',
          opacity: 0.035,
          mixBlendMode: 'overlay',
        }}
      />

      {/* Vignettage discret */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 46%, rgba(4,7,13,${0.62 * vignette}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Un plan du film : fond sombre + contenu plein cadre avec fondu d'entrée
 * et de sortie (le fond reste continu d'un plan à l'autre).
 */
export const Shot: React.FC<{
  duration: number;
  children?: React.ReactNode;
  fadeIn?: number;
  fadeOut?: number;
  glowCyan?: number;
  glowGold?: number;
  glowCoral?: number;
  grid?: boolean;
  vignette?: number;
}> = ({ duration, children, fadeIn = 8, fadeOut = 8, ...stage }) => {
  const frame = useCurrentFrame();
  const tin = fadeIn > 0 ? EASE_OUT(clamp01(frame / fadeIn)) : 1;
  const tout = fadeOut > 0 ? EASE_INOUT(clamp01((duration - 1 - frame) / fadeOut)) : 1;
  const opacity = Math.min(tin, tout);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden', fontFamily: F.sans, color: C.ink }}>
      <DarkStage {...stage} />
      <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>
      {/* Fondu au noir très court en fin de plan */}
      {fadeOut > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: C.bg,
            opacity: EASE_INOUT(clamp01((frame - (duration - 1 - fadeOut)) / fadeOut)),
            pointerEvents: 'none',
          }}
        />
      )}
    </AbsoluteFill>
  );
};

/** Halo neutre très discret (jamais un néon) : léger éclaircissement local. */
export const Glow: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  opacity?: number;
}> = ({ x, y, w, h, color, opacity = 1 }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: '50%',
      background: `radial-gradient(closest-side, ${color} 0%, rgba(0,0,0,0) 100%)`,
      opacity: opacity * 0.3,
      pointerEvents: 'none',
    }}
  />
);
