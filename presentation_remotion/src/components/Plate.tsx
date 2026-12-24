import React from 'react';
import { Img, staticFile, useCurrentFrame, interpolate } from 'remotion';
import { EASE_OUT, mix, useEase, useSettle } from '../anim';
import { C, F } from '../theme';

type PlateProps = {
  src: string;
  x: number;
  y: number;
  width: number;
  /** ratio largeur / hauteur de l'image source */
  aspect: number;
  delay?: number;
  fig?: string;
  caption?: string;
  /** zoom lent type Ken Burns (échelle de départ → arrivée) */
  kenBurns?: { from: number; to: number; duration: number };
  border?: boolean;
  /**
   * Marge blanche intérieure (px). Le zoom Ken Burns se déploie dans cette
   * marge : les titres, légendes et sources internes aux figures R ne sont
   * jamais rognés. Pour un zoom maximal `s`, il faut `padding >= innerW·(s−1)/2`.
   */
  padding?: number;
};

/**
 * « Planche » blanche contenant une figure R (fond blanc d'origine).
 * L'image est posée sur une carte papier bordée, avec légende FIG. en monospace.
 */
export const Plate: React.FC<PlateProps> = ({
  src,
  x,
  y,
  width,
  aspect,
  delay = 0,
  fig,
  caption,
  kenBurns,
  border = true,
  padding = 24,
}) => {
  const frame = useCurrentFrame();
  const innerW = width - padding * 2;
  const innerH = innerW / aspect;
  const height = innerH + padding * 2;
  const enter = useEase(delay, 26, EASE_OUT);
  const settle = useSettle(delay, { damping: 32, stiffness: 110, mass: 0.9 });
  const captionOpacity = useEase(delay + 12, 20, EASE_OUT);

  // Zoom borné par la marge blanche : aucun texte de la figure n'est coupé.
  const maxSafe = 1 + (padding * 2 - 2) / innerW;
  const kbT = kenBurns
    ? interpolate(frame, [delay + 6, delay + 6 + kenBurns.duration], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;
  const rawScale = kenBurns ? mix(kenBurns.from, kenBurns.to, kbT) : 1;
  const scale = Math.min(rawScale, maxSafe);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        opacity: enter,
        transform: `translateY(${(1 - settle) * 26}px)`,
      }}
    >
      <div
        style={{
          position: 'relative',
          width,
          height,
          backgroundColor: C.paper,
          borderRadius: 8,
          border: border ? `1px solid ${C.rule}` : 'none',
          overflow: 'hidden',
        }}
      >
        <Img
          src={staticFile(src)}
          style={{
            position: 'absolute',
            left: padding,
            top: padding,
            width: innerW,
            height: innerH,
            display: 'block',
            objectFit: 'contain',
            transform: `scale(${scale})`,
            transformOrigin: '50% 50%',
          }}
        />
      </div>
      {(fig || caption) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 12,
            marginTop: 14,
            fontFamily: F.mono,
            fontSize: 15,
            lineHeight: 1.35,
            color: C.muted,
            opacity: captionOpacity,
          }}
        >
          {fig && (
            <span style={{ color: C.ink, fontWeight: 600, letterSpacing: 1.2, whiteSpace: 'nowrap' }}>{fig}</span>
          )}
          {caption && <span style={{ minWidth: 0 }}>{caption}</span>}
        </div>
      )}
    </div>
  );
};
