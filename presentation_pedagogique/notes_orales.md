# Notes orales de soutenance

**Projet :** Convergence régionale et effets de débordement dans l'Union européenne  
**Format :** 18 diapositives, 10 à 12 minutes  
**Durée indicative du texte :** environ 11 minutes 10 secondes, hors questions du jury

> Conseil : les notes expliquent l'intuition et les transitions. Il n'est pas nécessaire de lire mot à mot les tableaux ni les encarts. Les six diapositives de figures disposent chacun d'une phrase simple pour commenter l'image.

---

## 1. Titre et question de départ (30 s)

**Message clé :** une question simple, le rattrapage, traitée en tenant compte des voisins.

**Texte oral.** Bonjour. La question est double : les régions européennes rattrapent-elles leur retard, et que doivent-elles à leurs voisines ? L'intuition du rattrapage vient du modèle néoclassique : avec des rendements décroissants du capital, une région moins dotée peut croître plus vite et se rapprocher. Mais nous n'allons pas démontrer une loi : nous estimons une association conditionnelle, à investissement, population, éducation, R&D et effets fixes donnés. Et nous regardons si les voisines modifient ce lien.

**Transition.** Avant les données, précisons ce que nous avons fait, et ce qui n'est pas une réplication.

---

## 2. Travail réalisé : une application originale (45 s)

**Message clé :** une application originale sur données Eurostat, pas une réplication de l'article Cigar.

**Texte oral.** Le sujet conseillait de répliquer d'abord Halleck Vega et Elhorst (2015) sur les données Cigar, pour valider le code. Cette réplication n'a pas été faite : c'est une limite reconnue. Ce qui vient des articles, ce sont les méthodes : convergence conditionnelle, tests LM de Debarsy et Ertur (2010), familles de modèles spatiaux, effets marginaux de LeSage et Pace (2009). Les données viennent d'Eurostat et de GISCO. Notre travail est original : construire le panel et la matrice W, estimer les huit spécifications avec R et `splm`, recalculer la quasi-vraisemblance, simuler les effets et tester la robustesse.

**Transition.** Voyons ce panel européen.

---

## 3. Données : un panel européen cylindré (35 s)

**Message clé :** 236 régions observées chaque année sur 21 ans, sans valeur manquante après harmonisation.

**Texte oral.** Le panel couvre 236 régions NUTS-2 de l'UE-27, hors régions ultrapériphériques, de 2001 à 2021 : 21 années, donc 4 956 observations. Il est cylindré : les mêmes régions sont observées chaque année. Après harmonisation et imputation, il ne reste aucune valeur manquante. Les variables viennent de huit extractions Eurostat ; la géographie vient des contours NUTS 2024 de GISCO, utilisés pour les centroïdes. Le revenu initial de 2001 est celui de l'année 2000. Un scraping de contrôle existe en bonus, mais il ne sert pas aux estimations.

**Transition.** Deux cartes pour voir où se situent les écarts et la croissance.

---

## 4. Figure 1 — PIB par habitant (30 s)

**Figure.** La carte montre un PIB par habitant encore très inégal en 2021 : régions riches au nord-ouest et dans les capitales, plus faibles à l'est et au sud.

**Texte oral.** Cette première carte donne le niveau de départ. Le PIB par habitant en euros courants reste très inégal en 2021. Les régions les plus riches se trouvent au nord-ouest de l'Union et autour des grandes capitales ; les régions les plus faibles sont à l'est et au sud. C'est le point de départ de la question du rattrapage.

**Transition.** Voyons précisément où la croissance a été la plus forte.

---

## 5. Figure 2 — Croissance moyenne (30 s)

**Figure.** La carte montre qu'entre 2001 et 2021 la croissance annuelle moyenne du PIB réel par habitant est plus forte à l'est et plus faible au sud et à l'ouest.

**Texte oral.** La deuxième carte représente la croissance annuelle moyenne sur toute la période. Le gradient est presque inverse de celui du niveau : la croissance est plus forte à l'est, là où les revenus de départ étaient plus faibles, et plus faible au sud et à l'ouest. C'est une première indication visuelle de rattrapage, que les estimations viendront préciser.

