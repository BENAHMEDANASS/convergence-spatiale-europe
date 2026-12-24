/**
 * Formatage numérique français, déterministe :
 *  - séparateur de milliers : espace fine insécable (U+202F)
 *  - virgule décimale
 *  - signe moins typographique U+2212
 */
export const fnum = (x: number, decimals = 0): string => {
  const fixed = Math.abs(x).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
  const sign = x < 0 && Number(fixed) !== 0 ? '\u2212' : '';
  return `${sign}${grouped}${decPart ? `,${decPart}` : ''}`;
};

/** Pourcentage lisible : 5,81 % */
export const fpct = (x: number, decimals = 2) => `${fnum(x, decimals)}\u202F%`;

/** Notation scientifique française : 3,1 × 10⁻⁷⁸ (pour le texte courant). */
const SUP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
};
export const sci = (mantissa: number, exponent: number) =>
  `${fnum(mantissa, 1).replace('.', ',')} × 10${String(exponent)
    .split('')
    .map((c) => SUP[c] ?? c)
    .join('')}`;

/** Découpe une durée en secondes -> mm:ss */
export const clock = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};
