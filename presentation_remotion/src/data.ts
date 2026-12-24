/**
 * DONNÉES DU PROJET — source unique de vérité pour la vidéo.
 *
 * Chaque valeur est reprise telle quelle de :
 *   - rapport/rapport_convergence_spatiale.tex
 *   - outputs/tables/04_descriptive_stats.csv
 *   - outputs/tables/05_sigma_convergence.csv
 *   - outputs/tables/06_moran_global.csv
 *   - outputs/tables/09_lm_tests.csv
 *   - outputs/tables/10_spatial_coefs.csv
 *   - outputs/tables/11_convergence_speed.csv
 *   - outputs/tables/11_effects.csv
 *   - outputs/tables/12_model_comparison.csv
 *   - outputs/tables/13_nested_tests.csv
 * Aucune statistique n'est inventée ; les rares valeurs dérivées sont de
 * simples mises en forme (×100 pour les points de pourcentage, comme au rapport).
 */

export const PANEL = {
  N: 236,
  T: 21,
  NT: 4956,
  year0: 2001,
  year1: 2021,
  k: 5,
  B: 2000,
} as const;

/** 04_descriptive_stats.csv — moyennes, écarts-types, min, max sur le panel. */
export const DESCRIPTIVES = {
  g: { label: 'Croissance g', unit: '%', mean: 1.357, sd: 3.916, min: -23.26, max: 71.87 },
  gdp: { label: 'PIB par habitant', unit: 'EUR courants', mean: 24807.483, sd: 13759.247, min: 1400, max: 113900 },
  lny0: { label: 'ln PIB/hab. initial (t−1)', mean: 9.896, sd: 0.697, min: 7.17, max: 11.535 },
  inv: { label: 'Investissement FBCF/PIB', unit: '%', mean: 22.309, sd: 9.654, min: 1.819, max: 229.744 },
  pop: { label: 'ln(0,05 + n_it)', mean: -2.975, sd: 0.172, min: -4.605, max: -2.148 },
  edu: { label: 'Éducation supérieure 25–64', unit: '%', mean: 25.264, sd: 9.51, min: 5.2, max: 60.6 },
  rd: { label: 'R&D / PIB', unit: '%', mean: 1.509, sd: 1.177, min: 0, max: 12.21 },
} as const;

/** 05_sigma_convergence.csv — série annuelle 2000–2021. */
export const SIGMA_SERIES: { year: number; sigma: number; sigmaW: number; cv: number }[] = [
  { year: 2000, sigma: 0.852178, sigmaW: 0.884466, cv: 0.592132 },
  { year: 2001, sigma: 0.818534, sigmaW: 0.847801, cv: 0.57755 },
  { year: 2002, sigma: 0.797184, sigmaW: 0.837561, cv: 0.567086 },
  { year: 2003, sigma: 0.797361, sigmaW: 0.845005, cv: 0.562202 },
  { year: 2004, sigma: 0.76846, sigmaW: 0.814924, cv: 0.553047 },
  { year: 2005, sigma: 0.721586, sigmaW: 0.759042, cv: 0.539602 },
  { year: 2006, sigma: 0.693803, sigmaW: 0.725309, cv: 0.530476 },
  { year: 2007, sigma: 0.653023, sigmaW: 0.67849, cv: 0.515702 },
  { year: 2008, sigma: 0.614516, sigmaW: 0.631752, cv: 0.500322 },
  { year: 2009, sigma: 0.63815, sigmaW: 0.661006, cv: 0.509999 },
  { year: 2010, sigma: 0.63311, sigmaW: 0.629907, cv: 0.514998 },
  { year: 2011, sigma: 0.628947, sigmaW: 0.626631, cv: 0.519854 },
  { year: 2012, sigma: 0.627611, sigmaW: 0.618232, cv: 0.530513 },
  { year: 2013, sigma: 0.627762, sigmaW: 0.613889, cv: 0.537032 },
  { year: 2014, sigma: 0.622251, sigmaW: 0.607279, cv: 0.535156 },
  { year: 2015, sigma: 0.614666, sigmaW: 0.598794, cv: 0.537409 },
  { year: 2016, sigma: 0.611699, sigmaW: 0.59604, cv: 0.535233 },
  { year: 2017, sigma: 0.593597, sigmaW: 0.57541, cv: 0.527947 },
  { year: 2018, sigma: 0.577341, sigmaW: 0.557756, cv: 0.520708 },
  { year: 2019, sigma: 0.567243, sigmaW: 0.545247, cv: 0.517085 },
  { year: 2020, sigma: 0.568614, sigmaW: 0.539928, cv: 0.531733 },
  { year: 2021, sigma: 0.556545, sigmaW: 0.529754, cv: 0.533351 },
];

