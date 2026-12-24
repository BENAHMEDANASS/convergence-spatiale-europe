import React from 'react';
import { useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT, clamp01, mix } from '../anim';
import { Kicker, easeAt, lin, pathFromPts, pointAt } from '../components/Cine';
import { Shot } from '../components/Stage';
import { SIGMA_SERIES } from '../data';
import { fnum } from '../format';
import { C, F, M, rgba, tabNum } from '../theme';

/* ─────────────────────────── géométrie du graphique ─────────────────────────── */

const X0 = 168;
const X1 = 1768;
const YT = 414;
const YB = 902;

const S_MIN = 0.5;
const S_MAX = 0.9;
const CV_MIN = 0.48;
const CV_MAX = 0.62;

const N = SIGMA_SERIES.length - 1;
const years = SIGMA_SERIES.map((d) => d.year);
const sigVals = SIGMA_SERIES.map((d) => d.sigma);
const sigWVals = SIGMA_SERIES.map((d) => d.sigmaW);
const cvVals = SIGMA_SERIES.map((d) => d.cv);

const xAt = (i: number) => mix(X0, X1, i / N);
const ySig = lin(S_MIN, S_MAX, YB, YT);
const yCv = lin(CV_MIN, CV_MAX, YB, YT);

const sigPts: [number, number][] = sigVals.map((v, i) => [xAt(i), ySig(v)]);
const sigWPts: [number, number][] = sigWVals.map((v, i) => [xAt(i), ySig(v)]);
const cvPts: [number, number][] = cvVals.map((v, i) => [xAt(i), yCv(v)]);
const sigPath = pathFromPts(sigPts);
const sigWPath = pathFromPts(sigWPts);
const cvPath = pathFromPts(cvPts);

const areaPath = `${sigPath} L ${X1} ${YB} L ${X0} ${YB} Z`;

const SIG_TICKS = [0.55, 0.65, 0.75, 0.85];
const CV_TICKS = [0.48, 0.52, 0.56, 0.6];
const X_TICKS = [0, 4, 8, 12, 16, 21];

/* ─────────────────────────── flèche tracée ─────────────────────────── */

const DrawArrow: React.FC<{ p: number; color?: string; width?: number }> = ({ p, color = C.faint, width = 74 }) => (
  <svg width={width} height={30} viewBox={`0 0 ${width} 30`} style={{ display: 'block', overflow: 'visible', flexShrink: 0 }}>
    <g opacity={p > 0.001 ? 1 : 0}>
      <line
        x1={2}
        y1={15}
        x2={2 + (width - 14) * p}
        y2={15}
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d={`M ${width - 20} 6 L ${width - 6} 15 L ${width - 20} 24`}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={clamp01((p - 0.72) / 0.28)}
      />
    </g>
  </svg>
);

/**
 * σ-convergence : courbes SVG pleine largeur (σ non pondéré, σ pondéré, CV),
 * tracé gauche → droite, point leading lumineux, repère 2008, et statistiques
 * cinétiques 0,852 → 0,557 / 0,592 → 0,533.
 */
