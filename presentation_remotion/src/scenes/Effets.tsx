import React from 'react';
import { useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT, mix } from '../anim';
import { Kicker, easeAt } from '../components/Cine';
import { Glow, Shot } from '../components/Stage';
import { Tex } from '../components/Tex';
import { FOREST, MULTIPLIER, SDM_EFFECTS, SPEED } from '../data';
import { fnum } from '../format';
import { C, F, M, editorialAccent, rgba, tabNum } from '../theme';

const DUR = 750;

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT A — double forest plot vectoriel (FOREST, 8 modèles)
   ═══════════════════════════════════════════════════════════════════════════ */

const ROW_TOP = 314;
const ROW_H = 68;
const LEFT_X0 = 310;
const LEFT_X1 = 850;
const LEFT_W = LEFT_X1 - LEFT_X0;
const B_MAX = 8.2;
const RIGHT_X0 = 1030;
const RIGHT_X1 = 1790;
const E_MIN = -0.085;
const E_MAX = 0.065;
const LEFT_VAL_X = 890;

const sx = (v: number) => LEFT_X0 + (v / B_MAX) * LEFT_W;
const ex = (v: number) => mix(RIGHT_X0, RIGHT_X1, (v - E_MIN) / (E_MAX - E_MIN));

const B_TICKS = [0, 2, 4, 6, 8];
const E_TICKS = [-0.06, -0.03, 0, 0.03, 0.06];

