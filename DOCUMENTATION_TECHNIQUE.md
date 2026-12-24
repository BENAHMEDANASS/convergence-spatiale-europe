# Documentation technique : données, code et difficultés

Ce document explique **comment le projet est construit** : d'où viennent les données, comment elles sont rangées et transformées, comment le code R est organisé, et quels problèmes ont été rencontrés avec les solutions retenues. Chaque affirmation renvoie à un fichier du dépôt : scripts R, tables dans `outputs/tables/`, journaux dans `outputs/logs/` ou rapport.

## 1. La chaîne de traitement en un coup d'œil

```mermaid
flowchart LR
    A[Eurostat<br/>8 tables] --> C[01_data_and_eda.R]
    B[GISCO<br/>contours NUTS 2024] --> C
    C --> D[data/raw<br/>extraits et caches]
    C --> E[data/processed<br/>panel, poids W, crosswalk]
    C --> F[outputs/tables 00 à 07<br/>figures 01 à 06]
    E --> G[02_models_and_tables.R]
    G --> H[outputs/tables 08 à 15<br/>figure 07]
    F --> I[rapport, présentations]
    H --> I
    W[00_web_scraping_nuts2.R<br/>bonus Wikipédia] -.-> J[outputs/tables 16<br/>contrôle annexe]
    J -.-> I
```

| Ordre | Script | Rôle | Entrées | Sorties principales |
|---:|---|---|---|---|
| 1 | `00_web_scraping_nuts2.R` | Bonus autonome : lit des pages Wikipédia et vérifie les régions | HTML public (cache `data/raw/web_cache/`) | `outputs/tables/16_*`, `data/raw/web_scraped_nuts2.csv` |
| 2 | `00_export_web_scraping_excel.R` | Met le résultat du scraping dans un classeur lisible | Sorties du script précédent | `outputs/tables/16_web_scraping_nuts2.xlsx` |
| 3 | `01_data_and_eda.R` | Télécharge, harmonise, construit le panel et la matrice `W`, fait l'analyse exploratoire | Eurostat, GISCO | `data/raw/*.rds`, `data/processed/*`, tables `00` à `07`, figures `01` à `06` |
| 4 | `02_models_and_tables.R` | Estime les modèles, calcule les effets et la vitesse, teste la robustesse | `panel.rds`, `weights.rds`, `meta.rds` | tables `08` à `15`, `fig07`, `sessionInfo_02.txt` |

**Règle d'exécution** : `Rscript 01_data_and_eda.R` puis `Rscript 02_models_and_tables.R`, depuis la racine du projet. Le premier lancement demande Internet ; ensuite les caches locaux prennent le relais (`REFRESH_RAW <- FALSE` dans le script 01, `REFRESH_WEB <- FALSE` dans le scraping). Les deux scripts installent automatiquement les packages R manquants.

Le scraping Wikipédia est un **contrôle annexe** : il n'alimente ni le panel ni les estimations.

## 2. Comment les données sont organisées

### 2.1 Arborescence

| Dossier | Contenu | Format et pourquoi |
|---|---|---|
| `data/raw/` | Un extrait Eurostat par variable (`growth.rds`, `gdp.rds`, `gfcf.rds`, `pop.rds`, `jan.rds`, `edu.rds`, `rd.rds`, `hrst.rds`) | `.rds` : format natif de R, rapide à relire |
| `data/raw/eurostat_cache/` | Cache du package `eurostat` | `.rds` et `cache_list.json` |
| `data/raw/gisco_cache/` | Contours NUTS 2024 téléchargés par `giscoR` | GeoJSON |
| `data/raw/web_cache/` | 28 pages Wikipédia téléchargées pour le bonus | HTML |
| `data/processed/` | Objets prêts pour l'analyse : panel, sources, poids, contours, correspondance | `.rds` pour R, `.csv` pour contrôle humain |
| `outputs/tables/` | Toutes les tables numérotées `00` à `16` | `.csv` (données) et `.tex` (mise en forme pour le rapport) |
| `outputs/figures/` | 7 figures | PNG pour les diapositives, PDF pour le rapport |
| `outputs/logs/` | Journaux d'exécution des scripts | Texte |
| `rapport/` | Rapport et guide pédagogique | LaTeX, PDF |