/** Rapport — section Résultats (convergence σ). */
export const SIGMA_HEADLINES = {
  nonWeighted: { from: 0.852, to: 0.557 },
  weighted: { from: 0.884, to: 0.53 },
  cv: { from: 0.592, to: 0.533 },
} as const;

/** 06_moran_global.csv + rapport — I de Moran annuel (W : k = 5, lignes normalisées). */
export const MORAN = {
  growth: { min: 0.087, minYear: 2015, max: 0.609, maxYear: 2011, pText: 'p ≤ 0,0002' },
  lnGdp: { min: 0.717, minYear: 2021, max: 0.831, maxYear: 2001, pText: 'p ≤ 3,1×10⁻⁷⁸' },
  EI: -0.004255,
} as const;

/** 06_moran_global.csv — séries annuelles complètes (I de Moran et écart-type sous H₀). */
export const MORAN_SERIES: { year: number; growth: number; lnGdp: number; sdGrowth: number; sdLnGdp: number }[] = [
  { year: 2001, growth: 0.413083, lnGdp: 0.830669, sdGrowth: 0.038271, sdLnGdp: 0.03845 },
  { year: 2002, growth: 0.380035, lnGdp: 0.826487, sdGrowth: 0.038296, sdLnGdp: 0.038445 },
  { year: 2003, growth: 0.493222, lnGdp: 0.828168, sdGrowth: 0.038285, sdLnGdp: 0.038449 },
  { year: 2004, growth: 0.540613, lnGdp: 0.820522, sdGrowth: 0.038298, sdLnGdp: 0.038452 },
  { year: 2005, growth: 0.280453, lnGdp: 0.80184, sdGrowth: 0.037957, sdLnGdp: 0.038453 },
  { year: 2006, growth: 0.360931, lnGdp: 0.795373, sdGrowth: 0.038264, sdLnGdp: 0.038453 },
  { year: 2007, growth: 0.28723, lnGdp: 0.775557, sdGrowth: 0.038313, sdLnGdp: 0.03845 },
  { year: 2008, growth: 0.431507, lnGdp: 0.753166, sdGrowth: 0.037454, sdLnGdp: 0.038443 },
  { year: 2009, growth: 0.328953, lnGdp: 0.763942, sdGrowth: 0.03835, sdLnGdp: 0.03846 },
  { year: 2010, growth: 0.437135, lnGdp: 0.76293, sdGrowth: 0.038348, sdLnGdp: 0.038454 },
  { year: 2011, growth: 0.609354, lnGdp: 0.766029, sdGrowth: 0.0382, sdLnGdp: 0.038474 },
  { year: 2012, growth: 0.43725, lnGdp: 0.769187, sdGrowth: 0.038295, sdLnGdp: 0.038489 },
  { year: 2013, growth: 0.204149, lnGdp: 0.770538, sdGrowth: 0.038277, sdLnGdp: 0.038496 },
  { year: 2014, growth: 0.337336, lnGdp: 0.767988, sdGrowth: 0.038253, sdLnGdp: 0.038499 },
  { year: 2015, growth: 0.086899, lnGdp: 0.758195, sdGrowth: 0.024563, sdLnGdp: 0.038498 },
  { year: 2016, growth: 0.172077, lnGdp: 0.758467, sdGrowth: 0.037548, sdLnGdp: 0.038505 },
  { year: 2017, growth: 0.415345, lnGdp: 0.750049, sdGrowth: 0.038121, sdLnGdp: 0.038509 },
  { year: 2018, growth: 0.491271, lnGdp: 0.737312, sdGrowth: 0.038236, sdLnGdp: 0.038511 },
  { year: 2019, growth: 0.244904, lnGdp: 0.727329, sdGrowth: 0.03822, sdLnGdp: 0.03851 },
  { year: 2020, growth: 0.467735, lnGdp: 0.731861, sdGrowth: 0.038152, sdLnGdp: 0.038522 },
  { year: 2021, growth: 0.299391, lnGdp: 0.717003, sdGrowth: 0.038315, sdLnGdp: 0.038518 },
];

