import katex from 'katex';
import 'katex/dist/katex.min.css';
import React, { useMemo } from 'react';
import { F } from '../theme';

type TexProps = {
  children: string;
  display?: boolean;
  size?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  style?: React.CSSProperties;
};

/**
 * Rendu KaTeX (vectoriel, polices Computer Modern embarquées par katex.min.css).
 * `display` force le mode bloc ; `align` contrôle l'alignement horizontal.
 */
export const Tex: React.FC<TexProps> = ({ children, display = false, size, color, align, style }) => {
  const html = useMemo(
    () =>
      katex.renderToString(children, {
        displayMode: display,
        throwOnError: false,
        strict: 'ignore',
        output: 'html',
      }),
    [children, display],
  );

  return (
    <span
      style={{
        fontFamily: F.sans,
        fontSize: size ?? 26,
        color: color ?? 'inherit',
        ...(display ? { display: 'block', textAlign: align ?? 'center' } : { display: 'inline-block' }),
        ...style,
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
