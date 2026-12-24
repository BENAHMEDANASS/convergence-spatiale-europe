import React from 'react';
import { useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT, clamp01 } from '../anim';
import { Kicker, easeAt } from '../components/Cine';
import { Brace, WipeTex, track, windowWeight } from '../components/Manim';
import { Glow, Shot } from '../components/Stage';
import { C, F, M, rgba } from '../theme';

/* ─────────────────────────── constantes ─────────────────────────── */

const DUR = 840; // 28 s
const SIZE = 74;
const CYAN = C.cyan;
const VIOLET = C.violet;
const CORAL = C.coral;
const GOLD = C.gold;

/* ─────────────────────────── états du modèle ─────────────────────────── */

type StripModel = { key: string; rho: boolean; theta: boolean; lambda: boolean };

const STRIP: StripModel[] = [
  { key: 'FE', rho: false, theta: false, lambda: false },
  { key: 'SLX', rho: false, theta: true, lambda: false },
  { key: 'SAR', rho: true, theta: false, lambda: false },
  { key: 'SEM', rho: false, theta: false, lambda: true },
  { key: 'SDM', rho: true, theta: true, lambda: false },
  { key: 'SDEM', rho: false, theta: true, lambda: true },
  { key: 'SARAR', rho: true, theta: false, lambda: true },
  { key: 'GNS', rho: true, theta: true, lambda: true },
];

/** Fenêtre d'opacité 0→1→0 avec fondu entrant/sortant. */
const win = (frame: number, a: number, b: number, fade = 9): number => {
  const pin = easeAt(frame, a, fade, EASE_OUT);
  const pout = b >= 9999 ? 0 : easeAt(frame, b, fade, EASE_INOUT);
  return clamp01(pin - pout);
};

const STATE_ACTIVE: { idx: number; a: number; b: number }[] = [
  { idx: 7, a: -9999, b: 182 }, // GNS
  { idx: 0, a: 182, b: 255 }, // FE
  { idx: 2, a: 255, b: 327 }, // SAR
  { idx: 3, a: 327, b: 402 }, // SEM
  { idx: 4, a: 402, b: 99999 }, // SDM
];

/* ─────────────────────────── termes d'équation ─────────────────────────── */

type BraceSpec = { p: number; color: string; label: string };

const Term: React.FC<{
  tex: string;
  color?: string;
  size?: number;
  delay: number;
  opacity?: number;
  brace?: BraceSpec;
  weight?: string;
}> = ({ tex, color = C.ink, size = SIZE, delay, opacity = 1, brace }) => (
  <span
    style={{
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'flex-start',
      paddingBottom: brace ? 56 : 0,
      opacity,
    }}
  >
    <WipeTex tex={tex} size={size} color={color} delay={delay} duration={20} rise={10} />
    {brace && (
      <span
        style={{
          position: 'absolute',
          left: 2,
          right: 2,
          bottom: 0,
          opacity: brace.p > 0.002 ? 1 : 0,
        }}
      >
        <span style={{ display: 'block' }}>
          <Brace progress={brace.p} color={brace.color} strokeWidth={2.8} />
        </span>
        <span
          style={{
            display: 'block',
            marginTop: 6,
            textAlign: 'center',
            fontFamily: F.sans,
            fontSize: 21,
            fontWeight: 650,
            letterSpacing: 0.1,
            color: brace.color,
            whiteSpace: 'nowrap',
          }}
        >
          {brace.label}
        </span>
      </span>
    )}
  </span>
);

/**
 * Terme spatial complet : préfixe coloré (ρ, θ, λ) + ( + W doré souligné +
 * suite du lag. Accolade dessinée sous le terme, rature rouge animée.
 */