const BeatForest: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame > 312) return null;
  const out = 1 - easeAt(frame, 292, 16, EASE_INOUT);
  const headP = easeAt(frame, 2, 22, EASE_OUT);
  const panelP = easeAt(frame, 10, 24, EASE_OUT);
  const noteP = easeAt(frame, 128, 26, EASE_OUT);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 11);

  const rowAppear = (i: number) => easeAt(frame, 8 + i * 4, 20, EASE_OUT);
  const grow = (i: number) => easeAt(frame, 16 + i * 6, 42, EASE_INOUT);
  const pointPop = (i: number) => easeAt(frame, 12 + i * 6, 22, EASE_OUT);

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: out }}>
      {/* En-tête */}
      <div style={{ position: 'absolute', left: M + 12, top: 46, opacity: headP }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 38, height: 2.5, background: C.gold }} />
          <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            VITESSE &amp; EFFETS DE DÉBORDEMENT · HUIT MODÈLES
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
          Huit modèles, un même <span style={editorialAccent(C.goldBright)}>verdict</span>
        </div>
      </div>

      {/* Titres de panneaux */}
      <div style={{ position: 'absolute', left: LEFT_X0, top: 212, opacity: panelP, transform: `translateY(${(1 - panelP) * 10}px)` }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <span style={{ fontFamily: F.sans, fontSize: 27, fontWeight: 700, color: C.ink }}>Vitesse de convergence</span>
          <span style={{ fontFamily: F.mono, fontSize: 21, fontWeight: 600, color: C.cyan }}>b</span>
        </div>
        <div style={{ marginTop: 4, fontFamily: F.sans, fontSize: 20, fontWeight: 500, color: C.muted }}>
          % par an · intervalle de confiance à 95 %
        </div>
      </div>

      <div style={{ position: 'absolute', left: RIGHT_X0, top: 212, opacity: panelP, transform: `translateY(${(1 - panelP) * 10}px)` }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
          <span style={{ fontFamily: F.sans, fontSize: 27, fontWeight: 700, color: C.ink }}>Effets de ln y₀</span>
          <span style={{ fontFamily: F.sans, fontSize: 20, fontWeight: 500, color: C.muted }}>sur la croissance annuelle</span>
        </div>
        <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 26, fontFamily: F.sans, fontSize: 20, fontWeight: 560, color: C.inkSoft }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 10, height: 10, borderRadius: 10, background: C.cyan }} />
            Direct
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 10, height: 10, borderRadius: 10, background: C.coral }} />
            Indirect
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: C.goldBright, fontWeight: 650 }}>
            <span style={{ width: 20, height: 3.5, borderRadius: 4, background: C.gold }} />
            SDM retenu
          </span>
        </div>
      </div>

      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs>
          </defs>

        {/* Bande de mise en avant SDM */}
        {(() => {
          const i = FOREST.findIndex((r) => r.key === 'SDM');
          const p = rowAppear(i);
          const y = ROW_TOP + i * ROW_H + 6;
          return (
            <g opacity={p}>
              <rect x={M - 4} y={y} width={1920 - 2 * M + 8} height={ROW_H - 12} rx={12} fill={rgba(C.gold, 0.075)} stroke={rgba(C.gold, 0.24)} strokeWidth={1} />
              <rect x={M - 4} y={y + 9} width={3} height={ROW_H - 30} rx={2} fill={C.goldBright} />
            </g>
          );
        })()}

        {/* Grille + axes gauche */}
        <g opacity={panelP}>
          {B_TICKS.map((t) => (
            <g key={`bt-${t}`}>
              <line x1={sx(t)} y1={ROW_TOP - 6} x2={sx(t)} y2={ROW_TOP + ROW_H * 8 + 6} stroke={C.ink} strokeOpacity={t === 0 ? 0.26 : 0.08} strokeWidth={1} />
              <text x={sx(t)} y={ROW_TOP + ROW_H * 8 + 32} textAnchor="middle" fill={C.muted} fontFamily={F.mono} fontSize={19} fontWeight={500}>
                {t}
              </text>
            </g>
          ))}
          <line x1={LEFT_X0} y1={ROW_TOP + ROW_H * 8 + 6} x2={LEFT_X1} y2={ROW_TOP + ROW_H * 8 + 6} stroke={C.ink} strokeOpacity={0.26} strokeWidth={1.4} />
          <text x={(LEFT_X0 + LEFT_X1) / 2} y={ROW_TOP + ROW_H * 8 + 62} textAnchor="middle" fill={C.inkSoft} fontFamily={F.sans} fontSize={20} fontWeight={550}>
            b (% / an)
          </text>
        </g>

        {/* Grille + axes droite */}
        <g opacity={panelP}>
          {E_TICKS.map((t) => (
            <g key={`et-${t}`}>
              <line x1={ex(t)} y1={ROW_TOP - 6} x2={ex(t)} y2={ROW_TOP + ROW_H * 8 + 6} stroke={C.ink} strokeOpacity={t === 0 ? 0.3 : 0.08} strokeWidth={t === 0 ? 1.4 : 1} />
              <text x={ex(t)} y={ROW_TOP + ROW_H * 8 + 32} textAnchor="middle" fill={C.muted} fontFamily={F.mono} fontSize={19} fontWeight={500}>
                {t === 0 ? '0' : `${t < 0 ? '−' : '+'}${Math.abs(t).toFixed(2).replace('.', ',')}`}
              </text>
            </g>
          ))}
          <line x1={RIGHT_X0} y1={ROW_TOP + ROW_H * 8 + 6} x2={RIGHT_X1} y2={ROW_TOP + ROW_H * 8 + 6} stroke={C.ink} strokeOpacity={0.26} strokeWidth={1.4} />
          <text x={(RIGHT_X0 + RIGHT_X1) / 2} y={ROW_TOP + ROW_H * 8 + 62} textAnchor="middle" fill={C.inkSoft} fontFamily={F.sans} fontSize={20} fontWeight={550}>
            effet marginal moyen sur la croissance (points)
          </text>
        </g>

        {/* Points et moustaches */}
        {FOREST.map((r, i) => {
          const y = ROW_TOP + i * ROW_H + ROW_H / 2;
          const isSDM = r.key === 'SDM';
          const g = grow(i);
          const pop = pointPop(i);
          const op = rowAppear(i);

          // Vitesse b
          const bx = sx(r.b);
          const blo = bx + (sx(Math.max(0, r.b - 1.96 * r.bSe)) - bx) * g;
          const bhi = bx + (sx(r.b + 1.96 * r.bSe) - bx) * g;
          const speedCol = isSDM ? C.goldBright : C.cyan;

          // Effets directs / indirects
          const dx = ex(r.direct);
          const dlo = dx + (ex(r.directLo) - dx) * g;
          const dhi = dx + (ex(r.directHi) - dx) * g;

          const hasIndirect = r.indirect !== 0 || r.indirectLo !== 0 || r.indirectHi !== 0;
          const ix = ex(r.indirect);
          const ilo = ix + (ex(r.indirectLo) - ix) * g;
          const ihi = ix + (ex(r.indirectHi) - ix) * g;

          const dotR = isSDM ? 8.5 : 6.8;
          return (
            <g key={r.key} opacity={op}>
              {/* Moustache vitesse */}
              <line x1={blo} y1={y} x2={bhi} y2={y} stroke={speedCol} strokeWidth={isSDM ? 3 : 2.2} strokeOpacity={0.85} strokeLinecap="round" />
              <line x1={blo} y1={y - 8} x2={blo} y2={y + 8} stroke={speedCol} strokeWidth={isSDM ? 2.8 : 2} strokeOpacity={0.85} strokeLinecap="round" />
              <line x1={bhi} y1={y - 8} x2={bhi} y2={y + 8} stroke={speedCol} strokeWidth={isSDM ? 2.8 : 2} strokeOpacity={0.85} strokeLinecap="round" />
              <circle cx={bx} cy={y} r={(isSDM ? 15 : 11) * pop} fill={rgba(speedCol, isSDM ? 0.26 : 0.16)} />
              <circle cx={bx} cy={y} r={dotR * pop} fill={speedCol} />
              <circle cx={bx} cy={y} r={dotR * 0.38 * pop} fill={C.bg} />

              {/* Moustaches directes */}
              <line x1={dlo} y1={y} x2={dhi} y2={y} stroke={C.cyan} strokeWidth={2} strokeOpacity={0.7} strokeLinecap="round" />
              <line x1={dlo} y1={y - 6} x2={dlo} y2={y + 6} stroke={C.cyan} strokeWidth={1.8} strokeOpacity={0.7} strokeLinecap="round" />
              <line x1={dhi} y1={y - 6} x2={dhi} y2={y + 6} stroke={C.cyan} strokeWidth={1.8} strokeOpacity={0.7} strokeLinecap="round" />
              <circle cx={dx} cy={y} r={5.6 * pop} fill={C.cyan} />
              <circle cx={dx} cy={y} r={2.1 * pop} fill={C.bg} />

              {/* Moustaches indirectes */}
              {hasIndirect && (
                <>
                  <line x1={ilo} y1={y + 0.5} x2={ihi} y2={y + 0.5} stroke={C.coral} strokeWidth={2} strokeOpacity={0.75} strokeLinecap="round" />
                  <line x1={ilo} y1={y - 5.5} x2={ilo} y2={y + 6.5} stroke={C.coral} strokeWidth={1.8} strokeOpacity={0.75} strokeLinecap="round" />
                  <line x1={ihi} y1={y - 5.5} x2={ihi} y2={y + 6.5} stroke={C.coral} strokeWidth={1.8} strokeOpacity={0.75} strokeLinecap="round" />
                  <circle cx={ix} cy={y} r={5.4 * pop} fill={C.coral} />
                  <circle cx={ix} cy={y} r={2.1 * pop} fill={C.bg} />
                </>
              )}
              {!hasIndirect && (
                <circle cx={ix} cy={y} r={3.2 * pop} fill="none" stroke={C.faint} strokeWidth={1.4} strokeDasharray="2 3" opacity={0.75} />
              )}
            </g>
          );
        })}
      </svg>

      {/* Libellés des modèles + valeurs de vitesse */}
      {FOREST.map((r, i) => {
        const top = ROW_TOP + i * ROW_H;
        const isSDM = r.key === 'SDM';
        const p = rowAppear(i);
        return (
          <React.Fragment key={`label-${r.key}`}>
            <div
              style={{
                position: 'absolute',
                left: M + 8,
                top,
                width: 180,
                height: ROW_H,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                fontFamily: F.sans,
                fontSize: isSDM ? 28 : 25,
                fontWeight: isSDM ? 700 : 600,
                letterSpacing: '0.01em',
                color: isSDM ? C.goldBright : C.ink,
                opacity: p,
              }}
            >
              {r.key}
            </div>
            <div
              style={{
                position: 'absolute',
                left: LEFT_VAL_X,
                top,
                width: 80,
                height: ROW_H,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                fontFamily: F.mono,
                fontSize: isSDM ? 24 : 21,
                fontWeight: isSDM ? 700 : 600,
                color: isSDM ? C.goldBright : C.inkSoft,
                opacity: p,
                ...tabNum,
              }}
            >
              {fnum(r.b, 2)}
            </div>
          </React.Fragment>
        );
      })}

      {/* Note de bas de graphique */}
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          right: M + 12,
          bottom: 44,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          opacity: noteP,
          fontFamily: F.sans,
          fontSize: 20,
          fontWeight: 500,
          color: C.muted,
        }}
      >
        <span>
          Effets marginaux moyens simulés (B = 2 000 tirages) · moustaches = IC 95 % · le SDM conjugue la vitesse la plus élevée et des débordements positifs.
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 18, color: C.faint }}>11_convergence_speed.csv · 11_effects.csv</span>
      </div>

      {/* Halo discret sous la ligne SDM */}
      <Glow x={480} y={ROW_TOP + 4 * ROW_H - 4} w={1180} h={74} color={rgba(C.gold, 0.1 + 0.03 * pulse)} opacity={rowAppear(4)} />
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT B — 5,81 % / an (SDM) vs 3,46 % / an (FE)
   ═══════════════════════════════════════════════════════════════════════════ */

