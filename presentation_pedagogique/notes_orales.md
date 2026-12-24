# Notes orales de soutenance

**Projet :** Convergence régionale et effets de débordement dans l'Union européenne  
**Format :** 12 diapositives, 10 à 12 minutes  
**Durée indicative du texte :** environ 11 minutes, hors questions du jury

> Conseil : les notes expliquent l'intuition et les transitions. Il n'est pas nécessaire de lire mot à mot les tableaux ni les encarts.

---

## 1. Titre et question de départ (40 s)

**Message clé :** une question simple, le rattrapage, traitée en tenant compte des voisins.

**Texte oral.** Bonjour. La question est double : les régions européennes rattrapent-elles leur retard, et que doivent-elles à leurs voisines ? L'intuition du rattrapage vient du modèle néoclassique : avec des rendements décroissants du capital, une région moins dotée peut croître plus vite et se rapprocher. Mais nous n'allons pas démontrer une loi : nous estimons une association conditionnelle, à investissement, population, éducation, R&D et effets fixes donnés. Et nous regardons si les voisines modifient ce lien.

**Transition.** Avant les données, précisons ce que nous avons fait, et ce qui n'est pas une réplication.

---

## 2. Ce que nous avons fait, et ce qui n'est pas une réplication (1 min)

**Message clé :** une application originale sur données Eurostat, pas une réplication de l'article Cigar.

**Texte oral.** Le sujet conseillait de répliquer d'abord Halleck Vega et Elhorst (2015) sur les données Cigar, pour valider le code. Cette réplication n'a pas été faite : aucune trace de Cigar dans nos scripts ou sorties. C'est une limite. Ce qui vient des articles, ce sont les méthodes : convergence conditionnelle, tests LM de Debarsy et Ertur (2010), familles de modèles spatiaux, effets marginaux de LeSage et Pace (2009). Les données viennent d'Eurostat et de GISCO. Notre travail est de construire le panel et la matrice W, d'estimer les huit spécifications avec R et `splm`, de recalculer la quasi-vraisemblance, de simuler les effets et de tester la robustesse. C'est donc une application originale, pas une réplication.

**Transition.** Voyons maintenant ce panel européen.

---

## 3. Données : un panel européen cylindré (50 s)

**Message clé :** 236 régions observées chaque année sur 21 ans, sans valeur manquante après harmonisation.

**Texte oral.** Le panel couvre 236 régions NUTS-2 de l'UE-27, hors régions ultrapériphériques, de 2001 à 2021 : 21 années, donc 4 956 observations. Il est cylindré : les mêmes régions sont observées chaque année. Après harmonisation et imputation, il ne reste aucune valeur manquante. Les variables viennent de huit extractions Eurostat ; la géographie vient des contours NUTS 2024 de GISCO, utilisés pour les centroïdes. Le revenu initial de 2001 est celui de 2000. Un scraping de contrôle existe en bonus, mais il ne sert pas aux estimations.

**Transition.** Regardons les variables et le point de vigilance principal, la R&D.

---

## 4. Variables et imputation de la R&D (1 min)

**Message clé :** cinq variables explicatives, et une R&D imputée à 40,9 % à interpréter avec prudence.

**Texte oral.** La variable expliquée, `g`, est la croissance du PIB réel par habitant, codée en décimal dans les estimations. La variable clé est le logarithme du PIB par habitant initial retardé d'un an, `ln y0`. Les contrôles sont l'investissement, la population en logarithme, l'éducation et la R&D ; HRST ne sert qu'à une robustesse. Point de vigilance : la R&D est observée brute à 59,1 % et imputée à 40,9 %, dont 10,9 % via l'agrégat parent, le reste par crosswalk et interpolation. Ce n'est pas la seule variable imputée : le PIB/hab., l'investissement, la population et l'éducation ont aussi des compléments, en moindre proportion. Une R&D imputée à 40,9 % mesure moins bien l'effort réel : son coefficient peut être atténué.

**Transition.** Pour parler de voisins, encore faut-il définir qui est voisin de qui.

---

## 5. Voisinage : la matrice W des 5 plus proches voisins (55 s)

**Message clé :** W transforme les croissances régionales en moyennes de voisinage.

**Texte oral.** W est une matrice 236 par 236 : une ligne par région, une colonne par voisine possible. Nous retenons les cinq plus proches voisins, à partir des centroïdes GISCO. Si `j` est l'une des cinq voisines de `i`, le poids vaut 1/5, soit 0,2 ; sinon zéro. La diagonale est nulle et chaque ligne est normalisée. Concrètement, `(Wg)i` est la croissance moyenne des cinq voisines de `i` : sur le schéma, la région `i` reçoit 0,2 de chacune. L'ordre des régions doit être le même dans W et dans le panel. Cinq voisins est notre choix de référence ; nous testons quatre, six et dix voisins. En revanche, pas de matrice économique ou de réseau : c'est une limite.

**Transition.** Pourquoi cette moyenne de voisinage a-t-elle un sens économique ? Parce que l'espace peut agir par trois canaux.