/** Rapport — clusters LISA (seuil 5 %). */
export const LISA = {
  lnGdp2021: { hh: 37, ll: 48, hl: 5, lh: 2 },
  growthMean: { hh: 38, ll: 23, hl: 1, lh: 4 },
} as const;

/** 09_lm_tests.csv — statistiques χ²(1) ; p-values. */
export const LM_TESTS = [
  { code: 'LM-lag', h0: 'H₀ : ρ = 0', abs: 1077.2085, absP: '< 0,001', cond: 1042.1167, condP: '< 0,001', condSig: true },
  { code: 'LM-err', h0: 'H₀ : λ = 0', abs: 1144.8299, absP: '< 0,001', cond: 1081.659, condP: '< 0,001', condSig: true },
  { code: 'LM-lag robuste', h0: 'H₀ : ρ = 0 | λ', abs: 22.2376, absP: '< 0,001', cond: 0.4435, condP: '0,505', condSig: false },
  { code: 'LM-err robuste', h0: 'H₀ : λ = 0 | ρ', abs: 89.859, absP: '< 0,001', cond: 39.9858, condP: '2,6×10⁻¹⁰', condSig: true },
] as const;

/** 12_model_comparison.csv — huit modèles, même échantillon (N = 236, T = 21). */
export type ModelRow = {
  key: string;
  aic: number;
  bic: number;
  logLik: number;
  k: number;
  r2: number | null;
  rho: number | null;
  lambda: number | null;
  b: number;
  halfLife: number;
  deltaAic: number;
  deltaBic: number;
};

export const MODELS: ModelRow[] = [
  { key: 'FE', aic: -21998.4697, bic: -21959.4196, logLik: 11005.2349, k: 6, r2: 0.049, rho: null, lambda: null, b: 3.4607, halfLife: 20.1713, deltaAic: 852.7286, deltaBic: 813.6785 },
  { key: 'SLX', aic: -22067.3348, bic: -21995.7429, logLik: 11044.6674, k: 11, r2: 0.064, rho: null, lambda: null, b: 5.7428, halfLife: 12.5816, deltaAic: 783.8635, deltaBic: 777.3552 },
  { key: 'SAR', aic: -22773.6317, bic: -22728.0732, logLik: 11393.8158, k: 7, r2: 0.24, rho: 0.5023, lambda: null, b: 2.5465, halfLife: 27.544, deltaAic: 77.5667, deltaBic: 45.0249 },
  { key: 'SEM', aic: -22817.8396, bic: -22772.2811, logLik: 11415.9198, k: 7, r2: 0.047, rho: null, lambda: 0.5238, b: 4.5978, halfLife: 15.1803, deltaAic: 33.3588, deltaBic: 0.817 },
  { key: 'SDM', aic: -22851.1984, bic: -22773.0981, logLik: 11437.5992, k: 12, r2: 0.255, rho: 0.511, lambda: null, b: 5.8077, halfLife: 12.0167, deltaAic: 0, deltaBic: 0 },
  { key: 'SDEM', aic: -22844.0115, bic: -22765.9112, logLik: 11434.0057, k: 12, r2: 0.062, rho: null, lambda: 0.5129, b: 5.8518, halfLife: 11.9228, deltaAic: 7.1869, deltaBic: 7.1869 },
  { key: 'SARAR', aic: -22823.6764, bic: -22771.6096, logLik: 11419.8382, k: 8, r2: 0.001, rho: -0.1719, lambda: 0.6202, b: 5.0468, halfLife: 13.8422, deltaAic: 27.5219, deltaBic: 1.4885 },
  { key: 'GNS', aic: -22850.0043, bic: -22765.3957, logLik: 11438.0022, k: 13, r2: 0.258, rho: 0.5553, lambda: -0.0727, b: 5.7874, halfLife: 12.0665, deltaAic: 1.194, deltaBic: 7.7024 },
];

