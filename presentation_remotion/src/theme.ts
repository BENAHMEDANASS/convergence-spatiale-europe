// Direction artistique : film éditorial académique haute lisibilité (projecteur de salle / INSEA).
// Ardoise profonde #090E18, blanc pur #FFFFFF, or champagne lumineux #F0C36D,
// bleu acier clair #8EC0E4, brique claire #E07D7D — contraste renforcé partout.

import type React from 'react';

export const WIDTH = 1920;
export const HEIGHT = 1080;
export const FPS = 30;

/** Marge de sécurité horizontale (>= 80 px). */
export const M = 96;
export const CONTENT_W = WIDTH - 2 * M; // 1728

export const C = {
  bg: '#090E18',
  bgGlow: '#101928',
  bgDeep: '#0C1320',
  surface: '#111B2B',

  // Hiérarchie de texte à fort contraste pour vidéoprojecteur en salle
  ink: '#FFFFFF',
  inkSoft: '#E5ECF6',
  muted: '#CBD5E1',
  faint: '#94A3B8',
  ghost: '#566882',
  rule: '#243247',
  grid: '#162133',

  // Deux accents principaux lumineux mais sobres + un rouge sémantique lisible
  gold: '#F0C36D',
  goldBright: '#FCE2A6',
  goldDim: '#C29849',
  cyan: '#8EC0E4',
  cyanDeep: '#6FA3CA',
  coral: '#E07D7D',
  violet: '#B8CAE0',
  emerald: '#F0C36D',

  // Alias hérités (composants partagés)
  paper: '#111B2B',
  blue: '#8EC0E4',
  red: '#E07D7D',
  amber: '#F0C36D',
  amberInk: '#F0C36D',
  amberSoft: 'rgba(240,195,109,0.14)',
  blueSoft: 'rgba(142,192,228,0.14)',
  redSoft: 'rgba(224,125,125,0.14)',
  violetSoft: 'rgba(184,202,224,0.14)',
  green: '#F0C36D',
  greenSoft: 'rgba(240,195,109,0.14)',
} as const;

export const F = {
  sans: '"Plus Jakarta Sans", "Inter", "Segoe UI", sans-serif',
  serif: '"Newsreader", Georgia, "Times New Roman", serif',
  mono: '"IBM Plex Mono", "Inter", "Consolas", monospace',
} as const;

/** Options typographiques pour les chiffres tabulaires (alignés et nets). */
export const tabNum = {
  fontVariantNumeric: 'tabular-nums',
  fontFeatureSettings: '"tnum" 1, "cv11" 1',
} as const;

/** Ombre portée sombre ultra-nette (aucun halo coloré) pour détacher le texte de la carte. */
export const mapTextShadow = '0 3px 20px rgba(4, 8, 15, 0.92), 0 1px 4px rgba(4, 8, 15, 0.95)';

/** Style éditorial en italique serif pour les mots-clés mis en valeur dans les titres. */
export const editorialAccent = (color: string = C.goldBright): React.CSSProperties => ({
  fontFamily: F.serif,
  fontStyle: 'italic',
  fontWeight: 520,
  fontSize: '1.08em',
  letterSpacing: '-0.008em',
  color,
});

export const TYPE = {
  hero: { fontWeight: 700, letterSpacing: '-0.024em', lineHeight: 1.06 },
  display: { fontWeight: 680, letterSpacing: '-0.022em', lineHeight: 1.08 },
  headline: { fontWeight: 660, letterSpacing: '-0.018em', lineHeight: 1.12 },
  accent: { fontFamily: F.serif, fontStyle: 'italic' as const, fontWeight: 520, letterSpacing: '-0.008em', lineHeight: 1.06 },
  stat: { fontWeight: 680, letterSpacing: '-0.025em', lineHeight: 1.04 },
  kicker: { fontWeight: 680, letterSpacing: '0.14em', lineHeight: 1.3 },
  label: { fontWeight: 600, letterSpacing: '0.01em', lineHeight: 1.3 },
} as const;

/** Convertit un hex #RRGGBB en rgba(). */
export const rgba = (hex: string, a: number): string => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
};
