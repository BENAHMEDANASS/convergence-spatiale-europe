import React from 'react';
import { Composition } from 'remotion';
import { loadFonts } from './fonts';
import { Presentation, TOTAL_FRAMES } from './Video';
import { FPS, HEIGHT, WIDTH } from './theme';
import './styles.css';

// Charge les polices locales (Inter + IBM Plex Mono) avant le premier rendu.
loadFonts();

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Presentation"
      component={Presentation}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};