const ParamTerm: React.FC<{
  prefix: string;
  rest: string;
  color: string;
  delay: number;
  opacity: number;
  strike: number;
  brace: BraceSpec;
  wUnderline: number;
}> = ({ prefix, rest, color, delay, opacity, strike, brace, wUnderline }) => (
  <span
    style={{
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'flex-start',
      paddingBottom: 56,
      opacity,
    }}
  >
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
      <WipeTex tex={prefix} size={SIZE} color={color} delay={delay} duration={20} rise={10} />
      <WipeTex tex="(" size={SIZE} color={color} delay={delay + 2} duration={20} rise={10} />
      <span style={{ position: 'relative', display: 'inline-flex' }}>
        <WipeTex tex="W" size={SIZE} color={GOLD} delay={delay + 4} duration={20} rise={10} />
        <span
          style={{
            position: 'absolute',
            left: 4,
            right: 4,
            bottom: 10,
            height: 3.8,
            borderRadius: 4,
            background: GOLD,
            transformOrigin: '0% 50%',
            transform: `scaleX(${clamp01(wUnderline)})`,
            opacity: wUnderline > 0.002 ? 1 : 0,
          }}
        />
      </span>
      <WipeTex tex={rest} size={SIZE} color={color} delay={delay + 6} duration={20} rise={10} />
    </span>

    {/* Accolade + libellé sous le terme */}
    <span
      style={{
        position: 'absolute',
        left: 16,
        right: -4,
        bottom: 0,
        opacity: brace.p > 0.002 ? 1 : 0,
      }}
    >
      <span style={{ display: 'block' }}>
        <Brace progress={brace.p} color={brace.color} strokeWidth={2.8} />
      </span>
      <span
        style={{
          display: 'block',
          marginTop: 6,
          textAlign: 'center',
          fontFamily: F.sans,
          fontSize: 21,
          fontWeight: 650,
          color: brace.color,
          whiteSpace: 'nowrap',
        }}
      >
        {brace.label}
      </span>
    </span>

    {/* Rature rouge lumineuse */}
    {strike > 0.002 && (
      <>
        <span
          style={{
            position: 'absolute',
            left: -8,
            top: SIZE * 0.57,
            width: '100%',
            height: 5,
            borderRadius: 5,
            background: CORAL,
            transformOrigin: '0% 50%',
            transform: `scaleX(${clamp01(strike)})`,
          }}
        />
        <span
          style={{
            position: 'absolute',
            left: -8,
            top: SIZE * 0.57 + 5,
            width: '100%',
            opacity: clamp01(strike * 1.2) * 0.22,
            pointerEvents: 'none',
          }}
        />
      </>
    )}
  </span>
);

/* ─────────────────────────── libellé d'état ─────────────────────────── */

type LabelState = {
  key: string;
  title: string;
  sub: string;
  a: number;
  b: number;
  final?: boolean;
  accent?: string;
};

const LABELS: LabelState[] = [
  { key: 'GNS', title: 'GNS', sub: 'Manski · spécification générale', a: 110, b: 176 },
  { key: 'FE', title: 'FE', sub: 'ρ = θ = λ = 0 · effets fixes', a: 184, b: 251 },
  { key: 'SAR', title: 'SAR', sub: 'ρ ≠ 0 · θ = λ = 0', a: 259, b: 323 },
  { key: 'SEM', title: 'SEM', sub: 'λ ≠ 0 · ρ = θ = 0', a: 331, b: 399 },
  { key: 'SDM', title: 'SDM', sub: 'ρ ≠ 0 · θ ≠ 0 · λ = 0', a: 407, b: 452 },
  { key: 'SDM-R', title: 'SDM — retenu', sub: 'Modèle retenu · parcimonieux et robuste', a: 456, b: 99999, final: true, accent: GOLD },
];

const StateLabel: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: 574, height: 160 }}>
    {LABELS.map((l) => {
      const op = l.final ? easeAt(frame, l.a, 18, EASE_OUT) : windowWeight(frame, l.a, l.b, 10, 10);
      if (op <= 0.002) return null;
      const rise = (1 - op) * 16;
      const pulse = 0.5 + 0.5 * Math.sin(frame / 12);
      if (l.final) {
        return (
          <div
            key={l.key}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              textAlign: 'center',
              opacity: op,
              transform: `translateY(${rise}px) scale(${0.97 + 0.03 * op})`,
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 22,
              }}
            >
              <span
                style={{
                  width: 46,
                  height: 2,
                  background: `linear-gradient(90deg, ${rgba(GOLD, 0)}, ${GOLD})`,
                }}
              />
              <span
                style={{
                  fontFamily: F.sans,
                  fontSize: 64,
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: C.goldBright,
                  lineHeight: 1.1,
                }}
              >
                {l.title}
              </span>
              <span
                style={{
                  width: 52,
                  height: 2.5,
                  background: `linear-gradient(90deg, ${GOLD}, ${rgba(GOLD, 0)})`,
                }}
              />
            </div>
            <div
              style={{
                marginTop: 10,
                fontFamily: F.sans,
                fontSize: 25,
                fontWeight: 520,
                letterSpacing: '0.005em',
                color: C.inkSoft,
              }}
            >
              {l.sub}
            </div>
          </div>
        );
      }
      return (
        <div
          key={l.key}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 4,
            textAlign: 'center',
            opacity: op,
            transform: `translateY(${rise}px)`,
          }}
        >
          <div
            style={{
              fontFamily: F.sans,
              fontSize: 56,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
              color: C.ink,
            }}
          >
            {l.title}
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: F.sans,
              fontSize: 25,
              fontWeight: 520,
              letterSpacing: '0.005em',
              color: C.inkSoft,
            }}
          >
            {l.sub}
          </div>
        </div>
      );
    })}
  </div>
);

/* ─────────────────────────── frise des 8 modèles ─────────────────────────── */

