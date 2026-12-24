# Présentation pédagogique de soutenance

**Convergence régionale et effets de débordement dans l'Union européenne** — Groupe de travaux pratiques, INSEA. La soutenance compte **24 diapositives en Beamer 4:3** et dure environ **15 min 35 s**, hors questions. La mise en page s'inspire du modèle MIT Lecture-15 : fond blanc, barre de titre bleue et pied de page en trois segments.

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
| 8 | Huit spécifications comparées | — |
| 9 | Comment choisir le modèle ? | — |
| 10 | Pourquoi retenir le SDM ? | — |
| 11 | Les écarts de revenu se resserrent | `fig03_sigma_convergence.png` |
| 12 | Moran : un lien spatial persistant | `fig04_moran_I_annuel.png` |
| 13 | Rattrapage : la vitesse dépend du modèle | `fig07_vitesse_et_effets.png` |
| 14 | Investissement : effets propres et retombées | — |
| 15 | LISA : où se situent les regroupements ? | `fig06_lisa_carte.png` |
| 16 | Coulisses : des données au code | — |
| 17 | Où vivent les données ? | — |
| 18 | Du brut au panel : cinq règles | — |
| 19 | Comment le code est organisé | — |
| 20 | Difficultés (1) : les données | — |
| 21 | Difficultés (2) : les calculs | — |
| 22 | À l'épreuve des variantes | — |
| 23 | Trois limites d'interprétation | — |
| 24 | Conclusion : ce que l'on peut retenir | — |

Le bloc **« Coulisses : des données au code »** (16–21) suit le parcours des sources jusqu'au PDF. Il montre où retrouver les données et leurs étiquettes de provenance, ce que font les deux scripts R et comment le projet traite les difficultés de données et de calcul. Voir la [documentation technique](../DOCUMENTATION_TECHNIQUE.md) pour les détails et les renvois au code.

## Compiler le PDF

Avec une distribution LaTeX comprenant Beamer, Latin Modern, booktabs, tabularx et PGF/TikZ, exécuter les deux passes depuis `presentation_pedagogique/`. La seconde passe met à jour le nombre total dans le pied de page `n/N`.

```text
pdflatex -interaction=nonstopmode -halt-on-error presentation_pedagogique.tex
pdflatex -interaction=nonstopmode -halt-on-error presentation_pedagogique.tex
```

La compilation utilise les figures existantes : elle ne nécessite pas de relancer les scripts R. Les chiffres peuvent être vérifiés dans [les tableaux de résultats](../outputs/tables/) et les formulations de référence dans [le cahier des charges](../PRESENTATION_BRIEF.md).
