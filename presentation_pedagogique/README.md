# Présentation pédagogique de soutenance

**Projet :** Convergence régionale et effets de débordement dans l'Union européenne  
**Sous-titre :** Une analyse spatiale en panel (NUTS-2, 2001-2021)  
**Format :** 12 diapositives Beamer 16:9, français, 10 à 12 minutes  
**Auteur :** groupe de travaux pratiques, INSEA (noms des étudiants non fournis, donc non inventés)

## Fichiers livrés

| Fichier | Rôle |
|---|---|
| `presentation_pedagogique.pdf` | Diapositives finales, 12 pages, 16:9 |
| `presentation_pedagogique.tex` | Source LaTeX Beamer éditable |
| `notes_orales.md` | Conducteur oral complet, transitions et questions probables |
| `translator.sty` | Shim local minimal pour Beamer, car le paquet `translator` manque dans la MiKTeX présente |
| `amsthm.sty` | Copie locale du paquet standard déjà présent dans MiKTeX, pour stabiliser la compilation sans installation |
| `README.md` | Ce fichier |

Aucun fichier existant du projet n'a été modifié. La vidéo et le projet Remotion n'ont pas été touchés.

## Plan des 12 diapositives

| # | Titre | Idées portées | Durée |
|---|---|---|---|
| 1 | Titre et question de départ | Question de recherche, intuition du rattrapage, association conditionnelle | 40 s |
| 2 | Ce que nous avons fait, et ce qui n'est pas une réplication | Méthodes issues des articles, données Eurostat/GISCO, travail réalisé, Cigar non répliqué | 1 min |
| 3 | Données : un panel européen cylindré | 236 régions, 21 ans, 4 956 observations, aucune valeur manquante | 50 s |
| 4 | Variables et imputation de la R&D | Cinq régresseurs, R&D imputée à 40,9 %, autres variables aussi imputées | 1 min |
| 5 | Voisinage : la matrice W des 5 plus proches voisins | Matrice 236 × 236, poids 1/5, exemple graphique, variantes k | 55 s |
| 6 | Pourquoi l'espace compte : trois canaux à distinguer | Rho (croissance des voisines), thêta (caractéristiques), lambda (chocs communs) | 1 min |
| 7 | Huit modèles, regroupés par mécanisme | 0, 1, 2 ou 3 canaux ; SDM comme compromis, GNS comme modèle général | 1 min 5 s |
| 8 | Démarche : partir large, tester, simplifier | FE + LM robustes, estimation des 8 modèles, AIC/BIC, GNS vs SDM, robustesse | 1 min |
| 9 | Résultats : rattrapage et dépendance spatiale | β = -0,0579***, b = 5,81 %/an, ρ = 0,511***, Moran p < 0,001, baisse des deux σ | 1 min |
| 10 | Effets directs, indirects : lire au-delà du coefficient | Effets du SDM, investissement +1 point de pourcentage de FBCF/PIB, prudence causale | 1 min 15 s |
| 11 | Robustesse et limites | Variantes, sous-périodes, GNS parfois meilleur, Cigar, W économiques, R&D, CITE 2014 | 1 min |
| 12 | Conclusion : trois messages à retenir | Rattrapage, espace, prudence ; perspectives | 45 s |

Total indicatif : **11 min 30 s**. Le texte oral contient environ 1 560 mots, soit 10,8 à 12 minutes selon le débit.

## Choix de conception

- **Gros texte et faible densité :** 12 diapositives, 3 à 4 idées par page, titres courts, encarts colorés, tableaux limités à quatre colonnes.
- **Pas de mur d'équations :** les modèles sont présentés par nombre de canaux ouverts, avec les termes `W y`, `W X` et `W u`.
- **Figures natives :** le schéma de voisinage et la barre d'imputation de la R&D sont dessinés en TikZ. Les figures existantes (`fig03`, `fig04`, `fig07`, etc.) ont été examinées mais ne sont pas intégrées, afin de garder des textes grands et d'éviter les légendes fines ; leurs chiffres sont repris des CSV et du rapport.
- **Palette :** fond crème, bleu marine pour les titres, vert pour les notions positives, ambre pour les alertes et les points de vigilance.
- **Notes orales :** chaque section donne le message clé, un texte oral suivi et une transition. Les questions probables sont traitées à part, hors temps de présentation.

## Compilation sans installation

Depuis ce dossier :

```powershell
pdflatex -interaction=nonstopmode -halt-on-error --disable-installer presentation_pedagogique.tex
pdflatex -interaction=nonstopmode -halt-on-error --disable-installer presentation_pedagogique.tex
```

La MiKTeX présente fournit Beamer mais pas `translator.sty` ; le shim local `translator.sty` permet de compiler sans installer de paquet. `amsthm.sty` est une copie locale d'un fichier déjà présent dans MiKTeX. Aucun paquet n'a été installé.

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
- **Causalité :** les effets sont des associations simulées, compatibles avec des retombées ; aucun mécanisme causal ni canal unique n'est identifié.
- **Éducation et R&D :** non significatives dans cette spécification et cet échantillon ; cela ne signifie pas une absence d'effet.
- **SDM :** meilleur compromis AIC/BIC sur l'échantillon de référence, avec un avantage très mince sur le SEM en BIC et un AIC presque égal à celui du GNS ; sa dominance n'est pas universelle en robustesse.
- **W :** les variantes portent sur le nombre de voisins géographiques (k = 4, 6, 10), pas sur des matrices économiques ou de réseau.
- **Rapport :** les corrections de fond du rapport (phrase sur le sigma pondéré, etc.) ne font pas partie de cette mission et sont à traiter séparément.
