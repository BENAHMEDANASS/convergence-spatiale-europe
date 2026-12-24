# Cahier des charges V2 — rendre visibles la méthode, les données, le code et les difficultés

Ce document complète `PRESENTATION_BRIEF.md`. Il ne remplace pas les consignes de forme déjà respectées (Beamer 4:3, style MIT Lecture-15, six figures intégrées, chiffres validés). Il ajoute ce qui manque à la présentation actuelle de 18 diapositives : **comment le code a été construit, comment les données sont organisées, et quels problèmes ont été rencontrés**.

La référence de contenu est `DOCUMENTATION_TECHNIQUE.md` (à la racine du dépôt). Toute affirmation reprise dans les diapositives doit être vérifiable dans ce document, dans les scripts R ou dans `outputs/tables/`. Aucun chiffre ni aucune difficulté ne doit être inventé.

## 1. Ce qui manque aujourd'hui

La présentation actuelle explique bien la question, les modèles et les résultats, mais :

- aucune diapositive ne montre la chaîne de traitement (scripts, entrées, sorties) ;
- aucune diapositive n'explique où et comment les données sont rangées et transformées (brut, traité, sources, correspondance NUTS, imputation) ;
- aucune diapositive ne décrit l'organisation du code R ni les contrôles automatiques ;
- aucune diapositive ne présente les problèmes rencontrés et les solutions retenues.

## 2. Ce qu'il faut produire

### 2.1 Dans la présentation (`presentation_pedagogique/`)

Conserver les 18 diapositives existantes, leurs chiffres, leurs formulations validées et les six figures. **Ajouter un bloc « Coulisses : des données au code » de 6 diapositives**, placé après la diapositive LISA (actuelle diapositive 15) et avant « À l'épreuve des variantes ». Le PDF final comptera donc **24 diapositives**.

| N° final | Diapositive proposée | Contenu attendu (source : `DOCUMENTATION_TECHNIQUE.md`) |
|---:|---|---|
| 16 | La chaîne de traitement, des sources au PDF | Schéma simple en étapes : Eurostat + GISCO → `01_data_and_eda.R` → données traitées → `02_models_and_tables.R` → tables et figures → rapport et présentation. Le scraping Wikipédia est un bonus autonome, hors estimations. |
| 17 | Où vivent les données | `data/raw` (extraits Eurostat, caches), `data/processed` (panel, poids, correspondance), `outputs` (tables, figures, journaux). Une phrase sur les formats : `.rds` pour R, `.csv` lisible partout, GeoJSON pour les contours. |
| 18 | Du brut au panel : harmoniser sans masquer | Les 236 régions × 21 années = 4 956 observations ; les 5 règles dans l'ordre (valeur directe NUTS 2024, correspondance, parent, interpolation, report) ; 40,9 % de la R&D imputée ou reconstruite (59,1 % observée) ; chaque cellule retraitée est étiquetée et comptée dans `03_imputation_summary.csv`. |
| 19 | Comment le code est organisé | `01_data_and_eda.R` (946 lignes, 13 sections) prépare et décrit ; `02_models_and_tables.R` (1 306 lignes, 10 sections) estime et vérifie. Citer 2 ou 3 fonctions ou dispositifs parlants : `harmonise_series()`, `model_qll()`, `sim_effects()`, les contrôles `stopifnot()` qui arrêtent le script en cas de désalignement, la graine fixe `20261219` pour les simulations. |
| 20 | Difficultés (1) : les données | Choisir 4 difficultés parmi : millésimes NUTS mélangés et table de correspondance ; PIB/habitant manquant (Roumanie 2002–2011 calculée, Belgique 2000–2002 reportée) ; R&D lacunaire ; 11 croissances démographiques sous −40 ‰ plafonnées pour le seul régresseur `pop` ; valeurs extrêmes (croissance max 71,87 %, investissement max 229,74 %, winsorisation sur `g` seulement). Pour chacune : problème → traitement → trace ou limite. |
| 21 | Difficultés (2) : les calculs | Choisir 4 difficultés parmi : noms `lambda`/`rho` inversés dans `splm` puis renommés ; `logLik` stocké erroné pour SEM, SDEM, SARAR et GNS, d'où le recalcul de la quasi-log-vraisemblance pour tous les modèles ; alignement région-majeure vérifié avant `W` et les tests LM ; tests LM qui supposent l'absence de `WX` ; divergence LR/Wald pour GNS contre SDEM ; rupture CITE 2014 testée sans preuve solide ; supériorité du SDM non universelle selon les variantes. Pour chacune : problème → traitement → conséquence pour l'interprétation. |