**Transition.** Voyons les variables qui entrent dans le modèle.

---

## 6. Variables : ce que l'on cherche à expliquer (45 s)

**Message clé :** cinq variables explicatives, et une R&D imputée à 40,9 % à interpréter avec prudence.

**Texte oral.** La variable expliquée, `g`, est la croissance du PIB réel par habitant, codée en décimal dans les estimations. La variable clé est le logarithme du PIB par habitant initial retardé d'un an, `ln y0`. Les contrôles sont l'investissement (FBCF/PIB), la croissance démographique en logarithme, l'éducation et la R&D ; HRST ne sert qu'à une robustesse. Tous les modèles ont des effets fixes régionaux et annuels. Point de vigilance : la R&D est observée brute à 59,1 % et imputée à 40,9 %, dont 10,9 % via l'agrégat parent, le reste par crosswalk et interpolation. Ce n'est pas la seule variable imputée : le PIB par habitant, l'investissement, la population et l'éducation ont aussi des compléments, en moindre proportion. Une R&D imputée à 40,9 % mesure moins bien l'effort réel : son coefficient peut être atténué.

**Transition.** Pour parler de voisins, encore faut-il définir qui est voisin de qui.

---

## 7. La matrice W des 5 plus proches voisins (40 s)

**Message clé :** W transforme les croissances régionales en moyennes de voisinage.

**Texte oral.** W est une matrice 236 par 236 : une ligne par région, une colonne par voisine possible. Nous retenons les cinq plus proches voisins, à partir des centroïdes NUTS-2 de GISCO. Si `j` est l'une des cinq voisines de `i`, le poids vaut 1/5, soit 0,2 ; sinon zéro. La diagonale est nulle et chaque ligne est normalisée. Concrètement, `(Wg)i` est la croissance moyenne des cinq voisines de `i`. L'ordre des régions doit être le même dans W et dans le panel. Cinq voisins est notre choix de référence ; nous testons quatre, six et dix voisins. En revanche, pas de matrice économique ou de réseau : c'est une limite.

**Transition.** Pourquoi cette moyenne de voisinage a-t-elle un sens économique ? Parce que l'espace peut agir par trois canaux.

---

## 8. Pourquoi l'espace compte : trois canaux (40 s)

**Message clé :** rho, thêta et lambda ne décrivent pas le même type de dépendance.

**Texte oral.** Manski (1993) distingue trois canaux. Rho fois W y, l'effet endogène : la croissance de mes voisines est liée à la mienne, par la demande, la sous-traitance ou les navetteurs. Thêta fois W X, l'effet contextuel : les caractéristiques des voisines, investissement, éducation, R&D, sont liées à ma croissance, par exemple par la diffusion des connaissances. Lambda fois W u, l'effet corrélé : les parties inexpliquées bougent ensemble, à cause d'une crise, du climat ou d'une politique nationale. Trois précautions : thêta ne prouve pas une autocorrélation positive de la croissance ; lambda concerne les erreurs ; rho n'est ni une part de variance ni un effet causal. Omettre un canal peut modifier les coefficients, la vitesse et les tests, mais pas automatiquement.

**Transition.** Ces trois canaux permettent de classer les modèles sans écrire un mur d'équations.

---

## 9. Huit modèles, regroupés par mécanisme (45 s)

**Message clé :** huit spécifications, regroupées par nombre de canaux ouverts.

**Texte oral.** Nous regroupons les huit spécifications par nombre de canaux ouverts, toutes avec effets fixes régionaux et annuels. FE n'ouvre aucun canal. SLX n'ouvre que W X, les caractéristiques des voisines. SAR n'ouvre que W y, la croissance des voisines. SEM n'ouvre que W u, les chocs communs. Avec deux canaux, le SDM combine croissance et caractéristiques des voisines, sans erreur spatiale ; c'est le modèle de Durbin. Le SDEM combine caractéristiques et chocs communs. Le SARAR combine croissance et chocs communs ; c'est le même modèle que SARMA. Enfin, le GNS de Manski ouvre les trois canaux. Le SDM n'est donc pas supposé meilleur d'avance : c'est un compromis possible.

