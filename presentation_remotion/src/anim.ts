import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

/** Courbes d'accélération : douces, jamais rebondissantes. */
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1); // sortie franche, style expo
export const EASE_SOFT = Easing.bezier(0.33, 0, 0.2, 1);
export const EASE_INOUT = Easing.bezier(0.65, 0, 0.35, 1);
export const LIN = (t: number) => t;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Progression 0→1 entre `delay` et `delay + duration`, avec easing. */
export const useEase = (delay = 0, duration = 24, easing: (t: number) => number = EASE_OUT) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [delay, delay + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });
};

/** Ressort critique (damping élevé) : montée fluide sans dépassement. */
export const useSettle = (delay = 0, config: { damping?: number; stiffness?: number; mass?: number } = {}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({
    frame: frame - delay,
    fps,
    config: { damping: 30, stiffness: 120, mass: 0.9, ...config },
  });
};

/** Opacité + translation verticale (entrée éditoriale standard). */
export const useEnter = (delay = 0, duration = 22, y = 18) => {
  const p = useEase(delay, duration, EASE_OUT);
  return { opacity: p, transform: `translateY(${(1 - p) * y}px)` };
};

/** Fondu de sortie pour les beats internes. */
export const useExit = (start: number, duration = 14) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [start, start + duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_INOUT,
  });
};
