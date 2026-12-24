import React from 'react';
import { EASE_OUT, useEase } from '../anim';

type RevealProps = {
  delay?: number;
  duration?: number;
  y?: number;
  x?: number;
  scaleFrom?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
};

/** Entrée éditoriale : fondu + translation (et léger zoom optionnel), sans rebond. */
export const Reveal: React.FC<RevealProps> = ({
  delay = 0,
  duration = 22,
  y = 18,
  x = 0,
  scaleFrom,
  style,
  children,
}) => {
  const p = useEase(delay, duration, EASE_OUT);
  return (
    <div
      style={{
        opacity: p,
        transform: `translate(${(1 - p) * x}px, ${(1 - p) * y}px)${
          scaleFrom ? ` scale(${scaleFrom + (1 - scaleFrom) * p})` : ''
        }`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
