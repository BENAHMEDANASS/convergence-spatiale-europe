# Notes orales de soutenance

**18 diapositives · 11 min 05 s (hors questions du jury)**

Les durées comprennent le temps de montrer les figures. Lire les ordres de grandeur, pas tous les chiffres des tableaux. Les six repères « À montrer » suivent l'ordre du PDF.

## 1. Soutenance d'économétrie spatiale — 30 s

Les régions européennes les moins riches rattrapent-elles leur retard ? Et que change le fait de les étudier avec leurs voisines plutôt qu'isolément ? Distinguer deux questions : les écarts se resserrent-ils dans les données, et les régions initialement moins riches croissent-elles plus vite à caractéristiques comparables ? C'est le fil de la soutenance.

## 2. Une application, pas une réplication — 30 s

Nous construisons un panel européen et nous l'analysons avec des méthodes d'économétrie spatiale. Le travail réalisé va de l'harmonisation des données à la comparaison des modèles et aux tests de sensibilité. La réplication *Cigar* de Halleck Vega et Elhorst (2015), proposée au cadrage, n'a pas été réalisée. Le scraping Wikipédia sert de contrôle annexe, pas d'entrée des estimations.

## 3. Le panel et les variables — 45 s

Nous suivons les mêmes 236 régions NUTS-2 de l'UE-27, hors régions ultrapériphériques, de 2001 à 2021, soit 4 956 observations. Les données économiques viennent d'Eurostat, les contours de GISCO. Nous expliquons la croissance du PIB réel par habitant par le revenu de l'année précédente, l'investissement (formation brute de capital fixe rapportée au PIB), la démographie, l'éducation et la R&D. `pop` est le logarithme de la croissance démographique transformée, pas celui du niveau de population. 40,9 % des valeurs de R&D sont imputées.

## 4. PIB par habitant : 2001 et 2021 — 25 s

**À montrer.** À échelle commune, les cartes en euros courants montrent que des écarts de niveau persistent entre régions en 2021.

Pointer la même échelle de couleurs sur les deux cartes. Ce sont des cartes de niveau nominal ; elles ne mesurent pas à elles seules la croissance réelle ni le rattrapage.

## 5. Croissance moyenne : 2001–2021 — 25 s

**À montrer.** Sur cette carte du PIB réel par habitant, les teintes les plus claires signalent une croissance moyenne plus forte, notamment dans de nombreuses régions d'Europe centrale et orientale.

Faire le contraste avec la carte précédente : une région peut avoir un niveau encore faible et croître rapidement.

## 6. Qui est voisin de qui ? — 40 s

On part des centroïdes régionaux de GISCO. Pour chaque région, on sélectionne ses cinq plus proches voisines. La ligne correspondante de la matrice `W` donne un poids d'un cinquième à chacune et zéro aux autres, y compris à la région elle-même. Ainsi, `Wg` représente la croissance moyenne de ces cinq voisines. Elles ne partagent pas forcément une frontière.

## 7. Pourquoi l'espace compte — 45 s

Distinguer trois choses. `Wg` représente la croissance des voisines : elle peut évoluer avec celle de la région. `WX` regroupe leurs caractéristiques observées, par exemple l'investissement. Enfin, `Wu` représente un lien entre des erreurs du modèle, par exemple si des régions proches sont exposées à un même choc non mesuré. Ces termes décrivent des associations différentes : ils n'identifient pas à eux seuls la façon dont un effet se transmet.

## 8. Huit spécifications comparées — 35 s

Il y a huit spécifications au total : la référence non spatiale à effets fixes, FE, et sept variantes spatiales. Les effets fixes régionaux et annuels sont toujours présents. Montrer deux lignes du tableau : le SAR inclut la croissance des voisines ; le SDM, ou modèle spatial de Durbin, y ajoute leurs caractéristiques. Le GNS inclut aussi les erreurs spatiales.

## 9. Comment choisir le modèle ? — 40 s

Nous commençons par les tests LM sur la référence FE. Ils orientent le diagnostic, mais ils ne prévoient pas les caractéristiques des voisines. Nous comparons ensuite les huit modèles sur le même échantillon : pour l'AIC et le BIC, plus bas signifie mieux classé. Enfin, les tests emboîtés permettent de vérifier certaines restrictions, et les variantes montrent ce qui dépend de nos choix.

