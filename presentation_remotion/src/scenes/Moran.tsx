import React from 'react';
import { useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT, clamp01, mix } from '../anim';
import { Chip, DarkCallout, Kicker, easeAt, lin, pathFromPts, pointAt } from '../components/Cine';
import { WipeTex } from '../components/Manim';
import { Glow, Shot } from '../components/Stage';
import { Tex } from '../components/Tex';
import {
  EuropeMap,
  clampCam,
  focusCam,
  lerpCamLog,
  type Cam,
  type MapDot,
  type MapEdge,
  type MapRipple,
} from '../components/EuropeMap';
import { LISA, MORAN, MORAN_SERIES } from '../data';
import { useGeo } from '../geo/useGeo';
import { MORAN_SCATTER } from '../moranScatter';
import { C, F, M, editorialAccent, mapTextShadow, rgba, tabNum } from '../theme';

const DUR = 960;

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT A — équation de Moran écrite terme par terme (Manim)
   ═══════════════════════════════════════════════════════════════════════════ */

const Frac: React.FC<{
  num: React.ReactNode;
  den: React.ReactNode;
  width: number;
  barP: number;
}> = ({ num, den, width, barP }) => (
  <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', margin: '0 2px' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 26 }}>{num}</div>
    <div
      style={{
        width,
        height: 4.5,
        borderRadius: 4,
        background: C.ink,
        transformOrigin: '0% 50%',
        transform: `scaleX(${clamp01(barP)})`,
        opacity: barP > 0.002 ? 1 : 0,
      }}
    />
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, paddingTop: 28 }}>{den}</div>
  </div>
);

const BeatMoranEq: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame > 248) return null;
  const out = 1 - easeAt(frame, 230, 14, EASE_INOUT);
  const op = easeAt(frame, 4, 18, EASE_OUT) * out;
  const barN = easeAt(frame, 18, 20, EASE_INOUT);
  const barBig = easeAt(frame, 36, 26, EASE_INOUT);
  const wUnderline = easeAt(frame, 42, 26, EASE_INOUT);
  const legendP = easeAt(frame, 78, 26, EASE_OUT);
  const topP = easeAt(frame, 4, 22, EASE_OUT);

  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          top: 62,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          opacity: topP * out,
        }}
      >
        <div style={{ width: 38, height: 2.5, background: C.gold }} />
        <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
          I DE MORAN · AUTOCORRÉLATION SPATIALE GLOBALE
        </Kicker>
      </div>
      <div
        style={{
          position: 'absolute',
          right: M + 10,
          top: 62,
          fontFamily: F.sans,
          fontSize: 22,
          fontWeight: 520,
          color: C.muted,
          opacity: topP * out,
        }}
      >
        236 régions · k = 5 · 2021
      </div>

      <Glow x={960 - 170} y={340} w={340} h={300} color="rgba(223,180,100,0.16)" opacity={wUnderline * out} />

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 292,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: op,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          <WipeTex tex="I_t" size={102} delay={6} duration={22} rise={10} />
          <WipeTex tex="=" size={102} color={C.muted} delay={12} duration={20} rise={10} />
          <Frac
            width={74}
            barP={barN}
            num={<WipeTex tex="N" size={88} delay={16} duration={20} rise={10} />}
            den={<WipeTex tex="S_0" size={88} delay={22} duration={20} rise={10} />}
          />
          <WipeTex tex="\cdot" size={96} color={C.muted} delay={28} duration={20} rise={10} />
          <Frac
            width={628}
            barP={barBig}
            num={
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <WipeTex tex="\sum_i\sum_j" size={90} delay={32} duration={20} rise={10} />
                <span style={{ position: 'relative', display: 'inline-flex', paddingBottom: 12 }}>
                  <WipeTex tex="w_{ij}" size={96} color={C.gold} delay={38} duration={22} rise={10} />
                  <span
                    style={{
                      position: 'absolute',
                      left: 6,
                      right: 4,
                      bottom: 0,
                      height: 4,
                      borderRadius: 4,
                      background: C.gold,
                      transformOrigin: '0% 50%',
                      transform: `scaleX(${wUnderline})`,
                      opacity: wUnderline > 0.002 ? 1 : 0,
                    }}
                  />
                </span>
                <WipeTex tex="z_{i,t}\,z_{j,t}" size={92} color={C.cyan} delay={44} duration={22} rise={10} />
              </div>
            }
            den={<WipeTex tex="\sum_i z_{i,t}^2" size={92} color={C.cyan} delay={52} duration={22} rise={10} />}
          />
        </div>

        {/* Lexique sous l'équation */}
        <div
          style={{
            marginTop: 58,
            display: 'flex',
            alignItems: 'center',
            gap: 40,
            opacity: legendP,
            transform: `translateY(${(1 - legendP) * 12}px)`,
            fontFamily: F.sans,
            fontSize: 25,
            fontWeight: 520,
            color: C.inkSoft,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 11 }}>
            <Tex size={30} color={C.cyan}>{'z_{i,t}=x_{i,t}-\\bar{x}_t'}</Tex>
            <span style={{ color: C.inkSoft }}>variable centrée</span>
          </span>
          <span style={{ width: 5, height: 5, borderRadius: 5, background: C.ghost }} />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 11 }}>
            <Tex size={30} color={C.goldBright}>{'w_{ij}'}</Tex>
            <span style={{ color: C.inkSoft }}>poids du voisinage k = 5</span>
          </span>
          <span style={{ width: 5, height: 5, borderRadius: 5, background: C.ghost }} />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 11 }}>
            <Tex size={28} color={C.ink}>{'\\mathbb{E}[I]=-1/(N-1)=-0{,}0043'}</Tex>
            <span style={{ color: C.inkSoft }}>sous H₀</span>
          </span>
        </div>
      </div>

      {/* Formule matricielle nette en bas */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 786,
          textAlign: 'center',
          opacity: easeAt(frame, 96, 28, EASE_OUT) * out,
          fontFamily: F.sans,
          fontSize: 24,
          fontWeight: 500,
          color: C.muted,
        }}
      >
        <Tex size={29} color={C.inkSoft}>{'I_t=\\dfrac{N}{S_0}\\,\\dfrac{z_t^{\\top} W z_t}{z_t^{\\top} z_t}'}</Tex>
        <span style={{ marginLeft: 20 }}>où <Tex size={27} color={C.goldBright}>{'w_{ij}'}</Tex> est normalisé par ligne</span>
      </div>
    </>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT B — doubles courbes de Moran (2001–2021)
   ═══════════════════════════════════════════════════════════════════════════ */

