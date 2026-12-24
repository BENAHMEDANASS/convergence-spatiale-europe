# Convergence spatiale des régions NUTS-2 (2001–2021) — film Remotion

Présentation vidéo **100 % vectorielle**, en français, **sans audio**, destinée à la projection en cours
(1920×1080, 30 i/s, 4 800 images = **160 s**). Huit plans pleins cadres, sans bandeau de section ni barre
de progression, avec une direction artistique sobre et académique.

- **Sortie** : `out/presentation_convergence_spatiale.mp4` — H.264 High, 1920×1080, 30 i/s, 4 800 images,
  160,000 s, `yuvj420p` plein intervalle (intermédiaires JPEG qualité 95), CRF 16, ≈ 37,7 Mo, sans piste audio
- **Composition Remotion** : `Presentation` (voir `src/Root.tsx`)
- **Source unique des chiffres** : `src/data.ts`, recopié depuis les CSV de `../outputs/tables/` et le rapport
- **Aucune image bitmap dans le film** : cartes, nuages de points, courbes, forêts d'intervalle et équations sont
  dessinés en SVG / HTML / KaTeX à partir des données réelles.

---

## 1. Lancer le projet

```powershell
cd presentation_remotion
npm install

# Aperçu interactif dans Remotion Studio
npm start

# Vérification TypeScript
npm run typecheck        # ou : .\node_modules\.bin\tsc.cmd --noEmit

# Rendu complet (4 800 images → out/presentation_convergence_spatiale.mp4)
npm run build

# Rendu d'une image fixe (par exemple pour une vérification rapide)
npx remotion still src/index.ts Presentation out/stills_dark/01_intro.png --frame=150 --log=error
```

Prérequis : Node.js 22+, PowerShell ou tout terminal équivalent. Les polices sont servies localement depuis
`public/fonts/` (aucun accès réseau pendant le rendu). Les réglages d'encodage se trouvent dans
`remotion.config.ts`.

### Images de contrôle (`out/stills_dark/`)

Les images de vérification de la palette retenue sont :

| Fichier | Image globale | Plan |
|---|---|---|
| `01_intro.png` | 150 | Intro |
| `10_moran_eq.png` | 1 360 | Moran — équation |
| `12_moran_scatter.png` | 1 890 | Moran — nuage de corrélation |
| `13_moran_lisa.png` | 2 100 | Moran — carte LISA |
| `19_effets_multiplicateur.png` | 4 324 | Effets — multiplicateur spatial |