**Transition.** Comment choisir parmi ces huit spécifications sans choisir a priori ?

---

## 10. Démarche : partir large, tester, simplifier (45 s)

**Message clé :** les tests orientent, les critères d'information comparent, la robustesse vérifie.

**Texte oral.** Nous partons du FE et des tests LM robustes de Debarsy et Ertur (2010). En conditionnel, LM-err robuste vaut 39,99, p inférieur à 0,001 ; LM-lag robuste vaut 0,44, p égal à 0,505. Ces tests rejettent l'absence de dépendance spatiale, mais supposent thêta égal à zéro : ils orientent sans trancher seuls. Nous estimons donc les huit modèles sur le même échantillon, avec effets fixes régionaux et annuels. La quasi-vraisemblance est recalculée pour tous, car la valeur stockée par `splm` pour certains modèles ne convenait pas ; les effets sont simulés avec 2 000 tirages. Le SDM minimise l'AIC à moins 22 851,2 et le BIC à moins 22 773,1. GNS contre SDM teste lambda égal à zéro : LR = 0,81, p = 0,369, non rejeté. Le SDM est retenu comme compromis parcimonieux, pas comme modèle vrai ; un bon AIC ou BIC n'est pas une preuve de causalité.

**Transition.** Voyons ce que ce modèle dit sur la convergence et sur les voisins.

---

## 11. Résultats : rattrapage et dépendance spatiale (45 s)

**Message clé :** un rattrapage conditionnel négatif et une dépendance spatiale positive.

**Texte oral.** Dans le SDM, le coefficient du revenu initial vaut moins 0,0579, très significatif. L'effet direct est moins 0,0564, l'indirect plus 0,0256, le total moins 0,0308 : une région initialement plus riche croît moins vite, mais la richesse de ses voisines atténue ce lien. La vitesse est de 5,81 % par an, pour une demi-vie de 12,0 ans. En FE, on obtient 3,46 % par an et 20,2 ans : la vitesse estimée dépend donc de la spécification, sans que cela prouve à soi seul un biais du FE. Rho vaut 0,511, très significatif. L'indice de Moran est positif et significatif pour la croissance, p inférieur à 0,001, comme pour le niveau. Enfin, la dispersion baisse : l'écart-type non pondéré passe de 0,852 à 0,557 et l'écart-type pondéré par la population de 0,884 à 0,530 entre 2000 et 2021. Les deux baissent.

**Transition.** Les trois figures suivantes détaillent ces résultats.

---

## 12. Figure 3 — Convergence sigma (25 s)

**Figure.** Le graphique montre que l'écart-type du logarithme du PIB par habitant baisse dans les deux mesures entre 2000 et 2021 : de 0,852 à 0,557 non pondéré, de 0,884 à 0,530 pondéré.

**Texte oral.** Cette figure illustre la convergence au sens de sigma : la dispersion des revenus diminue dans le temps. L'écart-type non pondéré passe de 0,852 à 0,557 ; l'écart-type pondéré par la population passe de 0,884 à 0,530. Les deux baissent, donc les régions se rapprochent en matière de revenu par habitant sur la période.

**Transition.** Cette baisse ne dit pas si les régions sont indépendantes les unes des autres.

---

## 13. Figure 4 — Moran I annuel (25 s)

**Figure.** Le graphique montre que l'indice de Moran global de la croissance est positif et significatif chaque année (p < 0,001), très au-dessus de la bande grise d'absence d'autocorrélation.

**Texte oral.** L'indice de Moran mesure la ressemblance entre une région et ses voisines. Ici, il est positif et significatif pour la croissance chaque année, donc les régions qui croissent vite sont proches de régions qui croissent vite, et inversement. La dépendance spatiale n'est pas une hypothèse gratuite : elle est présente dans les données.

