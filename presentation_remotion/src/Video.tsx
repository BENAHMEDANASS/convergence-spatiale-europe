import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { Intro } from './scenes/Intro';
import { Donnees } from './scenes/Donnees';
import { Sigma } from './scenes/Sigma';
import { Moran } from './scenes/Moran';
import { Specs } from './scenes/Specs';
import { Modele } from './scenes/Modele';
import { Effets } from './scenes/Effets';
import { Conclusion } from './scenes/Conclusion';
import { C } from './theme';

/** Durée de chaque plan, en images (30 i/s) — 160 s au total. */
export const SCENE_DURATIONS = {
  intro: 270, // 0–9 s
  donnees: 570, // 9–28 s
  sigma: 360, // 28–40 s
  moran: 960, // 40–72 s
  specs: 840, // 72–100 s
  modele: 600, // 100–120 s
  effets: 750, // 120–145 s
  conclusion: 450, // 145–160 s
} as const;

export const TOTAL_FRAMES = Object.values(SCENE_DURATIONS).reduce((a, b) => a + b, 0);

const STARTS = (() => {
  const entries = Object.entries(SCENE_DURATIONS);
  const out: Record<string, number> = {};
  let t = 0;
  entries.forEach(([key, d]) => {
    out[key] = t;
    t += d;
  });
  return out;
})();

/**
 * Assemblage du film : huit plans pleins cadres enchaînés sans bandeau ni
 * barre de progression. Les fondus sont portés par chaque plan (Shot).
 */
export const Presentation: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <Sequence from={STARTS.intro} durationInFrames={SCENE_DURATIONS.intro}>
        <Intro />
      </Sequence>
      <Sequence from={STARTS.donnees} durationInFrames={SCENE_DURATIONS.donnees}>
        <Donnees />
      </Sequence>
      <Sequence from={STARTS.sigma} durationInFrames={SCENE_DURATIONS.sigma}>
        <Sigma />
      </Sequence>
      <Sequence from={STARTS.moran} durationInFrames={SCENE_DURATIONS.moran}>
        <Moran />
      </Sequence>
      <Sequence from={STARTS.specs} durationInFrames={SCENE_DURATIONS.specs}>
        <Specs />
      </Sequence>
      <Sequence from={STARTS.modele} durationInFrames={SCENE_DURATIONS.modele}>
        <Modele />
      </Sequence>
      <Sequence from={STARTS.effets} durationInFrames={SCENE_DURATIONS.effets}>
        <Effets />
      </Sequence>
      <Sequence from={STARTS.conclusion} durationInFrames={SCENE_DURATIONS.conclusion}>
        <Conclusion />
      </Sequence>
    </AbsoluteFill>
  );
};
