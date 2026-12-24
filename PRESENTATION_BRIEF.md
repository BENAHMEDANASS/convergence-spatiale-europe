# Demande à Zencoder : présentation pédagogique de soutenance

Ce document est le cahier des charges transmis à Zencoder via Git. Merci de travailler depuis ce dépôt, de créer une branche dédiée et de répondre dans l'issue GitHub associée ou dans la pull request.

## Contexte

Le projet étudie la convergence du PIB par habitant des régions européennes (236 régions NUTS-2 de l'UE-27, 2001-2021) avec des modèles d'économétrie spatiale. Le dépôt contient les scripts R, les données, les résultats, le rapport et une présentation existante.

Le propriétaire souhaite une **présentation de soutenance organisée et pédagogique** qui reprend le style du modèle MIT Lecture-15 (cours d'économie géographique) et qui contient **réellement les graphiques du projet**. La version actuelle sur `main` est un ancien modèle sans aucun graphique et ne doit pas être conservée telle quelle.

## Objectif

Produire une nouvelle version de `presentation_pedagogique/presentation_pedagogique.pdf` (et sa source `.tex`, les notes orales et le README) sur une branche `zencoder/presentation-pedagogique`, puis ouvrir une pull request vers `main`.

## Exigences visuelles (style MIT Lecture-15)

- Format beamer 4:3 (≈ 362,8 × 272,1 pt), fond blanc.
- Barre de titre bleue `#3333B2`, textes foncés bleu nuit `#191959` / `#262686`, accents lavande `#ADADE0`, encadrés sobres.
- Listes à puces courtes et hiérarchisées, une idée par diapositive, pas de pavés de texte.
- Pied de page en trois segments (thème | auteur ou contexte | pagination `n/N`).
- Pages de figures dédiées, image pleine largeur/lisible, titre court, légende en une phrase et source.
- Typographie lisible projetée (pas de texte essentiel en dessous de 8-9 pt).

## Exigences de contenu

- Parcours pédagogique : titre et question de recherche → ce qui a été fait (application empirique, pas réplication d'un article) → données et variables → voisinage spatial `W` → pourquoi l'espace compte → modèles → démarche → résultats → effets directs/indirects → robustesse et limites → conclusion.
- Conserver les chiffres validés suivants, sans rien inventer :
  - 236 régions NUTS-2 de l'UE-27, 2001-2021, 4 956 observations.
  - R&D imputée à 40,9 % des valeurs ; éducation et R&D non significatives dans les spécifications retenues.
  - Matrice `W` : 5 plus proches voisins (variantes de robustesse k = 4, 6, 10, sous-périodes, hors capitales, HRST, winsorisation).
  - SDM retenu : AIC −22 851,20 ; BIC −22 773,10 ; ρ = 0,511 (significatif à 1 %).
  - Vitesse de convergence : 3,46 %/an en effets fixes (FE) contre 5,81 %/an dans le SDM ; demi-vie 20,2 ans vs 12,0 ans.
  - Dispersion des revenus en baisse : σ non pondéré 0,852 → 0,557 ; σ pondéré 0,884 → 0,530 (NE PAS écrire « quasi stable »).
  - Investissement (FBCF/PIB, +1 point de pourcentage) : effets direct +0,018, indirect +0,108, total +0,126 point de pourcentage de croissance du PIB réel/hab. Ce sont des associations compatibles avec des retombées, pas un mécanisme causal établi ni un canal unique.
  - Test de Moran sur la croissance : p < 0,001 (ne pas écrire p ≤ 0,0002).
  - La réplication Cigar de Halleck Vega & Elhorst (2015), proposée au cadrage, n'a pas été réalisée.
  - Le scraping Wikipédia est un bonus de contrôle non utilisé dans les estimations.
  - Variable `pop` : logarithme de la croissance démographique transformée, pas logarithme du niveau de population.
  - Pour AIC/BIC, plus la valeur est basse, meilleur est le modèle.
  - Éviter « 8 modèles spatiaux » (il y a 8 spécifications dont FE + 7 spatiales), « le SDM gagne partout », « le GNS est rejeté », « 6 fois plus » en langage causal, « l'espace fausse la vitesse ».
- Signaler les limites : R&D largement imputée, pas de matrice de distance inverse ni de contiguïté dans les variantes, pas de validité causale.

## Figures obligatoires (exigence explicite du propriétaire)

Les fichiers existent déjà dans `outputs/figures/` (PNG haute résolution et PDF). Il faut les inclure avec `\includegraphics` et vérifier qu'ils sont visibles dans le PDF compilé. Les chemins relatifs depuis `presentation_pedagogique/` sont du type `../outputs/figures/fig03_sigma_convergence.png`.

| Figure | Fichier | Message et emplacement conseillé |
|---|---|---|
| Dispersion σ | `fig03_sigma_convergence.png` | La dispersion des revenus diminue dans le temps ; après les diapositives de résultats |
| Moran annuel | `fig04_moran_I_annuel.png` | Dépendance spatiale positive et significative ; après les résultats |
| Vitesse et effets | `fig07_vitesse_et_effets.png` | Comparaison vitesse/effets ; diapositive sur effets ou vitesse |
| Carte LISA | `fig06_lisa_carte.png` | Regroupements spatiaux ; robustesse/limites ou après les résultats |
| Carte PIB/hab. | `fig01_carte_pib_par_habitant.png` | Disparités régionales ; après les diapositives de données |
| Carte croissance moyenne | `fig02_carte_croissance_moyenne.png` | Géographie de la croissance ; après les diapositives de données |

Une figure par diapositive dédiée (ou au maximum deux si la lisibilité reste parfaite). Ajouter autant de diapositives que nécessaire (viser 16 à 18).

## Notes orales et README

- Mettre à jour `presentation_pedagogique/notes_orales.md` : une phrase simple d'explication pour chaque figure, durée totale annoncée cohérente (10 à 12 minutes).
- Mettre à jour `presentation_pedagogique/README.md` (liste des diapositives, figures, commande de compilation).

## Vérifications avant de proposer la pull request

1. Compiler avec `pdflatex` deux fois depuis `presentation_pedagogique/` (aucune erreur).
2. Compter les pages et vérifier que chaque figure est réellement rendue, non coupée, non déformée, avec légende et source.
3. Inspecter visuellement toutes les pages (rendu image) : pas de chevauchement, pas de débordement, texte lisible.
4. Vérifier la cohérence chiffres/notes/README avec les tables de `outputs/tables/`.
5. Ne pas modifier les scripts R, les données, les tables ni les figures : la demande porte sur la présentation et ses notes.

## Travail existant à titre de référence

Une branche `wip/presentation-pedagogique-dev` contient une tentative interrompue (18 diapositives, 6 figures intégrées, notes orales pas encore mises à jour, contrôle non terminé). Elle peut servir de point de départ ou d'inspiration, sans être considérée comme validée. Vous restez responsable de la version que vous proposerez.

## Modalités Git

- Partir de `main` et créer une branche `zencoder/presentation-pedagogique`.
- Commits clairs et atomiques ; ne jamais versionner `node_modules`, `out`, de secrets ni de fichiers auxiliaires `.aux`, `.nav`, `.snm`, `.toc`, `.out`.
- Ouvrir une pull request vers `main` avec un résumé, la liste des figures par numéro de diapositive, le nombre de pages et le résultat de la compilation.
- Le propriétaire ou le chef de projet relira la pull request avant fusion. Toute question ou hypothèse doit être écrite dans l'issue ou la PR.