Les autres fichiers de `out/stills_dark/` proviennent d'itérations antérieures ; seuls le MP4 final et les
images ci-dessus font foi. Le dossier `out/stills/` et `public/figures/` (figures PNG d'origine) sont conservés
tels quels et **ne sont pas utilisés** par le film.

---

## 2. Découpage du film

Les durées de référence sont celles de `SCENE_DURATIONS` dans `src/Video.tsx` (total : 4 800 images).

| # | Plan | Images globales | Durée | Temps | Contenu |
|---|---|---|---|---|---|
| 1 | `Intro` | 0 – 270 | 9 s | 0:00 – 0:09 | Carte d'Europe plein cadre, graphe réel des 5 plus proches voisins, titre et cadrage du sujet |
| 2 | `Donnees` | 270 – 840 | 19 s | 0:09 – 0:28 | Panel cylindré (236 régions, 21 ans, 4 956 obs.) ; PIB/hab. 2001 → 2021 ; trajectoires LU00, IE05/IE06, RO32 |
| 3 | `Sigma` | 840 – 1 200 | 12 s | 0:28 – 0:40 | σ-convergence : σ non pondéré 0,852 → 0,557, σ pondéré 0,884 → 0,530, CV 0,592 → 0,533 |
| 4 | `Moran` | 1 200 – 2 160 | 32 s | 0:40 – 1:12 | Équation de l'I de Moran → courbes annuelles 2001–2021 → nuage de corrélation 2021 → carte LISA (ln PIB/hab. 2021, zoom NL32) |
| 5 | `Specs` | 2 160 – 3 000 | 28 s | 1:12 – 1:40 | De Manski (GNS) au SDM : écriture de l'équation, ratures ρ / θ / λ, frise des huit modèles emboîtés |
| 6 | `Modele` | 3 000 – 3 600 | 20 s | 1:40 – 2:00 | Tests LM robustes (LM-err 39,99 vs LM-lag 0,44) → comparaison AIC/BIC des 8 modèles → test emboîté GNS vs SDM |
| 7 | `Effets` | 3 600 – 4 350 | 25 s | 2:00 – 2:25 | Forêt des vitesses et effets directs/indirects → vitesse SDM 5,81 %/an vs FE 3,46 %/an → multiplicateur spatial et débordement de l'investissement (×6,0) |
| 8 | `Conclusion` | 4 350 – 4 800 | 15 s | 2:25 – 2:40 | Trois enseignements — convergence conditionnelle confirmée (SDM : 5,81 %/an), débordements majeurs (investissement ×6,0), limites (éducation/R&D non significatifs, robustesse GNS) — puis clôture |

Chaque plan porte ses propres fondus d'entrée/sortie (`Shot`), sans transition globale.

### Repères chiffrés affichés (tous dans `src/data.ts`)

- **Panel** : N = 236 régions, T = 21 ans (2001–2021), NT = 4 956, W = k plus proches voisins (k = 5), B = 2 000 tirages.
- **σ-convergence** : σ 0,852 → 0,557 ; σ pondéré 0,884 → 0,530 ; CV 0,592 → 0,533.
- **I de Moran** : croissance 0,087 (2015) – 0,609 (2011) ; ln PIB/hab. 0,717 (2021) – 0,831 (2001) ; E[I] = −0,0043.
- **LISA (ln PIB/hab. 2021, seuil 5 %)** : High-High 37, Low-Low 48, High-Low 5, Low-High 2 ; NL32 : p = 0,041, Iᵢ = 1,391.
- **Tests LM** : LM-err robuste 39,9858 (p = 2,6×10⁻¹⁰) ; LM-lag robuste 0,4435 (p = 0,505).
- **Sélection** : SDM meilleur AIC (−22 851,20) et BIC (−22 773,10) ; GNS vs SDM, H₀ : λ = 0, LR = 0,81, p = 0,369 (non rejetée) ; ρ̂ = 0,511.
- **Effets SDM** : vitesse b = 5,8077 %/an (demi-vie 12,0 ans) contre FE 3,4607 %/an (20,2 ans) ; investissement : direct 0,018, indirect 0,108, total 0,126 (points de PIB) ; multiplicateur 1/(1 − ρ̂) = 2,04 ; ratio indirect/direct ≈ 6,0.

---

## 3. Direction artistique

| Rôle | Couleur | Usage |
|---|---|---|
| Fond | `#0B111C` ardoise profond | Plein cadre, léger vignettage, grain discret |
| Texte | `#F1F5F9` / `#94A3B8` | Blanc cassé net, gris ardoise pour le secondaire |
| Accent principal | Or discret `#DFB460` | SDM, W, métriques clés, mises en avant actives, ×6,0 |
| Accent secondaire | Bleu acier `#7EA3C4` | Comparaisons, FE, courbes secondaires, LL |
| Rouge sémantique | Brique sourde `#C26D6D` | Réservé à : rature λ = 0, LISA High-High, contraste Direct / Indirect |

- **Aucun néon, aucun halo lumineux** : pas d'ombres colorées, de `text-shadow`, de `box-shadow` ni de flou SVG.
  Les anciens halos (`Glow`) sont réduits à 30 % d'opacité et sans flou ; les cartes de rappel gardent un filet
  fin et un léger flou d'arrière-plan.
- **Palette choroplèthe** (`src/geo/geo.ts`) : rampe sobre ardoise → bleu acier → or discret.
- **Typographie** : Inter (latin, latin-ext, grec) et IBM Plex Mono, servies en local ; titres en poids
  500–600, interlettrage resserré (`-0.015em`), interlignage 1,08–1,15 ; mots d'accroche colorés en poids ≈ 380.
  Les lettres grecques minuscules (ρ, λ, θ, β, σ, χ) sont écrites telles quelles dans le code, jamais
  transformées en majuscules.
- **Équations** : rendues avec KaTeX (`src/components/Tex.tsx`) ; les termes peuvent être écrits terme à terme
  (`WipeTex`), les accolades et ratures sont des composants SVG (`Manim.tsx`).
- **Cadre** : marge de sécurité ≥ 80 px (`M = 96`), plein cadre, un grand message par séquence.

---

## 4. Architecture du code

```
presentation_remotion/
├─ src/
│  ├─ index.ts            point d'entrée Remotion (registerRoot)
│  ├─ Root.tsx            composition « Presentation » (1920×1080, 30 i/s, 4 800 images) + chargement des polices
│  ├─ Video.tsx           assemblage des 8 plans et durées (SCENE_DURATIONS, TOTAL_FRAMES)
│  ├─ theme.ts            palette, échelle typographique (TYPE), marges
│  ├─ data.ts             toutes les valeurs chiffrées du film (source unique)
│  ├─ fonts.ts            chargement local d'Inter et IBM Plex Mono (dont plage grecque)
│  ├─ moranScatter.ts     données du nuage de Moran 2021 (z, Wz, quadrants)
│  ├─ anim.ts, format.ts  utilitaires d'animation et de formatage français
│  ├─ styles.css          styles globaux (KaTeX, polices)
│  ├─ scenes/             Intro, Donnees, Sigma, Moran, Specs, Modele, Effets, Conclusion
│  ├─ components/         Stage (DarkStage, Shot, Glow), Cine (Kicker, Headline, Chip, DarkCallout),
│  │                      EuropeMap (carte vectorielle NUTS-2), Tex, Manim, Plate, Bits, Counter, Reveal…
│  └─ geo/                geo.ts (rampes de couleur, projection), useGeo.ts (chargement des GeoJSON)
├─ public/
│  ├─ fonts/              Inter (latin, latin-ext, grec, variable) + IBM Plex Mono (400/500/600)
│  ├─ geo/                nuts2.geojson, panel_years.json, weights_knn5.json, lisa_clusters.json, moran_scatter.json
│  └─ figures/            figures PNG d'origine (conservées, non utilisées par le film)
├─ scripts/               export des données géo et du nuage de Moran
├─ out/                   rendu final, images de contrôle, journal de rendu
├─ voix_off_fr.md         notes de soutenance pour l'orateur (document séparé, sans audio)
├─ remotion.config.ts     codec H.264, CRF 16, yuv420p (sortie plein intervalle), JPEG 95
└─ package.json
```

### Données vectorielles (`public/geo/`)

| Fichier | Contenu |
|---|---|
| `nuts2.geojson` | contours NUTS-2 2021 (236 régions, coordonnées réelles simplifiées pour le rendu) |
| `panel_years.json` | PIB/habitant par région et par année (2001–2021) |
| `weights_knn5.json` | matrice W des 5 plus proches voisins (voisinages par région) |
| `lisa_clusters.json` | classes LISA (HH, LL, HL, LH, NS) pour le PIB 2021 et la croissance moyenne |
| `moran_scatter.json` | z centrés-réduits et retards spatiaux Wz du PIB 2021 |

Les scripts `scripts/export_geo_data.R`, `scripts/export_moran_scatter.mjs`, `scripts/inspect*.{R,mjs}`
permettent de régénérer ces fichiers à partir des données du projet parent ; ils ne sont pas nécessaires au rendu.

---

## 5. Notes de maintenance

- **Modifier un chiffre** : éditer `src/data.ts` (jamais une valeur en dur dans une scène). Les valeurs sont
  reprises telles quelles de `../outputs/tables/` ; les seules transformations sont des mises en forme
  (par exemple ×100 pour exprimer l'effet de l'investissement en points de PIB, comme dans le rapport).
- **Modifier la palette** : `src/theme.ts` (tokens et alias) et `src/geo/geo.ts` (rampes des cartes). Les scènes
  n'utilisent que les tokens `C.*`.
- **Modifier le minutage** : `SCENE_DURATIONS` dans `src/Video.tsx` ; les images globales de contrôle et les
  bornes du tableau § 2 en découlent. `voix_off_fr.md` est un aide-mémoire oral séparé : se fier au tableau § 2
  pour le minutage exact.
- **Fichiers d'origine** : les scripts R, `data/`, `outputs/`, `rapport/` et les PDF situés à la racine du projet
  parent ne sont pas modifiés par ce dossier.
