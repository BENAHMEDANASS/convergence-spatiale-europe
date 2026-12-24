import React from 'react';
import { useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT, mix } from '../anim';
import { Kicker, easeAt } from '../components/Cine';
import { EuropeMap, clampCam } from '../components/EuropeMap';
import { Glow, Shot } from '../components/Stage';
import { useGeo } from '../geo/useGeo';
import { C, F, M, editorialAccent, mapTextShadow, rgba, tabNum } from '../theme';

const DUR = 450;

const TAKEAWAYS: {
  n: string;
  title: string;
  detail: string;
  accent: string;
  big: boolean;
}[] = [
  {
    n: '01',
    title: 'Convergence conditionnelle confirmée',
    detail: 'SDM : 5,81 % / an',
    accent: C.goldBright,
    big: true,
  },
  {
    n: '02',
    title: 'Débordements majeurs',
    detail: 'Investissement ×6,0',
    accent: C.gold,
    big: true,
  },
  {
    n: '03',
    title: 'Limites',
    detail: 'Éducation/R&D non signif. · robustesse GNS',
    accent: C.inkSoft,
    big: false,
  },
];

/**
 * Clôture : silhouette européenne assombrie, trois enseignements cinétiques
 * puis le mot de remerciement. Plein cadre, aucun bandeau, aucune carte.
 */
