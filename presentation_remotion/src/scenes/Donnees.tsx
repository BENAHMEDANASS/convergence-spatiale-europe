import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE_INOUT, EASE_OUT, clamp01, mix } from '../anim';
import { Chip, DarkCallout, Kicker, Mono, easeAt } from '../components/Cine';
import { EuropeMap, clampCam, focusCam, lerpCamLog, type Cam, type MapOutline } from '../components/EuropeMap';
import { Shot } from '../components/Stage';
import { fnum } from '../format';
import { cssGdpDarkGradient, gdpDarkColor } from '../geo/geo';
import { useGeo } from '../geo/useGeo';
import { C, F, M, editorialAccent, mapTextShadow, rgba, tabNum } from '../theme';

/* ─────────────────────────── chronologie (570 i = 19 s) ─────────────────────────── */

const BEAT_B = 296;
const YEAR_START = 18;
const YEAR_DUR = 216;

type Focus = {
  id: string;
  tag: string;
  title: string;
  accent: string;
  stat: string;
  sub: string;
  g0: number;
  g1: number;
  ratio: string;
  camFrom: number;
  arrive: number;
  leave: number;
  callIn: number;
  callOut: number;
  offsetX: number;
  offsetY: number;
};

const FOCUS: Focus[] = [
  {
    id: 'LU00',
    tag: 'LU00',
    title: 'Luxembourg',
    accent: C.gold,
    stat: '113 900 €',
    sub: '2001 : 54 000 €   ·   ×2,11',
    g0: 54000,
    g1: 113900,
    ratio: '×2,11',
    camFrom: 296,
    arrive: 332,
    leave: 384,
    callIn: 332,
    callOut: 378,
    offsetX: 62,
    offsetY: 2,
  },
  {
    id: 'IE05',
    tag: 'IE05',
    title: 'Irlande · Southern',
    accent: C.cyan,
    stat: '×3,45',
    sub: '28 500 € → 98 200 €   ·   2001–2021',
    g0: 28500,
    g1: 98200,
    ratio: '×3,45',
    camFrom: 386,
    arrive: 420,
    leave: 470,
    callIn: 420,
    callOut: 464,
    offsetX: 68,
    offsetY: 4,
  },
  {
    id: 'RO32',
    tag: 'RO32',
    title: 'București-Ilfov',
    accent: C.emerald,
    stat: '×7,02',
    sub: '4 200 € → 29 500 €   ·   2001–2021',
    g0: 4200,
    g1: 29500,
    ratio: '×7,02',
    camFrom: 472,
    arrive: 504,
    leave: 566,
    callIn: 504,
    callOut: 560,
    offsetX: 64,
    offsetY: 6,
  },
];

const MAP_X = 420;
const MAP_Y = 0;
const MAP_SIZE = 1080;
const BOX_X = 592;
const BOX_Y = 622;

const gdpAt = (arr: (number | null)[], t: number): number => {
  const i0 = Math.floor(t);
  const i1 = Math.min(arr.length - 1, i0 + 1);
  const f = t - i0;
  let a = arr[i0];
  let b = arr[i1];
  if (a == null) a = arr.find((v) => v != null) ?? 1400;
  if (b == null) b = a;
  return mix(a, b, f);
};

/**
 * Beat A : choroplèthe plein cadre, morphing continu 2001 → 2021, compteur
 * d'année géant translucide, légende dégradée.
 * Beat B : trois poussées caméra logarithmiques (LU00, IE05, RO32) et
 * étiquettes de verre dépoli sur les données réelles du panel.
 */
