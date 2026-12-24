import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT, useEase } from '../anim';
import { C, CONTENT_W, F, HEIGHT, M, WIDTH } from '../theme';

type SceneFrameProps = {
  index: number;
  total: number;
  kicker: string;
  title: string;
  subtitle?: string;
  source?: string;
  children: React.ReactNode;
};

/**
 * Gabarit commun à toutes les scènes :
 *  - bandeau supérieur (kicker, règle, titre, sous-titre)
 *  - zone de contenu libre (coordonnées absolues 1920×1080)
 *  - pied de page (source + rappel du projet)
 * Marges de sécurité : 88 px à gauche/droite, contenu entre y = 246 et y = 1004.
 */
export const SceneFrame: React.FC<SceneFrameProps> = ({ index, total, kicker, title, source, children }) => {
  const frame = useCurrentFrame();
  const ruleW = useEase(4, 34, EASE_OUT) * 96;
  const chrome = useEase(0, 16, EASE_OUT);
  const titleIn = useEase(6, 26, EASE_OUT);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily: F.sans, color: C.ink }}>
      {/* Trame de fond très discrète : lignes verticales façon papier millimétré */}
      <AbsoluteFill style={{ opacity: 0.55 }}>
        <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          {Array.from({ length: 15 }).map((_, i) => (
            <line
              key={i}
              x1={M + i * (CONTENT_W / 14)}
              x2={M + i * (CONTENT_W / 14)}
              y1={0}
              y2={HEIGHT}
              stroke={C.grid}
              strokeWidth={1}
              opacity={0.35}
            />
          ))}
        </svg>
      </AbsoluteFill>

      {/* Bandeau supérieur */}
      <div
        style={{
          position: 'absolute',
          left: M,
          top: 40,
          height: 26,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          opacity: chrome,
        }}
      >
        <div style={{ width: 10, height: 10, backgroundColor: C.amber }} />
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 16,
            fontWeight: 500,
            letterSpacing: 2.6,
            color: C.inkSoft,
            textTransform: 'uppercase',
          }}
        >
          {kicker}
        </span>
      </div>
      <div
        style={{
          position: 'absolute',
          right: M,
          top: 40,
          height: 26,
          display: 'flex',
          alignItems: 'center',
          fontFamily: F.mono,
          fontSize: 16,
          letterSpacing: 1.4,
          color: C.muted,
          opacity: chrome,
        }}
      >
        <span style={{ color: C.ink, fontWeight: 600 }}>{String(index).padStart(2, '0')}</span>
        <span style={{ margin: '0 8px', color: C.faint }}>/</span>
        <span>{String(total).padStart(2, '0')}</span>
      </div>

      {/* Règle + trait d'accent animé */}
      <div style={{ position: 'absolute', left: M, top: 80, width: CONTENT_W, height: 1, backgroundColor: C.rule }} />
      <div style={{ position: 'absolute', left: M, top: 79, width: ruleW, height: 3, backgroundColor: C.ink }} />

      {/* Titre */}
      <div
        style={{
          position: 'absolute',
          left: M,
          top: 100,
          width: CONTENT_W,
          fontSize: 52,
          lineHeight: 1.08,
          fontWeight: 800,
          letterSpacing: -1.4,
          color: C.ink,
          opacity: titleIn,
          transform: `translateY(${(1 - titleIn) * 16}px)`,
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </div>

      {/* Contenu */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: WIDTH, height: HEIGHT }}>{children}</div>

      {/* Pied de page */}
      <div style={{ position: 'absolute', left: M, top: 1018, width: CONTENT_W, height: 1, backgroundColor: C.rule }} />
      <div
        style={{
          position: 'absolute',
          left: M,
          top: 1030,
          fontFamily: F.mono,
          fontSize: 14,
          lineHeight: 1.3,
          color: C.muted,
          letterSpacing: 0.2,
          opacity: chrome,
          maxWidth: 1400,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {source}
      </div>
      <div
        style={{
          position: 'absolute',
          right: M,
          top: 1030,
          fontFamily: F.mono,
          fontSize: 14,
          color: C.faint,
          letterSpacing: 1.2,
          opacity: chrome,
        }}
      >
        INSEA · 2025–2026
      </div>
    </AbsoluteFill>
  );
};

/** Barre de progression globale, dessinée au-dessus des scènes. */
export const GlobalProgress: React.FC<{ frames: number; duration: number }> = ({ frames, duration }) => {
  const p = Math.max(0, Math.min(1, frames / Math.max(1, duration - 1)));
  return (
    <div style={{ position: 'absolute', left: 0, top: HEIGHT - 8, width: WIDTH, height: 8, backgroundColor: C.grid }}>
      <div style={{ width: WIDTH * p, height: 8, backgroundColor: C.ink }} />
    </div>
  );
};

/** Transition d'entrée/sortie douce pour les « beats » internes à une scène. */
export const Beat: React.FC<{
  from: number;
  to: number;
  fadeIn?: number;
  fadeOut?: number;
  children: React.ReactNode;
}> = ({ from, to, fadeIn = 10, fadeOut = 14, children }) => {
  const frame = useCurrentFrame();
  if (frame < from - 1 || frame > to + fadeOut) return null;
  const tin = Math.max(0, Math.min(1, (frame - from + 1) / fadeIn));
  const tout = Math.max(0, Math.min(1, (to + fadeOut - frame) / fadeOut));
  const opacity = Math.min(tin, tout);
  return (
    <div style={{ position: 'absolute', inset: 0, opacity, pointerEvents: 'none' }}>
      {children}
    </div>
  );
};

/** Règle horizontale animée (croissance depuis la gauche). */
export const GrowRule: React.FC<{
  delay?: number;
  duration?: number;
  width: number;
  color?: string;
  height?: number;
  style?: React.CSSProperties;
}> = ({ delay = 0, duration = 28, width, color = C.ink, height = 1, style }) => {
  const p = useEase(delay, duration, EASE_INOUT);
  return <div style={{ width: width * p, height, backgroundColor: color, ...style }} />;
};