export const Sigma: React.FC = () => {
  const frame = useCurrentFrame();

  const drawP = easeAt(frame, 30, 214, EASE_INOUT);
  const arrowP = easeAt(frame, 22, 24, EASE_OUT);
  const cvArrowP = easeAt(frame, 36, 24, EASE_OUT);
  const kickerP = easeAt(frame, 6, 24, EASE_OUT);
  const legendP = easeAt(frame, 20, 24, EASE_OUT);
  const markerP = easeAt(frame, 82, 26, EASE_OUT);
  const footP = easeAt(frame, 46, 28, EASE_OUT);
  const leftIn = easeAt(frame, 8, 26, EASE_OUT);
  const cvIn = easeAt(frame, 18, 26, EASE_OUT);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 7);
  const holdPulse = 0.5 + 0.5 * Math.sin(frame / 14);

  const sigLive = mix(sigVals[0], sigVals[N], drawP);
  const cvLive = mix(cvVals[0], cvVals[N], drawP);
  const [ldx, ldy] = pointAt(sigPts, drawP);
  const [lcx, lcy] = pointAt(cvPts, drawP);
  const x2008 = xAt(years.indexOf(2008));

  // Points annuels révélés au passage de la courbe.
  const pointReveal = (i: number, lag = 0) => clamp01((drawP * N - i + 0.4) / 0.8) * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(frame / 16 + i * 0.6 + lag)));

  return (
    <Shot duration={360} fadeIn={8} fadeOut={12} glowCyan={1.0} glowGold={0.85}>
      {/* En-tête minimal */}
      <div style={{ position: 'absolute', left: M + 12, top: 54, display: 'flex', alignItems: 'center', gap: 18, opacity: kickerP }}>
        <div style={{ width: 38, height: 2.5, background: C.cyan }} />
        <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
          σ-CONVERGENCE · 2000–2021
        </Kicker>
      </div>
      <div
        style={{
          position: 'absolute',
          right: M + 10,
          top: 54,
          fontFamily: F.sans,
          fontSize: 22,
          fontWeight: 520,
          color: C.muted,
          opacity: kickerP,
        }}
      >
        236 régions NUTS-2 · 22 années
      </div>

      {/* Statistique géante : σ non pondéré */}
      <div style={{ position: 'absolute', left: M + 12, top: 106, opacity: leftIn, transform: `translateY(${(1 - leftIn) * 14}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 10, height: 10, borderRadius: 10, background: C.cyan }} />
          <span style={{ fontFamily: F.sans, fontSize: 22, fontWeight: 680, letterSpacing: '0.12em', color: C.cyan }}>
            σ NON PONDÉRÉ
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 8 }}>
          <span
            style={{
              fontSize: 120,
              fontWeight: 700,
              letterSpacing: '-0.025em',
              lineHeight: 1.02,
              color: C.ink,
              ...tabNum,
            }}
          >
            0,852
          </span>
          <span style={{ margin: '0 22px', display: 'inline-flex' }}>
            <DrawArrow p={arrowP} color={rgba(C.inkSoft, 0.85)} width={78} />
          </span>
          <span
            style={{
              fontSize: 120,
              fontWeight: 700,
              letterSpacing: '-0.025em',
              lineHeight: 1.02,
              color: C.cyan,
              ...tabNum,
            }}
          >
            {fnum(sigLive, 3)}
          </span>
        </div>
      </div>

      {/* Statistique secondaire : CV */}
      <div style={{ position: 'absolute', left: 1180, top: 110, opacity: cvIn, transform: `translateY(${(1 - cvIn) * 14}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 9, height: 9, borderRadius: 9, background: C.gold }} />
          <span style={{ fontFamily: F.sans, fontSize: 20, fontWeight: 680, letterSpacing: '0.12em', color: C.goldBright }}>
            CV · COEFFICIENT DE VARIATION
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 12 }}>
          <span style={{ fontSize: 68, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.04, color: C.ink, ...tabNum }}>
            0,592
          </span>
          <span style={{ margin: '0 14px', display: 'inline-flex' }}>
            <DrawArrow p={cvArrowP} color={rgba(C.inkSoft, 0.8)} width={48} />
          </span>
          <span
            style={{
              fontSize: 68,
              fontWeight: 700,
              letterSpacing: '-0.022em',
              lineHeight: 1.04,
              color: C.goldBright,
              ...tabNum,
            }}
          >
            {fnum(cvLive, 3)}
          </span>
        </div>
        <div style={{ marginTop: 10, fontFamily: F.sans, fontSize: 22, fontWeight: 520, color: C.inkSoft, display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width={32} height={8} viewBox="0 0 32 8">
            <line x1={1} y1={4} x2={31} y2={4} stroke={C.cyan} strokeWidth={2.6} strokeDasharray="4 5" strokeLinecap="round" opacity={0.85} />
          </svg>
          σ pondéré : 0,884 → 0,530
        </div>
      </div>

      {/* Légende alignée au-dessus du graphique */}
      <div
        style={{
          position: 'absolute',
          right: M + 8,
          top: 352,
          display: 'flex',
          alignItems: 'center',
          gap: 34,
          opacity: legendP,
          fontFamily: F.sans,
          fontSize: 21,
          fontWeight: 560,
          color: C.inkSoft,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 30, height: 3, borderRadius: 3, background: C.cyan, }} />
          σ non pondéré
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 30, height: 0, borderTop: `2.5px dashed ${rgba(C.cyan, 0.6)}` }} />
          σ pondéré
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 30, height: 3, borderRadius: 3, background: C.gold, }} />
          CV (axe droit)
        </span>
      </div>

      {/* Graphique SVG plein écran */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs>
          <linearGradient id="sigmaArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.cyan} stopOpacity={0.17} />
            <stop offset="70%" stopColor={C.cyan} stopOpacity={0.03} />
            <stop offset="100%" stopColor={C.cyan} stopOpacity={0} />
          </linearGradient>
          <clipPath id="sigmaAreaClip">
            <rect x={X0} y={YT - 60} width={Math.max(0, (X1 - X0) * drawP + 8)} height={YB - YT + 100} />
          </clipPath>
          </defs>

        {/* Grille horizontale + graduations σ (gauche) */}
        {SIG_TICKS.map((t, i) => {
          const y = ySig(t);
          return (
            <g key={`st-${i}`} opacity={legendP}>
              <line x1={X0} y1={y} x2={X1} y2={y} stroke={C.ink} strokeOpacity={0.09} strokeWidth={1} />
              <text x={X0 - 16} y={y + 7} textAnchor="end" fill={C.inkSoft} fillOpacity={0.95} fontFamily={F.mono} fontSize={20} fontWeight={500}>
                {fnum(t, 2)}
              </text>
            </g>
          );
        })}
        {/* Graduations CV (droite) */}
        {CV_TICKS.map((t, i) => {
          const y = yCv(t);
          return (
            <text key={`ct-${i}`} x={X1 + 16} y={y + 7} textAnchor="start" fill={C.goldBright} fillOpacity={0.92} fontFamily={F.mono} fontSize={20} fontWeight={500} opacity={legendP}>
              {fnum(t, 2)}
            </text>
          );
        })}

        {/* Axe horizontal */}
        <line x1={X0} y1={YB} x2={X1} y2={YB} stroke={C.ink} strokeOpacity={0.28} strokeWidth={1.4} opacity={legendP} />

        {/* Années */}
        {X_TICKS.map((i) => {
          const is2008 = years[i] === 2008;
          return (
            <text
              key={`xt-${i}`}
              x={xAt(i)}
              y={YB + 36}
              textAnchor={i === 0 ? 'start' : i === N ? 'end' : 'middle'}
              fill={is2008 ? C.ink : C.inkSoft}
              fillOpacity={is2008 ? 1 : 0.9}
              fontFamily={is2008 ? F.sans : F.mono}
              fontWeight={is2008 ? 700 : 500}
              fontSize={is2008 ? 22 : 20}
              opacity={legendP}
            >
              {years[i]}
            </text>
          );
        })}

        {/* Aire sous la courbe σ */}
        <path d={areaPath} fill="url(#sigmaArea)" clipPath="url(#sigmaAreaClip)" />

        {/* Repère 2008 */}
        <g opacity={markerP}>
          <line
            x1={x2008}
            y1={YT - 6}
            x2={x2008}
            y2={YB + 4}
            stroke={C.ink}
            strokeOpacity={0.44}
            strokeWidth={1.6}
            strokeDasharray="5 7"
          />
          <rect x={x2008 - 42} y={YT - 42} width={84} height={34} rx={17} fill="rgba(16,25,40,0.92)" stroke="rgba(255,255,255,0.34)" strokeWidth={1.2} />
          <text x={x2008} y={YT - 19} textAnchor="middle" fill={C.ink} fontFamily={F.mono} fontSize={19} fontWeight={600}>
            2008
          </text>
        </g>

        {/* Courbe σ pondéré (pointillés discrets) */}
        <path
          d={sigWPath}
          fill="none"
          stroke={C.cyan}
          strokeOpacity={0.42}
          strokeWidth={2.4}
          strokeDasharray="4 8"
          strokeLinecap="round"
          pathLength={1}
          strokeDashoffset={1 - drawP}
          style={{ opacity: drawP > 0.005 ? 1 : 0 }}
        />

        {/* Courbe CV (or) */}
        <path
          d={cvPath}
          fill="none"
          stroke={C.gold}
          strokeWidth={3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDashoffset={1 - drawP}
         
        />

        {/* Courbe σ non pondéré (cyan) */}
        <path
          d={sigPath}
          fill="none"
          stroke={C.cyan}
          strokeWidth={4.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDashoffset={1 - drawP}
         
        />

        {/* Points annuels révélés au passage */}
        {sigPts.map(([x, y], i) => (
          <circle key={`sp-${i}`} cx={x} cy={y} r={3.4} fill={C.cyan} opacity={pointReveal(i)} />
        ))}
        {cvPts.map(([x, y], i) => (
          <circle key={`cp-${i}`} cx={x} cy={y} r={3.1} fill={C.gold} opacity={pointReveal(i, 2)} />
        ))}

        {/* Points de départ */}
        <circle cx={X0} cy={sigPts[0][1]} r={6} fill={C.cyan} opacity={clamp01(drawP * 14)} />
        <circle cx={X0} cy={cvPts[0][1]} r={5} fill={C.gold} opacity={clamp01(drawP * 14)} />

        {/* Points leading lumineux */}
        {drawP > 0.002 && drawP < 0.998 && (
          <>
            <circle cx={lcx} cy={lcy} r={16 + 3 * pulse} fill={rgba(C.gold, 0.16)} />
            <circle cx={lcx} cy={lcy} r={8} fill={C.gold} />
            <circle cx={lcx} cy={lcy} r={3.4} fill={C.ink} />
          </>
        )}
        {drawP > 0.002 && (
          <>
            <circle cx={ldx} cy={ldy} r={24 + 6 * pulse} fill={rgba(C.cyan, 0.16)} />
            <circle cx={ldx} cy={ldy} r={9.5 + (drawP > 0.998 ? 1.5 * holdPulse : 0)} fill={C.cyan} />
            <circle cx={ldx} cy={ldy} r={4} fill={C.ink} />
          </>
        )}

        {/* Valeurs finales aux extrémités */}
        <g opacity={easeAt(frame, 226, 22, EASE_OUT)}>
          <circle cx={X1} cy={sigPts[N][1]} r={22} fill={rgba(C.cyan, 0.16)} />
          <circle cx={X1} cy={sigPts[N][1]} r={8} fill={C.cyan} />
          <circle cx={X1} cy={cvPts[N][1]} r={16} fill={rgba(C.gold, 0.16)} />
          <circle cx={X1} cy={cvPts[N][1]} r={6.5} fill={C.gold} />
        </g>
      </svg>

      {/* Note de bas de graphique */}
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
          opacity: footP,
        }}
      >
        <span>σ : écart-type du log PIB/hab. · CV : coefficient de variation</span>
        <span style={{ fontFamily: F.mono, fontSize: 19, color: C.faint }}>05_sigma_convergence.csv</span>
      </div>
    </Shot>
  );
};