---

## 6. Pourquoi l'espace compte : trois canaux à distinguer (1 min)

**Message clé :** rho, thêta et lambda ne décrivent pas le même type de dépendance.

**Texte oral.** Manski (1993) distingue trois canaux. Rho fois W y, l'effet endogène : la croissance de mes voisines est liée à la mienne, par la demande, la sous-traitance ou les navetteurs. Thêta fois W X, l'effet contextuel : les caractéristiques des voisines, investissement, éducation, R&D, sont liées à ma croissance, par exemple par la diffusion des connaissances. Lambda fois W u, l'effet corrélé : les parties inexpliquées bougent ensemble, à cause d'une crise, du climat ou d'une politique nationale. Trois précautions : thêta ne prouve pas une autocorrélation positive de la croissance ; lambda concerne les erreurs ; rho n'est ni une part de variance ni un effet causal. Omettre un canal peut modifier coefficients, vitesse et tests, mais pas automatiquement.

**Transition.** Ces trois canaux permettent de classer les modèles sans écrire un mur d'équations.

---

## 7. Huit modèles, regroupés par mécanisme (1 min 5 s)

**Message clé :** huit spécifications, regroupées par nombre de canaux ouverts.

**Texte oral.** Nous regroupons les huit spécifications par nombre de canaux ouverts, toutes avec effets fixes régionaux et annuels. FE n'ouvre aucun canal. SLX n'ouvre que W X, les caractéristiques des voisines. SAR n'ouvre que W y, la croissance des voisines. SEM n'ouvre que W u, les chocs communs. Avec deux canaux, le SDM combine croissance et caractéristiques des voisines, sans erreur spatiale ; c'est le modèle de Durbin. Le SDEM combine caractéristiques et chocs communs. Le SARAR combine croissance et chocs communs ; c'est le même modèle que SARMA. Enfin, le GNS de Manski ouvre les trois canaux. Le SDM n'est donc pas supposé meilleur d'avance : c'est un compromis possible.

**Transition.** Comment choisir parmi ces huit spécifications sans choisir a priori ?

---

## 8. Démarche : partir large, tester, simplifier (1 min)

**Message clé :** les tests orientent, les critères d'information comparent, la robustesse vérifie.

**Texte oral.** Nous partons du FE et des tests LM robustes de Debarsy et Ertur (2010). En conditionnel, LM-err robuste vaut 39,99, p inférieur à 0,001 ; LM-lag robuste vaut 0,44, p égal à 0,505. Ces tests rejettent l'absence de dépendance spatiale, mais supposent thêta égal à zéro : ils orientent sans trancher seuls. Nous estimons donc les huit modèles sur le même échantillon. La quasi-vraisemblance est recalculée pour tous, car la valeur stockée par `splm` pour certains modèles ne convenait pas ; les effets sont simulés avec 2 000 tirages. Le SDM minimise l'AIC à moins 22 851,2 et le BIC à moins 22 773,1. GNS contre SDM teste lambda égal à zéro : LR = 0,81, p = 0,369, non rejeté. Le SDM est retenu comme compromis parcimonieux, pas comme modèle vrai : son BIC ne dépasse celui du SEM que de 0,82 point, et son AIC celui du GNS de 1,19 point.

**Transition.** Voyons ce que ce modèle dit sur la convergence et sur les voisins.

---

## 9. Résultats : rattrapage et dépendance spatiale (1 min)

**Message clé :** un rattrapage conditionnel négatif et une dépendance spatiale positive.

**Texte oral.** Dans le SDM, le coefficient du revenu initial vaut moins 0,0579, très significatif. L'effet direct est moins 0,0564, l'indirect plus 0,0256, le total moins 0,0308 : une région initialement plus riche croît moins vite, mais la richesse de ses voisines atténue ce lien. La vitesse est de 5,81 % par an, pour une demi-vie de 12,0 ans. En FE, on obtient 3,46 % par an et 20,2 ans : la vitesse estimée dépend donc de la spécification, sans que cela prouve à soi seul un biais du FE. Rho vaut 0,511, très significatif. L'indice de Moran est positif et significatif pour la croissance, p inférieur à 0,001, comme pour le niveau. Enfin, la dispersion baisse : l'écart-type non pondéré passe de 0,852 à 0,557 et l'écart-type pondéré par la population de 0,884 à 0,530 entre 2000 et 2021. Les deux baissent.

**Transition.** Pour interpréter les effets, il faut dépasser les coefficients bruts.

---

## 10. Effets directs, indirects : lire au-delà du coefficient (1 min 15 s)

**Message clé :** dans un modèle avec retard spatial, le coefficient brut n'est pas l'effet marginal.

