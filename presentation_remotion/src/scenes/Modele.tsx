import React from 'react';
import { useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT } from '../anim';
import { Kicker, easeAt } from '../components/Cine';
import { Glow, Shot } from '../components/Stage';
import { Tex } from '../components/Tex';
import { LM_TESTS, MODELS, NESTED } from '../data';
import { fnum } from '../format';
import { C, F, M, editorialAccent, rgba, tabNum } from '../theme';

const DUR = 600;

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT A — tests LM robustes : l'erreur spatiale domine
   ═══════════════════════════════════════════════════════════════════════════ */

const LM_MAX = 45;
const LM_X0 = 160;
const LM_W = 1600;

const lmErr = LM_TESTS.find((r) => r.code === 'LM-err robuste')!;
const lmLag = LM_TESTS.find((r) => r.code === 'LM-lag robuste')!;
const lmErrAbs = LM_TESTS.find((r) => r.code === 'LM-err')!;
const lmLagAbs = LM_TESTS.find((r) => r.code === 'LM-lag')!;

const BeatLM: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame > 212) return null;
  const out = 1 - easeAt(frame, 192, 16, EASE_INOUT);
  const headP = easeAt(frame, 4, 22, EASE_OUT);
  const row1P = easeAt(frame, 20, 24, EASE_OUT);
  const row2P = easeAt(frame, 56, 24, EASE_OUT);
  const bar1 = easeAt(frame, 30, 68, EASE_INOUT);
  const bar2 = easeAt(frame, 68, 58, EASE_INOUT);
  const axesP = easeAt(frame, 16, 22, EASE_OUT);
  const noteP = easeAt(frame, 118, 26, EASE_OUT);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 9);

  const v1 = lmErr.cond * bar1;
  const v2 = lmLag.cond * bar2;
  const w1 = (v1 / LM_MAX) * LM_W;
  const w2 = (v2 / LM_MAX) * LM_W;

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: out }}>
      <Glow x={760} y={382} w={700} h={180} color="rgba(223,180,100,0.16)" opacity={bar1} />

      {/* En-tête */}
      <div style={{ position: 'absolute', left: M + 12, top: 54, opacity: headP }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 38, height: 2.5, background: C.gold }} />
          <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            TESTS LM · RÉSIDUS FE · χ²(1)
          </Kicker>
        </div>
        <div
          style={{
            marginTop: 14,
            fontFamily: F.sans,
            fontSize: 64,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            color: C.ink,
            transform: `translateY(${(1 - headP) * 14}px)`,
          }}
        >
          L'erreur spatiale <span style={editorialAccent(C.goldBright)}>l'emporte</span>
        </div>
        <div style={{ marginTop: 12, fontFamily: F.sans, fontSize: 25, fontWeight: 500, color: C.inkSoft }}>
          Tests robustes conditionnels · H₀ : absence de dépendance spatiale
        </div>
      </div>

      {/* Graduations */}
      <div style={{ position: 'absolute', left: 0, top: 0, opacity: axesP }}>
        {[0, 10, 20, 30, 40].map((t) => {
          const x = LM_X0 + (t / LM_MAX) * LM_W;
          return (
            <React.Fragment key={t}>
              <div style={{ position: 'absolute', left: x, top: 292, width: 1, height: 518, background: rgba(C.ink, t === 0 ? 0.26 : 0.08) }} />
              <div
                style={{
                  position: 'absolute',
                  left: x,
                  top: 832,
                  transform: 'translateX(-50%)',
                  fontFamily: F.mono,
                  fontSize: 20,
                  fontWeight: 500,
                  color: C.muted,
                  ...tabNum,
                }}
              >
                {t}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Ligne 1 : LM-err robuste = 39,99 */}
      <div style={{ position: 'absolute', left: LM_X0, top: 352, width: LM_W, opacity: row1P, transform: `translateY(${(1 - row1P) * 12}px)` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ fontFamily: F.sans, fontSize: 38, fontWeight: 700, letterSpacing: '-0.015em', color: C.ink }}>
              LM-err robuste
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 12, fontFamily: F.sans, fontSize: 24, fontWeight: 520, color: C.inkSoft }}>
              <Tex size={27} color={C.ink}>{'H_0 : \\lambda = 0 \\mid \\rho'}</Tex>
              <span style={{ color: C.muted }}>·</span>
              <span>rejetée</span>
              <span style={{ fontFamily: F.mono, fontSize: 21, fontWeight: 600, color: C.goldBright }}>p = 2,6×10⁻¹⁰</span>
            </div>
          </div>
          <div
            style={{
              fontSize: 110,
              fontWeight: 700,
              letterSpacing: '-0.025em',
              lineHeight: 0.92,
              color: C.goldBright,
              ...tabNum,
            }}
          >
            {fnum(v1, 2)}
          </div>
        </div>
        <div style={{ position: 'relative', marginTop: 28, height: 18 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: LM_W, height: 14, borderRadius: 14, background: 'rgba(148,163,184,0.09)' }} />
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: Math.max(0, w1),
              height: 14,
              borderRadius: 14,
              background: `linear-gradient(90deg, ${rgba(C.gold, 0.45)} 0%, ${C.gold} 42%, ${C.goldBright} 100%)`,
            }}
          />
        </div>
      </div>

      {/* Ligne 2 : LM-lag robuste = 0,44 */}
      <div style={{ position: 'absolute', left: LM_X0, top: 566, width: LM_W, opacity: row2P, transform: `translateY(${(1 - row2P) * 12}px)` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ fontFamily: F.sans, fontSize: 38, fontWeight: 700, letterSpacing: '-0.015em', color: C.ink }}>
              LM-lag robuste
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 12, fontFamily: F.sans, fontSize: 24, fontWeight: 520, color: C.inkSoft }}>
              <Tex size={27} color={C.cyan}>{'H_0 : \\rho = 0 \\mid \\lambda'}</Tex>
              <span style={{ color: C.muted }}>·</span>
              <span>non rejetée</span>
              <span style={{ fontFamily: F.mono, fontSize: 21, fontWeight: 600, color: C.ink }}>p = 0,505</span>
            </div>
          </div>
          <div
            style={{
              fontSize: 110,
              fontWeight: 700,
              letterSpacing: '-0.025em',
              lineHeight: 0.92,
              color: C.cyan,
              ...tabNum,
            }}
          >
            {fnum(v2, 2)}
          </div>
        </div>
        <div style={{ position: 'relative', marginTop: 28, height: 18 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: LM_W, height: 14, borderRadius: 14, background: 'rgba(148,163,184,0.12)' }} />
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: Math.max(8, w2),
              height: 14,
              borderRadius: 14,
              background: C.cyan,
            }}
          />
        </div>
      </div>

      {/* Note de bas de beat */}
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          right: M + 12,
          bottom: 58,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          opacity: noteP,
          fontFamily: F.sans,
          fontSize: 21,
          fontWeight: 500,
          color: C.muted,
        }}
      >
        <span>
          En absolu, les deux composantes sont significatives : LM-lag = {fnum(lmLagAbs.abs, 2)} · LM-err = {fnum(lmErrAbs.abs, 2)} (p &lt; 0,001)
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 18, color: C.faint }}>09_lm_tests.csv</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT B — ΔAIC / ΔBIC sur les huit modèles
   ═══════════════════════════════════════════════════════════════════════════ */

