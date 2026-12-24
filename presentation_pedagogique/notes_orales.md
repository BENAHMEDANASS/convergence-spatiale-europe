# Notes orales de soutenance

**33 diapositives · 22 min 55 s (hors questions du jury)**

Les durées comprennent le temps de montrer les figures et de lire les équations. Lire les ordres de grandeur, pas tous les chiffres des tableaux. Les six repères « À montrer » suivent l'ordre du PDF ; les diapositives 8 à 16 forment le bloc d'équations.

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

Distinguer trois choses. `Wg` représente la croissance des voisines : elle peut évoluer avec celle de la région. `WX` regroupe leurs caractéristiques observées, par exemple l'investissement. Enfin, `Wu` représente un lien entre des erreurs du modèle, par exemple si des régions proches sont exposées à un même choc non mesuré. Ces termes décrivent des associations différentes : ils n'identifient pas à eux seuls la façon dont un effet se transmet. Les diapositives suivantes traduisent ces trois liens en équations.

## 8. H1–H4 : ce que les équations doivent trancher — 35 s

Les quatre hypothèses sont maintenant reliées à une mesure. H1 attend un coefficient négatif sur le revenu initial : on juge son signe et sa significativité, puis l'effet total du SDM. H2 attend une dépendance spatiale positive : on regarde l'indice de Moran, les tests LM, puis rho et lambda. H3 attend des effets indirects significatifs, surtout pour le revenu initial et l'investissement : on lira les thêta et les effets de S_k(W). H4 n'a pas de signe attendu : on compare la vitesse FE-SDM, les AIC et BIC, les tests LR et Wald, puis les variantes. Rappeler qu'un coefficient non significatif ne prouve pas une absence d'effet, et qu'un coefficient significatif n'établit pas une causalité.

## 9. H1 · Convergence conditionnelle de base — 50 s

Voici l'équation de départ, avant les effets fixes : la croissance g_it est expliquée par le log du PIB par habitant de l'année précédente, l'investissement, la démographie, l'éducation et la R&D. g est en décimal dans l'équation ; on multiplie par 100 pour lire des pourcentages. Le revenu initial est le logarithme du PIB nominal par habitant en t−1. inv est la FBCF rapportée au PIB en pourcentage, edu la part des 25–64 ans diplômés du supérieur, rd la R&D en pourcentage du PIB. pop vaut log(0,05 + n), avec n la croissance démographique décimale, et non le log du niveau de population. beta_ln y0 est le coefficient qui nous intéresse pour H1. On attend un signe négatif : à caractéristiques données, une région initialement plus pauvre doit croître plus vite. On tranchera sur le signe et la significativité de ce coefficient, puis sur l'effet total du SDM.

## 10. H1 · Effets fixes région et année — 45 s

On ajoute maintenant deux effets fixes : mu_i, propre à chaque région et constant dans le temps, et tau_t, commun à toutes les régions pour une année donnée. Avec la transformation within à deux dimensions, chaque variable est centrée sur la moyenne de sa région et sur celle de son année, puis on rajoute la moyenne générale. On compare donc chaque région à elle-même, en retirant les chocs annuels communs. Le repère FE donne un coefficient de −0,0340, avec un écart-type cluster de 0,0035 : il est significatif à 1 %. Cela correspond à une vitesse de 3,46 % par an et une demi-vie de 20,2 ans. H1 est donc soutenue dans cette première spécification ; H4 demandera si cette vitesse change dans le SDM.

## 11. Espace · Écriture générale du modèle — 55 s

On passe à l'écriture générale du modèle spatial. Ici y_t est la croissance, notée g_t dans le rapport. La matrice W est celle des cinq plus proches voisines : chaque ligne est normalisée, chaque voisine reçoit un poids d'un cinquième, la diagonale est nulle. Le terme rho W y_t capte le lien avec la croissance des voisines ; X_t beta regroupe les caractéristiques propres de la région ; W X_t theta, les mêmes caractéristiques chez ses voisines. Mu représente les effets fixes régionaux, tau_t l'effet fixe annuel et 1_N le vecteur de uns. Enfin, epsilon_t est le terme d'erreur. Si l'erreur est elle-même spatiale, on écrit epsilon_t = lambda W epsilon_t + nu_t, avec nu_t un bruit blanc de variance sigma². Attention à la convention : le rapport appelle u_t l'erreur et epsilon_t l'innovation ; ici epsilon_t est l'erreur et nu_t l'innovation. H2 attend rho ou lambda positif ; H3 attend des thêta et des effets indirects significatifs. Les restrictions sur rho, lambda et thêta donnent les huit modèles.

## 12. H2–H3 · Le SDM en équation — 50 s