Le tableau ci-dessus est une proposition de contenu. Zencoder peut reformuler les titres pour qu'ils tiennent dans la barre bleue, mais **ne doit pas supprimer les trois thèmes demandés** : organisation des données, organisation du code, problèmes rencontrés.

Contraintes de forme :

- même charte que les diapositives existantes (fond blanc, barre de titre `#3333B2`, pied de page en trois segments avec pagination `n/N`, texte `#191959`) ;
- lisible en projection : pas de pavé de plus de 5 puces courtes par diapositive, pas de tableau à plus de 4 colonnes, taille de police effective au moins 9–10 pt pour le corps ;
- pour les difficultés, préférer un tableau simple « Problème → Traitement → Ce que cela change » ou quatre blocs visuels ; ne pas mettre tout `DOCUMENTATION_TECHNIQUE.md` dans une seule diapositive ;
- aucun débordement, aucun texte coupé, aucun chevauchement, aucun avertissement LaTeX ;
- ne pas toucher aux six figures ni aux scripts R, données et tables ; pas de nouvelle figure chiffrée nécessaire.

### 2.2 Notes orales et README de la présentation

- `notes_orales.md` : ajouter les 6 nouvelles sections à leur place (16 à 21), renuméroter les suivantes (22 à 24), indiquer pour chaque nouvelle diapositive l'essentiel à dire en 40 à 55 secondes. Mettre à jour le titre (24 diapositives) et la durée totale. **Cible : 15 à 16 minutes hors questions.** Les diapositives 1 à 15 et 22 à 24 gardent leurs notes actuelles, auxquelles on retire seulement les mentions devenues fausses.
- `presentation_pedagogique/README.md` : mettre à jour le décompte de diapositives, la durée, l'organisation de la nouvelle section et le tableau des diapositives.
- La légende de chaque figure reste celle déjà validée.

### 2.3 Documentation du projet

`DOCUMENTATION_TECHNIQUE.md` est déjà rédigé, versionné et poussé sur `main` par le chef de projet. Zencoder le lit avant de commencer. S'il constate une erreur ou une imprécision vérifiable dans le code ou les tables, il la signale dans la pull request ; il ne modifie ce document que pour corriger un fait démontré, avec la preuve (fichier et ligne).

## 3. Travail Git attendu

- Nouvelle branche `zencoder/presentation-methode-donnees-code` créée depuis `main`.
- Commits clairs, un par étape logique : ajout des diapositives, notes orales, README, puis tout correctif éventuel de la documentation.
- Une seule pull request vers `main`, avec dans la description :
  - le lien de la PR ;
  - le nombre total de diapositives et le tableau des nouvelles diapositives avec leur numéro ;
  - la nouvelle durée des notes orales ;
  - le résultat des deux passes `pdflatex` ;
  - le résultat de la vérification visuelle des 24 pages ;
  - la confirmation que les scripts R, données, tables et figures d'origine n'ont pas été modifiés.

## 4. Critères de contrôle avant fusion

1. Le PDF fait 24 diapositives en 4:3 et s'ouvre sans erreur.
2. Les 6 figures validées sont toujours aux diapositives 4, 5, 11, 12, 13 et 15, avec légende et source.
3. Les trois thèmes (données, code, problèmes) sont réellement traités, avec des faits conformes à `DOCUMENTATION_TECHNIQUE.md`.
4. Chaque diapositive est inspectée visuellement : aucun texte coupé, chevauché ou hors des marges.
5. Les notes orales totalisent 15 à 16 minutes et suivent le bon numérotage.
6. Le hash du PDF dans la PR correspond au PDF du dépôt et au dossier partagé.
7. Aucun script R, aucune donnée, aucune table et aucune figure source modifiés.

## 5. Points de vérité à ne pas déformer

- 236 régions, 21 années (2001–2021), 4 956 observations.
- 40,9 % de la R&D imputée ou reconstruite (brut 59,08 % ; correspondance 11,99 % ; interpolation 18,06 % ; parent 10,88 %).
- Les 11 valeurs de croissance démographique sous −40 ‰ sont plafonnées à −0,04 **dans `pop` uniquement** ; `g`, `n` et `popg` restent bruts.
- Le `logLik` de `splm` est erroné pour SEM, SDEM, SARAR et GNS ; ce sont les estimations qui restent valables, pas la valeur stockée de vraisemblance.
- Le SDM reste le modèle retenu sur l'échantillon de référence (AIC −22 851,20 ; BIC −22 773,10), mais son classement n'est pas universel selon les variantes.
- Le scraping Wikipédia est un bonus non utilisé dans les estimations.