**Transition.** Reste à savoir si la vitesse de convergence dépend de la spécification.

---

## 14. Figure 5 — Vitesse et effets (30 s)

**Figure.** Le graphique compare la vitesse de convergence et les effets propres et voisins : la vitesse est plus élevée dans les modèles spatiaux (SDM : 5,81 %/an) qu'en FE (3,46 %/an), et l'effet indirect de ln y0 est positif dès que le modèle inclut WX (SDM : +0,0256), mais négatif en SAR.

**Texte oral.** Cette figure résume deux enseignements. D'abord, la vitesse de convergence estimée est plus élevée dans les modèles spatiaux : 5,81 % par an dans le SDM, contre 3,46 % dans le modèle à effets fixes. Ensuite, l'effet d'un revenu initial plus élevé change de nature selon le modèle : en SAR, l'effet indirect reste négatif ; dès qu'on ajoute les caractéristiques des voisines, avec W X, il devient positif. Le message est que la spécification compte pour lire les effets.

**Transition.** Justement, regardons les effets du SDM de plus près.

---

## 15. Lire les effets au-delà du coefficient (50 s)

**Message clé :** dans un modèle avec retard spatial, le coefficient brut n'est pas l'effet marginal.

**Texte oral.** Dans un modèle avec W y, le coefficient brut n'est pas l'effet marginal : il y a des rétroactions. L'effet direct concerne la région elle-même, l'indirect les voisines, le total est la somme. Pour le revenu initial : moins 0,0564, plus 0,0256, moins 0,0308. Pour l'investissement, `inv` est le taux FBCF/PIB fois 100 : une hausse de 1 point est donc une hausse de 1 point de pourcentage de ce taux. Comme `g` est en décimal, les effets bruts du SDM sont 0,0001796, 0,0010849 et 0,0012645 ; fois 100, cela donne 0,018 point de pourcentage de croissance du PIB réel par habitant pour la région, 0,108 point chez les voisines et 0,126 point au total. Ce sont des effets simulés, moyennés sur 2 000 tirages. L'indirect pèse environ six fois le direct. Ce n'est pas six euros, et ce n'est pas causal. Éducation et R&D ne sont pas significatives : cela ne veut pas dire absence d'effet. Ces associations sont compatibles avec des retombées, sans identifier un mécanisme ni un canal unique.

**Transition.** Une sixième figure situe ces effets dans l'espace.

---

## 16. Figure 6 — Cartes LISA (30 s)

**Figure.** Les cartes LISA montrent des grappes bien localisées : pour le PIB par habitant en 2021, des grappes « High-High » au nord-ouest et dans les capitales et « Low-Low » à l'est et au sud ; pour la croissance, « High-High » à l'est et « Low-Low » au sud.

**Texte oral.** Les cartes LISA repèrent localement les regroupements spatiaux significatifs. Pour le niveau de PIB par habitant, les grappes de valeurs élevées se trouvent au nord-ouest et autour des capitales, les grappes de valeurs faibles à l'est et au sud. Pour la croissance, le schéma est presque inverse : fortes valeurs à l'est, faibles au sud. Cela confirme visuellement que la géographie de la croissance ne se résume pas à celle du niveau.

**Transition.** Reste à savoir ce qui résiste à la robustesse, et ce qui manque.

---

## 17. Robustesse et limites (45 s)

**Message clé :** des résultats robustes aux variantes testées, mais pas à toutes les hypothèses possibles.

**Texte oral.** Nous testons dix variantes : k = 4, 6, 10 ; sous-périodes ; moyennes triennales ; exclusion des capitales ; R&D remplacée par HRST ; winsorisation. Pour le SDM, rho reste entre 0,353 et 0,641 et la vitesse entre 5,04 et 7,14 % par an hors sous-périodes. Mais en 2001-2008, l'effet total est quasi nul, à 0,0089, et le GNS fait parfois mieux en AIC, voire en BIC en 2001-2008 et sous winsorisation : la dominance du SDM n'est pas universelle. Limites : Cigar non répliqué, donc pas de validation croisée ; pas de matrices W économiques ou de réseau, seulement des variantes du nombre de voisins géographiques ; R&D imputée à 40,9 % ; enfin CITE 2014 ne donne pas de rupture robuste, avec un signal marginal dans le SDM, p = 0,040, et non significatif en FE 2D ou SARAR.