Le SDM est le cas du modèle général sans erreur spatiale : lambda = 0. Pour la région i et l'année t, la croissance dépend de la croissance moyenne de ses cinq voisines, de ses propres caractéristiques, des mêmes caractéristiques chez ses voisines, des effets fixes et de l'erreur. Le coefficient rho vaut 0,511, significatif à 1 % : c'est le lien spatial H2. Les coefficients beta portent sur les caractéristiques propres ; on attend beta_ln y0 négatif pour H1. Les coefficients theta portent sur les caractéristiques des voisines ; theta_ln y0 et theta_inv sont significatifs à 1 %, ce qui alimente H3. Enfin, H4 : la restriction lambda = 0 n'est pas rejetée, avec un LR de 0,81 et une p-value de 0,369, et le SDM a les AIC et BIC les plus bas. Attention : le SDM ne dit pas que l'effet marginal d'une variable est égal à son coefficient ; il faut calculer les effets.

## 13. H3 · Du coefficient aux effets spatiaux — 55 s

Pour passer des coefficients aux effets, on utilise la matrice S_k(W) : (I − rho W) à la puissance −1, multipliée par beta_k I + theta_k W. L'entrée (i,j) mesure le lien entre la variable x_k de la région j et la croissance de la région i. La moyenne de la diagonale donne l'effet direct, la moyenne des sommes de lignes donne l'effet total, et la différence est l'effet indirect. Le multiplicateur (I − rho W) à la puissance −1 résume les rétroactions : un choc local se transmet aux voisines, puis revient. C'est pourquoi le coefficient brut n'est pas l'effet marginal. Pour les écarts-types, on fait 2 000 tirages des paramètres autour de leur estimation, avec la matrice de covariance estimée, et on recalcule les effets à chaque tirage. H3 est soutenue si l'effet indirect est significatif ; on ne conclut pas à une absence d'effet quand il ne l'est pas.

## 14. H1–H3 · Les effets du SDM en chiffres — 55 s

Lisons les effets du SDM. Pour le revenu initial, l'effet direct est de −0,0564, l'effet indirect de +0,0256 et l'effet total de −0,0308 ; tous trois sont significatifs à 1 %. Une région initialement plus riche croît donc moins vite, mais la richesse de ses voisines joue positivement et atténue le rattrapage : H1 est soutenue. Pour l'investissement, les coefficients sont en décimal ; multipliés par 100, ils donnent, pour une hausse d'un point de FBCF/PIB, +0,018 point de pourcentage de croissance directement dans la région, +0,108 via les autres régions et +0,126 au total. L'effet indirect est significatif : H3 est soutenue pour le revenu initial et l'investissement. La population a des effets négatifs significatifs. En revanche, l'éducation et la R&D ne sont significatives ni directement ni indirectement : les données ne permettent pas d'établir un effet, ce qui ne prouve pas qu'il est nul.

## 15. H4 · Vitesse de convergence et demi-vie — 50 s

Pour traduire l'effet direct du revenu initial en vitesse, on utilise b = −ln(1 + h d)/h, puis la demi-vie t_1/2 = ln 2 / b. d est l'effet direct de ln y0 sur g, h vaut 1 pour le panel annuel et 3 pour les moyennes triennales. Le paramètre b est une vitesse annuelle : on le multiplie par 100 pour l'exprimer en pourcentage par an. La demi-vie est le temps nécessaire pour réduire de moitié l'écart au niveau d'équilibre estimé ; ce n'est pas le temps de rattraper les régions les plus riches. En FE, d vaut −0,0340, b 3,46 % par an et la demi-vie 20,2 ans. Dans le SDM, d vaut −0,0564, b 5,81 % par an avec un écart-type simulé de 0,47, et la demi-vie 12,0 ans. H1 est cohérente avec un rattrapage conditionnel ; H4 retient que la vitesse estimée dépend de la spécification.

## 16. H1–H4 · Des équations aux résultats — 45 s

Ce tableau relie chaque hypothèse à son équation, son résultat et sa limite. H1 est soutenue : le coefficient FE vaut −0,0340 et l'effet total du SDM −0,0308, significatifs à 1 %, mais c'est une association conditionnelle. H2 est soutenue : le Moran de la croissance est positif chaque année, p ≤ 0,0002 ; rho vaut 0,511 dans le SDM et lambda 0,524 dans le SEM. H3 est soutenue pour le revenu initial et l'investissement, avec des effets indirects significatifs ; elle n'est pas établie pour l'éducation et la R&D. H4 : le SDM a les AIC et BIC les plus bas, la restriction GNS vers SDM n'est pas rejetée, et la vitesse passe de 3,46 % en FE à 5,81 % dans le SDM ; le GNS peut toutefois être mieux classé dans certaines variantes. Ne présenter comme établis que les effets significatifs.