const ModelStrip: React.FC<{ frame: number }> = ({ frame }) => {
  const stripIn = easeAt(frame, 44, 30, EASE_OUT);
  return (
    <div
      style={{
        position: 'absolute',
        left: 108,
        right: 108,
        top: 780,
        opacity: stripIn,
        transform: `translateY(${(1 - stripIn) * 16}px)`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <span style={{ fontFamily: F.sans, fontSize: 19, fontWeight: 680, letterSpacing: '0.14em', color: C.muted }}>
          HUIT MODÈLES EMBOÎTÉS
        </span>
        <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, rgba(203,213,225,0.32), rgba(203,213,225,0.05))' }} />
        <span style={{ fontFamily: F.sans, fontSize: 20, fontWeight: 520, color: C.inkSoft }}>
          <span style={{ color: CYAN, fontWeight: 700 }}>ρ</span> retard endogène · <span style={{ color: VIOLET, fontWeight: 700 }}>θ</span> effets des X ·{' '}
          <span style={{ color: CORAL, fontWeight: 700 }}>λ</span> erreur spatiale
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {STRIP.map((m, i) => {
          const active = STATE_ACTIVE.find((s) => s.idx === i);
          const act = active ? win(frame, active.a, active.b, 8) : 0;
          const lit = easeAt(frame, 606 + i * 14, 26, EASE_OUT);
          const boost = Math.max(act, lit);
          const litPulse = lit > 0 && lit < 1 ? Math.sin(lit * Math.PI) : 0;
          const underline = Math.max(act, lit);
          const isSDM = m.key === 'SDM';
          const underlineColor = act > 0.5 ? GOLD : CYAN;
          return (
            <div
              key={m.key}
              style={{
                position: 'relative',
                width: 186,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                paddingTop: 4,
                paddingBottom: 14,
                opacity: 0.72 + 0.28 * clamp01(boost),
              }}
            >
              <div
                style={{
                  fontFamily: F.sans,
                  fontSize: isSDM ? 28 : 26,
                  fontWeight: act > 0.5 || isSDM ? 700 : 620,
                  letterSpacing: '0.01em',
                  color: act > 0.5 ? (isSDM ? C.goldBright : C.ink) : boost > 0.4 ? C.ink : C.inkSoft,
                }}
              >
                {m.key}
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8, height: 28, alignItems: 'center' }}>
                {[
                  { sym: 'ρ', on: m.rho, col: CYAN },
                  { sym: 'θ', on: m.theta, col: VIOLET },
                  { sym: 'λ', on: m.lambda, col: CORAL },
                ].map((s) => (
                  <span
                    key={s.sym}
                    style={{
                      fontFamily: '"Inter", sans-serif',
                      fontSize: 23,
                      fontWeight: 700,
                      color: s.on ? s.col : C.ghost,
                      opacity: s.on ? 0.75 + 0.25 * clamp01(Math.max(act, lit)) : 0.7,
                      lineHeight: 1,
                    }}
                  >
                    {s.on ? s.sym : '·'}
                  </span>
                ))}
              </div>
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 34,
                  right: 34,
                  height: 3,
                  borderRadius: 3,
                  background: underlineColor,
                  transformOrigin: '50% 50%',
                  transform: `scaleX(${clamp01(underline)})`,
                  opacity: clamp01(underline * 1.5) * (0.55 + 0.45 * act + 0.15 * litPulse),
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ─────────────────────────── scène ─────────────────────────── */

/**
 * De Manski au SDM : équation générale écrite terme par terme, accolades
 * lumineuses sous les lags spatiaux, ratures rouges et libellé flottant
 * GNS → FE → SAR → SEM → SDM — retenu (halo or), puis frise des huit modèles.
 */
export const Specs: React.FC = () => {
  const frame = useCurrentFrame();

  // Ratures et atténuations des paramètres spatiaux.
  const strikeRho = track(frame, [170, 184, 250, 264, 322, 336, 400, 414], [0, 1, 1, 0, 0, 1, 1, 0], EASE_INOUT);
  const strikeTheta = track(frame, [173, 187, 400, 414], [0, 1, 1, 0], EASE_INOUT);
  const strikeLambda = track(frame, [176, 190, 332, 346, 400, 414], [0, 1, 1, 0, 0, 1], EASE_INOUT);

  const opRho = track(frame, [184, 196, 256, 268, 336, 348, 408, 420], [1, 0.36, 0.36, 1, 1, 0.36, 0.36, 1], EASE_INOUT);
  const opTheta = track(frame, [186, 198, 408, 420], [1, 0.36, 0.36, 1], EASE_INOUT);
  const opLambda = track(frame, [188, 200, 342, 354, 412, 424], [1, 0.36, 0.36, 1, 1, 0.36], EASE_INOUT);

  // Accolades dessinées.
  const braceRho = easeAt(frame, 88, 22, EASE_INOUT);
  const braceTheta = easeAt(frame, 95, 22, EASE_INOUT);
  const braceLambda = easeAt(frame, 102, 22, EASE_INOUT);
  const wUnderline = easeAt(frame, 104, 24, EASE_INOUT);

  // Halo or du modèle retenu.
  const haloP = easeAt(frame, 448, 42, EASE_INOUT);
  const haloBreath = 0.86 + 0.14 * Math.sin(frame / 18);
  const eqIn = 1; // écriture terme par terme via WipeTex

  return (
    <Shot duration={DUR} fadeIn={10} fadeOut={12} glowCyan={0.55} glowGold={0.75 + 0.35 * haloP} glowCoral={0.25}>
      {/* Halo chaud derrière l'équation retenue */}
      <Glow x={960 - 600} y={230} w={1200} h={600} color={`rgba(223,180,100,${0.22 * haloP * haloBreath})`} opacity={1} />
      <Glow x={960 - 420} y={560} w={840} h={360} color={`rgba(223,180,100,${0.16 * haloP})`} opacity={1} />

      {/* En-tête net */}
      <div style={{ position: 'absolute', left: M + 12, top: 60, display: 'flex', alignItems: 'center', gap: 18 }}>
        <div style={{ width: 38 * easeAt(frame, 4, 24, EASE_OUT), height: 2.5, background: GOLD }} />
        <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.14em', fontWeight: 680 }}>
          DE MANSKI AU SDM
        </Kicker>
      </div>
      <div
        style={{
          position: 'absolute',
          right: M + 12,
          top: 60,
          fontFamily: F.sans,
          fontSize: 23,
          color: C.muted,
          fontWeight: 520,
          opacity: easeAt(frame, 14, 24, EASE_OUT),
        }}
      >
        spécification spatiale · effets fixes régionaux et temporels
      </div>

      {/* Équation plein écran */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 190,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: eqIn,
        }}
      >
        {/* Ligne 1 : g_it = ρ(Wg_t)_i + x_it'β + θ(Wx_t)_i' + μ_i + τ_t + u_it */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 15 }}>
          <Term tex="g_{it}" delay={2} />
          <Term tex="=" color={C.muted} delay={7} />
          <ParamTerm
            prefix="ρ"
            rest="g_t)_i"
            color={CYAN}
            delay={10}
            opacity={opRho}
            strike={strikeRho}
            wUnderline={wUnderline}
            brace={{ p: braceRho, color: CYAN, label: 'ρ · retard endogène' }}
          />
          <Term tex="+" color={C.muted} delay={20} />
          <Term tex="x_{it}'\beta" delay={22} />
          <Term tex="+" color={C.muted} delay={28} />
          <ParamTerm
            prefix="θ"
            rest="x_t)_i'"
            color={VIOLET}
            delay={30}
            opacity={opTheta}
            strike={strikeTheta}
            wUnderline={wUnderline}
            brace={{ p: braceTheta, color: VIOLET, label: 'θ · effets des voisins' }}
          />
          <Term tex="+" color={C.muted} delay={40} />
          <Term tex="\mu_i" color={C.inkSoft} delay={42} />
          <Term tex="+" color={C.muted} delay={47} />
          <Term tex="\tau_t" color={C.inkSoft} delay={49} />
          <Term tex="+" color={C.muted} delay={54} />
          <Term tex="u_{it}" delay={56} />
        </div>

        {/* Ligne 2 : u_it = λ(Wu_t)_i + ε_it */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 15, marginTop: 16 }}>
          <Term tex="u_{it}" delay={62} />
          <Term tex="=" color={C.muted} delay={67} />
          <ParamTerm
            prefix="λ"
            rest="u_t)_i"
            color={CORAL}
            delay={70}
            opacity={opLambda}
            strike={strikeLambda}
            wUnderline={wUnderline}
            brace={{ p: braceLambda, color: CORAL, label: 'λ · autocorrélation des erreurs' }}
          />
          <Term tex="+" color={C.muted} delay={82} />
          <Term tex="\varepsilon_{it}" delay={84} />
        </div>
      </div>

      {/* Libellé flottant de l'état courant */}
      <StateLabel frame={frame} />

      {/* Frise des huit modèles */}
      <ModelStrip frame={frame} />

      {/* Fin : mention flottante de parcimonie */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 42,
          textAlign: 'center',
          fontFamily: F.sans,
          fontSize: 23,
          fontWeight: 520,
          color: C.inkSoft,
          opacity: easeAt(frame, 700, 26, EASE_OUT),
        }}
      >
        <span style={{ color: C.goldBright, fontWeight: 700 }}>SDM</span> retenu ·{' '}
        <span style={{ color: C.ink, fontWeight: 600 }}>GNS vs SDM : LR = 0,81 · p = 0,369</span> (non rejet de λ = 0)
      </div>
    </Shot>
  );
};
