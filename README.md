# Convergence spatiale des régions européennes

Analyse empirique de la convergence du PIB par habitant dans les régions européennes, avec prise en compte de la dépendance spatiale entre régions voisines.

## Question de recherche

Les régions les plus pauvres rattrapent-elles les plus riches, et le voisinage influence-t-il ce rattrapage ?

## Données et échantillon

- Panel cylindré : 236 régions NUTS-2 de l'UE-27, période 2001-2021, soit 4 956 observations.
- Variables : croissance du PIB réel par habitant, PIB par habitant (niveau initial), FBCF/PIB, population, éducation, R&D, HRST.
- Source principale : Eurostat (package R `eurostat`) et contours géographiques GISCO.
- Matrice de voisinage `W` : 5 plus proches voisins.
- R&D imputée à hauteur de 40,9 % des valeurs.
- Le scraping Wikipédia est un contrôle non utilisé dans les estimations.
- La réplication Cigar de Halleck Vega & Elhorst (2015), proposée en cadrage, n'a pas été réalisée : le projet est une application empirique sur données européennes.

## Structure du dépôt

| Dossier | Contenu |
|---|---|
| `01_data_and_eda.R`, `02_models_and_tables.R` | Collecte, préparation, analyses exploratoires, estimations et tables |
| `00_web_scraping_nuts2.R`, `00_export_web_scraping_excel.R` | Scraping Wikipédia (bonus de contrôle) et export |
| `data/` | Données brutes, traitées et caches |
| `outputs/tables/` | Tables de résultats (CSV) |
| `outputs/figures/` | Figures du projet (PNG et PDF) |
| `outputs/logs/` | Journaux d'exécution |
| `rapport/` | Rapport LaTeX et guide pédagogique |
| `presentation_pedagogique/` | Diapositives Beamer, notes orales et PDF |
| `presentation_remotion/` | Vidéo Remotion (sources uniquement) |

## Documentation détaillée

- [`DOCUMENTATION_TECHNIQUE.md`](DOCUMENTATION_TECHNIQUE.md) : organisation des données, du code R et des problèmes rencontrés (solutions et limites).
- [`PRESENTATION_BRIEF.md`](PRESENTATION_BRIEF.md) : cahier des charges de la présentation pédagogique.
- [`PRESENTATION_BRIEF_V2.md`](PRESENTATION_BRIEF_V2.md) : ajout demandé pour rendre visibles la méthode, le code, les données et les difficultés.

## Reproduire les analyses

Prérequis : R, packages `eurostat`, `giscoR`, `sf`, `spdep`, `plm`, `splm` (voir les appels `library()` dans les scripts), et une distribution LaTeX pour les documents.

```r
source("01_data_and_eda.R")
source("02_models_and_tables.R")
```

Les dépendances et rendus de `presentation_remotion/` ne sont pas versionnés. Pour la vidéo :

```bash
cd presentation_remotion
npm install
npm run build
```

## Résultats principaux

- Modèle SDM retenu : AIC −22 851,20 ; BIC −22 773,10 ; ρ = 0,511.
- Vitesse de convergence : 3,46 %/an en effets fixes (FE) contre 5,81 %/an dans le SDM.
- Dispersion des revenus en baisse : σ non pondéré 0,852 → 0,557 ; σ pondéré 0,884 → 0,530.
- Investissement (FBCF/PIB, +1 point) : effets direct +0,018, indirect +0,108, total +0,126 point de pourcentage de croissance. Ce sont des associations, pas un mécanisme causal établi.
- Éducation et R&D ne sont pas significatives dans les spécifications retenues.
- Test de Moran sur la croissance : p < 0,001.

## Travail collaboratif

Le dépôt distant est privé. Pour y accéder, il faut être invité par le propriétaire du dépôt, puis cloner :

```bash
git clone https://github.com/BENAHMEDANASS/convergence-spatiale-europe.git
```

Les agents et coworkers ne doivent jamais versionner `node_modules`, les rendus `out` ni de secrets (clés API). Les mises à jour passent par des commits clairs sur `main`.