export const Conclusion: React.FC = () => {
  const frame = useCurrentFrame();
  const geo = useGeo();

  const mainOut = 1 - easeAt(frame, 280, 20, EASE_INOUT);
  const finalIn = easeAt(frame, 288, 36, EASE_OUT);
  const finalLine = easeAt(frame, 318, 30, EASE_INOUT);
  const finalSub = easeAt(frame, 330, 28, EASE_OUT);
  const finalMeta = easeAt(frame, 344, 28, EASE_OUT);
  const mapIn = easeAt(frame, 0, 40, EASE_INOUT);
  const drift = easeAt(frame, 0, DUR, EASE_INOUT);
  const breath = 0.5 + 0.5 * Math.sin(frame / 32);

  const cam = clampCam({
    fx: 500,
    fy: mix(510, 500, drift),
    zoom: mix(1.075, 1.0, drift),
  });

  return (
    <Shot duration={DUR} fadeIn={10} fadeOut={18} glowCyan={1.0} glowGold={1.1} glowCoral={0.15}>
      {/* Silhouette européenne très assombrie, dérive lente */}
      {geo && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: mapIn * (0.64 - 0.2 * finalIn),
          }}
        >
          <EuropeMap
            geo={geo}
            x={180}
            y={-150}
            size={1420}
            cam={cam}
            idPrefix="concl"
            background="transparent"
            showGraticule
            graticuleColor={C.cyan}
            graticuleOpacity={0.045}
            defaultFill="#0E1726"
            regionStyle={(id) => {
              const r = geo.byId[id];
              const shimmer = 0.5 + 0.5 * Math.sin(frame / 48 + (r?.x ?? 0) * 0.011 + (r?.y ?? 0) * 0.008);
              return {
                fill: shimmer > 0.62 ? '#101B2D' : '#0D1624',
                opacity: 0.92,
              };
            }}
            regionStroke={rgba(C.cyan, 0.28)}
            regionStrokeWidth={0.95}
            regionStrokeOpacity={0.58}
          />
        </div>
      )}

      {/* Voile de lecture renforcé à gauche pour les trois enseignements */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(9,14,24,0.98) 0%, rgba(9,14,24,0.92) 40%, rgba(9,14,24,0.62) 64%, rgba(9,14,24,0.16) 86%, rgba(9,14,24,0) 100%)',
          opacity: 1 - finalIn,
          pointerEvents: 'none',
        }}
      />
      {/* Voile de clôture */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(920px 500px at 50% 50%, rgba(9,14,24,0.72) 0%, rgba(9,14,24,0.88) 62%, rgba(9,14,24,0.96) 100%)',
          opacity: finalIn,
          pointerEvents: 'none',
        }}
      />

      {/* ─────────────── Enseignements ─────────────── */}
      <div style={{ position: 'absolute', inset: 0, opacity: mainOut, textShadow: mapTextShadow }}>
        <div style={{ position: 'absolute', left: M + 12, top: 50, opacity: easeAt(frame, 2, 22, EASE_OUT) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ width: 38, height: 2.5, background: C.gold }} />
            <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
              CONCLUSION · TROIS ENSEIGNEMENTS
            </Kicker>
          </div>
          <div
            style={{
              marginTop: 14,
              fontFamily: F.sans,
              fontSize: 60,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
              color: C.ink,
              transform: `translateY(${(1 - easeAt(frame, 4, 24, EASE_OUT)) * 14}px)`,
            }}
          >
            Ce qu'il faut <span style={editorialAccent(C.goldBright)}>retenir</span>
          </div>
        </div>

        {TAKEAWAYS.map((t, i) => {
          const start = 18 + i * 28;
          const p = easeAt(frame, start, 26, EASE_OUT);
          const detailP = easeAt(frame, start + 8, 26, EASE_OUT);
          const lineP = easeAt(frame, start + 4, 30, EASE_INOUT);
          const top = 258 + i * 198;
          return (
            <div key={t.n} style={{ position: 'absolute', left: M + 12, top, width: 1460, opacity: 1 }}>
              {/* Filet de séparation */}
              {i > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: -30,
                    width: 1260,
                    height: 1,
                    background: `linear-gradient(90deg, rgba(203,213,225,0.28) 0%, rgba(203,213,225,0.14) 64%, rgba(203,213,225,0) 100%)`,
                    transformOrigin: '0% 50%',
                    transform: `scaleX(${lineP})`,
                  }}
                />
              )}

              {/* Numéro + trait d'accent */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 4,
                  width: 64,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 16}px)`,
                }}
              >
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 23,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    color: i === 2 ? C.inkSoft : t.accent,
                    ...tabNum,
                  }}
                >
                  {t.n}
                </div>
                <div
                  style={{
                    width: 36,
                    height: 3.5,
                    marginTop: 12,
                    borderRadius: 4,
                    background: i === 2 ? C.muted : t.accent,
                    transformOrigin: '0% 50%',
                    transform: `scaleX(${p})`,
                  }}
                />
              </div>

              {/* Contenu */}
              <div style={{ position: 'absolute', left: 86, top: 0, width: 1360 }}>
                <div
                  style={{
                    fontFamily: F.sans,
                    fontSize: 39,
                    fontWeight: 620,
                    letterSpacing: '-0.015em',
                    lineHeight: 1.16,
                    color: C.ink,
                    opacity: p,
                    transform: `translateY(${(1 - p) * 18}px)`,
                  }}
                >
                  {t.title}
                </div>
                <div
                  style={{
                    marginTop: t.big ? 8 : 12,
                    fontFamily: F.sans,
                    fontSize: t.big ? 84 : 46,
                    fontWeight: t.big ? 700 : 540,
                    letterSpacing: t.big ? '-0.022em' : '-0.01em',
                    lineHeight: 1.08,
                    color: i === 2 ? C.inkSoft : t.accent,
                    opacity: detailP,
                    transform: `translateY(${(1 - detailP) * 22}px)`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ─────────────── Merci de votre attention ─────────────── */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: finalIn,
          pointerEvents: 'none',
          textShadow: mapTextShadow,
        }}
      >
        <Glow x={520} y={318} w={880} h={360} color="rgba(240,195,109,0.16)" opacity={finalIn} />
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 306,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transform: `translateY(${(1 - finalIn) * 24}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ width: 42 * finalLine, height: 2.5, background: C.gold }} />
            <Kicker size={22} color={C.inkSoft} style={{ letterSpacing: '0.16em', fontWeight: 680 }}>
              CONVERGENCE SPATIALE · UNION EUROPÉENNE · 2001–2021
            </Kicker>
            <div style={{ width: 42 * finalLine, height: 2.5, background: C.gold }} />
          </div>

          <div
            style={{
              marginTop: 34,
              fontFamily: F.sans,
              fontSize: 112,
              fontWeight: 700,
              letterSpacing: '-0.024em',
              lineHeight: 1.06,
              color: C.ink,
              whiteSpace: 'nowrap',
            }}
          >
            Merci de votre{' '}
            <span style={{ ...editorialAccent(C.goldBright), fontSize: 122 }}>
              attention
            </span>
          </div>

          <div
            style={{
              marginTop: 32,
              width: 116,
              height: 3.5,
              borderRadius: 4,
              background: `linear-gradient(90deg, ${C.goldBright}, ${C.gold})`,
              transformOrigin: '50% 50%',
              transform: `scaleX(${finalLine})`,
            }}
          />

          <div
            style={{
              marginTop: 34,
              fontFamily: F.sans,
              fontSize: 31,
              fontWeight: 540,
              letterSpacing: '-0.008em',
              color: C.ink,
              opacity: finalSub,
              transform: `translateY(${(1 - finalSub) * 12}px)`,
            }}
          >
            Travaux pratiques d'économétrie spatiale — INSEA, 2025–2026 · Pr. Ilyes Boumahdi
          </div>
          <div
            style={{
              marginTop: 14,
              fontFamily: F.sans,
              fontSize: 23,
              fontWeight: 500,
              letterSpacing: '0.01em',
              color: C.inkSoft,
              opacity: finalMeta,
              ...tabNum,
            }}
          >
            236 régions NUTS-2 · 21 années · 4 956 observations · 8 modèles · B = 2 000 tirages
          </div>
        </div>
      </div>
    </Shot>
  );
};