## 17. Huit spécifications comparées — 35 s

Il y a huit spécifications au total : la référence non spatiale à effets fixes, FE, et sept variantes spatiales. Les effets fixes régionaux et annuels sont toujours présents. Montrer deux lignes du tableau : le SAR inclut la croissance des voisines ; le SDM, ou modèle spatial de Durbin, y ajoute leurs caractéristiques. Le GNS inclut aussi les erreurs spatiales.

## 18. Comment choisir le modèle ? — 40 s

Nous commençons par les tests LM sur la référence FE. Ils orientent le diagnostic, mais ils ne prévoient pas les caractéristiques des voisines. Nous comparons ensuite les huit modèles sur le même échantillon : pour l'AIC et le BIC, plus bas signifie mieux classé. Enfin, les tests emboîtés permettent de vérifier certaines restrictions, et les variantes montrent ce qui dépend de nos choix.

## 19. Pourquoi retenir le SDM ? — 45 s

Sur l'échantillon de référence, le SDM a l'AIC et le BIC les plus faibles : −22 851,20 et −22 773,10. Le SEM est proche en BIC, le GNS est proche en AIC, et la restriction menant du GNS au SDM n'est pas rejetée. C'est un choix parcimonieux, pas une victoire sur toutes les variantes. Le coefficient ρ vaut 0,511, significatif à 1 % : c'est un lien spatial estimé, pas une part de croissance expliquée.

## 20. Les écarts de revenu se resserrent — 35 s

**À montrer.** Les deux courbes de dispersion du log du PIB par habitant baissent, que chaque région compte autant ou qu'elle soit pondérée par sa population.

Montrer les deux extrémités, de 2000 à 2021 : de 0,852 à 0,557 sans pondération et de 0,884 à 0,530 avec pondération. Cette baisse globale n'implique pas une baisse chaque année.

## 21. Moran : un lien spatial persistant — 35 s

**À montrer.** Les courbes positives indiquent que, d'une année à l'autre, des régions proches ont tendance à se ressembler en niveau de PIB par habitant et en croissance.

Pour la croissance, le test de Moran donne *p* ≤ 0,0002 chaque année. Il s'agit d'un diagnostic global : il indique une association spatiale, pas sa cause ni la localisation précise des regroupements.

## 22. Rattrapage : la vitesse dépend du modèle — 45 s

**À montrer.** À gauche, comparer les vitesses de convergence FE et SDM ; à droite, lire les effets directs et indirects du revenu initial, et non ceux de l'investissement.

Avec les formules de la diapositive 15, la vitesse estimée est de 3,46 % par an en FE et de 5,81 % dans le SDM. Les demi-vies correspondantes sont de 20,2 et 12,0 ans : c'est le temps nécessaire pour réduire de moitié l'écart au niveau d'équilibre estimé, pas pour que les régions deviennent aussi riches. La différence dépend de la spécification.

## 23. Investissement : effets propres et retombées — 60 s

Dans le SDM, une hausse d'un point de pourcentage du taux FBCF/PIB est associée à +0,018 point de pourcentage de croissance du PIB réel par habitant dans la région : c'est l'effet direct. L'effet indirect est de +0,108 point, en agrégeant les effets sur les autres régions ; au total, on obtient +0,126 point. Répéter les unités : un point du taux d'investissement en entrée, des points de croissance en sortie. Ces associations sont compatibles avec des retombées, sans établir de mécanisme causal ni de canal unique. L'éducation et la R&D ne sont pas significatives dans les spécifications retenues.

## 24. LISA : où se situent les regroupements ? — 30 s

**À montrer.** Les plages rouges regroupent des valeurs élevées entre voisines, les bleues des valeurs faibles, et les groupes ne sont pas les mêmes pour le niveau du PIB et la croissance.

Comparer la carte du niveau en 2021 (à gauche) et celle de la croissance moyenne (à droite). Les tests locaux sont descriptifs ; leur seuil de 5 % n'est pas ajusté pour les comparaisons multiples.

## 25. Coulisses : des données au code — 40 s

Suivre les flèches : Eurostat fournit les séries et GISCO les contours NUTS 2024. Le premier script harmonise les séries, construit le panel et le voisinage `W`, et produit les tables et figures descriptives. Le second lit les objets préparés pour estimer les modèles et tester leur robustesse. Les sorties des deux scripts alimentent le rapport et le PDF de soutenance. Le scraping Wikipédia reste un contrôle descriptif à part : aucune de ses données n'entre dans le panel ou les estimations.

## 26. Où vivent les données ? — 40 s