Un fichier `.rds` ne s'ouvre pas dans Excel : il se lit dans R avec `readRDS()`. Le script 01 écrit aussi `panel_2001_2021.csv`, lisible partout, pour vérifier le panel sans R.

### 2.2 Les sources brutes

Huit extractions Eurostat, définies dans la liste `TABLES` du script 01 (lignes 139 à 150) :

| Nom interne | Table Eurostat | Filtres appliqués | Variable construite |
|---|---|---|---|
| `growth` | `nama_10r_2gvagr` | `na_item = B1GQ`, `unit = PCH_PRE` | Croissance du PIB réel en volume (%) |
| `gdp` | `nama_10r_2gdp` | `unit = EUR_HAB` et `MIO_EUR` | PIB par habitant et PIB en millions d'euros |
| `gfcf` | `nama_10r_2gfcf` | `sector = S1`, `currency = MIO_EUR`, `nace_r2 = TOTAL` | Formation brute de capital fixe (FBCF) |
| `pop` | `demo_r_gind3` | `indic_de = GROWRT` | Croissance annuelle de la population (pour mille) |
| `jan` | `demo_r_gind3` | `indic_de = JAN` | Population au 1er janvier |
| `edu` | `edat_lfse_04` | `sex = T`, `age = Y25-64`, `isced11 = ED5-8`, `unit = PC` | Part des 25–64 ans diplômés du supérieur (%) |
| `rd` | `rd_e_gerdreg` | `sectperf = TOTAL`, `unit = PC_GDP` | Dépenses de R&D en % du PIB |
| `hrst` | `hrst_st_rcat` | `category = HRST`, `unit = PC_POP` | Taux de HRST (variable alternative de robustesse) |

La fonction `fetch_eurostat()` (script 01, lignes 152 à 184) :

- réutilise le fichier `data/raw/<nom>.rds` s'il existe ;
- sinon appelle `eurostat::get_eurostat()` avec le filtre demandé, jusqu'à 4 tentatives espacées de 5 secondes ;
- **vérifie que les filtres ont bien été respectés** ;
- enregistre l'extrait et le journalise dans `outputs/tables/00_eurostat_filtres_verifies.csv`.

