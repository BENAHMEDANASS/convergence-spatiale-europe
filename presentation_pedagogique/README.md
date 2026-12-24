# Présentation pédagogique de soutenance

**Projet :** Convergence régionale et effets de débordement dans l'Union européenne  
**Sous-titre :** Une analyse spatiale en panel (NUTS-2, 2001-2021)  
**Format :** 18 diapositives Beamer 4:3, style inspiré du modèle MIT Lecture-15, français, 10 à 12 minutes  
**Auteur :** groupe de travaux pratiques, INSEA (noms des étudiants non fournis, donc non inventés)

## Fichiers livrés

| Fichier | Rôle |
|---|---|
| `presentation_pedagogique.pdf` | Diapositives finales, 18 pages, 4:3 |
| `presentation_pedagogique.tex` | Source LaTeX Beamer éditable (thème Madrid, 6 figures intégrées) |
| `notes_orales.md` | Conducteur oral des 18 diapositives, une phrase simple par figure, transitions et questions probables |
| `translator.sty` | Shim local minimal pour Beamer, car le paquet `translator` manque dans la MiKTeX présente |
| `amsthm.sty` | Copie locale du paquet standard déjà présent dans MiKTeX, pour stabiliser la compilation sans installation |
| `README.md` | Ce fichier |

Aucun fichier existant du projet n'a été modifié. La vidéo et le projet Remotion n'ont pas été touchés.

## Plan des 18 diapositives

| # | Titre | Idées portées | Durée |
|---|---|---|---|
| 1 | Titre et question de départ | Question de recherche, intuition du rattrapage, association conditionnelle | 30 s |
| 2 | Travail réalisé : une application originale | Méthodes issues des articles, données Eurostat/GISCO, travail réalisé, Cigar non répliqué | 45 s |
| 3 | Données : un panel européen cylindré | 236 régions, 21 ans, 4 956 observations, aucune valeur manquante | 35 s |
| 4 | Figure 1 — PIB par habitant | Carte des écarts de PIB par habitant en 2021 | 30 s |
| 5 | Figure 2 — Croissance moyenne | Carte de la croissance annuelle moyenne 2001-2021 | 30 s |
| 6 | Variables : ce que l'on cherche à expliquer | Cinq régresseurs, R&D imputée à 40,9 %, autres variables aussi imputées | 45 s |
| 7 | La matrice W des 5 plus proches voisins | Matrice 236 × 236, poids 1/5, lignes normalisées, variantes k | 40 s |
| 8 | Pourquoi l'espace compte : trois canaux | Rho (croissance des voisines), thêta (caractéristiques), lambda (chocs communs) | 40 s |
| 9 | Huit modèles, regroupés par mécanisme | 0, 1, 2 ou 3 canaux ; SDM comme compromis, GNS comme modèle général | 45 s |
| 10 | Démarche : partir large, tester, simplifier | FE + LM robustes, estimation des 8 modèles, AIC/BIC, GNS vs SDM, robustesse | 45 s |
| 11 | Résultats : rattrapage et dépendance spatiale | β = -0,0579***, b = 5,81 %/an, ρ = 0,511***, Moran p < 0,001, baisse des deux σ | 45 s |
| 12 | Figure 3 — Convergence sigma | Baisse de la dispersion non pondérée et pondérée | 25 s |
| 13 | Figure 4 — Moran I annuel | Dépendance spatiale positive et significative chaque année | 25 s |
| 14 | Figure 5 — Vitesse et effets | Vitesse plus élevée dans les modèles spatiaux ; effet indirect de ln y0 positif avec WX, négatif en SAR | 30 s |
| 15 | Lire les effets au-delà du coefficient | Effets directs, indirects et totaux du SDM ; investissement +1 point de pourcentage de FBCF/PIB ; prudence causale | 50 s |
| 16 | Figure 6 — Cartes LISA | Grappes High-High et Low-Low pour le niveau et la croissance | 30 s |
| 17 | Robustesse et limites des résultats | Variantes, sous-périodes, GNS parfois meilleur, Cigar, W économiques, R&D, CITE 2014 | 45 s |
| 18 | Conclusion : trois messages à retenir | Rattrapage, espace, prudence ; perspectives | 35 s |

Total indicatif : **11 min 10 s**. Le texte oral contient environ 1 500 mots, soit 10 à 12 minutes selon le débit.

## Figures intégrées

Une figure par diapositive dédiée, avec titre court, légende en une phrase et source sous l'image. Les fichiers sont lus dans `../outputs/figures/` et ne sont pas modifiés.