## 10. Pourquoi retenir le SDM ? — 45 s

Sur l'échantillon de référence, le SDM a l'AIC et le BIC les plus faibles : −22 851,20 et −22 773,10. Le SEM est proche en BIC, le GNS est proche en AIC, et la restriction menant du GNS au SDM n'est pas rejetée. C'est un choix parcimonieux, pas une victoire sur toutes les variantes. Le coefficient ρ vaut 0,511, significatif à 1 % : c'est un lien spatial estimé, pas une part de croissance expliquée.

## 11. Les écarts de revenu se resserrent — 35 s

**À montrer.** Les deux courbes de dispersion du log du PIB par habitant baissent, que chaque région compte autant ou qu'elle soit pondérée par sa population.

Montrer les deux extrémités, de 2000 à 2021 : de 0,852 à 0,557 sans pondération et de 0,884 à 0,530 avec pondération. Cette baisse globale n'implique pas une baisse chaque année.

## 12. Moran : un lien spatial persistant — 35 s

**À montrer.** Les courbes positives indiquent que, d'une année à l'autre, des régions proches ont tendance à se ressembler en niveau de PIB par habitant et en croissance.

Pour la croissance, le test de Moran donne *p* < 0,001 chaque année. Il s'agit d'un diagnostic global : il indique une association spatiale, pas sa cause ni la localisation précise des regroupements.

## 13. Rattrapage : la vitesse dépend du modèle — 45 s

**À montrer.** À gauche, comparer les vitesses de convergence FE et SDM ; à droite, lire les effets directs et indirects du revenu initial, et non ceux de l'investissement.

La vitesse estimée est de 3,46 % par an en FE et de 5,81 % dans le SDM. Les demi-vies correspondantes sont de 20,2 et 12,0 ans : c'est le temps nécessaire pour réduire de moitié l'écart au niveau d'équilibre estimé, pas pour que les régions deviennent aussi riches. La différence dépend de la spécification.

## 14. Investissement : effets propres et retombées — 60 s

Dans le SDM, une hausse d'un point de pourcentage du taux FBCF/PIB est associée à +0,018 point de pourcentage de croissance du PIB réel par habitant dans la région : c'est l'effet direct. L'effet indirect est de +0,108 point, en agrégeant les effets sur les autres régions ; au total, on obtient +0,126 point. Répéter les unités : un point du taux d'investissement en entrée, des points de croissance en sortie. Ces associations sont compatibles avec des retombées, sans établir de mécanisme causal ni de canal unique. L'éducation et la R&D ne sont pas significatives dans les spécifications retenues.

## 15. LISA : où se situent les regroupements ? — 30 s

**À montrer.** Les plages rouges regroupent des valeurs élevées entre voisines, les bleues des valeurs faibles, et les groupes ne sont pas les mêmes pour le niveau du PIB et la croissance.

Comparer la carte du niveau en 2021 (à gauche) et celle de la croissance moyenne (à droite). Les tests locaux sont descriptifs ; leur seuil de 5 % n'est pas ajusté pour les comparaisons multiples.

## 16. À l'épreuve des variantes — 40 s

Nous changeons le nombre de voisines, avec 4, 6 ou 10 au lieu de 5. Nous modifions aussi l'échantillon : sous-périodes, moyennes triennales et exclusion des régions capitales. Côté mesures, nous testons le remplacement de la R&D par HRST et la winsorisation, qui borne les valeurs extrêmes. Le classement n'est pas uniforme : selon la variante, le GNS peut avoir un AIC plus faible.

## 17. Trois limites d'interprétation — 35 s

Premièrement, l'imputation de 40,9 % de la R&D rend l'interprétation de cette variable délicate. Deuxièmement, les variantes de voisinage ne couvrent ni la distance inverse ni la contiguïté. Enfin, les effets fixes et les tests de robustesse ne constituent pas une stratégie d'identification causale. La non-significativité de l'éducation ou de la R&D ne prouve pas une absence d'effet.

## 18. Conclusion : ce que l'on peut retenir — 25 s

Trois résultats : les écarts diminuent, le rattrapage estimé dépend de la prise en compte de l'espace, et l'investissement est associé à la croissance au-delà de la région elle-même. L'étape suivante serait de tester d'autres voisinages et d'utiliser une stratégie d'identification adaptée pour étudier la causalité.
