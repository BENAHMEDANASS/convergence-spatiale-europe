import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT, clamp01, mix } from '../anim';
import { Chip, Kicker, easeAt } from '../components/Cine';
import { EuropeMap, clampCam, focusCam, type MapEdge, type MapDot, type MapRipple } from '../components/EuropeMap';
import { Shot } from '../components/Stage';
import { useGeo } from '../geo/useGeo';
import { C, F, M, editorialAccent, mapTextShadow, rgba } from '../theme';

const MAP_SIZE = 1240;
const MAP_X = 690;
const MAP_Y = -80;

/**
 * Ouverture cinématographique : le vide, puis l'Europe NUTS-2 réelle (236 régions)
 * se dessine en contours cyan, le graphe réel des k = 5 plus proches voisins
 * (713 arêtes) pulse en or, et le titre se lève en deux temps.
 */
export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const geo = useGeo();

  const camIn = easeAt(frame, 0, 110, EASE_INOUT);
  const drift = easeAt(frame, 90, 180, EASE_INOUT);
  const cam = clampCam({
    fx: 500,
    fy: mix(500, 520, drift),
    zoom: mix(1.12, 1.0, camIn) + 0.025 * drift,
  });

  const line1 = easeAt(frame, 18, 34, EASE_OUT);
  const line2 = easeAt(frame, 32, 36, EASE_OUT);
  const subP = easeAt(frame, 54, 28, EASE_OUT);
  const ruleP = easeAt(frame, 44, 30, EASE_OUT);
  const pillP = easeAt(frame, 72, 26, EASE_OUT);
  const legendP = easeAt(frame, 104, 26, EASE_OUT);
  const fadeOutTitle = 1 - easeAt(frame, 246, 22, EASE_INOUT);

  if (!geo) return <Shot duration={270} fadeIn={0} fadeOut={12} />;

  const outline = (id: string) => {
    const idx = geo.regions.findIndex((r) => r.id === id);
    return clamp01((frame - 5 - idx * 0.22) / 28);
  };

  const edgesOn = clamp01((frame - 58) / 70);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 11);
  const edgeProgress = (i: number) => clamp01((frame - 52 - (i % 100) * 0.78) / 24);

  const mainEdges: MapEdge[] = geo.edges.map((e, i) => {
    const p = edgeProgress(i);
    const shimmer = 0.5 + 0.5 * Math.sin(frame / 13 + i * 0.37);
    return {
      ax: e.ax,
      ay: e.ay,
      bx: e.bx,
      by: e.by,
      color: C.gold,
      width: 1.05,
      opacity: p * (0.12 + 0.20 * shimmer) * edgesOn,
      progress: p,
    };
  });

  const haloEdges: MapEdge[] = geo.edges
    .filter((_, i) => i % 3 === 0)
    .map((e, i) => {
      const p = edgeProgress(i * 3);
      return {
        ax: e.ax,
        ay: e.ay,
        bx: e.bx,
        by: e.by,
        color: C.goldBright,
        width: 4.2,
        opacity: p * 0.055 * edgesOn,
        progress: p,
      };
    });

  // Points lumineux qui parcourent les arêtes réelles du graphe k = 5.
  const flying: MapDot[] = [];
  if (frame > 96) {
    geo.edges.forEach((e, i) => {
      if (i % 11 !== 0) return;
      const t = (frame * 0.013 + i * 0.137) % 1;
      flying.push({
        x: mix(e.ax, e.bx, t),
        y: mix(e.ay, e.by, t),
        r: 2.5 + 0.8 * Math.sin(frame / 8 + i),
        color: i % 3 === 0 ? C.cyan : C.goldBright,
        opacity: Math.sin(Math.PI * t) * 0.9 * edgesOn,
      });
    });
  }

  // Halo pulsé autour de quelques régions réelles (Luxembourg, Irlande, Bucarest).
  const ripples: MapRipple[] = [];
  if (frame > 90) {
    ['LU00', 'IE05', 'RO32', 'NL32', 'BG31'].forEach((id, j) => {
      const r = geo.byId[id];
      if (!r) return;
      for (let k = 0; k < 2; k++) {
        const phase = ((frame - 90) / 96 + j * 0.19 + k * 0.5) % 1;
        ripples.push({
          x: r.x,
          y: r.y,
          r: 8 + phase * 44,
          color: j === 0 ? C.gold : C.cyan,
          opacity: (1 - phase) * 0.42 * edgesOn,
          width: 1.8,
        });
      }
    });
  }

  const mapIn = easeAt(frame, 0, 22, EASE_OUT);

  return (
    <Shot duration={270} fadeIn={0} fadeOut={12} glowCyan={1.1} glowGold={1.0}>
      {/* Carte plein cadre, poussée lente */}
      <AbsoluteFill style={{ opacity: mapIn }}>
        <div>
          <EuropeMap
            geo={geo}
            x={MAP_X}
            y={MAP_Y}
            size={MAP_SIZE}
            cam={cam}
            idPrefix="intro"
            background="transparent"
            showGraticule
            graticuleColor={C.cyan}
            graticuleOpacity={0.07}
            defaultFill="#0E1725"
            regionStyle={(id) => {
              const r = geo.byId[id];
              const highlight = ['LU00'].includes(id) ? 1 : 0;
              const per = 0.5 + 0.5 * Math.sin(frame / 38 + (r?.x ?? 0) * 0.01);
              return {
                fill: highlight ? '#1A293D' : mixColorDark('#0E1726', '#172A42', per * 0.8),
                opacity: 0.94,
              };
            }}
            regionStroke={rgba(C.cyan, 0.55)}
            regionStrokeWidth={1.15}
            regionStrokeOpacity={0.86}
            regionOutline={outline}
            regionFillOpacity={(id) => clamp01(outline(id) * 1.15)}
            edges={[...haloEdges, ...mainEdges]}
            ripples={ripples}
            dots={flying}
            style={{
            }}
          />
        </div>
      </AbsoluteFill>

      {/* Voile gauche renforcé pour une lisibilité parfaite du titre */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(90deg, rgba(9,14,24,0.98) 0%, rgba(9,14,24,0.94) 30%, rgba(9,14,24,0.72) 48%, rgba(9,14,24,0) 68%)',
          opacity: fadeOutTitle,
        }}
      />
      {/* Vignettage bas doux */}
      <AbsoluteFill
        style={{
          background: 'linear-gradient(0deg, rgba(9,14,24,0.84) 0%, rgba(9,14,24,0) 36%)',
        }}
      />

      {/* Bloc titre */}
      <div style={{ position: 'absolute', left: 112, top: 236, width: 1040, opacity: fadeOutTitle, textShadow: mapTextShadow }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, opacity: easeAt(frame, 8, 22, EASE_OUT) }}>
          <div
            style={{
              width: 46 * ruleP,
              height: 2.5,
              background: C.gold,
            }}
          />
          <Kicker size={23} color={C.cyan} style={{ letterSpacing: '0.16em', fontWeight: 680 }}>
            PANEL EU-27 · ANALYSE SPATIALE
          </Kicker>
        </div>

        <div style={{ marginTop: 30, overflow: 'hidden' }}>
          <div
            style={{
              fontFamily: F.sans,
              fontSize: 134,
              fontWeight: 700,
              letterSpacing: '-0.025em',
              lineHeight: 1.05,
              color: C.ink,
              transform: `translateY(${(1 - line1) * 108}%)`,
            }}
          >
            Convergence
          </div>
        </div>
        <div style={{ marginTop: 0, overflow: 'hidden', paddingBottom: 14, paddingTop: 2 }}>
          <div
            style={{
              ...editorialAccent(C.goldBright),
              fontSize: 152,
              lineHeight: 1.02,
              transform: `translateY(${(1 - line2) * 112}%)`,
            }}
          >
            spatiale
          </div>
        </div>

        <div
          style={{
            marginTop: 22,
            fontFamily: F.sans,
            fontSize: 38,
            fontWeight: 520,
            letterSpacing: '-0.008em',
            color: C.inkSoft,
            opacity: subP,
            transform: `translateY(${(1 - subP) * 16}px)`,
          }}
        >
          Union européenne <span style={{ color: C.gold, margin: '0 12px' }}>·</span> 2001–2021
        </div>

        <div
          style={{
            marginTop: 34,
            opacity: pillP,
            transform: `translateY(${(1 - pillP) * 16}px)`,
            textShadow: 'none',
          }}
        >
          <Chip
            size={25}
            color={C.ink}
            bg="rgba(9,15,26,0.88)"
            border="rgba(255,255,255,0.26)"
            style={{
              padding: '13px 26px',
              fontWeight: 600,
              backdropFilter: 'blur(16px)',
              gap: 13,
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 10,
                background: C.goldBright,
                opacity: 0.78 + 0.22 * Math.sin(frame / 9),
              }}
            />
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>236 régions</span>
            <span style={{ color: C.muted }}>·</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>4 956 observations</span>
          </Chip>
        </div>
      </div>

      {/* Légende nette du graphe réel */}
      <div
        style={{
          position: 'absolute',
          right: M + 10,
          bottom: 72,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          opacity: legendP,
          transform: `translateY(${(1 - legendP) * 12}px)`,
          textShadow: mapTextShadow,
        }}
      >
        <svg width={64} height={16} viewBox="0 0 64 16">
          <line x1={2} y1={8} x2={62} y2={8} stroke={C.gold} strokeWidth={2.4} strokeOpacity={0.5} />
          <line
            x1={2}
            y1={8}
            x2={50}
            y2={8}
            stroke={C.goldBright}
            strokeWidth={2.4}
            strokeDasharray="0.5 9"
            strokeLinecap="round"
          />
        </svg>
        <span style={{ fontFamily: F.sans, fontSize: 25, color: C.ink, fontWeight: 560 }}>
          Voisinage <span style={{ color: C.goldBright, fontWeight: 700 }}>k = 5</span>
        </span>
        <span style={{ fontFamily: F.sans, fontSize: 25, color: C.muted }}>·</span>
        <span style={{ fontFamily: F.sans, fontSize: 25, color: C.inkSoft, fontWeight: 500 }}>713 arêtes réelles</span>
      </div>

      {/* Halo chaud derrière la carte (pulsation très lente) */}
      <div
        style={{
          position: 'absolute',
          right: 20,
          top: 200,
          width: 900,
          height: 700,
          background: `radial-gradient(closest-side, ${rgba(C.gold, 0.07 + 0.03 * pulse)}, rgba(0,0,0,0))`,
          pointerEvents: 'none',
          mixBlendMode: 'screen',
        }}
      />
    </Shot>
  );
};

/** Interpolation sombre de deux teintes (sans dépendance supplémentaire). */
const mixColorDark = (a: string, b: string, t: number): string => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 255;
  const ag = (pa >> 8) & 255;
  const ab = pa & 255;
  const br = (pb >> 16) & 255;
  const bg = (pb >> 8) & 255;
  const bb = pb & 255;
  const k = clamp01(t);
  return `rgb(${Math.round(mix(ar, br, k))},${Math.round(mix(ag, bg, k))},${Math.round(mix(ab, bb, k))})`;
};