export const SDM_AIC = -22851.1984;
export const SDM_BIC = -22773.0981;
export const SDM_QLL = 11437.5992;

/** 13_nested_tests.csv — extrait des tests LR. */
export type NestedRow = {
  unrestricted: string;
  restricted: string;
  h0: string;
  df: number;
  lr: number;
  pLr: string;
  decision: 'rejet' | 'non-rejet';
};

export const NESTED: NestedRow[] = [
  { unrestricted: 'GNS', restricted: 'SDM', h0: 'λ = 0', df: 1, lr: 0.81, pLr: '0,369', decision: 'non-rejet' },
  { unrestricted: 'GNS', restricted: 'SDEM', h0: 'ρ = 0', df: 1, lr: 7.99, pLr: '0,005', decision: 'rejet' },
  { unrestricted: 'GNS', restricted: 'SARAR', h0: 'θ = 0', df: 5, lr: 36.33, pLr: '8,2×10⁻⁷', decision: 'rejet' },
  { unrestricted: 'SDM', restricted: 'SEM', h0: 'θ + ρβ = 0', df: 5, lr: 43.36, pLr: '3,1×10⁻⁸', decision: 'rejet' },
  { unrestricted: 'SDM', restricted: 'SAR', h0: 'θ = 0', df: 5, lr: 87.57, pLr: '2,2×10⁻¹⁷', decision: 'rejet' },
  { unrestricted: 'SDM', restricted: 'SLX', h0: 'ρ = 0', df: 1, lr: 785.86, pLr: '6,4×10⁻¹⁷³', decision: 'rejet' },
  { unrestricted: 'SDM', restricted: 'FE', h0: 'ρ = 0 et θ = 0', df: 6, lr: 864.73, pLr: '1,6×10⁻¹⁸³', decision: 'rejet' },
];

/** 10_spatial_coefs.csv — coefficients clés du SDM (estimate, se, significativité). */
export const SDM_COEFS = [
  { sym: 'ρ', term: 'Wy', est: '0,511', se: '(0,016)', stars: '***' },
  { sym: 'β', term: 'ln y₀', est: '−0,0579', se: '(0,0048)', stars: '***' },
  { sym: 'β', term: 'inv', est: '0,000114', se: '(0,000049)', stars: '**' },
  { sym: 'β', term: 'pop', est: '−0,0172', se: '(0,0035)', stars: '***' },
  { sym: 'θ', term: 'W · ln y₀', est: '0,0429', se: '(0,0055)', stars: '***' },
  { sym: 'θ', term: 'W · inv', est: '0,000503', se: '(0,000108)', stars: '***' },
] as const;

/**
 * 11_effects.csv (modèle SDM) — effets directs, indirects, totaux :
 * valeur estimée, écart-type simulé (B = 2 000) et seuil de significativité.
 */
export type EffectEstimate = { v: number; se: number; stars: '***' | '**' | '*' | '' };

export const SDM_EFFECTS: Record<'lny0' | 'invPp' | 'pop', Record<'direct' | 'indirect' | 'total', EffectEstimate>> = {
  lny0: {
    direct: { v: -0.0564118, se: 0.004482, stars: '***' }, // −0,0564 (0,0045)
    indirect: { v: 0.0255977, se: 0.007040, stars: '***' }, // 0,0256 (0,0070)
    total: { v: -0.0308141, se: 0.005793, stars: '***' }, // −0,0308 (0,0058)
  },
  // investissement : 1,7955e-4 / 1,0849e-3 / 1,2645e-3 → ×100 en points de pourcentage (comme au rapport)
  invPp: {
    direct: { v: 0.0179552, se: 0.0053258, stars: '***' }, // 0,018 (0,0053)
    indirect: { v: 0.1084902, se: 0.0217600, stars: '***' }, // 0,108 (0,022)
    total: { v: 0.1264454, se: 0.0245296, stars: '***' }, // 0,126 (0,025)
  },
  pop: {
    direct: { v: -0.0184971, se: 0.0033887, stars: '***' }, // −0,0185 (0,0034)
    indirect: { v: -0.0201071, se: 0.0083297, stars: '**' }, // −0,0201 (0,0083)
    total: { v: -0.0386042, se: 0.0085841, stars: '***' }, // −0,0386 (0,0086)
  },
};