const BX0 = 168;
const BX1 = 1752;
const BYT = 290;
const BYB = 890;
const BY_MIN = -0.06;
const BY_MAX = 0.94;
const BN = MORAN_SERIES.length - 1;

const byx = (i: number) => mix(BX0, BX1, i / BN);
const byy = lin(BY_MIN, BY_MAX, BYB, BYT);

const gdpPts: [number, number][] = MORAN_SERIES.map((d, i) => [byx(i), byy(d.lnGdp)]);
const groPts: [number, number][] = MORAN_SERIES.map((d, i) => [byx(i), byy(d.growth)]);
const gdpPath = pathFromPts(gdpPts);
const groPath = pathFromPts(groPts);
const idx2011 = MORAN_SERIES.findIndex((d) => d.year === 2011);
const idx2015 = MORAN_SERIES.findIndex((d) => d.year === 2015);
const yEI = byy(MORAN.EI);

const BeatMoranCurves: React.FC<{ lf: number }> = ({ lf }) => {
  if (lf < 0 || lf > 266) return null;
  const out = 1 - easeAt(lf, 250, 14, EASE_INOUT);
  const drawP = easeAt(lf, 28, 166, EASE_INOUT);
  const headP = easeAt(lf, 4, 20, EASE_OUT);
  const statsP = easeAt(lf, 10, 24, EASE_OUT);
  const axesP = easeAt(lf, 16, 24, EASE_OUT);
  const annP = easeAt(lf, 156, 26, EASE_OUT);
  const pulse = 0.5 + 0.5 * Math.sin(lf / 7);
  const [gdx, gdy] = pointAt(gdpPts, drawP);
  const [gcx, gcy] = pointAt(groPts, drawP);

  const reveal = (i: number, lag = 0) =>
    clamp01((drawP * BN - i + 0.4) / 0.8) * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(lf / 16 + i * 0.55 + lag)));

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: out }}>
      {/* En-tête */}
      <div style={{ position: 'absolute', left: M + 12, top: 54, opacity: headP }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 38, height: 2.5, background: C.gold }} />
          <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            I DE MORAN · 2001–2021
          </Kicker>
        </div>
        <div
          style={{
            marginTop: 14,
            fontFamily: F.sans,
            fontSize: 58,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            color: C.ink,
            transform: `translateY(${(1 - headP) * 14}px)`,
          }}
        >
          Deux intensités <span style={editorialAccent(C.goldBright)}>spatiales</span>
        </div>
      </div>

      {/* Blocs de statistiques */}
      <div style={{ position: 'absolute', left: 948, top: 56, display: 'flex', gap: 46, opacity: statsP, transform: `translateY(${(1 - statsP) * 12}px)` }}>
        <div style={{ width: 396 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <span style={{ width: 28, height: 3.5, borderRadius: 4, background: C.gold }} />
            <span style={{ fontFamily: F.sans, fontSize: 23, fontWeight: 600, color: C.ink }}>ln PIB/hab.</span>
          </div>
          <div
            style={{
              marginTop: 6,
              fontSize: 44,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
              color: C.goldBright,
              ...tabNum,
            }}
          >
            0,717 – 0,831
          </div>
          <div style={{ marginTop: 4, fontFamily: F.mono, fontSize: 19, fontWeight: 500, color: C.inkSoft }}>p ≤ 3,1×10⁻⁷⁸</div>
        </div>
        <div style={{ width: 396 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <span style={{ width: 28, height: 3.5, borderRadius: 4, background: C.cyan }} />
            <span style={{ fontFamily: F.sans, fontSize: 23, fontWeight: 600, color: C.ink }}>Croissance</span>
          </div>
          <div
            style={{
              marginTop: 6,
              fontSize: 44,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
              color: C.cyan,
              ...tabNum,
            }}
          >
            0,087 – 0,609
          </div>
          <div style={{ marginTop: 4, fontFamily: F.mono, fontSize: 19, fontWeight: 500, color: C.inkSoft }}>p ≤ 0,0002</div>
        </div>
      </div>

      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs>
          <clipPath id="moranCurveClip">
            <rect x={BX0 - 12} y={BYT - 30} width={Math.max(0, (BX1 - BX0) * drawP + 14)} height={BYB - BYT + 60} />
          </clipPath>
        </defs>

        {/* Bandes de plage observée */}
        <g opacity={axesP}>
          <rect
            x={BX0}
            y={byy(MORAN.lnGdp.max)}
            width={BX1 - BX0}
            height={byy(MORAN.lnGdp.min) - byy(MORAN.lnGdp.max)}
            fill={rgba(C.gold, 0.075)}
            stroke={rgba(C.gold, 0.28)}
            strokeWidth={1.1}
          />
          <rect
            x={BX0}
            y={byy(MORAN.growth.max)}
            width={BX1 - BX0}
            height={byy(MORAN.growth.min) - byy(MORAN.growth.max)}
            fill={rgba(C.cyan, 0.062)}
            stroke={rgba(C.cyan, 0.25)}
            strokeWidth={1.1}
          />
        </g>

        {/* Grille et graduations */}
        {[0, 0.2, 0.4, 0.6, 0.8].map((t) => (
          <g key={`mt-${t}`} opacity={axesP}>
            <line x1={BX0} y1={byy(t)} x2={BX1} y2={byy(t)} stroke={C.ink} strokeOpacity={t === 0 ? 0.22 : 0.08} strokeWidth={1} />
            <text x={BX0 - 16} y={byy(t) + 7} textAnchor="end" fill={C.inkSoft} fillOpacity={0.95} fontFamily={F.mono} fontSize={20} fontWeight={500}>
              {t === 0 ? '0' : t.toFixed(1).replace('.', ',')}
            </text>
          </g>
        ))}
        {MORAN_SERIES.map((d, i) =>
          [0, 4, 8, 12, 16, 20].includes(i) ? (
            <text
              key={`mx-${d.year}`}
              x={byx(i)}
              y={BYB + 36}
              textAnchor={i === 0 ? 'start' : i === BN ? 'end' : 'middle'}
              fill={C.inkSoft}
              fillOpacity={0.92}
              fontFamily={F.mono}
              fontSize={20}
              fontWeight={500}
              opacity={axesP}
            >
              {d.year}
            </text>
          ) : null,
        )}

        {/* Espérance sous H0 */}
        <g opacity={axesP}>
          <line x1={BX0} y1={yEI} x2={BX1} y2={yEI} stroke={C.inkSoft} strokeOpacity={0.42} strokeWidth={1.5} strokeDasharray="5 8" />
          <text x={BX0 + 8} y={yEI + 28} fill={C.muted} fontFamily={F.mono} fontSize={19} fontWeight={500}>
            E[I] = −0,0043
          </text>
        </g>

        {/* Courbes (clippées pour le tracé gauche → droite) */}
        <g clipPath="url(#moranCurveClip)">
          <path
            d={gdpPath}
            fill="none"
            stroke={C.gold}
            strokeWidth={4.2}
            strokeLinecap="round"
            strokeLinejoin="round"
           
          />
          <path
            d={groPath}
            fill="none"
            stroke={C.cyan}
            strokeWidth={4.2}
            strokeLinecap="round"
            strokeLinejoin="round"
           
          />
        </g>

        {/* Points annuels */}
        {gdpPts.map(([x, y], i) => (
          <circle key={`gp-${i}`} cx={x} cy={y} r={3.4} fill={C.gold} opacity={reveal(i)} />
        ))}
        {groPts.map(([x, y], i) => (
          <circle key={`rp-${i}`} cx={x} cy={y} r={3.4} fill={C.cyan} opacity={reveal(i, 2)} />
        ))}

        {/* Points clés annotés */}
        <g opacity={annP}>
          {[
            { x: gdpPts[0][0], y: gdpPts[0][1], col: C.gold, label: '0,831', lx: 10, ly: -18, anchor: 'start' as const },
            { x: gdpPts[BN][0], y: gdpPts[BN][1], col: C.gold, label: '0,717', lx: -24, ly: -20, anchor: 'end' as const },
            {
              x: groPts[idx2011][0],
              y: groPts[idx2011][1],
              col: C.cyan,
              label: '0,609 · 2011',
              lx: 14,
              ly: -14,
              anchor: 'start' as const,
            },
            {
              x: groPts[idx2015][0],
              y: groPts[idx2015][1],
              col: C.cyan,
              label: '0,087 · 2015',
              lx: 14,
              ly: 30,
              anchor: 'start' as const,
            },
            { x: groPts[BN][0], y: groPts[BN][1], col: C.cyan, label: '0,299', lx: -24, ly: 32, anchor: 'end' as const },
          ].map((a, i) => (
            <g key={`ann-${i}`}>
              <circle cx={a.x} cy={a.y} r={15} fill={rgba(a.col, 0.18)} />
              <circle cx={a.x} cy={a.y} r={6} fill={a.col} />
              <circle cx={a.x} cy={a.y} r={2.4} fill={C.bg} />
              <text
                x={a.x + a.lx}
                y={a.y + a.ly}
                textAnchor={a.anchor}
                fill={a.col}
                fontFamily={F.sans}
                fontSize={23}
                fontWeight={600}
                letterSpacing="-0.01em"
              >
                {a.label}
              </text>
            </g>
          ))}
        </g>

        {/* Points leading */}
        {drawP > 0.002 && (
          <>
            <circle cx={gdx} cy={gdy} r={20 + 4 * pulse} fill={rgba(C.gold, 0.18)} />
            <circle cx={gdx} cy={gdy} r={8.5} fill={C.gold} />
            <circle cx={gdx} cy={gdy} r={3.4} fill={C.bg} />
            <circle cx={gcx} cy={gcy} r={20 + 4 * pulse} fill={rgba(C.cyan, 0.18)} />
            <circle cx={gcx} cy={gcy} r={8.5} fill={C.cyan} />
            <circle cx={gcx} cy={gcy} r={3.4} fill={C.bg} />
          </>
        )}
      </svg>

      <div
        style={{
          position: 'absolute',
          left: M + 12,
          right: M + 12,
          bottom: 58,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: F.sans,
          fontSize: 21,
          fontWeight: 500,
          color: C.muted,
          opacity: axesP,
        }}
      >
        <span>Bandes = plage observée des I annuels · pointillés = espérance sous H₀</span>
        <span style={{ fontFamily: F.mono, fontSize: 19, color: C.faint }}>06_moran_global.csv</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT C — nuage de Moran (données réelles, 236 régions)
   ═══════════════════════════════════════════════════════════════════════════ */

const PL = { x: 200, y: 176, w: 1480, h: 704 };
const SX_MIN = -2.55;
const SX_MAX = 2.7;
const SY_MIN = -2.15;
const SY_MAX = 1.35;
const sx = lin(SX_MIN, SX_MAX, PL.x, PL.x + PL.w);
const sy = lin(SY_MIN, SY_MAX, PL.y + PL.h, PL.y);
const sx0 = sx(0);
const sy0 = sy(0);
const SLOPE = MORAN_SCATTER.I.lnGdp; // 0,717003

type Quad = 'HH' | 'LL' | 'HL' | 'LH';
const QUAD_COL: Record<Quad, string> = { HH: C.coral, LL: C.cyan, HL: C.gold, LH: C.violet };
const QUAD_START: Record<Quad, [number, number]> = { HH: [22, 34], LL: [54, 30], HL: [86, 16], LH: [100, 14] };
const QUAD_COUNT: Record<Quad, number> = { HH: 125, LL: 84, HL: 12, LH: 15 };

const quadOf = (x: number, y: number): Quad => (x >= 0 ? (y >= 0 ? 'HH' : 'HL') : y >= 0 ? 'LH' : 'LL');

const KEY_LABELS: {
  key: string;
  label: string;
  sub?: string;
  ptId: string;
  left: number;
  top: number;
  lx: number;
  ly: number;
  quad: Quad;
  primary?: boolean;
}[] = [
  { key: 'IE', label: 'IE05 · IE06', sub: 'Irlande', ptId: 'IE05', left: 1304, top: 212, lx: 1492, ly: 230, quad: 'HH' },
  { key: 'LU', label: 'LU00', sub: 'Luxembourg', ptId: 'LU00', left: 1444, top: 304, lx: 1618, ly: 324, quad: 'HH' },
  { key: 'RO42', label: 'RO42', sub: 'Vest', ptId: 'RO42', left: 310, top: 692, lx: 412, ly: 712, quad: 'LL' },
  { key: 'LT01', label: 'LT01', sub: 'Sostinės regionas', ptId: 'LT01', left: 1008, top: 662, lx: 1000, ly: 681, quad: 'HL' },
  { key: 'RO32', label: 'RO32', sub: 'București-Ilfov', ptId: 'RO32', left: 1012, top: 826, lx: 1004, ly: 844, quad: 'HL' },
];
const KEY_IDS = new Set(KEY_LABELS.flatMap((k) => [k.ptId, ...(k.key === 'IE' ? ['IE06'] : [])]));

const BeatMoranScatter: React.FC<{ lf: number }> = ({ lf }) => {
  if (lf < 0 || lf > 266) return null;
  const out = 1 - easeAt(lf, 250, 14, EASE_INOUT);
  const headP = easeAt(lf, 3, 22, EASE_OUT);
  const axesP = easeAt(lf, 8, 24, EASE_OUT);
  const quadP = easeAt(lf, 16, 26, EASE_OUT);
  const lineP = easeAt(lf, 132, 46, EASE_OUT);
  const slopeTagP = easeAt(lf, 168, 22, EASE_OUT);
  const pulse = 0.5 + 0.5 * Math.sin(lf / 8);

  // Pré-calcul des delais par quadrant.
  const counters: Record<Quad, number> = { HH: 0, LL: 0, HL: 0, LH: 0 };
  const pts = MORAN_SCATTER.points.map((p) => {
    const q = quadOf(p.gz, p.gwz);
    const k = counters[q]++;
    const m = QUAD_COUNT[q];
    const [s, spread] = QUAD_START[q];
    return { ...p, q, delay: s + (k / m) * spread };
  });

  // Les points clés sont dessinés en dernier.
  const ordered = [...pts].sort((a, b) => Number(KEY_IDS.has(a.id)) - Number(KEY_IDS.has(b.id)));

  const keyPts = KEY_LABELS.map((k) => {
    const p = pts.find((q) => q.id === k.ptId)!;
    return { ...k, x: sx(p.gz), y: sy(p.gwz) };
  });

  const slopeLine = (() => {
    const xA = SX_MIN;
    const xB = Math.min(SX_MAX, SY_MAX / SLOPE);
    return { ax: sx(xA), ay: sy(SLOPE * xA), bx: sx(xB), by: sy(SLOPE * xB) };
  })();
  // Point sur la droite où placer l'étiquette de pente (z = 0,55).
  const slopeTagX = sx(0.55);
  const slopeTagY = sy(SLOPE * 0.55);

  const quadrants: { q: Quad; x: number; y: number; anchor: 'start' | 'end' }[] = [
    { q: 'LH', x: PL.x + 26, y: PL.y + 54, anchor: 'start' },
    { q: 'HH', x: PL.x + PL.w - 26, y: PL.y + 54, anchor: 'end' },
    { q: 'LL', x: PL.x + 18, y: PL.y + PL.h - 128, anchor: 'start' },
    { q: 'HL', x: PL.x + PL.w - 26, y: PL.y + PL.h - 46, anchor: 'end' },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: out }}>
      {/* En-tête */}
      <div style={{ position: 'absolute', left: M + 12, top: 36, opacity: headP }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 38, height: 2.5, background: C.gold }} />
          <Kicker size={22} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            I DE MORAN · NUAGE DE CORRÉLATION · 2021
          </Kicker>
        </div>
        <div
          style={{
            marginTop: 10,
            fontFamily: F.sans,
            fontSize: 54,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            color: C.ink,
            transform: `translateY(${(1 - headP) * 12}px)`,
          }}
        >
          Qui se ressemble <span style={editorialAccent(C.goldBright)}>s'assemble</span>
        </div>
      </div>

      {/* Légende de lecture */}
      <div
        style={{
          position: 'absolute',
          right: M + 10,
          top: 56,
          display: 'flex',
          alignItems: 'center',
          gap: 26,
          opacity: axesP,
          fontFamily: F.sans,
          fontSize: 20,
          fontWeight: 520,
          color: C.inkSoft,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
          <span style={{ position: 'relative', width: 16, height: 16, display: 'inline-block' }}>
            <span style={{ position: 'absolute', inset: 1, borderRadius: 16, background: rgba(C.ink, 0.16) }} />
            <span style={{ position: 'absolute', left: 4, top: 4, width: 8, height: 8, borderRadius: 8, background: C.inkSoft }} />
          </span>
          Cluster LISA significatif
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
          <span style={{ width: 6, height: 6, borderRadius: 6, background: C.faint }} />
          non significatif
        </span>
        <span style={{ color: C.faint }}>·</span>
        <span>236 régions</span>
      </div>

      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <clipPath id="scatterPlotClip">
            <rect x={PL.x} y={PL.y} width={PL.w} height={PL.h} rx={4} />
          </clipPath>
          <clipPath id="scatterLineClip">
            <rect x={PL.x} y={PL.y} width={PL.w * lineP} height={PL.h} />
          </clipPath>
          </defs>

        {/* Fonds de quadrants */}
        <g opacity={axesP}>
          <rect x={sx0} y={PL.y} width={PL.x + PL.w - sx0} height={sy0 - PL.y} fill={rgba(C.coral, 0.036)} />
          <rect x={PL.x} y={sy0} width={sx0 - PL.x} height={PL.y + PL.h - sy0} fill={rgba(C.cyan, 0.034)} />
          <rect x={sx0} y={sy0} width={PL.x + PL.w - sx0} height={PL.y + PL.h - sy0} fill={rgba(C.gold, 0.03)} />
          <rect x={PL.x} y={PL.y} width={sx0 - PL.x} height={sy0 - PL.y} fill={rgba(C.violet, 0.032)} />
          <rect x={PL.x} y={PL.y} width={PL.w} height={PL.h} fill="none" stroke={rgba(C.ink, 0.10)} strokeWidth={1} />
        </g>

        {/* Grille + graduations */}
        <g opacity={axesP}>
          {[-2, -1, 0].map((t) => (
            <g key={`syt-${t}`}>
              <line x1={PL.x} y1={sy(t)} x2={PL.x + PL.w} y2={sy(t)} stroke={C.ink} strokeOpacity={t === 0 ? 0 : 0.055} strokeWidth={1} />
              <text x={PL.x - 14} y={sy(t) + 6} textAnchor="end" fill={C.muted} fillOpacity={0.82} fontFamily={F.mono} fontSize={17}>
                {t < 0 ? `−${Math.abs(t)}` : t}
              </text>
            </g>
          ))}
          {[-1, 0, 1, 2].map((t) => (
            <g key={`sxt-${t}`}>
              <line x1={sx(t)} y1={PL.y} x2={sx(t)} y2={PL.y + PL.h} stroke={C.ink} strokeOpacity={t === 0 ? 0 : 0.055} strokeWidth={1} />
              <text
                x={sx(t)}
                y={PL.y + PL.h + 28}
                textAnchor="middle"
                fill={C.muted}
                fillOpacity={0.82}
                fontFamily={F.mono}
                fontSize={17}
              >
                {t < 0 ? `−${Math.abs(t)}` : t}
              </text>
            </g>
          ))}
          {/* Axes zéro */}
          <line x1={sx0} y1={PL.y} x2={sx0} y2={PL.y + PL.h} stroke={C.ink} strokeOpacity={0.34} strokeWidth={1.5} />
          <line x1={PL.x} y1={sy0} x2={PL.x + PL.w} y2={sy0} stroke={C.ink} strokeOpacity={0.34} strokeWidth={1.5} />
          {/* Titres d'axes */}
          <text x={PL.x + PL.w / 2} y={PL.y + PL.h + 58} textAnchor="middle" fill={C.inkSoft} fontFamily={F.sans} fontSize={23} fontWeight={560}>
            z · ln PIB/hab. 2021 (centré-réduit)
          </text>
          <text
            x={110}
            y={PL.y + PL.h / 2}
            textAnchor="middle"
            fill={C.inkSoft}
            fontFamily={F.sans}
            fontSize={23}
            fontWeight={560}
            transform={`rotate(-90 110 ${PL.y + PL.h / 2})`}
          >
            Wz · retard spatial (k = 5)
          </text>
        </g>

        {/* Libellés fantômes des quadrants */}
        <g opacity={0.62 * quadP}>
          {quadrants.map(({ q, x, y, anchor }) => (
            <g key={`qg-${q}`}>
              <text
                x={x}
                y={y}
                textAnchor={anchor}
                fill={QUAD_COL[q]}
                fillOpacity={0.55}
                fontFamily={F.sans}
                fontSize={44}
                fontWeight={700}
                letterSpacing="-0.015em"
              >
                {q}
              </text>
              <text x={x} y={y + 26} textAnchor={anchor} fill={C.inkSoft} fillOpacity={0.85} fontFamily={F.mono} fontSize={18} fontWeight={500}>
                {QUAD_COUNT[q]} régions
              </text>
            </g>
          ))}
        </g>

        {/* Points : pop par quadrant */}
        {ordered.map((p) => {
          const col = QUAD_COL[p.q];
          const pop = easeAt(lf, p.delay, 16, EASE_OUT);
          if (pop <= 0.001) return null;
          const isKey = KEY_IDS.has(p.id);
          const isSig = p.cGdp !== 'NS';
          const r = (isKey ? 6.2 : isSig ? 5.0 : 3.5) * (0.55 + 0.45 * pop);
          const op = pop * (isKey ? 1 : isSig ? 0.92 : 0.46);
          const x = sx(p.gz);
          const y = sy(p.gwz);
          return (
            <g key={p.id} opacity={op}>
              {(isSig || isKey) && <circle cx={x} cy={y} r={r * 2.5} fill={col} fillOpacity={0.17} />}
              <circle cx={x} cy={y} r={r} fill={col} />
              {isKey && <circle cx={x} cy={y} r={r + 5.5} fill="none" stroke={col} strokeWidth={1.3} strokeOpacity={0.72} />}
            </g>
          );
        })}

        {/* Droite de régression : balayage gauche → droite */}
        <g clipPath="url(#scatterLineClip)">
          <line
            x1={slopeLine.ax}
            y1={slopeLine.ay}
            x2={slopeLine.bx}
            y2={slopeLine.by}
            stroke={C.goldBright}
            strokeWidth={4}
            strokeLinecap="round"
           
          />
        </g>
        {/* Extrémité lumineuse de la droite */}
        {lineP > 0.01 && lineP < 0.995 && (
          <circle
            cx={mix(slopeLine.ax, slopeLine.bx, lineP)}
            cy={mix(slopeLine.ay, slopeLine.by, lineP)}
            r={11 + 3 * pulse}
            fill={rgba(C.goldBright, 0.28)}
          />
        )}

        {/* Étiquette de pente */}
        <g opacity={slopeTagP}>
          <rect x={slopeTagX + 18} y={slopeTagY - 78} width={268} height={44} rx={10} fill="rgba(9,15,26,0.94)" stroke={rgba(C.gold, 0.52)} strokeWidth={1.4} />
          <rect x={slopeTagX + 18} y={slopeTagY - 78} width={4} height={44} rx={2} fill={C.goldBright} />
          <text x={slopeTagX + 36} y={slopeTagY - 49} fill={C.goldBright} fontFamily={F.sans} fontSize={23} fontWeight={680}>
            pente = I = 0,717
          </text>
        </g>
      </svg>

      {/* Tags vitrés des points clés */}
      {keyPts.map((k, i) => {
        const ap = easeAt(lf, 172 + i * 4, 20, EASE_OUT);
        const col = QUAD_COL[k.quad];
        return (
          <React.Fragment key={k.key}>
            <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: ap }}>
              <line
                x1={k.x}
                y1={k.y}
                x2={k.lx}
                y2={k.ly}
                stroke={col}
                strokeWidth={1.8}
                strokeOpacity={0.78}
                strokeDasharray="1"
                pathLength={1}
                strokeDashoffset={1 - ap}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                left: k.left,
                top: k.top,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 14px 6px 12px',
                borderRadius: 10,
                backgroundColor: 'rgba(9,15,26,0.93)',
                border: '1px solid rgba(255,255,255,0.22)',
                borderLeft: `3px solid ${col}`,
                boxShadow: '0 10px 26px rgba(0,0,0,0.52)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                opacity: ap,
                transform: `translateY(${(1 - ap) * 6}px)`,
                whiteSpace: 'nowrap',
              }}
            >
              <span style={{ fontFamily: F.mono, fontSize: 19, fontWeight: 600, color: col }}>{k.label}</span>
              {k.sub && (
                <span style={{ fontFamily: F.sans, fontSize: 21, fontWeight: 600, color: C.ink, letterSpacing: '-0.008em' }}>{k.sub}</span>
              )}
            </div>
          </React.Fragment>
        );
      })}

      <div
        style={{
          position: 'absolute',
          left: M + 12,
          right: M + 12,
          bottom: 58,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: F.sans,
          fontSize: 20,
          fontWeight: 520,
          color: C.muted,
          opacity: axesP,
        }}
      >
        <span>
          <span style={{ fontWeight: 700, color: QUAD_COL.HH }}>HH</span> 125 ·{' '}
          <span style={{ fontWeight: 700, color: QUAD_COL.LL }}>LL</span> 84 ·{' '}
          <span style={{ fontWeight: 700, color: QUAD_COL.HL }}>HL</span> 12 ·{' '}
          <span style={{ fontWeight: 700, color: QUAD_COL.LH }}>LH</span> 15
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 18, color: C.faint }}>panel_years.json · weights_knn5.json</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT D — carte LISA de l'Europe puis plongée sur Noord-Holland (NL32)
   ═══════════════════════════════════════════════════════════════════════════ */