export const Donnees: React.FC = () => {
  const frame = useCurrentFrame();
  const geo = useGeo();
  if (!geo) return <Shot duration={570} fadeIn={8} fadeOut={10} />;

  const yearP = easeAt(frame, YEAR_START, YEAR_DUR, EASE_INOUT);
  const yearF = 2001 + 20 * yearP;
  const yearT = yearF - 2001;
  const yearInt = Math.round(yearF);

  // Beat A : caméra pleine Europe avec poussée très douce.
  const camA: Cam = clampCam({
    fx: 500,
    fy: 500,
    zoom: mix(0.92, 1.04, easeAt(frame, 0, 290, EASE_INOUT)),
  });

  const focusCams: Cam[] = FOCUS.map((f) => focusCam(geo, f.id, 3.15, f.offsetX, f.offsetY));

  let cam = camA;
  let activeIdx = -1;
  if (frame >= FOCUS[0].camFrom) {
    activeIdx = 0;
    if (frame < FOCUS[0].arrive) {
      cam = lerpCamLog(camA, focusCams[0], easeAt(frame, FOCUS[0].camFrom, FOCUS[0].arrive - FOCUS[0].camFrom, EASE_INOUT));
    } else if (frame < FOCUS[1].camFrom) {
      cam = focusCams[0];
      // micro-dérive pendant le maintien
      cam = { ...cam, zoom: cam.zoom + 0.07 * easeAt(frame, FOCUS[0].arrive, FOCUS[0].leave - FOCUS[0].arrive, EASE_INOUT) };
    } else if (frame < FOCUS[1].arrive) {
      activeIdx = 1;
      cam = lerpCamLog(focusCams[0], focusCams[1], easeAt(frame, FOCUS[1].camFrom, FOCUS[1].arrive - FOCUS[1].camFrom, EASE_INOUT));
    } else if (frame < FOCUS[2].camFrom) {
      activeIdx = 1;
      cam = { ...focusCams[1], zoom: focusCams[1].zoom + 0.07 * easeAt(frame, FOCUS[1].arrive, FOCUS[1].leave - FOCUS[1].arrive, EASE_INOUT) };
    } else if (frame < FOCUS[2].arrive) {
      activeIdx = 2;
      cam = lerpCamLog(
        { ...focusCams[1], zoom: focusCams[1].zoom + 0.07 },
        focusCams[2],
        easeAt(frame, FOCUS[2].camFrom, FOCUS[2].arrive - FOCUS[2].camFrom, EASE_INOUT),
      );
    } else {
      activeIdx = 2;
      cam = { ...focusCams[2], zoom: focusCams[2].zoom + 0.07 * easeAt(frame, FOCUS[2].arrive, FOCUS[2].leave - FOCUS[2].arrive, EASE_INOUT) };
    }
  }

  const titleA = easeAt(frame, 4, 22, EASE_OUT) * (1 - easeAt(frame, 286, 16, EASE_INOUT));
  const yearOp = easeAt(frame, 6, 22, EASE_OUT) * (1 - easeAt(frame, 284, 16, EASE_INOUT));
  const legendOp = easeAt(frame, 22, 24, EASE_OUT) * (1 - easeAt(frame, 288, 16, EASE_INOUT));
  const titleB = easeAt(frame, 300, 22, EASE_OUT);
  const listOp = easeAt(frame, 312, 22, EASE_OUT);
  const scrimB = easeAt(frame, 294, 26, EASE_INOUT);

  // Contours lumineux des trois régions vedettes.
  const outlines: MapOutline[] = [];
  FOCUS.forEach((f, i) => {
    const p = easeAt(frame, f.arrive - 4, 18, EASE_OUT) * (1 - easeAt(frame, f.leave - 2, 12, EASE_INOUT));
    if (p > 0.003) {
      outlines.push({
        geo: f.id,
        color: f.accent,
        width: 3.2,
        opacity: Math.min(1, 0.35 + 0.65 * p),
        fill: f.accent,
        fillOpacity: 0.20 * p,
      });
    }
    void i;
  });

  return (
    <Shot duration={570} fadeIn={8} fadeOut={10} glowCyan={0.95} glowGold={0.9} glowCoral={0.25}>
      {/* Carte plein cadre */}
      <EuropeMap
        geo={geo}
        x={MAP_X}
        y={MAP_Y}
        size={MAP_SIZE}
        cam={cam}
        idPrefix="donnees"
        background="transparent"
        showGraticule={false}
        defaultFill="#0E1726"
        regionStyle={(id) => {
          const r = geo.panel.regions[id];
          if (!r) return { fill: '#0E1726' };
          const v = gdpAt(r.gdp, yearT);
          return {
            fill: gdpDarkColor(v, geo.gdpMin, geo.gdpMax),
            opacity: 0.97,
          };
        }}
        regionStroke="#070C16"
        regionStrokeWidth={1.5}
        regionStrokeOpacity={0.96}
        outlines={outlines}
        overlay={({ toPx }) => (
          <>
            {activeIdx >= 0 &&
              FOCUS.map((f, i) => {
                if (i !== activeIdx) return null;
                const r = geo.byId[f.id];
                const [ax, ay] = toPx(r.x, r.y);
                const beat = 0.5 + 0.5 * Math.sin(frame / 8);
                return (
                  <svg
                    key={`ring-${f.id}`}
                    width={MAP_SIZE}
                    height={MAP_SIZE}
                    viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}
                    style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
                  >
                    <circle cx={ax} cy={ay} r={30 + 8 * beat} fill="none" stroke={f.accent} strokeOpacity={0.35} strokeWidth={2} />
                  </svg>
                );
              })}
            {FOCUS.map((f) => {
              if (frame < f.callIn - 1 || frame > f.callOut + 9) return null;
              const r = geo.byId[f.id];
              const [ax, ay] = toPx(r.x, r.y);
              const p = easeAt(frame, f.callIn, 15, EASE_OUT);
              const out = 1 - easeAt(frame, f.callOut, 8, EASE_INOUT);
              return (
                <div key={`call-${f.id}`} style={{ position: 'absolute', inset: 0, opacity: out }}>
                  <DarkCallout
                    ax={ax}
                    ay={ay}
                    bx={BOX_X}
                    by={BOX_Y}
                    size={MAP_SIZE}
                    w={482}
                    h={228}
                    progress={p}
                    accent={f.accent}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Chip
                        mono
                        size={20}
                        color={f.accent}
                        bg={rgba(f.accent, 0.16)}
                        border={rgba(f.accent, 0.46)}
                        style={{ padding: '5px 14px' }}
                      >
                        {f.tag}
                      </Chip>
                      <span style={{ fontFamily: F.sans, fontSize: 20, color: C.inkSoft, fontWeight: 560 }}>
                        {f.stat.startsWith('×') ? 'Croissance 2001–2021' : 'PIB/hab. · 2021'}
                      </span>
                    </div>
                    <div
                      style={{
                        marginTop: 12,
                        fontFamily: F.sans,
                        fontSize: 34,
                        fontWeight: 700,
                        letterSpacing: '-0.015em',
                        color: C.ink,
                        lineHeight: 1.12,
                      }}
                    >
                      {f.title}
                    </div>
                    <div
                      style={{
                        marginTop: 6,
                        fontSize: f.stat.startsWith('×') ? 68 : 56,
                        fontWeight: 700,
                        letterSpacing: '-0.025em',
                        color: f.accent,
                        lineHeight: 1.06,
                        ...tabNum,
                      }}
                    >
                      {f.stat}
                    </div>
                    <div
                      style={{
                        marginTop: 6,
                        fontSize: 22,
                        fontWeight: 520,
                        color: C.inkSoft,
                        ...tabNum,
                      }}
                    >
                      {f.sub}
                    </div>
                  </DarkCallout>
                </div>
              );
            })}
          </>
        )}
        style={{
          maskImage: 'linear-gradient(90deg, transparent 0px, black 120px)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent 0px, black 120px)',
        }}
      />

      {/* Voile gauche renforcé pour titres et listes (contraste projecteur) */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(90deg, rgba(9,14,24,0.97) 0%, rgba(9,14,24,0.91) 28%, rgba(9,14,24,0.58) 44%, rgba(9,14,24,0) 60%)',
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(0deg, rgba(9,14,24,0.88) 0%, rgba(9,14,24,0.38) 18%, rgba(9,14,24,0) 36%)',
        }}
      />

      {/* Compteur d'année géant translucide bien visible */}
      <div
        style={{
          position: 'absolute',
          right: 38,
          top: 16,
          fontSize: 348,
          fontWeight: 700,
          letterSpacing: '-0.045em',
          lineHeight: 1,
          color: C.ink,
          opacity: 0.16 * yearOp,
          ...tabNum,
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        {yearInt}
      </div>

      {/* Titre beat A */}
      <div style={{ position: 'absolute', left: M + 8, top: 88, opacity: titleA, textShadow: mapTextShadow }}>
        <Kicker size={23} color={C.cyan} style={{ letterSpacing: '0.14em', fontWeight: 680 }}>
          PIB PAR HABITANT · 2001 → 2021
        </Kicker>
        <div
          style={{
            marginTop: 16,
            fontFamily: F.sans,
            fontSize: 68,
            fontWeight: 700,
            letterSpacing: '-0.022em',
            lineHeight: 1.08,
            color: C.ink,
          }}
        >
          Le revenu
          <br />
          <span style={editorialAccent(C.goldBright)}>se rapproche</span>
        </div>
        <div style={{ marginTop: 20, fontFamily: F.sans, fontSize: 25, color: C.inkSoft, fontWeight: 500, letterSpacing: '-0.005em' }}>
          Choroplèthe des 236 régions NUTS-2
        </div>
      </div>

      {/* Légende dégradée */}
      <div
        style={{
          position: 'absolute',
          left: M + 8,
          bottom: 78,
          width: 440,
          opacity: legendOp,
          transform: `translateY(${(1 - easeAt(frame, 22, 24, EASE_OUT)) * 12}px)`,
          textShadow: mapTextShadow,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
          <span style={{ fontFamily: F.sans, fontSize: 23, fontWeight: 650, color: C.ink }}>PIB/hab.</span>
          <span style={{ fontFamily: F.sans, fontSize: 20, fontWeight: 500, color: C.muted }}>échelle logarithmique</span>
        </div>
        <div
          style={{
            height: 14,
            width: '100%',
            borderRadius: 14,
            background: cssGdpDarkGradient('90deg'),
            border: '1px solid rgba(255,255,255,0.16)',
          }}
        />
        <div
          style={{
            marginTop: 10,
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: F.mono,
            fontSize: 20,
            fontWeight: 500,
            color: C.inkSoft,
            ...tabNum,
          }}
        >
          <span>1 400 €</span>
          <span style={{ color: C.goldBright, fontWeight: 600 }}>113 900 €</span>
        </div>
      </div>

      {/* Titre + liste beat B */}
      <div style={{ position: 'absolute', left: M + 8, top: 88, width: 540, opacity: titleB, textShadow: mapTextShadow }}>
        <Kicker size={23} color={C.goldBright} style={{ letterSpacing: '0.14em', fontWeight: 680 }}>
          TROIS TRAJECTOIRES
        </Kicker>
        <div
          style={{
            marginTop: 16,
            fontFamily: F.sans,
            fontSize: 58,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            color: C.ink,
            transform: `translateY(${(1 - titleB) * 16}px)`,
          }}
        >
          Ils décollent
          <br />
          <span style={editorialAccent(C.cyan)}>à des vitesses</span>
          <br />
          différentes
        </div>
      </div>

      <div style={{ position: 'absolute', left: M + 8, top: 582, width: 560, opacity: listOp, textShadow: mapTextShadow }}>
        {FOCUS.map((f, i) => {
          const isActive = activeIdx === i;
          const done = activeIdx > i;
          const p = easeAt(frame, 320 + i * 10, 18, EASE_OUT);
          return (
            <div
              key={f.id}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                height: 92,
                paddingLeft: 24,
                opacity: p * (isActive ? 1 : done ? 0.82 : 0.72),
                transform: `translateX(${(1 - p) * 18}px)`,
                borderBottom: '1px solid rgba(203,213,225,0.18)',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 12,
                  bottom: 12,
                  width: 3.5,
                  borderRadius: 4,
                  background: f.accent,
                  opacity: isActive ? 1 : 0.32,
                  transformOrigin: '50% 50%',
                  transform: `scaleY(${isActive ? 1 : 0.55})`,
                }}
              />
              <span style={{ fontFamily: F.mono, fontSize: 20, fontWeight: 600, color: isActive ? f.accent : C.muted, width: 34, ...tabNum }}>
                0{i + 1}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: F.sans, fontSize: 29, fontWeight: isActive ? 700 : 560, color: isActive ? C.ink : C.inkSoft, letterSpacing: '-0.012em' }}>
                  {f.title}
                </div>
                <div style={{ display: 'flex', gap: 11, alignItems: 'center', marginTop: 4 }}>
                  <span style={{ fontFamily: F.mono, fontSize: 19, color: f.accent, fontWeight: 600 }}>{f.tag}</span>
                  <span style={{ fontFamily: F.sans, fontSize: 19.5, fontWeight: 500, color: isActive ? C.inkSoft : C.muted }}>
                    {fnum(f.g0)} € → {fnum(f.g1)} €
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Indicateur de beat minimal en bas à droite */}
      <div
        style={{
          position: 'absolute',
          right: M + 4,
          bottom: 58,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          opacity: easeAt(frame, 320, 24, EASE_OUT),
        }}
      >
        <Mono size={17} color={C.faint}>
          {yearInt}
        </Mono>
        <div style={{ display: 'flex', gap: 7 }}>
          {FOCUS.map((f, i) => (
            <div
              key={f.id}
              style={{
                width: activeIdx === i ? 34 : 12,
                height: 4,
                borderRadius: 4,
                background: activeIdx === i ? f.accent : 'rgba(148,163,184,0.28)',
                transition: 'none',
              }}
            />
          ))}
        </div>
      </div>
    </Shot>
  );
};