**Texte oral.** Dans un modèle avec W y, le coefficient brut n'est pas l'effet marginal : il y a des rétroactions. L'effet direct concerne la région elle-même, l'indirect les voisines, le total est la somme. Pour le revenu initial : moins 0,0564, plus 0,0256, moins 0,0308. Pour l'investissement, `inv` est le taux FBCF/PIB fois 100 : une hausse de 1 point est donc une hausse de 1 point de pourcentage de ce taux. Comme `g` est en décimal, les effets bruts du SDM sont 0,0001796, 0,0010849 et 0,0012645 ; fois 100, cela donne 0,018 point de pourcentage de croissance du PIB réel par habitant pour la région, 0,108 point chez les voisines et 0,126 point au total. Ce sont des effets simulés, moyennés sur 2 000 tirages. L'indirect pèse environ six fois le direct. Ce n'est pas six euros, et ce n'est pas causal. Éducation et R&D ne sont pas significatives : cela ne veut pas dire absence d'effet. Ces associations sont compatibles avec des retombées, sans identifier un mécanisme ni un canal unique.

**Transition.** Reste à savoir ce qui résiste à la robustesse, et ce qui manque.

---

## 11. Robustesse et limites (1 min)

**Message clé :** des résultats robustes aux variantes testées, mais pas à toutes les hypothèses possibles.

**Texte oral.** Nous testons dix variantes : k = 4, 6, 10 ; sous-périodes ; moyennes triennales ; exclusion des capitales ; R&D remplacée par HRST ; winsorisation. Pour le SDM, rho reste entre 0,353 et 0,641 et la vitesse entre 5,04 et 7,14 % par an hors sous-périodes. Mais en 2001-2008, l'effet total est quasi nul, à 0,0089, et le GNS fait parfois mieux en AIC, voire en BIC en 2001-2008 et sous winsorisation : la dominance du SDM n'est pas universelle. Limites : Cigar non répliqué, donc pas de validation croisée ; pas de matrices W économiques ou de réseau, seulement des variantes du nombre de voisins géographiques ; R&D imputée à 40,9 % ; enfin CITE 2014 ne donne pas de rupture robuste, avec un signal marginal dans le SDM, p = 0,040, et non significatif en FE 2D ou SARAR.

**Transition.** Trois messages pour terminer.

---

## 12. Conclusion : trois messages à retenir (45 s)

**Message clé :** un rattrapage conditionnel, un espace qui compte, une interprétation prudente.

**Texte oral.** Trois messages. Un : association de rattrapage conditionnel, avec une vitesse de 5,81 % par an dans le SDM, demi-vie 12,0 ans, contre 3,46 % et 20,2 ans en FE. Deux : l'espace compte ; rho vaut 0,511 et l'investissement a les retombées les plus nettes, 0,126 point de croissance au total dont 0,108 chez les voisines, pour +1 point de pourcentage de FBCF/PIB. Trois : prudence ; ce sont des associations, pas une causalité, le SDM est un compromis AIC/BIC, Cigar n'a pas été répliqué et les matrices W économiques manquent. Perspectives : matrices de réseau, panel dynamique, hétérogénéité régionale, fonds structurels. Merci.

---

## Questions probables du jury (hors temps de présentation)

### « Avez-vous réutilisé les données de l'article ou répliqué Halleck Vega et Elhorst (2015) ? »

Non. Le panel de 236 régions sur 21 ans est construit à partir d'Eurostat et des contours GISCO. Halleck Vega et Elhorst (2015) fournit le cadre méthodologique de comparaison des spécifications, dont le SLX, mais leur application porte sur la demande de cigarettes aux États-Unis, avec Cigar. Cette réplication n'a pas été réalisée : c'est une limite reconnue. L'apport du travail est l'application au rattrapage régional européen et la comparaison systématique des huit spécifications.

### « Pourquoi retenir le SDM alors que les tests LM robustes pointent vers l'erreur spatiale et que le GNS a un AIC presque identique ? »

Les tests LM robustes supposent thêta égal à zéro. Quand on autorise les effets de voisinage observés, le GNS rejette rho égal à zéro vers le SDEM, avec LR = 7,99 et p = 0,005, mais ne rejette pas lambda égal à zéro vers le SDM, avec LR = 0,81 et p = 0,369. Le SDM a le plus faible AIC et le plus faible BIC, avec un avantage très mince sur le SEM en BIC, 0,82 point, et un AIC presque égal à celui du GNS, 1,19 point de moins pour un paramètre en moins. En robustesse, le GNS fait parfois mieux en AIC : le SDM est un compromis, pas une vérité absolue.

### « Les résultats sur l'investissement sont-ils causaux ? Pourquoi l'éducation et la R&D ne ressortent-elles pas ? »

Non, ce sont des effets marginaux moyens estimés dans le SDM, sous les hypothèses du modèle, avec un revenu initial et un investissement potentiellement endogènes. Une hausse de 1 point de pourcentage du taux de FBCF/PIB est associée à 0,018 point de pourcentage de croissance propre, 0,108 point chez les voisines et 0,126 point au total. L'éducation et la R&D ne sont pas significatives ; la R&D est imputée à 40,9 %, ce qui peut atténuer son coefficient, et la rupture CITE 2014 ne donne qu'un signal marginal dans le SDM, non robuste ailleurs. Une absence de significativité ne signifie pas une absence d'effet.