const AIC_DENOM = Math.log10(1 + 852.7286);
const AIC_X0 = 330;
const AIC_W = 1130;
const aicLen = (d: number) => (Math.log10(1 + d) / AIC_DENOM) * AIC_W;
const AIC_SORTED = [...MODELS].sort((a, b) => a.deltaAic - b.deltaAic);
const ROW_H = 62;
const ROW_TOP = 296;

const BeatAic: React.FC<{ lf: number }> = ({ lf }) => {
  if (lf < 0 || lf > 218) return null;
  const out = 1 - easeAt(lf, 198, 16, EASE_INOUT);
  const headP = easeAt(lf, 2, 22, EASE_OUT);
  const axesP = easeAt(lf, 10, 24, EASE_OUT);
  const footP = easeAt(lf, 108, 26, EASE_OUT);
  const pulse = 0.5 + 0.5 * Math.sin(lf / 12);

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: out }}>
      {/* En-tête */}
      <div style={{ position: 'absolute', left: M + 12, top: 48, opacity: headP }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 38, height: 2.5, background: C.gold }} />
          <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            COMPARAISON DES MODÈLES · AIC / BIC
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
            transform: `translateY(${(1 - headP) * 14}px)`,
          }}
        >
          Le <span style={{ color: C.goldBright }}>SDM</span> devance les <span style={editorialAccent(C.goldBright)}>sept autres</span>
        </div>
        <div style={{ marginTop: 8, fontFamily: F.sans, fontSize: 22, fontWeight: 500, color: C.inkSoft }}>
          Écart d'AIC et de BIC par rapport au SDM · échelle log(1 + Δ) · N = 236, T = 21
        </div>
      </div>

      {/* Légende */}
      <div
        style={{
          position: 'absolute',
          right: M + 10,
          top: 56,
          display: 'flex',
          alignItems: 'center',
          gap: 28,
          opacity: axesP,
          fontFamily: F.sans,
          fontSize: 21,
          fontWeight: 600,
          color: C.ink,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 28, height: 5, borderRadius: 5, background: C.cyan }} />
          ΔAIC
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 28, height: 5, borderRadius: 5, background: C.violet }} />
          ΔBIC
        </span>
      </div>

      {/* En-têtes de colonnes */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 252,
          width: 1920,
          opacity: axesP,
          fontFamily: F.sans,
          fontSize: 18,
          fontWeight: 680,
          letterSpacing: '0.1em',
          color: C.muted,
        }}
      >
        <span style={{ position: 'absolute', left: M + 12 }}>MODÈLE</span>
        <span style={{ position: 'absolute', left: 1552, width: 120, textAlign: 'right' }}>ΔAIC</span>
        <span style={{ position: 'absolute', left: 1700, width: 124, textAlign: 'right' }}>ΔBIC</span>
      </div>

      {/* Grille verticale */}
      <div style={{ position: 'absolute', left: 0, top: 0, opacity: axesP }}>
        {[0, 1, 10, 100, 800].map((t) => {
          const x = AIC_X0 + aicLen(t);
          return (
            <React.Fragment key={t}>
              <div style={{ position: 'absolute', left: x, top: ROW_TOP - 6, width: 1, height: ROW_H * 8 + 18, background: rgba(C.ink, t === 0 ? 0.26 : 0.08) }} />
              <div style={{ position: 'absolute', left: x, top: ROW_TOP + ROW_H * 8 + 20, transform: 'translateX(-50%)', fontFamily: F.mono, fontSize: 19, fontWeight: 500, color: C.muted }}>
                {t === 0 ? '0' : t === 1 ? '1' : t}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Lignes */}
      {AIC_SORTED.map((m, i) => {
        const top = ROW_TOP + i * ROW_H;
        const isSDM = m.key === 'SDM';
        const p = easeAt(lf, 12 + i * 7, 22, EASE_OUT);
        const barP = easeAt(lf, 18 + i * 7, 48, EASE_INOUT);
        const la = aicLen(m.deltaAic) * barP;
        const lb = aicLen(m.deltaBic) * barP;
        const rowIn = 0.35 + 0.65 * p;
        return (
          <div
            key={m.key}
            style={{
              position: 'absolute',
              left: 0,
              top,
              width: 1920,
              height: ROW_H,
              opacity: rowIn,
              transform: `translateY(${(1 - p) * 8}px)`,
            }}
          >
            {isSDM && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    left: M,
                    top: 3,
                    width: 1920 - 2 * M,
                    height: ROW_H - 6,
                    borderRadius: 12,
                    background: 'linear-gradient(90deg, rgba(223,180,100,0.16) 0%, rgba(223,180,100,0.06) 60%, rgba(223,180,100,0.02) 100%)',
                    border: '1px solid rgba(223,180,100,0.26)',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: M,
                    top: 10,
                    width: 3,
                    height: ROW_H - 20,
                    borderRadius: 3,
                    background: C.goldBright,
                  }}
                />
              </>
            )}
            <div
              style={{
                position: 'absolute',
                left: 112,
                top: 0,
                width: 184,
                height: ROW_H,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                fontFamily: F.sans,
                fontSize: isSDM ? 28 : 25,
                fontWeight: isSDM ? 700 : 600,
                letterSpacing: isSDM ? '-0.01em' : '0.01em',
                color: isSDM ? C.goldBright : C.ink,
              }}
            >
              {m.key}
            </div>

            {/* ΔAIC */}
            <div
              style={{
                position: 'absolute',
                left: AIC_X0,
                top: ROW_H / 2 - 14,
                width: Math.max(la, isSDM ? 5 : 0),
                height: 9,
                borderRadius: 9,
                background: isSDM ? C.goldBright : `linear-gradient(90deg, ${rgba(C.cyan, 0.55)}, ${C.cyan})`,
              }}
            />
            {/* ΔBIC */}
            <div
              style={{
                position: 'absolute',
                left: AIC_X0,
                top: ROW_H / 2 + 5,
                width: Math.max(lb, isSDM ? 5 : 0),
                height: 9,
                borderRadius: 9,
                background: isSDM ? C.gold : `linear-gradient(90deg, ${rgba(C.violet, 0.5)}, ${C.violet})`,
              }}
            />

            <div
              style={{
                position: 'absolute',
                left: 1552,
                top: 0,
                width: 120,
                height: ROW_H,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                fontFamily: F.mono,
                fontSize: isSDM ? 25 : 23,
                fontWeight: isSDM ? 700 : 600,
                color: isSDM ? C.goldBright : C.ink,
                ...tabNum,
              }}
            >
              {m.deltaAic === 0 ? '0' : fnum(m.deltaAic, 2)}
            </div>
            <div
              style={{
                position: 'absolute',
                left: 1700,
                top: 0,
                width: 124,
                height: ROW_H,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                fontFamily: F.mono,
                fontSize: isSDM ? 25 : 23,
                fontWeight: isSDM ? 700 : 560,
                color: isSDM ? C.goldBright : C.inkSoft,
                ...tabNum,
              }}
            >
              {m.deltaBic === 0 ? '0' : fnum(m.deltaBic, 2)}
            </div>
          </div>
        );
      })}

      {/* Ligne de synthèse */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 842,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          opacity: footP,
          transform: `translateY(${(1 - footP) * 10}px)`,
        }}
      >
        <span style={{ width: 42 * footP, height: 2.5, background: C.gold }} />
        <span
          style={{
            fontFamily: F.sans,
            fontSize: 38,
            fontWeight: 700,
            letterSpacing: '-0.015em',
            color: C.goldBright,
          }}
        >
          SDM · ΔAIC = 0 · ΔBIC = 0
        </span>
        <span style={{ width: 42 * footP, height: 2.5, background: C.gold }} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          right: M + 12,
          bottom: 52,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: F.sans,
          fontSize: 21,
          fontWeight: 500,
          color: C.muted,
          opacity: axesP,
        }}
      >
        <span>La FE non spatiale accuse 852,73 points d'AIC de retard ; le SDEM 7,19 ; le GNS 1,19.</span>
        <span style={{ fontFamily: F.mono, fontSize: 18, color: C.faint }}>12_model_comparison.csv</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT C — test décisif GNS vs SDM
   ═══════════════════════════════════════════════════════════════════════════ */