const BeatSpeed: React.FC<{ lf: number }> = ({ lf }) => {
  if (lf < 0 || lf > 186) return null;
  const out = 1 - easeAt(lf, 168, 16, EASE_INOUT);
  const headP = easeAt(lf, 2, 22, EASE_OUT);
  const leftP = easeAt(lf, 8, 26, EASE_OUT);
  const rightP = easeAt(lf, 32, 26, EASE_OUT);
  const countS = easeAt(lf, 14, 60, EASE_OUT);
  const countF = easeAt(lf, 38, 50, EASE_OUT);
  const scaleP = easeAt(lf, 50, 24, EASE_OUT);
  const barS = easeAt(lf, 62, 58, EASE_INOUT);
  const barF = easeAt(lf, 72, 58, EASE_INOUT);
  const noteP = easeAt(lf, 100, 24, EASE_OUT);
  const pulse = 0.5 + 0.5 * Math.sin(lf / 10);

  const HORIZON = 24;
  const TRACK_X = 372;
  const TRACK_W = 1280;
  const tx = (y: number) => TRACK_X + (y / HORIZON) * TRACK_W;
  const sdmLife = SPEED.SDM.halfLife;
  const feLife = SPEED.FE.halfLife;

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: out }}>
      <Glow x={140} y={382} w={780} h={300} color="rgba(223,180,100,0.16)" opacity={leftP} />

      {/* En-tête */}
      <div style={{ position: 'absolute', left: M + 12, top: 48, opacity: headP }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 38, height: 2.5, background: C.gold }} />
          <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            VITESSE DE CONVERGENCE · SDM vs FE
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
          L'espace <span style={editorialAccent(C.goldBright)}>accélère</span> la convergence
        </div>
      </div>

      {/* Bloc SDM */}
      <div style={{ position: 'absolute', left: M + 12, top: 260, opacity: leftP, transform: `translateY(${(1 - leftP) * 16}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 10, height: 10, borderRadius: 10, background: C.goldBright }} />
          <span style={{ fontFamily: F.sans, fontSize: 23, fontWeight: 680, letterSpacing: '0.11em', color: C.goldBright }}>SDM · MODÈLE RETENU</span>
        </div>
        <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', whiteSpace: 'nowrap' }}>
          <span
            style={{
              fontSize: 220,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 0.94,
              color: C.goldBright,
              ...tabNum,
            }}
          >
            {fnum(mix(0, SPEED.SDM.b, countS), 2)}
          </span>
          <span style={{ marginLeft: 22, fontFamily: F.sans, fontSize: 68, fontWeight: 540, letterSpacing: '-0.015em', color: C.ink }}>% / an</span>
        </div>
        <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 16, fontFamily: F.sans, fontSize: 28, fontWeight: 520, color: C.inkSoft }}>
          <span>
            demi-vie <span style={{ color: C.ink, fontWeight: 700 }}>12,0 ans</span>
          </span>
          <span style={{ width: 6, height: 6, borderRadius: 6, background: C.ghost }} />
          <span style={{ fontFamily: F.mono, fontSize: 22, fontWeight: 500, color: C.muted }}>é.-t. 0,47 · t½ ± 1,0 an</span>
        </div>
      </div>

      {/* Diviseur vertical */}
      <div
        style={{
          position: 'absolute',
          left: 1116,
          top: 286,
          width: 1.5,
          height: 310,
          background: `linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.26) 22%, rgba(255,255,255,0.26) 78%, rgba(255,255,255,0) 100%)`,
          opacity: rightP,
        }}
      />

      {/* Bloc FE */}
      <div style={{ position: 'absolute', left: 1196, top: 296, width: 650, opacity: rightP, transform: `translateY(${(1 - rightP) * 16}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 9, height: 9, borderRadius: 9, background: C.cyan }} />
          <span style={{ fontFamily: F.sans, fontSize: 22, fontWeight: 680, letterSpacing: '0.11em', color: C.inkSoft }}>FE · SANS ESPACE</span>
        </div>
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'baseline', whiteSpace: 'nowrap' }}>
          <span style={{ fontSize: 118, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 0.96, color: C.ink, ...tabNum }}>
            {fnum(mix(0, SPEED.FE.b, countF), 2)}
          </span>
          <span style={{ marginLeft: 16, fontFamily: F.sans, fontSize: 44, fontWeight: 520, color: C.inkSoft }}>% / an</span>
        </div>
        <div style={{ marginTop: 14, fontFamily: F.sans, fontSize: 27, fontWeight: 520, color: C.inkSoft }}>
          demi-vie <span style={{ color: C.ink, fontWeight: 700 }}>20,2 ans</span>
        </div>
        <div style={{ marginTop: 16, display: 'inline-flex', alignItems: 'center', gap: 10, fontFamily: F.sans, fontSize: 23, fontWeight: 560, color: C.cyan }}>
          <span style={{ width: 8, height: 8, borderRadius: 8, background: C.cyan }} />
          Ignorer l'espace sous-estime la vitesse
        </div>
      </div>

      {/* Échelle de demi-vie */}
      <div style={{ position: 'absolute', left: 0, top: 0, opacity: scaleP }}>
        <div style={{ position: 'absolute', left: M + 12, top: 672, width: 250, fontFamily: F.sans, fontSize: 24, fontWeight: 650, lineHeight: 1.25, color: C.ink }}>
          Demi-vie de la convergence
        </div>
        <div style={{ position: 'absolute', left: M + 12, top: 742, width: 246, fontFamily: F.sans, fontSize: 19, fontWeight: 500, lineHeight: 1.35, color: C.muted }}>
          temps pour combler la moitié de l'écart
        </div>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {/* piste + graduations */}
          {[0, 6, 12, 18, 24].map((t) => (
            <g key={t}>
              <line x1={tx(t)} y1={742} x2={tx(t)} y2={876} stroke={C.ink} strokeOpacity={t === 0 ? 0.24 : 0.08} strokeWidth={1} />
              <text x={tx(t)} y={908} textAnchor={t === 0 ? 'start' : t === 24 ? 'end' : 'middle'} fill={C.muted} fontFamily={F.mono} fontSize={19} fontWeight={500}>
                {t === 24 ? '24 ans' : t}
              </text>
            </g>
          ))}

          {/* Ligne SDM */}
          <rect x={TRACK_X} y={772} width={TRACK_W} height={13} rx={13} fill="rgba(148,163,184,0.12)" />
          <rect x={TRACK_X} y={772} width={Math.max(0, (tx(sdmLife) - TRACK_X) * barS)} height={13} rx={13} fill={C.gold} />
          <circle cx={tx(sdmLife)} cy={778.5} r={11.5} fill={C.goldBright} stroke={C.bg} strokeWidth={3} opacity={barS > 0.95 ? 1 : 0} />
          <text x={tx(sdmLife) + 22} y={786} fill={C.goldBright} fontFamily={F.sans} fontSize={25} fontWeight={700} opacity={barS}>
            SDM · 12,0 ans
          </text>

          {/* Ligne FE */}
          <rect x={TRACK_X} y={836} width={TRACK_W} height={13} rx={13} fill="rgba(148,163,184,0.12)" />
          <rect x={TRACK_X} y={836} width={Math.max(0, (tx(feLife) - TRACK_X) * barF)} height={13} rx={13} fill={C.inkSoft} opacity={0.85} />
          <circle cx={tx(feLife)} cy={842.5} r={10.5} fill={C.ink} stroke={C.bg} strokeWidth={3} opacity={barF > 0.95 ? 1 : 0} />
          <text x={tx(feLife) + 22} y={850} fill={C.ink} fontFamily={F.sans} fontSize={25} fontWeight={600} opacity={barF}>
            FE · 20,2 ans
          </text>
        </svg>
      </div>

      {/* Note de bas de beat */}
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          right: M + 12,
          bottom: 44,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          opacity: noteP,
          fontFamily: F.sans,
          fontSize: 20,
          fontWeight: 500,
          color: C.muted,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
          <Tex size={26} color={C.inkSoft}>{'b = -\\dfrac{\\ln(1 + h\\,d_{\\ln y_0})}{h},\\qquad t_{1/2} = \\dfrac{\\ln 2}{b}'}</Tex>
          <span>· B = 2 000 tirages</span>
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 18, color: C.faint }}>11_convergence_speed.csv</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   BEAT C — investissement : 0,018 vs 0,108, ×6,0 et multiplicateur 2,04
   ═══════════════════════════════════════════════════════════════════════════ */