const MAP_SIZE = 1080;
const MAP_X = 420;
const MAP_Y = 0;
const BOX_X = 592;
const BOX_Y = 616;

const LISA_COLORS: Record<string, string> = {
  HH: C.coral,
  LL: C.cyan,
  HL: C.gold,
  LH: C.violet,
  NS: '#141F30',
};

const LISA_ROWS = [
  { code: 'HH', label: 'Haut · Haut', count: LISA.lnGdp2021.hh, color: C.coral },
  { code: 'LL', label: 'Bas · Bas', count: LISA.lnGdp2021.ll, color: C.cyan },
  { code: 'HL', label: 'Haut · Bas', count: LISA.lnGdp2021.hl, color: C.gold },
  { code: 'LH', label: 'Bas · Haut', count: LISA.lnGdp2021.lh, color: C.violet },
];

const BeatLisaMap: React.FC<{ lf: number }> = ({ lf }) => {
  const geo = useGeo();
  if (lf < 0 || !geo) return null;

  const nl32 = geo.byId['NL32'];
  const neighbours = geo.neighbors['NL32'] ?? [];
  const fullCam: Cam = clampCam({ fx: 500, fy: 500, zoom: mix(0.985, 1.055, easeAt(lf, 0, 72, EASE_INOUT)) });
  const diveCam = focusCam(geo, 'NL32', 4.3, 55, 6);
  const diveP = easeAt(lf, 62, 42, EASE_INOUT);
  let cam: Cam;
  if (lf < 62) cam = fullCam;
  else if (lf < 104) cam = lerpCamLog(fullCam, diveCam, diveP);
  else {
    cam = clampCam({
      fx: diveCam.fx,
      fy: diveCam.fy,
      zoom: diveCam.zoom + 0.18 * easeAt(lf, 104, 150, EASE_INOUT),
    });
  }

  const leftOp = easeAt(lf, 4, 20, EASE_OUT) * (1 - easeAt(lf, 58, 20, EASE_INOUT));
  const scrimP = 1 - 0.55 * easeAt(lf, 62, 22, EASE_INOUT);
  const legendOp = easeAt(lf, 72, 22, EASE_OUT);
  const callP = easeAt(lf, 98, 18, EASE_OUT);

  // Arêtes rayonnantes NL32 → 5 voisins k = 5.
  const edgeProgress = (i: number) => easeAt(lf, 62 + i * 8, 26, EASE_OUT);
  const edges: MapEdge[] = [];
  neighbours.forEach((nid, i) => {
    const nb = geo.byId[nid];
    if (!nb) return;
    const p = edgeProgress(i);
    const shim = 0.85 + 0.15 * Math.sin(lf / 9 + i);
    edges.push({ ax: nl32.x, ay: nl32.y, bx: nb.x, by: nb.y, color: C.gold, width: 8.5, opacity: p * 0.16 * shim, progress: p });
    edges.push({ ax: nl32.x, ay: nl32.y, bx: nb.x, by: nb.y, color: C.goldBright, width: 2.6, opacity: p * 0.95 * shim, progress: p });
  });

  // Anneaux concentriques autour de NL32.
  const ripples: MapRipple[] = [];
  if (lf > 74) {
    for (let k = 0; k < 4; k++) {
      const phase = ((lf - 74) / 66 + k / 4) % 1;
      ripples.push({
        x: nl32.x,
        y: nl32.y,
        r: 7 + phase * 46,
        color: k % 2 === 0 ? C.coral : C.gold,
        opacity: (1 - phase) * 0.62 * easeAt(lf, 74, 16, EASE_OUT),
        width: 2.3,
      });
    }
  }

  // Points lumineux sur les 5 voisins.
  const dots: MapDot[] = [];
  neighbours.forEach((nid, i) => {
    const nb = geo.byId[nid];
    if (!nb) return;
    const p = edgeProgress(i);
    if (p < 0.98) return;
    const beat = 0.5 + 0.5 * Math.sin(lf / 7 + i * 1.1);
    dots.push({ x: nb.x, y: nb.y, r: 4.4 + 1.5 * beat, color: C.gold, opacity: 0.2 * p });
    dots.push({ x: nb.x, y: nb.y, r: 1.75 + 0.4 * beat, color: C.goldBright, opacity: 0.95 * p });
  });
  dots.push({ x: nl32.x, y: nl32.y, r: 28 + 7 * (0.5 + 0.5 * Math.sin(lf / 8)), color: C.coral, opacity: 0.10 * easeAt(lf, 80, 20) });

  return (
    <>
      {/* Carte LISA plein cadre */}
      <EuropeMap
        geo={geo}
        x={MAP_X}
        y={MAP_Y}
        size={MAP_SIZE}
        cam={cam}
        idPrefix="lisa"
        background="transparent"
        showGraticule={false}
        defaultFill="#101927"
        regionStyle={(id) => {
          const c = geo.lisa.lnGdp2021[id]?.c ?? 'NS';
          return { fill: LISA_COLORS[c] ?? LISA_COLORS.NS, opacity: c === 'NS' ? 0.94 : 0.92 };
        }}
        regionStroke="#070C16"
        regionStrokeWidth={1.35}
        regionStrokeOpacity={0.95}
        regionFillOpacity={(id) => {
          const idx = geo.regions.findIndex((r) => r.id === id);
          const p = easeAt(lf, 8 + (idx % 24) * 0.7, 26, EASE_OUT);
          return 0.22 + 0.78 * p;
        }}
        edges={edges}
        ripples={ripples}
        dots={dots}
        overlay={({ toPx }) => {
          const [ax, ay] = toPx(nl32.x, nl32.y);
          return (
            <>
              <svg
                width={MAP_SIZE}
                height={MAP_SIZE}
                viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}
                style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
              >
                <circle
                  cx={ax}
                  cy={ay}
                  r={34 + 12 * (0.5 + 0.5 * Math.sin(lf / 8))}
                  fill="none"
                  stroke={C.coral}
                  strokeWidth={2}
                  strokeOpacity={0.38 * easeAt(lf, 86, 20)}
                />
              </svg>
              <div style={{ position: 'absolute', inset: 0 }}>
                <DarkCallout ax={ax} ay={ay} bx={BOX_X} by={BOX_Y} size={MAP_SIZE} w={500} h={236} progress={callP} accent={C.coral}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Chip
                      mono
                      size={20}
                      color={C.coral}
                      bg={rgba(C.coral, 0.16)}
                      border={rgba(C.coral, 0.48)}
                      style={{ padding: '5px 14px' }}
                    >
                      NL32 · HH
                    </Chip>
                    <span style={{ fontFamily: F.mono, fontSize: 20, fontWeight: 600, color: C.inkSoft }}>p = 0,041</span>
                  </div>
                  <div style={{ marginTop: 12, fontFamily: F.sans, fontSize: 34, fontWeight: 700, letterSpacing: '-0.015em', color: C.ink, lineHeight: 1.12 }}>
                    Noord-Holland
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 54,
                      fontWeight: 700,
                      letterSpacing: '-0.022em',
                      lineHeight: 1.06,
                      color: C.coral,
                      ...tabNum,
                    }}
                  >
                    Iᵢ = 1,391
                  </div>
                  <div style={{ marginTop: 8, fontFamily: F.mono, fontSize: 18.5, fontWeight: 500, color: C.inkSoft, whiteSpace: 'nowrap' }}>
                    k = 5 · NL12 · NL22 · NL23 · NL35 · NL36
                  </div>
                </DarkCallout>
              </div>
            </>
          );
        }}
        style={{
          maskImage: 'linear-gradient(90deg, transparent 0px, black 120px)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent 0px, black 120px)',
        }}
      />

      {/* Voile gauche */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(11,17,28,0.95) 0%, rgba(11,17,28,0.80) 24%, rgba(11,17,28,0.22) 42%, rgba(11,17,28,0) 56%)',
          opacity: scrimP,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(0deg, rgba(11,17,28,0.78) 0%, rgba(11,17,28,0.22) 15%, rgba(11,17,28,0) 30%)',
          pointerEvents: 'none',
        }}
      />

      {/* Colonne de gauche (beat A) */}
      <div style={{ position: 'absolute', left: M + 12, top: 84, opacity: leftOp, textShadow: mapTextShadow }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, opacity: easeAt(lf, 4, 20, EASE_OUT) }}>
          <div style={{ width: 38, height: 2.5, background: C.coral }} />
          <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            LISA · ln PIB/HAB. 2021
          </Kicker>
        </div>
        <div
          style={{
            marginTop: 16,
            fontFamily: F.sans,
            fontSize: 60,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            color: C.ink,
            transform: `translateY(${(1 - easeAt(lf, 8, 22, EASE_OUT)) * 14}px)`,
          }}
        >
          Des grappes
          <br />
          <span style={editorialAccent(C.coral)}>bien réelles</span>
        </div>

        <div style={{ marginTop: 44, width: 510 }}>
          {LISA_ROWS.map((row, i) => {
            const p = easeAt(lf, 16 + i * 8, 20, EASE_OUT);
            return (
              <div
                key={row.code}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  height: 74,
                  borderBottom: '1px solid rgba(203,213,225,0.18)',
                  opacity: p,
                  transform: `translateX(${(1 - p) * 16}px)`,
                }}
              >
                <span style={{ width: 12, height: 12, borderRadius: 12, background: row.color }} />
                <span style={{ width: 50, fontFamily: F.mono, fontSize: 25, fontWeight: 700, color: row.color }}>{row.code}</span>
                <span style={{ flex: 1, fontFamily: F.sans, fontSize: 25, fontWeight: 540, color: C.inkSoft }}>{row.label}</span>
                <span style={{ fontSize: 42, fontWeight: 700, letterSpacing: '-0.022em', color: C.ink, ...tabNum }}>{row.count}</span>
              </div>
            );
          })}
          <div style={{ marginTop: 22, fontFamily: F.sans, fontSize: 22, fontWeight: 500, color: C.inkSoft, opacity: easeAt(lf, 52, 22, EASE_OUT) }}>
            92 régions significatives au seuil de 5 % · 144 non significatives
          </div>
        </div>
      </div>

      {/* Titre haut-gauche pendant la plongée sur NL32 */}
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          top: 84,
          width: 480,
          opacity: easeAt(lf, 78, 22, EASE_OUT),
          transform: `translateY(${(1 - easeAt(lf, 78, 22, EASE_OUT)) * 14}px)`,
          textShadow: mapTextShadow,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 38, height: 2.5, background: C.gold }} />
          <Kicker size={22} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            VOISINAGE LOCAL · k = 5
          </Kicker>
        </div>
        <div
          style={{
            marginTop: 16,
            fontFamily: F.sans,
            fontSize: 54,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            color: C.ink,
          }}
        >
          Une région
          <br />
          <span style={editorialAccent(C.goldBright)}>et ses 5 voisines</span>
        </div>
        <div style={{ marginTop: 18, fontFamily: F.sans, fontSize: 22, fontWeight: 500, color: C.inkSoft, lineHeight: 1.4 }}>
          Chaque lien porte un poids <span style={{ fontFamily: F.mono, color: C.goldBright, fontWeight: 600 }}>wᵢⱼ = 1/5 = 0,20</span> dans la matrice <span style={{ color: C.goldBright, fontWeight: 700 }}>W</span>.
        </div>
      </div>

      {/* Légende persistante après la plongée */}
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          bottom: 56,
          display: 'flex',
          alignItems: 'center',
          gap: 28,
          opacity: legendOp,
          fontFamily: F.sans,
          fontSize: 21,
          fontWeight: 560,
          color: C.inkSoft,
          textShadow: mapTextShadow,
        }}
      >
        {[
          { code: 'HH', col: C.coral },
          { code: 'LL', col: C.cyan },
          { code: 'HL', col: C.gold },
          { code: 'LH', col: C.violet },
        ].map((s) => (
          <span key={s.code} style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
            <span style={{ width: 10, height: 10, borderRadius: 10, background: s.col }} />
            <span style={{ fontFamily: F.mono, fontSize: 20, fontWeight: 700, color: s.col }}>{s.code}</span>
          </span>
        ))}
        <span style={{ color: C.muted }}>·</span>
        <span>Cluster LISA · 2021</span>
      </div>
    </>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   ASSEMBLAGE — 4 beats (960 i = 32 s)
   ═══════════════════════════════════════════════════════════════════════════ */

export const Moran: React.FC = () => {
  const frame = useCurrentFrame();
  const lfB = frame - 228;
  const lfC = frame - 468;
  const lfD = frame - 708;

  return (
    <Shot duration={DUR} fadeIn={8} fadeOut={12} glowCyan={0.75} glowGold={0.8} glowCoral={0.2}>
      <BeatMoranEq frame={frame} />
      <BeatMoranCurves lf={lfB} />
      <BeatMoranScatter lf={lfC} />
      <BeatLisaMap lf={lfD} />
    </Shot>
  );
};
