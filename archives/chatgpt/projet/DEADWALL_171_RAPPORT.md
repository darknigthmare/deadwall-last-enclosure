# DEADWALL — Jardins et cours composés · Passe 171

## Publication

PR : https://github.com/darknigthmare/deadwall-last-enclosure/pull/2

Commit livré : `daaeaa7a582e5444fef7b9c7eb004ffe316b9076`. Code du jeu vérifié et publié dans `d6da60d33db971535bd2f36984630ce53a2ca86a`.

La livraison finale ne change pas le code validé : elle retire neuf fichiers de transfert ponctuel, ajoute la documentation et conserve une vérification permanente en lecture seule. Aucun force-push, aucune fusion de la PR, aucune modification de main ou de la production. Base 1.57.2 et correctifs d'arrivée à D-17 conservés.

## Activation

Au dépôt D-17 : **Monde & relais → COMPOSER LES JARDINS ET COURS**.

L'action active volontairement `detailVersion=9`, après vérification des possessions. Cette révision d'aménagement est distincte de la génération régionale G8. Les révisions 0–8 et le choix initial ne sont pas remplacés. Dans l'inspecteur, la case de comparaison de la révision 9 inclut les couches précédentes, puis restitue leurs choix quand elle est décochée.

## Contenu ajouté

Les douze profils existants sont maintenant composés dans des zones extérieures attribuées : fleurs, potager, terrasse, jeux, verger, piscine, serre, atelier, linge, friche, partage et repos. Le profil est choisi selon l'usage du lieu, la place réellement libre et les équipements déjà présents dans la zone.

Le même objet ne satisfait pas deux emplacements de kit. Piscine, serre, abri et jeux déjà présents ailleurs ne sont ni dupliqués ni crédités arbitrairement à cette zone. Les usages publics n'obtiennent pas de piscine privée. Les quais, toitures, voies ferrées, parkings et cours de livraison ne reçoivent pas de faux jardin.

Les murs, clôtures, chemins, escaliers, anciens volumes, véhicules stationnés tournés et faces de service sont conservés. Les potagers gardent deux côtés d'entretien, les piscines quatre. Les accès ne sont pas tracés à travers les massifs et cultures. Aucun portillon n'est percé pour forcer un placement.

Les atlas du projet et le rendu de secours sont réutilisés avec rotation et découpe dans la même emprise que l'objet. Aucun nouveau pack PNG n'est livré par cette passe.

Une protection supplémentaire empêche aussi un aménagement **traversable** de recouvrir une lampe, un camp ou une voiture déjà sauvegardé. L'absence de collision solide n'autorise pas ce recouvrement visuel.

## Audit complet — graine 17117

| Mesure | Résultat |
|---|---:|
| Programmes classés | 3 000 |
| Recettes compatibles inspectées | 2 374 |
| Plans d'étage comparés | 2 951 |
| Compositions de jardin retenues | 101 |
| Nouveaux équipements | 114 |
| Occurrences déjà présentes réutilisées | 189 |
| Compositions disposant de leurs trois composants dans cet échantillon | 101 |
| Nouveau stock attribué aux ajouts | 0 |

Les 114 ajouts : 21 bacs plantés, 19 bancs, 18 abris toilés, 17 massifs, 8 jouets, 7 récupérateurs d'eau, 5 barbecues, 5 potagers, 5 composteurs, 3 range-vélos, une haie, une serre, un étendoir, une piscine, un arbre et un outillage.

Ce sont des occurrences de recettes, comprenant les variantes héritées, pas autant de nouveaux assets ou de bâtiments indépendants. Les 101 compositions ne sont pas 101 jardins natifs exhaustifs. Leur disponibilité varie selon la graine et les contraintes de la parcelle. Les anciens objets et plans sont vérifiés avant/après, sans déplacement ni réécriture.

Les équipements de jardin restent distincts des minima auteur du mobilier intérieur. Les **2 716 unités intérieures encore manquantes** ne sont pas artificiellement diminuées par ces ajouts. Le diagnostic conserve aussi les pièces absentes et jardins encore représentés dans les coques historiques.

## Vérifications achevées

Run d'intégration : https://github.com/darknigthmare/deadwall-last-enclosure/actions/runs/38325758368