const gnsSdm = NESTED.find((r) => r.unrestricted === 'GNS' && r.restricted === 'SDM')!;

const BeatLr: React.FC<{ lf: number }> = ({ lf }) => {
  if (lf < 0) return null;
  const headP = easeAt(lf, 2, 22, EASE_OUT);
  const pairP = easeAt(lf, 12, 26, EASE_OUT);
  const lrP = easeAt(lf, 28, 26, EASE_OUT);
  const pP = easeAt(lf, 42, 24, EASE_OUT);
  const ruleP = easeAt(lf, 58, 28, EASE_INOUT);
  const noteP = easeAt(lf, 74, 24, EASE_OUT);
  const footP = easeAt(lf, 92, 24, EASE_OUT);
  const pulse = 0.5 + 0.5 * Math.sin(lf / 10);

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Glow x={1160} y={486} w={560} h={240} color="rgba(223,180,100,0.15)" opacity={lrP} />

      {/* En-tête */}
      <div style={{ position: 'absolute', left: M + 12, top: 54, opacity: headP }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 38, height: 2.5, background: C.gold }} />
          <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            TEST EMBOÎTÉ · GNS vs SDM
          </Kicker>
        </div>
        <div
          style={{
            marginTop: 14,
            fontFamily: F.sans,
            fontSize: 66,
            fontWeight: 700,
            letterSpacing: '-0.022em',
            lineHeight: 1.1,
            color: C.ink,
            transform: `translateY(${(1 - headP) * 14}px)`,
          }}
        >
          Le GNS n'apporte <span style={editorialAccent(C.goldBright)}>rien</span>
        </div>
      </div>

      {/* Duo de modèles */}
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          top: 280,
          display: 'flex',
          alignItems: 'baseline',
          gap: 28,
          opacity: pairP,
          transform: `translateY(${(1 - pairP) * 14}px)`,
        }}
      >
        <span style={{ fontFamily: F.sans, fontSize: 122, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 0.94, color: C.inkSoft }}>
          GNS
        </span>
        <span style={{ fontFamily: F.serif, fontStyle: 'italic', fontSize: 52, fontWeight: 500, color: C.muted }}>vs</span>
        <span
          style={{
            fontFamily: F.sans,
            fontSize: 124,
            fontWeight: 700,
            letterSpacing: '-0.025em',
            lineHeight: 0.94,
            color: C.goldBright,
          }}
        >
          SDM
        </span>
        <span style={{ marginLeft: 8, fontFamily: F.mono, fontSize: 24, fontWeight: 600, color: C.inkSoft, letterSpacing: '0.02em' }}>
          H₀ : λ = 0
        </span>
      </div>

      {/* LR + p */}<div
        style={{
          position: 'absolute',
          left: M + 12,
          top: 486,
          display: 'flex',
          alignItems: 'baseline',
          gap: 32,
        }}
      >
        <span
          style={{
            fontSize: 140,
            fontWeight: 700,
            letterSpacing: '-0.025em',
            lineHeight: 0.96,
            color: C.ink,
            opacity: lrP,
            transform: `translateY(${(1 - lrP) * 18}px)`,
            display: 'inline-block',
            ...tabNum,
          }}
        >
          LR = {fnum(gnsSdm.lr, 2)}
        </span>
        <span
          style={{
            fontSize: 98,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            lineHeight: 1,
            color: C.goldBright,
            opacity: pP,
            transform: `translateY(${(1 - pP) * 16}px)`,
            display: 'inline-block',
            ...tabNum,
          }}
        >
          p = {gnsSdm.pLr}
        </span>
      </div>

      {/* Filet + conclusion */}
      <div style={{ position: 'absolute', left: M + 12, top: 686, width: 1704, height: 1.5, background: rgba(C.inkSoft, 0.28), transformOrigin: '0% 50%', transform: `scaleX(${ruleP})` }} />
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          top: 722,
          opacity: noteP,
          transform: `translateY(${(1 - noteP) * 12}px)`,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          fontFamily: F.sans,
          fontSize: 36,
          fontWeight: 540,
          letterSpacing: '-0.01em',
          color: C.ink,
        }}
      >
        <span style={{ width: 12, height: 12, borderRadius: 12, background: C.goldBright }} />
        <span>
          On ne rejette pas <span style={{ color: C.coral, fontWeight: 700 }}>λ = 0</span> : le SDM est une représentation{' '}
          <span style={editorialAccent(C.goldBright)}>parcimonieuse suffisante</span>.
        </span>
      </div>

      {/* Note de bas de beat */}
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          right: M + 12,
          bottom: 58,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          opacity: footP,
          fontFamily: F.sans,
          fontSize: 21,
          fontWeight: 500,
          color: C.muted,
        }}
      >
        <span>
          GNS non retenu : ΔAIC = 1,19 · ΔBIC = 7,70 · λ̂ = −0,073 (é.-t. 0,077 ; p = 0,343)
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 18, color: C.faint }}>13_nested_tests.csv</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   ASSEMBLAGE — 600 images (20 s)
   ═══════════════════════════════════════════════════════════════════════════ */

export const Modele: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Shot duration={DUR} fadeIn={8} fadeOut={14} glowCyan={0.85} glowGold={1.0} glowCoral={0.55}>
      <BeatLM frame={frame} />
      <BeatAic lf={frame - 204} />
      <BeatLr lf={frame - 414} />
    </Shot>
  );
};
