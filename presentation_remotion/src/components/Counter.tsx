import React from 'react';
import { EASE_OUT, EASE_SOFT, mix, useEase } from '../anim';
import { fnum } from '../format';

type CounterProps = {
  from: number;
  to: number;
  delay: number;
  duration: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  style?: React.CSSProperties;
  soft?: boolean;
};

/** Compteur numérique animé (valeurs réelles, format français). */
export const Counter: React.FC<CounterProps> = ({
  from,
  to,
  delay,
  duration,
  decimals = 0,
  prefix = '',
  suffix = '',
  style,
  soft = false,
}) => {
  const p = useEase(delay, duration, soft ? EASE_SOFT : EASE_OUT);
  const value = mix(from, to, p);
  return (
    <span style={{ fontVariantNumeric: 'tabular-nums', ...style }}>
      {prefix}
      {fnum(value, decimals)}
      {suffix}
    </span>
  );
};