**Transition.** Trois messages pour terminer.

---

## 18. Conclusion : trois messages à retenir (35 s)

**Message clé :** un rattrapage conditionnel, un espace qui compte, une interprétation prudente.

**Texte oral.** Trois messages. Un : association de rattrapage conditionnel, avec une vitesse de 5,81 % par an dans le SDM, demi-vie 12,0 ans, contre 3,46 % et 20,2 ans en FE. Deux : l'espace compte ; rho vaut 0,511 et l'investissement a les retombées les plus nettes, 0,126 point de croissance au total dont 0,108 chez les voisines, pour plus 1 point de pourcentage de FBCF/PIB. Trois : prudence ; ce sont des associations, pas une causalité, le SDM est un compromis AIC/BIC, Cigar n'a pas été répliqué et les matrices W économiques manquent. Perspectives : matrices de réseau, panel dynamique, hétérogénéité régionale, fonds structurels. Merci.

---

## Questions probables du jury (hors temps de présentation)

### « Avez-vous réutilisé les données de l'article ou répliqué Halleck Vega et Elhorst (2015) ? »

Non. Le panel de 236 régions sur 21 ans est construit à partir d'Eurostat et des contours GISCO. Halleck Vega et Elhorst (2015) fournit le cadre méthodologique de comparaison des spécifications, dont le SLX, mais leur application porte sur la demande de cigarettes aux États-Unis, avec Cigar. Cette réplication n'a pas été réalisée : c'est une limite reconnue. L'apport du travail est l'application au rattrapage régional européen et la comparaison systématique des huit spécifications.

### « Pourquoi retenir le SDM alors que les tests LM robustes pointent vers l'erreur spatiale et que le GNS a un AIC presque identique ? »

Les tests LM robustes supposent thêta égal à zéro. Quand on autorise les effets de voisinage observés, le GNS rejette rho égal à zéro vers le SDEM, avec LR = 7,99 et p = 0,005, mais ne rejette pas lambda égal à zéro vers le SDM, avec LR = 0,81 et p = 0,369. Le SDM a le plus faible AIC et le plus faible BIC, avec un avantage très mince sur le SEM en BIC, 0,82 point, et un AIC presque égal à celui du GNS, 1,19 point de moins pour un paramètre en moins. En robustesse, le GNS fait parfois mieux en AIC : le SDM est un compromis, pas une vérité absolue.

### « Les résultats sur l'investissement sont-ils causaux ? Pourquoi l'éducation et la R&D ne ressortent-elles pas ? »

Non, ce sont des effets marginaux moyens estimés dans le SDM, sous les hypothèses du modèle, avec un revenu initial et un investissement potentiellement endogènes. Une hausse de 1 point de pourcentage du taux de FBCF/PIB est associée à 0,018 point de pourcentage de croissance propre, 0,108 point chez les voisines et 0,126 point au total. L'éducation et la R&D ne sont pas significatives ; la R&D est imputée à 40,9 %, ce qui peut atténuer son coefficient, et la rupture CITE 2014 ne donne qu'un signal marginal dans le SDM, non robuste ailleurs. Une absence de significativité ne signifie pas une absence d'effet.

### « Pourquoi l'effet indirect de ln y0 est-il positif dans le SDM mais négatif dans le SAR ? »

Dans le SAR, seul W y est présent : la rétroaction spatiale transmet le coefficient négatif du revenu initial, donc l'effet indirect garde le signe négatif (ici moins 0,0227). Dans le SDM, on ajoute W X : la richesse initiale des voisines a son propre coefficient, positif, qui domine la rétroaction négative et donne un effet indirect positif (plus 0,0256). C'est pourquoi la spécification compte pour interpréter les effets.