const BEAT_C_START = 474;

const BeatSpillover: React.FC<{ lf: number }> = ({ lf }) => {
  if (lf < 0) return null;
  const headP = easeAt(lf, 2, 22, EASE_OUT);
  const row1P = easeAt(lf, 10, 22, EASE_OUT);
  const row2P = easeAt(lf, 28, 22, EASE_OUT);
  const bar1 = easeAt(lf, 16, 42, EASE_INOUT);
  const bar2 = easeAt(lf, 36, 62, EASE_INOUT);
  const badgeP = easeAt(lf, 92, 26, EASE_OUT);
  const footP = easeAt(lf, 112, 28, EASE_OUT);
  const noteP = easeAt(lf, 128, 24, EASE_OUT);
  const pulse = 0.5 + 0.5 * Math.sin(lf / 10);

  const direct = SDM_EFFECTS.invPp.direct.v;
  const indirect = SDM_EFFECTS.invPp.indirect.v;
  const ratio = indirect / direct; // 6,041…
  const BAR_X = 454;
  const BAR_W = 786;
  const BAR_MAX = 0.13;

  const wDirect = (direct / BAR_MAX) * BAR_W * bar1;
  const wIndirect = (indirect / BAR_MAX) * BAR_W * bar2;

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Glow x={360} y={426} w={1060} h={330} color="rgba(194,109,109,0.11)" opacity={row2P} />
      <Glow x={1360} y={300} w={520} h={420} color="rgba(223,180,100,0.15)" opacity={badgeP} />

      {/* En-tête */}
      <div style={{ position: 'absolute', left: M + 12, top: 48, opacity: headP }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 38, height: 2.5, background: C.gold }} />
          <Kicker size={23} color={C.inkSoft} style={{ letterSpacing: '0.15em', fontWeight: 680 }}>
            EFFETS SPATIAUX · INVESTISSEMENT (POINT DE PIB)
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
          Un point investi <span style={editorialAccent(C.goldBright)}>rayonne</span>
        </div>
      </div>

      {/* Ligne Direct */}
      <div style={{ position: 'absolute', left: M + 12, top: 282, opacity: row1P, transform: `translateY(${(1 - row1P) * 14}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 10, height: 10, borderRadius: 10, background: C.cyan }} />
          <span style={{ fontFamily: F.sans, fontSize: 32, fontWeight: 700, letterSpacing: '-0.01em', color: C.ink }}>Direct</span>
        </div>
        <div style={{ marginTop: 3, fontFamily: F.sans, fontSize: 22, fontWeight: 500, color: C.inkSoft }}>effet propre dans la région</div>
        <div
          style={{
            marginTop: 8,
            display: 'flex',
            alignItems: 'baseline',
            fontSize: 88,
            fontWeight: 700,
            letterSpacing: '-0.025em',
            lineHeight: 1,
            color: C.cyan,
            ...tabNum,
          }}
        >
          {fnum(mix(0, direct, bar1), 3)}
          <span style={{ marginLeft: 4, fontSize: 34, fontWeight: 700, color: C.goldBright, letterSpacing: 0 }}>***</span>
        </div>
      </div>
      <div style={{ position: 'absolute', left: BAR_X, top: 390, opacity: row1P }}>
        <div style={{ width: BAR_W, height: 26, borderRadius: 26, background: 'rgba(148,163,184,0.12)' }} />
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: Math.max(6, wDirect),
            height: 26,
            borderRadius: 26,
            background: `linear-gradient(90deg, ${rgba(C.cyan, 0.65)}, ${C.cyan})`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: Math.max(6, wDirect) + 20,
            top: 0,
            height: 26,
            display: 'flex',
            alignItems: 'center',
            fontFamily: F.mono,
            fontSize: 21,
            fontWeight: 500,
            color: C.inkSoft,
            whiteSpace: 'nowrap',
            opacity: bar1,
          }}
        >
          é.-t. 0,0053
        </div>
      </div>

      {/* Ligne Indirect */}
      <div style={{ position: 'absolute', left: M + 12, top: 474, opacity: row2P, transform: `translateY(${(1 - row2P) * 14}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 10, height: 10, borderRadius: 10, background: C.coral }} />
          <span style={{ fontFamily: F.sans, fontSize: 32, fontWeight: 700, letterSpacing: '-0.01em', color: C.ink }}>Indirect</span>
        </div>
        <div style={{ marginTop: 3, fontFamily: F.sans, fontSize: 22, fontWeight: 500, color: C.inkSoft }}>retombées sur les régions voisines</div>
        <div
          style={{
            marginTop: 6,
            display: 'flex',
            alignItems: 'baseline',
            fontSize: 96,
            fontWeight: 700,
            letterSpacing: '-0.025em',
            lineHeight: 1,
            color: C.goldBright,
            ...tabNum,
          }}
        >
          {fnum(mix(0, indirect, bar2), 3)}
          <span style={{ marginLeft: 4, fontSize: 36, fontWeight: 700, color: C.goldBright, letterSpacing: 0 }}>***</span>
        </div>
      </div>
      <div style={{ position: 'absolute', left: BAR_X, top: 594, opacity: row2P }}>
        <div style={{ width: BAR_W, height: 34, borderRadius: 34, background: 'rgba(148,163,184,0.12)' }} />
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: Math.max(6, wIndirect),
            height: 34,
            borderRadius: 34,
            background: `linear-gradient(90deg, ${rgba(C.coral, 0.72)} 0%, ${C.coral} 42%, ${C.goldBright} 100%)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: Math.max(6, wIndirect) + 20,
            top: 0,
            height: 34,
            display: 'flex',
            alignItems: 'center',
            fontFamily: F.mono,
            fontSize: 21,
            fontWeight: 500,
            color: C.inkSoft,
            whiteSpace: 'nowrap',
            opacity: bar2,
          }}
        >
          é.-t. 0,022
        </div>
      </div>

      {/* Badge ×6,0 */}
      <div
        style={{
          position: 'absolute',
          left: 1348,
          top: 340,
          width: 470,
          textAlign: 'center',
          opacity: badgeP,
          transform: `translateY(${(1 - badgeP) * 18}px) scale(${0.94 + 0.06 * badgeP})`,
        }}
      >
        <div style={{ fontFamily: F.sans, fontSize: 20, fontWeight: 680, letterSpacing: '0.15em', color: C.goldBright }}>INDIRECT / DIRECT</div>
        <div
          style={{
            marginTop: 2,
            fontSize: 176,
            fontWeight: 700,
            letterSpacing: '-0.03em',
            lineHeight: 0.96,
            color: C.goldBright,
            ...tabNum,
          }}
        >
          ×{fnum(ratio, 1)}
        </div>
        <div style={{ marginTop: 12, fontFamily: F.sans, fontSize: 26, fontWeight: 520, color: C.ink, lineHeight: 1.35 }}>
          l'indirect est <span style={editorialAccent(C.goldBright)}>six fois</span>
          <br />
          supérieur au direct
        </div>
        <div style={{ marginTop: 12, fontFamily: F.mono, fontSize: 21, fontWeight: 500, color: C.muted }}>total = 0,126***</div>
      </div>

      {/* Multiplicateur spatial — une seule ligne */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 718,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: footP,
          transform: `translateY(${(1 - footP) * 14}px)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <span style={{ width: 74 * footP, height: 1.5, background: rgba(C.gold, 0.7) }} />
          <span style={{ fontFamily: F.sans, fontSize: 21, fontWeight: 680, letterSpacing: '0.14em', color: C.inkSoft }}>MULTIPLICATEUR SPATIAL</span>
          <span style={{ width: 74 * footP, height: 1.5, background: rgba(C.gold, 0.7) }} />
        </div>
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 18, whiteSpace: 'nowrap' }}>
          <span
            style={{
              fontSize: 72,
              fontWeight: 650,
              letterSpacing: '-0.018em',
              lineHeight: 1.05,
              color: C.ink,
              ...tabNum,
            }}
          >
            1/(1 − 0,511) = <span style={{ color: C.goldBright, fontWeight: 700 }}>{fnum(MULTIPLIER, 2)}</span>
          </span>
        </div>
        <div style={{ marginTop: 10, fontFamily: F.sans, fontSize: 24, fontWeight: 500, color: C.inkSoft }}>
          chaque point investi se propage aux voisines : le multiplicateur amplifie l'effet total.
        </div>
      </div>

      {/* Note de bas de beat */}
      <div
        style={{
          position: 'absolute',
          left: M + 12,
          right: M + 12,
          bottom: 42,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          opacity: noteP,
          fontFamily: F.sans,
          fontSize: 19,
          fontWeight: 500,
          color: C.muted,
        }}
      >
        <span>Effets marginaux moyens simulés (B = 2 000 tirages) · *** p &lt; 0,01 · éducation et R&amp;D non significatives (p = 0,897 ; p = 0,540).</span>
        <span style={{ fontFamily: F.mono, fontSize: 18, color: C.faint }}>11_effects.csv · ρ̂ = 0,511</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   ASSEMBLAGE — 750 images (25 s)
   ═══════════════════════════════════════════════════════════════════════════ */

export const Effets: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Shot duration={DUR} fadeIn={8} fadeOut={14} glowCyan={0.75} glowGold={1.0} glowCoral={0.45}>
      <BeatForest frame={frame} />
      <BeatSpeed lf={frame - 300} />
      <BeatSpillover lf={frame - BEAT_C_START} />
    </Shot>
  );
};
