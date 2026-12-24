import React from 'react';
import { EASE_INOUT, EASE_OUT, clamp01, mix, useEase } from '../anim';
import { Tex } from './Tex';

/**
 * Interpolation par segments avec easing (pour faire évoluer un paramètre
 * le long d'une suite d'états : GNS → FE → SAR → SEM → SDM, etc.).
 */
export const track = (
  frame: number,
  times: number[],
  values: number[],
  easing: (t: number) => number = EASE_INOUT,
): number => {
  const n = times.length;
  if (frame <= times[0]) return values[0];
  if (frame >= times[n - 1]) return values[n - 1];
  for (let i = 0; i < n - 1; i++) {
    if (frame <= times[i + 1]) {
      const t = (frame - times[i]) / Math.max(1, times[i + 1] - times[i]);
      return mix(values[i], values[i + 1], easing(clamp01(t)));
    }
  }
  return values[n - 1];
};

/** Fenêtre d'éclat : 0 → 1 (sur `fadeIn` images) → maintien → 0. */
export const windowWeight = (
  frame: number,
  start: number,
  holdUntil: number,
  fadeIn = 10,
  fadeOut = 12,
): number => {
  const a = EASE_OUT(clamp01((frame - start) / fadeIn));
  const b = EASE_OUT(clamp01((frame - holdUntil) / fadeOut));
  return clamp01(a - b);
};

/**
 * Révélation « écriture » d'un bloc KaTeX : balayage gauche → droite
 * (clip-path), légère montée et fondu. Style Manim / 3Blue1Brown.
 */
export const WipeTex: React.FC<{
  tex: string;
  size?: number;
  color?: string;
  delay?: number;
  duration?: number;
  rise?: number;
  style?: React.CSSProperties;
}> = ({ tex, size = 38, color, delay = 0, duration = 22, rise = 8, style }) => {
  const p = useEase(delay, duration, EASE_OUT);
  const hide = (1 - p) * 100;
  return (
    <span
      style={{
        display: 'inline-block',
        opacity: p,
        transform: `translateY(${(1 - p) * rise}px)`,
        clipPath: p >= 0.999 ? undefined : `inset(-30% ${hide}% -30% -4%)`,
        WebkitClipPath: p >= 0.999 ? undefined : `inset(-30% ${hide}% -30% -4%)`,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      <Tex size={size} color={color}>
        {tex}
      </Tex>
    </span>
  );
};

/** Accolade SVG tracée progressivement (0→1) sous un terme. */
export const Brace: React.FC<{
  progress: number;
  color: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}> = ({ progress, color, strokeWidth = 2.4, style }) => {
  const p = clamp01(progress);
  return (
    <svg
      width="100%"
      height={12}
      viewBox="0 0 100 12"
      preserveAspectRatio="none"
      style={{ display: 'block', overflow: 'visible', pointerEvents: 'none', ...style }}
    >
      <path
        d="M 1.5 1 Q 1.5 8 11 8 L 45 8 Q 50 8 50 11 Q 50 8 55 8 L 89 8 Q 98.5 8 98.5 1"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
        opacity={p > 0.002 ? 1 : 0}
      />
    </svg>
  );
};

/** Trait de soulignement qui se dessine de gauche à droite. */
export const Underline: React.FC<{
  progress: number;
  color: string;
  height?: number;
  style?: React.CSSProperties;
}> = ({ progress, color, height = 3, style }) => (
  <div
    style={{
      position: 'absolute',
      height,
      backgroundColor: color,
      borderRadius: height,
      transformOrigin: '0% 50%',
      transform: `scaleX(${clamp01(progress)})`,
      opacity: progress > 0.002 ? 1 : 0,
      pointerEvents: 'none',
      ...style,
    }}
  />
);

/** Rature animée (terme contraint à zéro). */
export const Strike: React.FC<{
  progress: number;
  color: string;
  height?: number;
  style?: React.CSSProperties;
}> = ({ progress, color, height = 3, style }) => (
  <div
    style={{
      position: 'absolute',
      height,
      backgroundColor: color,
      borderRadius: height,
      width: `${clamp01(progress) * 100}%`,
      opacity: progress > 0.002 ? 1 : 0,
      pointerEvents: 'none',
      ...style,
    }}
  />
);