Les contours viennent de `giscoR::gisco_get_nuts()` : niveau 2, millésime 2024, résolution 20, projection **EPSG:3035** (Lambert azimutal pour l'Europe, qui donne des distances en mètres exploitables).

### 2.3 L'univers : 236 régions

L'univers est fixé par les contours GISCO : UE-27, niveau NUTS 2, **hors régions ultrapériphériques** (`^FRY`, `^ES70`, `^PT20`, `^PT30`). On obtient 236 régions, triées par code. Le script vérifie que les tables natives NUTS 2024 couvrent exactement ces 236 régions (`01_nuts_univers_check.csv` : aucun code manquant) et ignore les codes hors univers (pays non membres, agrégats, pays tiers).

Le panel est **cylindré** : les 236 régions sont observées sur les 21 années 2001 à 2021, soit **4 956 observations**, sans valeur manquante après traitement.

### 2.4 Les variables du panel

Construites dans le script 01, section 5 (lignes 435 à 608) :

| Variable | Définition | Détail |
|---|---|---|
| `g` | Croissance du PIB réel par habitant | `(croissance PIB réel − croissance population) / 100` |
| `lny0` | Revenu initial | `log(PIB/hab. de l'année t−1)` ; l'année 2000 sert au premier `lny0` |
| `inv` | Taux d'investissement | `100 × FBCF / PIB`, en % |
| `pop` | Démographie transformée | `log(0,05 + n)` où `n = GROWRT / 1000` ; ce n'est pas le logarithme du niveau de population |
| `edu` | Éducation | `edat_lfse_04`, en % |
| `rd` | R&D | `rd_e_gerdreg`, en % du PIB |
| `hrst` | Alternative à la R&D | utilisée seulement pour la variante de robustesse |
| `popg`, `n`, `n_capped`, `pop_capped`, `growth`, `gdp_pc`, `jan`, `post2014` | Colonnes techniques | gardent les valeurs brutes et tracent les retraitements |

### 2.5 Harmonisation NUTS 2024 et imputation

Les tables Eurostat mélangent plusieurs millésimes NUTS (anciens codes, régions renommées, scissions). Le script 01, section 3 (lignes 259 à 325), construit une **table de correspondance** `crosswalk` :

- **renommages 1 pour 1** (poids 1) : Pays-Bas, Slovénie, régions françaises ;
- **scissions ou fusions** : l'ancienne région agrégée sert de *proxy* à ses composantes (Pologne, Irlande, Lituanie, Hongrie, Croatie, Portugal), avec un poids 0,5 pour les deux fusions (IE06 et PT1D).

La règle d'harmonisation, appliquée variable par variable dans `harmonise_series()` (lignes 380 à 432), est toujours la même :

1. **valeur directe** au code NUTS 2024 (`raw`) : prioritaire sur tout le reste ;
2. sinon **correspondance** ancien code → NUTS 2024 (`crosswalk`) ;
3. région sans aucune observation : série du **parent** NUTS 1, sinon NUTS 0 (`parent`) ;
4. lacunes intérieures : **interpolation linéaire** entre les deux valeurs observées voisines (`interp`) ;
5. lacunes aux bornes : valeur du **parent** si disponible, sinon **report** de la valeur observée la plus proche (`carry`).

Chaque cellule traitée porte son étiquette de source (`panel_sources.rds`), et le bilan est publié dans `outputs/tables/03_imputation_summary.csv` :

| Variable | Brut | Correspondance | Interpolation | Parent | Report / calcul | Total imputé ou calculé |
|---|---:|---:|---:|---:|---:|---:|
| `g` (croissance) | 100 % | — | — | — | — | 0 % |
| `gdp_pc` (PIB/hab.) | 97,82 % | — | — | — | 1,54 % calculé MIO/JAN + 0,64 % report | 2,18 % |
| `inv` (investissement) | 99,36 % | — | — | — | 0,64 % report | 0,64 % |
| `pop` (démographie) | 92,66 % | 2,46 % | 0,79 % | 4,10 % | — | 7,34 % |
| `edu` (éducation) | 92,51 % | 5,08 % | — | 2,40 % | — | 7,49 % |
| `rd` (R&D) | **59,08 %** | 11,99 % | 18,06 % | 10,88 % | — | **40,92 %** |
| `hrst` (alternative) | 92,47 % | 5,08 % | 0,04 % | 2,40 % | — | 7,53 % |

Lecture : pour la R&D, seules 59,1 % des cellules sont observées directement ; **40,9 % sont imputées ou reconstruites**, dont 10,9 % proviennent d'un agrégat parent. C'est la faiblesse principale des données, rappelée dans le rapport et la présentation. Les fenêtres de calcul sont 2000–2021 pour `gdp_pc` et `inv` (5 192 cellules), et 2000–2020 pour le revenu initial.

### 2.6 La matrice de voisinage `W`

Construite dans le script 01, section 7 (lignes 617 à 664) :

- point de départ : les **centroïdes** des 236 régions, calculés sur les contours GISCO (EPSG:3035) ;
- pour chaque région, les **k = 5 plus proches voisines** selon la distance entre centroïdes (`spdep::knearneigh`) ;
- chaque voisine reçoit le poids **1/5**, la région elle-même et les autres reçoivent 0 : lignes normalisées, diagonale nulle ;
- `k = 4, 6 et 10` sont aussi construits pour la robustesse.

Des contrôles automatiques (`stopifnot`) vérifient l'ordre des régions, la somme des lignes égale à 1, l'absence d'îlot et l'absence d'auto-voisin. Le script exporte la liste des liens vers les 5 voisines (`weights_knn5_edges.csv`) pour contrôle. Les objets `W5`, `W4`, `W6`, `W10` et les coordonnées sont enregistrés dans `data/processed/weights.rds`.

Conséquence à connaître : le voisinage repose sur les **centroïdes**, pas sur une frontière commune ; deux régions peuvent donc être « voisines » sans se toucher.

## 3. Comment le code est organisé

### 3.1 Principes communs aux deux scripts principaux

- **Deux étapes numérotées** : le script 01 prépare les données, le script 02 ne fait que les consommer. Le script 02 vérifie au chargement que le panel, les régions et `W` sont dans le même ordre.
- **Sections numérotées** (`# 0.`, `# 1.`, …) pour retrouver un traitement par recherche textuelle.
- **Fonctions dédiées** pour chaque traitement répétitif : une variable = un appel, un modèle = un appel.
- **Contrôles intégrés** : `stopifnot()` et `stop()` interrompent l'exécution si une dimension, un ordre ou une valeur manquante ne convient pas, plutôt que de produire un résultat silencieusement faux.
- **Traçabilité** : chaque retraitement est compté dans une table CSV ; le journal d'exécution est conservé ; `sessionInfo()` est enregistré (`outputs/sessionInfo_01.txt` et `outputs/sessionInfo_02.txt`).
- **Même graine aléatoire** pour les simulations (`SEED <- 20261219L`) afin que deux exécutions donnent les mêmes chiffres.
- **Sorties prêtes à publier** : chaque table est écrite en CSV et, si utile, en LaTeX (`booktabs`).

### 3.2 `01_data_and_eda.R` : préparer et décrire (946 lignes)

| Section | Ligne de départ | Ce qu'elle fait |
|---|---:|---|
| 0. Paramètres, arborescence, packages, aides | 20 | Années, `K_MAIN = 5`, exclusions, pays UE-27 |
| 1. Téléchargement Eurostat et vérification des filtres | 135 | `fetch_eurostat()`, contrôles, table `00` |
| 2. Contours NUTS 2024 et univers | 213 | 236 régions, contrôles, table `01` |
| 3. Correspondance anciens codes → NUTS 2024 | 260 | `crosswalk`, `crosswalk_nuts2024.csv` |
| 4. Fonctions d'harmonisation et d'imputation | 328 | `fill_basic()`, `fill_region()`, `harmonise_series()` |
| 5. Construction des variables | 435 | Les 8 variables harmonisées, table `03` |
| 6. Assemblage du panel cylindré | 572 | 236 × 21 = 4 956 lignes, `panel.rds`, `panel_sources.rds` |
| 7. Matrice de poids spatiaux `W` | 617 | `make_w()`, `weights.rds`, `weights_knn5_edges.csv` |
| 8. Sauvegarde des objets | 666 | `meta.rds`, `nuts2_sf.rds` déjà présent, CSV du panel |
| 9. Statistiques descriptives | 681 | Table `04` |
| 10. Convergence sigma | 725 | Table `05`, figure `03` |
| 11. Cartographie | 768 | Figures `01` et `02` |
| 12. Autocorrélation spatiale globale et locale | 813 | Moran I, LISA, tables `06` et `07`, figures `04`, `05`, `06` |
| 13. Fin et sessionInfo | 939 | `sessionInfo_01.txt` |

### 3.3 `02_models_and_tables.R` : estimer et vérifier (1 306 lignes)

| Section | Ligne de départ | Ce qu'elle fait |
|---|---:|---|
| 0. Paramètres et aides économétriques | 24 | `B_SIM = 2000`, `B_SIM_ROB = 1000`, `SEED` |
| 1. Chargement et vérification des données | 467 | Contrôles d'alignement avant toute estimation |
| 2. Modèles non spatiaux à effets fixes (`plm`) | 533 | FE et SLX, erreurs standard classiques et en grappe |
| 3. Tests LM robustes de Debarsy et Ertur (2010) | 643 | Table `09` |
| 4. Modèles spatiaux de panel (`splm::spml`, within twoways) | 691 | SAR, SEM, SDM, SDEM, SARAR, GNS ; tables `10` |
| 5. Effets directs, indirects, totaux, vitesse, demi-vie | 804 | `11_effects.csv` et `11_convergence_speed.csv` |
| 6. Comparaison AIC/BIC et tests emboîtés (LR et Wald) | 875 | Tables `12` et `13` |
| 7. Robustesse | 1036 | Tables `14_robustesse_long.csv` et `14_robustesse_synthese.csv` |
| 8. Rupture de série de l'éducation (CITE 2014) | 1162 | Table `15` |
| 9. Figure de synthèse vitesse et effets | 1263 | `fig07_vitesse_et_effets.png` |
| 10. Fin et sessionInfo | 1301 | `sessionInfo_02.txt` |

Fonctions clés de ce script (le numéro de ligne est celui de leur définition) :

| Fonction | Ligne | Rôle |
|---|---:|---|
| `prep_dat()` | 217 | Trie les données par région puis année, construit les variables décalées `W_X` et vérifie que l'ordre correspond à celui de `W` |
| `fit_spml()` | 238 | Lance `splm::spml` pour une spécification donnée ; les noms natifs de `splm` sont conservés dans l'objet, la correspondance de notation est appliquée à l'export (voir 4.6) |
| `model_qll()` | 281 | Recalcule la quasi-log-vraisemblance à partir des estimations (voir 4.7) ; c'est elle qui sert à tous les AIC, BIC et tests LR |
| `sim_effects()` | 317 | Simule les effets directs, indirects et totaux à partir de `S_k(W) = (I − ρW)⁻¹(β_k I + θ_k W)`, avec `B = 2 000` tirages multinormaux pour les modèles principaux et `1 000` pour les robustesses |
| `estimate_all()` | 382 | Enchaîne les huit spécifications sur un même échantillon |
| `summarise_fit()` | 435 | Transforme chaque estimation en une ligne de synthèse pour les tables |

### 3.4 Les scripts bonus de scraping

- `00_web_scraping_nuts2.R` télécharge 28 pages Wikipédia (une table de PIB des régions de l'UE et 27 pages pays), avec cache local, pauses entre requêtes et nouvelles tentatives. Il en extrait 244 régions, dont **236 appariées au panel** (100 %). Les 8 autres (Canaries, Guadeloupe, Martinique, Guyane, La Réunion, Mayotte, Açores, Madère) sont hors panel UE-27 et exclues. Limites : 8 pages pays n'offrent pas de table de codes NUTS 2 exploitable (CY, LV, LT, LU, MT, RO, SK, SI), l'appariement se fait alors par ordre intra-pays, et la cohérence des libellés avec la table de PIB n'est que partielle pour certains pays (BG, DE, DK, ES, IT, PL, PT, SE). Le détail est dans `outputs/tables/16_web_scraping_summary.txt`.
- `00_export_web_scraping_excel.R` ne produit aucune estimation : il range ces résultats dans un classeur Excel de 8 feuilles (`16_web_scraping_nuts2.xlsx`), en lecture seule sur les sorties précédentes.
- Ces scripts **ne modifient aucun fichier du pipeline principal** et ne sont pas cités comme source des estimations.

### 3.5 Où trouver chaque résultat

| Fichier (`outputs/tables/`) | Contenu |
|---|---|
| `00_eurostat_filtres_verifies.csv` | Filtres Eurostat utilisés et vérifiés |
| `01_nuts_univers_check.csv` | Couverture des 236 régions par table |
| `03_imputation_summary.csv` | Part de brut, correspondance, interpolation, parent, report par variable |
| `04_descriptive_stats.csv` / `.tex` | Statistiques descriptives |
| `05_sigma_convergence.csv` | Dispersion du revenu par année |
| `06_moran_global.csv` | Moran I global par année |
| `07_lisa_clusters.csv` | Rattachement LISA de chaque région |
| `08_non_spatial_fe*.csv` | Modèle FE non spatial |
| `09_lm_tests.csv` | Tests LM robustes |
| `10_spatial_coefs.csv`, `10_spatial_stats.csv` | Coefficients des modèles spatiaux |
| `11_convergence_speed.csv`, `11_effects.csv` | Vitesses, demi-vies, effets directs/indirects/totaux |
| `12_model_comparison.csv` | AIC, BIC, log-vraisemblance des 8 modèles |
| `13_nested_tests.csv` | Tests LR et Wald |
| `14_robustesse_long.csv`, `14_robustesse_synthese.csv` | Robustesse détaillée et synthèse |
| `15_rupture_education.csv` | Test de rupture CITE 2014 |
| `16_web_scraping_*` | Bonus Wikipédia |

## 4. Les problèmes rencontrés et comment ils ont été traités

| # | Problème | Ce que montrent les données ou le code | Traitement retenu | Où c'est tracé | Ce qui reste comme limite |
|---:|---|---|---|---|---|
| 1 | **Millésimes NUTS mélangés** dans les tables Eurostat | Anciens codes absents de l'univers NUTS 2024 ; régions renommées, scindées ou fusionnées | Table de correspondance `crosswalk` ; valeur directe NUTS 2024 toujours prioritaire ; ancien agrégé utilisé comme proxy | Script 01, lignes 259–325 ; `data/processed/crosswalk_nuts2024.csv` | Pour les scissions, deux nouvelles régions reçoivent la même valeur proxy de l'ancienne ; les fusions combinent deux sources à 0,5 |
| 2 | **Périmètre géographique** | Les tables Eurostat contiennent aussi des agrégats, des pays tiers et les ultrapériphériques | Restriction à l'UE-27, NUTS 2, hors FRY, ES70, PT20, PT30 | Script 01, lignes 30–32, 223–236 ; `01_nuts_univers_check.csv` | Les 8 régions ultrapériphériques sont hors analyse |
| 3 | **PIB par habitant manquant** pour le début de période | Roumanie 2002–2011 sans `EUR_HAB` ; Belgique 2000–2002 sans `EUR_HAB` ni `MIO_EUR` | Roumanie : PIB en millions × 1e6 / population au 1er janvier (80 cellules) ; Belgique : report de la valeur 2003 (33 cellules) | Script 01, lignes 454–492 ; `03_imputation_summary.csv` | Le début de série belge est plat par construction ; `lny0` et `inv` héritent de ces reports |
| 4 | **R&D très lacunaire** | Séries souvent bisannuelles, absentes pour certaines régions | Correspondance, interpolation linéaire, parent NUTS 1 pour les Pays-Bas, national pour le Danemark | Script 01, lignes 547–554 ; `03_imputation_summary.csv` | 40,9 % des valeurs sont imputées ou reconstruites ; le coefficient R&D n'est pas significatif et ne doit pas être surinterprété |
| 5 | **Croissance démographique extrême** | 11 cellules sous −40 pour mille (Bulgarie 2001, Pologne 2020, Portugal 2020, Roumanie 2021), dont 7 sous −50 pour mille où `ln(0,05 + n)` n'est pas défini | Pour le régresseur `pop` seulement : `n` est plafonné à −0,04, si bien que le logarithme porte sur `0,05 + n ≥ 0,01` ; `g`, `n` et `popg` gardent la valeur brute ; drapeau `pop_capped` | Script 01, lignes 512–532 | Le plafonnement est une règle uniforme appliquée aux 11 cellules sous −40 ‰, au-delà du seul domaine du logarithme ; il est tracé mais non testé séparément |
| 6 | **Noms de coefficients inversés dans `splm`** | Dans `splm`, `lambda` désigne le coefficient de `Wy` (ρ du cours) et `rho` celui de `Wu` (λ du cours) | Les noms natifs de `splm` sont conservés dans les objets ; la correspondance `lambda (splm) → rho_Wy`, `rho (splm) → lambda_Wu` est définie dans `PARAM_LABEL` (lignes 162–175) et appliquée à la colonne `parametre` des exports par `param_label()` (lignes 711–719) | Script 02, lignes 15–21, 162–175 et 711–719 | Aucune, si les tables produites par le script sont utilisées ; ne pas confondre en lisant un objet `splm` brut ou la colonne `term` |
| 7 | **Log-vraisemblance stockée erronée** par `splm` pour les modèles à erreur spatiale | Pour SEM, SDEM, SARAR et GNS, le `logLik` interne utilise un σ² différent du nôtre (facteur 22/21, ou 20/21 pour SARAR et GNS) | Quasi-log-vraisemblance **recalculée** pour tous les modèles ; c'est elle qui donne AIC, BIC et tests LR | Script 02, lignes 271–305 ; rapport, section méthodologique | Les estimations ponctuelles ne sont pas modifiées ; c'est le critère de comparaison qui devait être corrigé |
| 8 | **Alignement des lignes** indispensable pour `W` et les tests LM | `splm` et `slmtest` supposent un ordre région majeure, puis année, identique pour toutes les régions | Tri systématique, vérifications `stopifnot()` sur l'ordre des régions, des années et des lignes ; réindexation du décalage spatial année par année | Script 01, lignes 593–614 et 634–644 ; script 02, lignes 466–530, 536–546 | Sans ces contrôles, `W` pourrait être appliquée aux mauvaises lignes sans erreur visible ; ici l'arrêt est immédiat |
| 9 | **Les tests LM ne couvrent que le cas sans `WX`** | Les tests de Debarsy et Ertur supposent θ = 0 | Utilisés comme diagnostic initial, puis complétés par AIC/BIC et tests emboîtés | Script 02, section 3 ; tables `09`, `12`, `13` | Les LM désignent l'erreur spatiale alors que le SDM (avec `WX`) est finalement mieux classé : ne pas s'arrêter aux seuls LM |
| 10 | **LR et Wald divergent** pour GNS contre SDEM | LR = 7,99 (p = 0,005) ; Wald = 136,43 | Privilégier le LR pour ce test | Script 02, section 6 ; `13_nested_tests.csv` ; rapport | Le rejet du SDEM ne doit pas être surinterprété |
| 11 | **Rupture de série de l'éducation** | Changement de nomenclature CITE 2011 en 2014 | Test de l'interaction éducation × post-2014 dans plusieurs spécifications (FE 2D, FE 1D avec et sans niveau, SDM, SARAR) | Script 02, section 8 ; table `15_rupture_education.csv` | Interaction non significative en FE 2D (p = 0,335), marginalement significative dans le SDM (p = 0,040), non significative dans SARAR (p = 0,140) : pas de preuve solide de rupture |
| 12 | **La supériorité du SDM n'est pas universelle** | Selon la variante, le GNS améliore l'AIC ; en 2001–2008, son ρ devient négatif (−0,362) ; sur l'échantillon complet, λ du GNS n'est pas significatif (p = 0,343) | Retenir le SDM sur l'échantillon de référence (AIC et BIC les plus bas), présenter les variantes et nuancer | Script 02, section 7 ; `14_robustesse_*` ; rapport | À dire clairement au jury : un modèle mieux classé sur l'échantillon de référence ne gagne pas sur toutes les variantes |
| 13 | **Valeurs extrêmes** | Croissance maximale 71,87 % (IE05, 2015) ; investissement maximal 229,74 % (NL34, 2001) ; 10 observations d'investissement > 100 % et 21 > 50 % | Winsorisation à 1–99 % appliquée à la croissance `g` uniquement (100 observations) ; test séparé dans la robustesse | Script 02, lignes 1111 et suivantes ; `14_robustesse_long.csv` | L'investissement n'est pas winsorisé ; les valeurs extrêmes de `inv` restent dans l'échantillon principal |
| 14 | **Régions capitales atypiques** | 27 régions capitales, souvent plus riches et plus denses | Variante hors capitales : N = 209 ; sous-matrice de `W` renormalisée en lignes | Script 02, lignes 1095 et suivantes | Le résultat reste stable (ρ = 0,481 ; b = 7,14 %/an) mais l'échantillon change |
| 15 | **Dépendance au réseau et aux sources** | Eurostat et Wikipédia peuvent être lents ou indisponibles | 4 tentatives pour Eurostat, cache local, timeout et pauses pour Wikipédia ; arrêt explicite en cas d'échec | `fetch_eurostat()` ; helper de téléchargement du scraping | Le tout premier lancement demande une connexion Internet |
| 16 | **Pages Wikipédia incomplètes** | 8 pages pays sans table de codes NUTS 2 ; cohérence des libellés partielle pour certains pays | Appariement par ordre intra-pays et codes du panel ; 236/236 régions appariées ; résultats laissés en bonus | `outputs/tables/16_web_scraping_summary.txt` | Le scraping reste un contrôle descriptif, jamais une source des estimations |

## 5. Ce que le code ne fait pas

- Il ne réalise pas la réplication *Cigar* de Halleck Vega et Elhorst (2015) : le projet est une application empirique sur données européennes.
- Il ne teste pas de voisinage par contiguïté ni par distance inverse : seuls les k plus proches voisins (k = 4, 5, 6, 10) sont construits.
- Il ne propage pas l'incertitude liée à l'imputation de la R&D dans les écarts-types.
- Il n'établit pas de causalité : les effets estimés sont des associations conditionnelles à effets fixes et à `W`.
- Le scraping Wikipédia n'entre pas dans les estimations.

## 6. Reproduire et vérifier

```bash
# À la racine du dépôt
Rscript 01_data_and_eda.R
Rscript 02_models_and_tables.R
```

- Packages : voir les appels `library()` en tête des scripts ; versions utilisées dans `outputs/sessionInfo_01.txt` et `outputs/sessionInfo_02.txt` (R 4.6.1).
- Pour forcer un nouveau téléchargement : passer `REFRESH_RAW <- TRUE` dans le script 01.
- Pour recompiler les documents : `pdflatex` depuis `rapport/` et depuis `presentation_pedagogique/` (deux passes).
- Point de contrôle rapide : `03_imputation_summary.csv` doit donner 40,92 % de R&D non brute ; `12_model_comparison.csv` doit donner AIC −22 851,20 et BIC −22 773,10 pour le SDM ; le journal `run02.log` indique 60 ajustements de robustesse sans échec.

## 7. Documents liés

- [README du dépôt](README.md) : vue d'ensemble et résultats principaux.
- [Rapport](rapport/rapport_convergence_spatiale.tex) : rédaction académique et tableaux.
- [Guide pédagogique](rapport/guide_pedagogique_spatiale.tex) : explications simples.
- [Cahier des charges de la présentation](PRESENTATION_BRIEF.md) : consignes de forme et de fond.
- [Notes orales](presentation_pedagogique/notes_orales.md) : texte minuté de la soutenance.