/** 11_convergence_speed.csv — vitesse annuelle b (%) et demi-vie (ans). */
export const SPEED = {
  FE: { b: 3.4607, bSe: 0.2886, halfLife: 20.1713, halfLifeSe: 1.7202 },
  SAR: { b: 2.5465, bSe: 0.2731, halfLife: 27.544, halfLifeSe: 3.0667 },
  SDM: { b: 5.8077, bSe: 0.4749, halfLife: 12.0167, halfLifeSe: 1.0068 },
  SDEM: { b: 5.8518, bSe: 0.4703, halfLife: 11.9228, halfLifeSe: 0.976 },
  GNS: { b: 5.7874, bSe: 0.4957, halfLife: 12.0665, halfLifeSe: 1.0535 },
} as const;

export const MULTIPLIER = 2.04; // 1/(1 − ρ̂) = 1/(1 − 0,511) — rapport

/**
 * 11_convergence_speed.csv + 11_effects.csv (variable lny0) — huit modèles.
 * b : vitesse annuelle (%) et écart-type simulé ; direct / indirect : effets de
 * ln y₀ avec bornes de l'intervalle de confiance à 95 % (2 000 tirages).
 */
export type ForestRow = {
  key: string;
  b: number;
  bSe: number;
  direct: number;
  directLo: number;
  directHi: number;
  indirect: number;
  indirectLo: number;
  indirectHi: number;
};

export const FOREST: ForestRow[] = [
  { key: 'FE', b: 3.46072355, bSe: 0.288565615, direct: -0.0340112338, directLo: -0.0393926045, directHi: -0.0284736665, indirect: 0, indirectLo: 0, indirectHi: 0 },
  { key: 'SLX', b: 5.74284101, bSe: 1.10672916, direct: -0.0557527134, directLo: -0.0763390556, directHi: -0.0344571402, indirect: 0.0253536774, indirectLo: 0.0000256703566, indirectHi: 0.0500047306 },
  { key: 'SAR', b: 2.54654812, bSe: 0.273148301, direct: -0.0251403358, directLo: -0.0301656468, directHi: -0.0199148233, indirect: -0.022671991, indirectLo: -0.0282741181, indirectHi: -0.0173846458 },
  { key: 'SEM', b: 4.59781433, bSe: 0.378785349, direct: -0.0449303152, directLo: -0.0520303223, directHi: -0.0378267885, indirect: 0, indirectLo: 0, indirectHi: 0 },
  { key: 'SDM', b: 5.80767437, bSe: 0.474944271, direct: -0.0564118313, directLo: -0.0651438346, directHi: -0.0474538025, indirect: 0.0255977159, indirectLo: 0.0117279458, indirectHi: 0.0395899621 },
  { key: 'SDEM', b: 5.85184037, bSe: 0.470263448, direct: -0.0568286939, directLo: -0.0654463186, directHi: -0.0482219641, indirect: 0.027338182, indirectLo: 0.0146746291, indirectHi: 0.0392407616 },
  { key: 'SARAR', b: 5.04678937, bSe: 0.441598103, direct: -0.0492062792, directLo: -0.0571074555, directHi: -0.0410361468, indirect: 0.00736340951, indirectLo: 0.00273925994, indirectHi: 0.0120144686 },
  { key: 'GNS', b: 5.78735376, bSe: 0.495703342, direct: -0.0562191199, directLo: -0.065348392, directHi: -0.0469832105, indirect: 0.0253102587, indirectLo: 0.00740219827, indirectHi: 0.0419255075 },
];
