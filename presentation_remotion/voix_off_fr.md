# Notes de soutenance (Français — SANS audio) — Convergence Spatiale NUTS-2 (2001–2021)

Fiches de parole pour la présentation orale (ne PAS ajouter d'audio ni de musique dans la vidéo Remotion).
Synchronisé sur `src/Video.tsx` (30 i/s, transitions de 0,5 s, durée totale : **2 min 55,5 s** / 5 265 images).
Toutes les valeurs numériques proviennent de `src/data.ts` (vérifiées sur les CSV de `outputs/tables/`).

---

## Scène 01 — Intro (`0:00 – 0:11` · 11 s)
> *« Les régions européennes convergent-elles réellement, ou leurs dynamiques dépendent-elles de leurs voisines ? Voici une analyse spatiale en panel portant sur 236 régions NUTS-2 entre 2001 et 2021. »*

*(≈ 27 mots — rythme calme, 9–10 s)*

---

## Scène 02 — Données & Cartographie (`0:10.5 – 0:32.5` · 22 s)
> *« Notre panel cylindré regroupe 236 régions suivies sur 21 années, soit 4 956 observations issues d'Eurostat. En moyenne, le PIB par habitant s'établit à 24 807 euros, mais les écarts vont de 1 400 à 113 900 euros. De 2001 à 2021, la carte révèle un rattrapage progressif des régions d'Europe centrale et orientale. »*

*(≈ 51 mots — laisse respirer la transition 2001 → 2021)*

---

## Scène 03 — $\sigma$-Convergence (`0:32.0 – 0:46.0` · 14 s)
> *« La dispersion des revenus recule nettement : l'écart-type du logarithme du PIB par habitant passe de 0,852 à 0,557 entre 2000 et 2021, et le coefficient de variation baisse de 0,592 à 0,533. »*

*(≈ 32 mots — 12–13 s)*

---

## Scène 04 — Autocorrélation spatiale : Moran & LISA (`0:45.5 – 1:18.5` · 33 s)
> *« Mais cette convergence n'est pas indépendante dans l'espace. Avec une matrice de voisinage des 5 plus proches voisins, l'indice I de Moran est fortement positif chaque année : entre 0,717 et 0,831 pour le logarithme du PIB par habitant, et entre 0,087 et 0,609 pour la croissance. Les cartes LISA confirment des clusters persistants : au seuil de 5 %, on dénombre 37 régions High-High et 48 Low-Low pour le PIB 2021, et 38 régions High-High en croissance moyenne. »*

*(≈ 78 mots — rythme posé, ~30 s)*

---

## Scène 05 — Spécifications économétriques (`1:18.0 – 1:46.0` · 28 s)
> *« Pour modéliser ces interactions, nous partons du modèle général de Manski à doubles effets fixes, qui combine trois mécanismes spatiaux : le retard spatial rho sur la croissance des voisines, l'effet des caractéristiques voisines thêta, et la corrélation spatiale des erreurs lambda. En imposant successivement des restrictions sur ces paramètres, nous obtenons huit spécifications emboîtées, du modèle FE non spatial jusqu'au SDM et au GNS. »*

*(≈ 66 mots — ~26 s)*

---

## Scène 06 — Choix du modèle & Résultats (`1:45.5 – 2:12.5` · 27 s)
> *« Les tests de Lagrange confirment une forte dépendance spatiale, avec un LM-err robuste de 39,99. La comparaison des huit modèles et les tests du rapport de vraisemblance convergent vers le modèle spatial de Durbin, le SDM : il obtient le plus faible AIC et BIC, et la restriction lambda égal zéro depuis le GNS n'est pas rejetée, avec une p-value de 0,369. Le paramètre spatial rho atteint 0,511. »*

*(≈ 66 mots — ~25 s)*

---

## Scène 07 — Vitesse de convergence & Effets spatiaux (`2:12.0 – 2:37.0` · 25 s)
> *« Dans le SDM, la vitesse de convergence conditionnelle atteint 5,81 % par an, soit une demi-vie de 12 ans, bien plus rapide que les 3,46 % estimés sans espace. Surtout, les débordements sont majeurs : un point d'investissement génère un effet direct de 0,018 point, mais un effet indirect de 0,108 point — soit six fois plus. Le multiplicateur spatial s'établit à 2,04. »*

*(≈ 60 mots — ~23 s)*

---

## Scène 08 — Conclusion & Limites (`2:36.5 – 2:55.5` · 19 s)
> *« En résumé : la convergence conditionnelle et l'autocorrélation spatiale sont clairement confirmées, avec des débordements puissants pour le revenu initial et l'investissement, mais non significatifs pour l'éducation et la R&D. Enfin, la dominance du SDM reste nuancée sur certaines sous-périodes et tests de robustesse. Merci de votre attention. »*

*(≈ 46 mots — ~17 s)*

---

## Rappel
- Document destiné uniquement à l'orateur (aucune piste audio à intégrer dans Remotion).
