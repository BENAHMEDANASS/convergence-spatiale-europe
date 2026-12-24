import { continueRender, delayRender, staticFile } from 'remotion';

// Polices servies localement depuis public/fonts : aucun accès réseau au rendu.
// - Plus Jakarta Sans : titrage géométrique moderne & corps ultra-lisible
// - Newsreader (opsz) : italique éditorial haut de gamme pour les mots-clés d'accroche
// - Inter : couverture complète grecque (ρ, λ, θ, β, σ, χ…) et symboles mathématiques
// - IBM Plex Mono : chiffres tabulaires et codes régionaux

const LATIN =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const LATIN_EXT =
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF';
const GREEK = 'U+0370-0377, U+037A-037F, U+0384-038A, U+038C, U+038E-03A1, U+03A3-03FF';

type FontDef = {
  family: string;
  file: string;
  weight: string;
  style?: 'normal' | 'italic';
  unicodeRange?: string;
};

const FONTS: FontDef[] = [
  // Plus Jakarta Sans (variable 200..800)
  { family: 'Plus Jakarta Sans', file: 'fonts/plus-jakarta-sans-latin-wght-normal.woff2', weight: '200 800', style: 'normal', unicodeRange: LATIN },
  { family: 'Plus Jakarta Sans', file: 'fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2', weight: '200 800', style: 'normal', unicodeRange: LATIN_EXT },
  { family: 'Plus Jakarta Sans', file: 'fonts/plus-jakarta-sans-latin-wght-italic.woff2', weight: '200 800', style: 'italic', unicodeRange: LATIN },
  { family: 'Plus Jakarta Sans', file: 'fonts/plus-jakarta-sans-latin-ext-wght-italic.woff2', weight: '200 800', style: 'italic', unicodeRange: LATIN_EXT },

  // Newsreader éditorial (variable 200..800, optical size)
  { family: 'Newsreader', file: 'fonts/newsreader-latin-opsz-normal.woff2', weight: '200 800', style: 'normal', unicodeRange: LATIN },
  { family: 'Newsreader', file: 'fonts/newsreader-latin-ext-opsz-normal.woff2', weight: '200 800', style: 'normal', unicodeRange: LATIN_EXT },
  { family: 'Newsreader', file: 'fonts/newsreader-latin-opsz-italic.woff2', weight: '200 800', style: 'italic', unicodeRange: LATIN },
  { family: 'Newsreader', file: 'fonts/newsreader-latin-ext-opsz-italic.woff2', weight: '200 800', style: 'italic', unicodeRange: LATIN_EXT },

  // Inter (fallback grec + symboles)
  { family: 'Inter', file: 'fonts/Inter-latin.woff2', weight: '100 900', style: 'normal', unicodeRange: LATIN },
  { family: 'Inter', file: 'fonts/Inter-latin-ext.woff2', weight: '100 900', style: 'normal', unicodeRange: LATIN_EXT },
  { family: 'Inter', file: 'fonts/Inter-greek.woff2', weight: '100 900', style: 'normal', unicodeRange: GREEK },

  // IBM Plex Mono
  { family: 'IBM Plex Mono', file: 'fonts/IBMPlexMono-400.woff2', weight: '400', style: 'normal', unicodeRange: LATIN },
  { family: 'IBM Plex Mono', file: 'fonts/IBMPlexMono-500.woff2', weight: '500', style: 'normal', unicodeRange: LATIN },
  { family: 'IBM Plex Mono', file: 'fonts/IBMPlexMono-600.woff2', weight: '600', style: 'normal', unicodeRange: LATIN },
];

let started = false;

export const loadFonts = () => {
  if (started || typeof document === 'undefined') return;
  started = true;
  const handle = delayRender('Chargement des polices locales');
  Promise.all(
    FONTS.map(async (f) => {
      const face = new FontFace(f.family, `url(${staticFile(f.file)}) format('woff2')`, {
        weight: f.weight,
        style: f.style ?? 'normal',
        display: 'block',
        unicodeRange: f.unicodeRange,
      });
      await face.load();
      document.fonts.add(face);
    }),
  )
    .then(() => document.fonts.ready.then(() => continueRender(handle)))
    .catch((err) => {
      console.error('Police non chargée', err);
      continueRender(handle);
    });
};
