# Présentation pédagogique de soutenance

**Convergence régionale et effets de débordement dans l'Union européenne** — Groupe de travaux pratiques, INSEA. La soutenance compte **33 diapositives en Beamer 4:3** et dure environ **22 min 55 s**, hors questions. La mise en page s'inspire du modèle MIT Lecture-15 : fond blanc, barre de titre bleue et pied de page en trois segments.

- [PDF de soutenance](presentation_pedagogique.pdf)
- [Source LaTeX Beamer](presentation_pedagogique.tex)
- [Notes orales minutées](notes_orales.md)

## Plan et figures

Les six PNG viennent de `../outputs/figures/`. Ils sont intégrés sans recadrage ni déformation, à la plus grande taille compatible avec leur diapositive, leur légende et leur source.

| N° | Diapositive | Figure |
|---:|---|---|
| 1 | Soutenance d'économétrie spatiale | — |
| 2 | Une application, pas une réplication | — |
| 3 | Le panel et les variables | — |
| 4 | PIB par habitant : 2001 et 2021 | `fig01_carte_pib_par_habitant.png` |
| 5 | Croissance moyenne : 2001–2021 | `fig02_carte_croissance_moyenne.png` |
| 6 | Qui est voisin de qui ? | — |
| 7 | Pourquoi l'espace compte | — |
| 8 | H1–H4 : ce que les équations doivent trancher | — |
| 9 | H1 · Convergence conditionnelle de base | — |
| 10 | H1 · Effets fixes région et année | — |
| 11 | Espace · Écriture générale du modèle | — |
| 12 | H2–H3 · Le SDM en équation | — |
| 13 | H3 · Du coefficient aux effets spatiaux | — |
| 14 | H1–H3 · Les effets du SDM en chiffres | — |
| 15 | H4 · Vitesse de convergence et demi-vie | — |
| 16 | H1–H4 · Des équations aux résultats | — |
| 17 | Huit spécifications comparées | — |
| 18 | Comment choisir le modèle ? | — |
| 19 | Pourquoi retenir le SDM ? | — |
| 20 | Les écarts de revenu se resserrent | `fig03_sigma_convergence.png` |
| 21 | Moran : un lien spatial persistant | `fig04_moran_I_annuel.png` |
| 22 | Rattrapage : la vitesse dépend du modèle | `fig07_vitesse_et_effets.png` |
| 23 | Investissement : effets propres et retombées | — |
| 24 | LISA : où se situent les regroupements ? | `fig06_lisa_carte.png` |
| 25 | Coulisses : des données au code | — |
| 26 | Où vivent les données ? | — |
| 27 | Du brut au panel : cinq règles | — |
| 28 | Comment le code est organisé | — |
| 29 | Difficultés (1) : les données | — |
| 30 | Difficultés (2) : les calculs | — |
| 31 | À l'épreuve des variantes | — |
| 32 | Trois limites d'interprétation | — |
| 33 | Conclusion : ce que l'on peut retenir | — |

Le bloc **« H1–H4 : des équations aux résultats »** (8–16) inséré après « Pourquoi l'espace compte » rend explicites les équations du rapport et leur lecture. Les diapositives 17 à 33 reprennent les anciennes diapositives 8 à 24, sans les retirer. Le bloc **« Coulisses : des données au code »** (25–30) suit le parcours des sources jusqu'au PDF. Il montre où retrouver les données et leurs étiquettes de provenance, ce que font les scripts R et comment le projet traite les difficultés de données et de calcul. Voir la [documentation technique](../DOCUMENTATION_TECHNIQUE.md) pour les détails et les renvois au code.

## Bloc équations : correspondance avec H1–H4

Chaque équation est reliée à l'hypothèse qu'elle permet de mesurer. Les notations et les valeurs sont celles du [rapport](../rapport/rapport_convergence_spatiale.tex), du script `02_models_and_tables.R` et des tableaux de `../outputs/tables/`.

| N° | Diapositive | H1–H4 | Équation ou objet | Source principale |
|---:|---|---|---|---|
| 8 | H1–H4 : ce que les équations doivent trancher | H1, H2, H3, H4 | Tableau des attentes et des mesures | Rapport, § Problématique |
| 9 | H1 · Convergence conditionnelle de base | H1 | `g_it = β_ln y0 ln y0,it + β_inv inv_it + β_pop pop_it + β_edu edu_it + β_rd rd_it + ε_it` | Rapport, § Méthode et § Données |
| 10 | H1 · Effets fixes région et année | H1, H4 | Même équation avec `+ μ_i + τ_t` ; transformation within à deux dimensions ; repère FE | Rapport, § Méthode et § Résultats ; `08_non_spatial_fe.csv` |
| 11 | Espace · Écriture générale du modèle | H2, H3 | `g_t = ρWg_t + X_tβ + WX_tθ + μ + τ_t 1_N + ε_t` ; erreur spatiale `ε_t = λWε_t + ν_t` | Rapport, § Méthode ; `02_models_and_tables.R` |
| 12 | H2–H3 · Le SDM en équation | H1, H2, H3, H4 | SDM : `λ = 0` ; coefficients `ρ`, `β_k`, `θ_k` ; comparaison GNS/SDM | Rapport, § Méthode, tableaux 3–4 ; `10_spatial_coefs.csv`, `13_nested_tests.csv` |
| 13 | H3 · Du coefficient aux effets spatiaux | H3 | `S_k(W) = (I_N − ρW)^−1 (β_k I_N + θ_k W)` ; effets directs, indirects et totaux ; `B = 2 000` tirages | Rapport, § Méthode ; `sim_effects()` dans `02_models_and_tables.R` |
| 14 | H1–H3 · Les effets du SDM en chiffres | H1, H3 | Direct, indirect et total pour les cinq variables ; unités et significativité | Rapport, tableau 5 ; `11_effects.csv` |
| 15 | H4 · Vitesse de convergence et demi-vie | H4, H1 | `b = −ln(1 + h d_ln y0)/h` ; `t_1/2 = ln 2 / b` ; comparaison FE/SDM | Rapport, § Méthode et § Résultats ; `11_convergence_speed.csv` |
| 16 | H1–H4 · Des équations aux résultats | H1, H2, H3, H4 | Tableau de synthèse : hypothèse, mesure, résultat, limites | Rapport, § Résultats et § Discussions ; tableaux 3–6 |

Convention de notation : dans les diapositives, `ε_t` désigne l'erreur et `ν_t` l'innovation. Le rapport écrit `u_t` pour l'erreur et `ε_t` pour l'innovation ; la correspondance est signalée sur la diapositive 11.

## Compiler le PDF

Avec une distribution LaTeX comprenant Beamer, Latin Modern, booktabs, tabularx, amsmath, amssymb et PGF/TikZ, exécuter les deux passes depuis `presentation_pedagogique/`. La seconde passe met à jour le nombre total dans le pied de page `n/N`.

```text
pdflatex -interaction=nonstopmode -halt-on-error presentation_pedagogique.tex
pdflatex -interaction=nonstopmode -halt-on-error presentation_pedagogique.tex
```

La compilation utilise les figures existantes : elle ne nécessite pas de relancer les scripts R. Les chiffres peuvent être vérifiés dans [les tableaux de résultats](../outputs/tables/) et les formulations de référence dans [le cahier des charges](../PRESENTATION_BRIEF.md).
