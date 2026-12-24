import React from 'react';
import { C, F } from '../theme';

/** Petite étiquette monospace en capitales (surtitre de bloc). */
export const Label: React.FC<{ children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties }> = ({
  children,
  color = C.amberInk,
  size = 16,
  style,
}) => (
  <div
    style={{
      fontFamily: F.mono,
      fontSize: size,
      fontWeight: 600,
      letterSpacing: 2.2,
      textTransform: 'uppercase',
      color,
      lineHeight: 1.3,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Flèche fine (SVG, pour éviter les glyphes manquants hors KaTeX). */
export const Arrow: React.FC<{ width?: number; color?: string; style?: React.CSSProperties; strokeWidth?: number }> = ({
  width = 44,
  color = C.faint,
  style,
  strokeWidth = 2.2,
}) => (
  <svg width={width} height={16} viewBox="0 0 44 16" fill="none" style={{ display: 'block', flexShrink: 0, ...style }}>
    <path d="M1 8H42M42 8L34 2M42 8L34 14" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Pastille de statut (Confirmée / Rejeté / Non rejeté). */
export const Pill: React.FC<{
  children: React.ReactNode;
  bg: string;
  color: string;
  border?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, bg, color, border, size = 18, style }) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: '6px 14px',
      borderRadius: 999,
      backgroundColor: bg,
      color,
      border: border ? `1px solid ${border}` : 'none',
      fontFamily: F.mono,
      fontSize: size,
      fontWeight: 600,
      letterSpacing: 0.6,
      whiteSpace: 'nowrap',
      lineHeight: 1.2,
      ...style,
    }}
  >
    {children}
  </span>
);

/** Carte papier blanche (conteneur de bloc). */
export const Card: React.FC<{
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  accent?: string;
}> = ({ x, y, w, h, children, style, accent }) => (
  <div
    style={{
      position: x !== undefined || y !== undefined ? 'absolute' : 'relative',
      left: x,
      top: y,
      width: w,
      height: h,
      backgroundColor: C.paper,
      border: `1px solid ${C.rule}`,
      borderRadius: 8,
      borderLeft: accent ? `4px solid ${accent}` : `1px solid ${C.rule}`,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Croix / tiret de restriction pour le tableau des spécifications. */
export const ParamMark: React.FC<{ active: boolean; color: string }> = ({ active, color }) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: active ? color : 'transparent',
      border: active ? `2px solid ${color}` : `2px dashed ${C.faint}`,
    }}
  />
);
