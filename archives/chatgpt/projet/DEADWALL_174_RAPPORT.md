# DEADWALL — Échelles et accès routiers, passe 174

**Publication : [PR #5](https://github.com/darknigthmare/deadwall-last-enclosure/pull/5), commit `ddaf9ba51508e097e3835bf920a83c3e7c0d7f56`.**

Base conservée : main `5b8f0ade7f7e93d3fc3ea23f762cac93ded43d90`, version 1.60.0, G10 et 4 000 programmes. Les deux branches de préparation de la tâche ont été réunies avec leurs historiques. Ni la branche principale ni les extensions verticales des PR #6/#7 ne sont modifiées.

## Ce qui est intégré

### Véhicules

Les neuf silhouettes suivent les dimensions au sol des véhicules du jeu : skate, vélo, moto, compacte, break, buggy, fourgon, bus et camion. Le bus conserve son gabarit de **10,4 × 2,55 m**, le camion **7,4 × 2,5 m**. Les facteurs de dessin X/Y des vues en plan sont explicitement calibrés ; ce traitement n'est pas appliqué aveuglément aux acteurs, aux images d'interface ou aux bâtiments en perspective.

Dans D-17, **Monde & relais → CALIBRER LE VÉHICULE EN MÈTRES** active volontairement l'échelle de **32 unités/mètre** du véhicule acheté. L'activation vérifie les obstacles, personnages et équipements, puis conserve la position, l'orientation, l'identité, le carburant, la cargaison, les stocks et le hasard. Elle ajoute seulement l'indicateur strict `expeditions.vehicle.metric174 = 1`. Les anciens véhicules ne grossissent pas sans cette action ; un véhicule de remplacement ne récupère pas automatiquement le choix de l'ancien.

Le moteur local conserve une collision circulaire englobant le rectangle entier : c'est une protection conservatrice, susceptible de demander plus de dégagement qu'un vrai rectangle orienté. La région conserve sa collision orientée. Aucun véhicule n'est offert ou déplacé par la calibration.

### Routes d'accès

La desserte dérivée recherche la première chaussée rencontrée en partant de la porte. Elle ne traverse pas une route pour rejoindre une autre voie plus éloignée. Le contrôle porte sur toute la largeur de l'allée, y compris les croisements obliques, routes parallèles, bouts de segments, niveaux distincts, véhicules stationnés tournés, clôtures et réserves voisines.

Le dessin se termine au bord proche de la chaussée ; le raccord logique de navigation rejoint son axe. Monde, atlas, GPS, guidage et détection de surface utilisent la même donnée. Les tracés historiques, identités des lieux et clairières de ressources ne sont pas réécrits. Un candidat dangereux est refusé, pas masqué comme un succès. Le système ne produit pas encore un détour libre autour de tous les obstacles.

### Contrats de dimensions et d'assemblage

L'audit distingue mètres régionaux et unités locales, objet au sol, objet vertical, couronne végétale et surface. Les dimensions invalides ou sans provenance sont signalées. Les assemblages contrôlent identités en double, mélange de domaines et débordement des enfants tournés hors de leur réservation.

**Important : cet inventaire de gabarits ne certifie pas la hauteur artistique de chaque sprite ni l'échelle de toutes les constructions compactes de D-17.** Les façades, meubles verticaux et leurs points d'appui demandent encore un contrôle visuel spécifique. Les 91 définitions de construction ont été inventoriées, pas toutes redimensionnées.

## Résultats réellement obtenus

[Run d'intégration 38606184063](https://github.com/darknigthmare/deadwall-last-enclosure/actions/runs/38606184063) : toutes les étapes terminées avec succès, y compris publication des sources testées.

| Vérification | Résultat |
|---|---:|
| Tests ciblés : dimensions, routes, migration, véhicules hérités, distribution | **121/121**, aucun échec, annulation ou ignoré |
| Contrôles Chromium : ordinateur 1440×900, mobile 390×844 et paysage 844×390 | **33/33** |
| Programmes / définitions de support / plans d'étage | **4 000 / 4 244 / 5 081** |
| Occurrences d'objets inventoriées | **29 370** |
| Gabarits régionaux / constructions locales / véhicules | **62 / 91 / 9** |
| Lieux sur les graines 0, 42 et 17117 | **9 734** |
| Dessertes acceptées | **9 727**, dont **66 corrigées** |
| Raccords refusés pour conflit de corridor routier | **7** |

Les sept refus sont conservés dans `frontages.json` : graine 0, P2541 et P2969 ; graine 42, P0536/P1523/P1613 ; graine 17117, P0556/P3136. Ils ne sont pas comptés comme des accès réparés. Les lieux et leurs stocks restent présents.

La comparaison des sources anciennes et nouvelles utilise deux processus : tous les POIs, routes, plans et détails, plus quatre chunks de ressources par graine. Les empreintes historiques correspondent exactement. Cela ne couvre pas chaque chunk de végétation du monde.

Les trois parcours Chromium n'ont enregistré aucune erreur JavaScript, console ou HTTP. Les différences de transaction et de reprise sont vides, hormis l'indicateur métrique volontaire et le timestamp de sérialisation. Le précédent défaut de test mobile était un alias vers les statistiques vivantes ; l'observation est maintenant copiée au moment exact de la restauration, sans supprimer l'assertion sur le temps de jeu.

Les scènes préparent explicitement un garage, les connaissances, des matériaux finis et un parking libre. Achat et activation passent par les vrais contrôleurs. Il ne s'agit pas d'une campagne jouée naturellement jusqu'à l'achat d'un bus. Les mobiles sont émulés. La planche comparative utilise les peintres du jeu et les images réellement décodées ; les captures ordinateur et mobile ont été inspectées.

## Provenance vérifiée

- Déclencheur d'intégration : `7d949ed6e0fe80ee7242c8acfb299e7663d3a077`.
- Source de jeu publiée après application et tests : `c11808d36ba12ba425bae07ee2172f8e7e0eb2c6`.
- Commit final de PR : `ddaf9ba51508e097e3835bf920a83c3e7c0d7f56`, sans changement de gameplay par rapport à la source testée.
- Arbre `src` : `bfeea38bad8e639deed6420d9d0fce562dea8e35`, confirmé identique à la copie locale.
- Artefact d'intégration : `11915547837`, SHA-256 `5e045564327d0245b992c0a269ea1d7da84a3b3ff423e90f82b945e2b0837ddc`.
- Les 30 fichiers de source du patch sont comparés aux empreintes de l'artefact. Le patch a été appliqué sur des originaux propres, puis les 30 fichiers obtenus revérifiés.

Le nouveau workflow permanent est en lecture seule et enregistre la révision et l'arbre du code testé. Les transports ponctuels ne figurent plus dans la PR finale.

## Limites de validation

`npm run check` a réellement été lancé localement : syntaxe de **262 fichiers** et build de **338 fichiers publics** réussis, puis limite de **120 secondes**, sortie **124**, pendant la suite générale. L'installation locale hors ligne des dépendances était incomplète. Les 121 tests et les 33 contrôles ci-dessus proviennent de l'installation verrouillée réussie dans Actions.

La nouvelle [suite permanente sur la PR](https://github.com/darknigthmare/deadwall-last-enclosure/actions/runs/38607785909) et la [CI générale](https://github.com/darknigthmare/deadwall-last-enclosure/actions/runs/38607786377) ont leurs propres reçus. Le navigateur permanent du commit final a terminé : **33/33 contrôles**, reçu de fusion `53de132499f11c4e3c69e85a7511efc81d57dfa2`, même arbre source `bfeea38bad8e639deed6420d9d0fce562dea8e35`. Son artefact `11915614825` a été récupéré et vérifié (SHA-256 `5112bbfb8af936e3a7461aee579bcd6253886a8778aa7438e4f5493e75e064b2`). Le rejeu des contrats attend encore un runner et les suites générales ne sont pas toutes terminées. Les 33 contrôles de ce rejeu ne s’ajoutent pas aux 33 de l’intégration. Aucune réussite générale, endurance, PWA ou Windows supplémentaire n'est déduite des contrôles ciblés.

La PR est en brouillon, sans fusion ni changement de production. Restent à compléter notamment : hauteur/ancrage visuel des façades et meubles, métrique des constructions compactes de D-17, collision locale rectangulaire, détours pour les accès refusés et vérification sur d'autres graines. Les pièces, jardins et réseaux encore incomplets ne sont pas déclarés terminés par cette passe.