Preuves originales : https://github.com/darknigthmare/deadwall-last-enclosure/actions/runs/38325758368/artifacts/11781077418

Les **25 fichiers sources** ont été vérifiés par empreintes avant application, après application, après les tests et à la récupération des preuves. Le commit de source n'a été poussé qu'après réussite de toutes les étapes.

- **43/43 tests ciblés**, sans échec, annulation ou test ignoré : jardins, rendu, géométrie, sauvegarde, lampe placée, migration G8 et distribution.
- **168 rendus raster** : 21 types × quatre orientations × atlas/secours, 26 atlas décodés et 68 appels réels de sprites ; backend verrouillé `@napi-rs/canvas`.
- **39/39 contrôles navigateur** : trois formats 1440×900, 390×844 et 844×390, Chromium 151.0.7922.34. Vrai clic de confiance, une seule restauration, révision 9 persistée, Continue/Continuer, répétition refusée, comparaison d'aperçu et pixels exacts au retour à la révision 8.
- Les comparaisons de tous les champs de campagne avant clic, avant/pour/après restauration et dans le stockage sont vides après normalisation du seul timestamp et du numéro de révision attendu. Aucun écart de ressources, position, inventaire, identité ou RNG n'est masqué.
- Aucun incident de page, de console ou HTTP dans ces trois parcours. Les formats mobiles sont émulés. La position au dépôt est une fixture explicite physiquement libre, pas un trajet naturel simulé.
- Six images de recettes rev.8/rev.9 ont aussi été rendues avec les 26 atlas chargés, sans mutation de modèle. Ce rendu isolé est une preuve distincte des contrôles de campagne.

Les captures d'interface 1440×900 et 390×844 du run CI ont été inspectées, ainsi que deux rendus locaux de recettes. Il ne s'agit pas d'une exploration humaine exhaustive du monde.

## État des vérifications sur le commit final

La suite dédiée au commit livré est terminée avec succès : 43/43 tests ciblés, 39/39 contrôles navigateur et audit complet des 2 951 plans. Les rapports ont été téléchargés et vérifiés ; le commit de fusion de test 813971a utilise exactement le même arbre Git que daaeaa7. Le run 38326748617 a validé le portable Windows (construction, extraction et deux lancements) ainsi que les commandes tactiles. La suite générale avec endurance reste en cours au dernier contrôle : pas de validation globale revendiquée.

Portable et preuves : https://github.com/darknigthmare/deadwall-last-enclosure/actions/runs/38326748617/artifacts/11780664676. Archive de vérification, non signée comme une version commerciale.

## Limites et travaux restant ouverts

Le `npm run check` local a réussi la syntaxe de 274 fichiers et le build de 278 fichiers publics, puis rencontré trois fichiers de test sans `@napi-rs/canvas` disponible avant la limite de 120 secondes. Ce n'est pas une validation générale. L'ouverture HTTP du jeu local est bloquée par la politique de l'environnement ; les contrôles de campagne annoncés proviennent donc des exécutions GitHub Actions avec dépendances verrouillées.

Les jardins ne produisent ni récolte ni ressources gratuites. Piscines, serres et appareils ne deviennent pas automatiquement alimentés ou interactifs. Aucun circuit électrique, mécanisme de culture ou fonctionnement hydraulique n'est annoncé livré.

Les 2 716 unités sous les minima intérieurs, pièces et niveaux absents, jardins natifs complets, ports, tunnels, échangeurs et réseaux spécialisés restent des chantiers ouverts. Les 3 000 programmes ne sont pas déclarés exhaustivement terminés. La PR reste en brouillon tant que les régressions générales ne sont pas confirmées.

## Contenu du pack

Le pack contient les preuves originales d'intégration (audit JSON/JSONL, tests, captures, manifeste), les 25 fichiers de cette passe, leur patch de revue et les informations de provenance. Ce n'est **ni un jeu complet ni un installateur**. Le patch cible la base `b8a8e33` ; il est déjà publié dans la PR et ne doit pas être réappliqué sur sa tête actuelle.

SHA-256 de l'archive CI originale : `4aca3e2cf9fa6b1771c01e79e6306dd26c5b8124799b49eefc4badf245e46947`.