Dans `data/raw/`, on garde les extraits Eurostat et les caches de téléchargement. Les contours GISCO mis en cache sont au format GeoJSON. Dans `data/processed/`, on retrouve le panel, les poids `W`, la table de correspondance NUTS et la provenance des valeurs du panel. R relit directement les objets `.rds` ; le CSV du panel permet de vérifier les lignes sans R. Enfin, `outputs/` regroupe les tables, les figures et les journaux d'exécution : c'est là qu'on consulte les résultats.

## 27. Du brut au panel : cinq règles — 45 s

Chaque région a une ligne par année de 2001 à 2021, soit 236 fois 21 : 4 956 observations. On prend d'abord la valeur directe au code NUTS 2024, puis la correspondance avec un ancien code. Si toute une série manque après ces étapes, on prend le parent NUTS 1, puis NUTS 0 à défaut. On interpole les trous intérieurs. Aux bornes, on prend le parent s'il existe, sinon on reporte la valeur la plus proche. Le fichier `03_imputation_summary.csv` compte les étiquettes de provenance : pour la R&D, 40,9 % des cellules ne sont pas des valeurs directes.

## 28. Comment le code est organisé — 40 s

Le script 01 comporte 946 lignes et 13 sections après les paramètres : `harmonise_series()` applique les mêmes règles aux séries à harmoniser. Le script 02, 1 306 lignes et 10 sections après les paramètres, utilise les objets déjà préparés. `model_qll()` recalcule le critère de comparaison. `sim_effects()` simule les effets directs, indirects et totaux, avec une graine fixe de 20261219. Les contrôles `stopifnot()` vérifient notamment que les régions du panel et de `W` sont dans le même ordre ; sinon le script s'arrête.

## 29. Difficultés (1) : les données — 50 s

La correspondance NUTS donne la priorité aux codes 2024 ; après une scission, deux régions peuvent hériter de la valeur de l'ancienne. En Roumanie, le PIB par habitant manquant de 2002 à 2011 est recalculé avec le PIB et la population ; en Belgique, la valeur de 2003 est reportée sur 2000 à 2002. La R&D lacunaire est notamment interpolée ou approximée par une série parente. Pour les 11 croissances démographiques sous −40 ‰, la borne à −0,04 sert seulement à calculer `pop` : le drapeau `pop_capped` les repère et `g`, `n` et `popg` restent inchangés. Les maxima atteignent 71,87 % pour la croissance et 229,74 % pour l'investissement. On teste la winsorisation sur `g` seulement.

## 30. Difficultés (2) : les calculs — 55 s

Pour le SEM, le SDEM, le SARAR et le GNS, on écarte la vraisemblance stockée par `splm`. On recalcule une quasi-log-vraisemblance commune pour les comparaisons, sans réestimer les coefficients. Dans `splm`, `lambda` désigne le retard de croissance, `rho` l'erreur spatiale : les tables les identifient par `rho_Wy` et `lambda_Wu`. On contrôle aussi l'ordre région puis année avant les décalages et les LM. Ces tests supposent l'absence de `WX`, donc ils ne décident pas seuls du modèle. Pour GNS contre SDEM, LR et Wald rejettent tous les deux, mais leurs statistiques sont très éloignées ; on privilégie le LR. Le test lié au changement de CITE en 2014 n'apporte pas de preuve solide de rupture. Le SDM est le mieux classé en référence, pas dans toutes les variantes.

## 31. À l'épreuve des variantes — 40 s

Nous changeons le nombre de voisines, avec 4, 6 ou 10 au lieu de 5. Nous modifions aussi l'échantillon : sous-périodes, moyennes triennales et exclusion des régions capitales. Côté mesures, nous testons le remplacement de la R&D par HRST et la winsorisation, qui borne les valeurs extrêmes. Le classement n'est pas uniforme : selon la variante, le GNS peut avoir un AIC plus faible.

## 32. Trois limites d'interprétation — 35 s

Premièrement, l'imputation de 40,9 % de la R&D rend l'interprétation de cette variable délicate. Deuxièmement, les variantes de voisinage ne couvrent ni la distance inverse ni la contiguïté. Enfin, les effets fixes et les tests de robustesse ne constituent pas une stratégie d'identification causale. La non-significativité de l'éducation ou de la R&D ne prouve pas une absence d'effet.

## 33. Conclusion : ce que l'on peut retenir — 25 s

Trois résultats : les écarts diminuent, le rattrapage estimé dépend de la prise en compte de l'espace, et l'investissement est associé à la croissance au-delà de la région elle-même. L'étape suivante serait de tester d'autres voisinages et d'utiliser une stratégie d'identification adaptée pour étudier la causalité.