| Diapositive | Figure | Fichier |
|---|---|---|
| 4 | PIB par habitant en 2021 | `../outputs/figures/fig01_carte_pib_par_habitant.png` |
| 5 | Croissance annuelle moyenne 2001-2021 | `../outputs/figures/fig02_carte_croissance_moyenne.png` |
| 12 | Convergence sigma | `../outputs/figures/fig03_sigma_convergence.png` |
| 13 | Moran I annuel | `../outputs/figures/fig04_moran_I_annuel.png` |
| 14 | Vitesse de convergence et effets | `../outputs/figures/fig07_vitesse_et_effets.png` |
| 16 | Cartes LISA | `../outputs/figures/fig06_lisa_carte.png` |

## Choix de conception

- **Style MIT Lecture-15 :** format 4:3, fond blanc, thème Madrid, textes foncés bleu nuit, accents sobres, pied de page en trois segments.
- **Gros texte et faible densité :** une idée par diapositive, titres courts, listes hiérarchisées, tableaux limités à quatre colonnes.
- **Figures lisibles :** image pleine largeur limitée à 68 % de la hauteur (66 % pour la carte LISA), légende et source en taille lisible.
- **Pas de mur d'équations :** les modèles sont présentés par nombre de canaux ouverts, avec les termes `W y`, `W X` et `W u`.
- **Notes orales :** chaque section donne le message clé, un texte oral suivi et une transition ; chaque figure a une phrase simple d'explication. Les questions probables sont traitées à part, hors temps de présentation.

## Compilation sans installation

Depuis ce dossier :

```powershell
pdflatex -interaction=nonstopmode -halt-on-error --disable-installer presentation_pedagogique.tex
pdflatex -interaction=nonstopmode -halt-on-error --disable-installer presentation_pedagogique.tex
```

La MiKTeX présente fournit Beamer mais pas `translator.sty` ; le shim local `translator.sty` permet de compiler sans installer de paquet. `amsthm.sty` est une copie locale d'un fichier déjà présent dans MiKTeX. Aucun paquet n'a été installé. Les fichiers auxiliaires (`.aux`, `.nav`, `.snm`, `.toc`, `.out`) sont générés par la compilation et ne doivent pas être versionnés.

## Sources et contrôles

- Rapport de référence : `../rapport/rapport_convergence_spatiale.tex`.
- Tables vérifiées : `../outputs/tables/03_imputation_summary.csv`, `04_descriptive_stats.csv`, `05_sigma_convergence.csv`, `06_moran_global.csv`, `09_lm_tests.csv`, `11_effects.csv`, `12_model_comparison.csv`, `13_nested_tests.csv`, `14_robustesse_synthese.csv`, `15_rupture_education.csv`.
- Scripts consultés : `../01_data_and_eda.R` et `../02_models_and_tables.R`.
- Fiche de vérification de `boumahdi-analyste` et grille de `boumahdi-tests` intégrées : baisse du σ pondéré 0,884 → 0,530, Moran de la croissance p < 0,001, unités de l'investissement, R&D non seule variable imputée, Cigar non répliqué, absence de W économique.

### Points de vigilance à conserver

- **Cigar non répliqué :** le travail est une application originale sur données Eurostat, pas une réplication de Halleck Vega et Elhorst (2015).
- **Sigma pondéré :** il baisse de 0,884 à 0,530, comme le sigma non pondéré (0,852 à 0,557). Ne pas reprendre la phrase contraire du rapport, à corriger séparément.
- **Moran de la croissance :** p < 0,001 (p maximum observé 2,06 × 10⁻⁴).
- **Investissement :** `inv = 100 × FBCF/PIB`. Une hausse de 1 point est une hausse de 1 point de pourcentage du taux de FBCF/PIB. Les effets du SDM sont exprimés en points de pourcentage de croissance du PIB réel par habitant : 0,018 en direct, 0,108 en indirect, 0,126 au total.
- **Effet indirect de ln y0 :** positif dans les modèles avec `W X` (SDM : +0,0256 ; SLX : +0,0254 ; SDEM : +0,0273 ; GNS : +0,0253 ; SARAR : +0,0074), négatif en SAR (−0,0227). Ne pas écrire « positif dans les modèles spatiaux » sans nuance.
- **Causalité :** les effets sont des associations simulées, compatibles avec des retombées ; aucun mécanisme causal ni canal unique n'est identifié.
- **Éducation et R&D :** non significatives dans cette spécification et cet échantillon ; cela ne signifie pas une absence d'effet.
- **SDM :** meilleur compromis AIC/BIC sur l'échantillon de référence, avec un avantage très mince sur le SEM en BIC et un AIC presque égal à celui du GNS ; sa dominance n'est pas universelle en robustesse.
- **W :** les variantes portent sur le nombre de voisins géographiques (k = 4, 6, 10), pas sur des matrices économiques ou de réseau.
- **Rapport :** les corrections de fond du rapport (phrase sur le sigma pondéré, etc.) ne font pas partie de cette mission et sont à traiter séparément.
