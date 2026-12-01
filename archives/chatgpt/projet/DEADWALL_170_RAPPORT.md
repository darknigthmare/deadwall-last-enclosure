# DEADWALL — Passe 170 : preuves et audit

Livraison GitHub : b8a8e3338465b8c02ec6316d29fa25793f49a129
Code du jeu réellement testé : d31f8dc46973dace2e4aae578f83b3668fa2f7e1
Main conservé : c7174caa3a7fe3eea0a3f28acd9b49a8ebab410c (1.57.2)
PR : https://github.com/darknigthmare/deadwall-last-enclosure/pull/2
Validation : https://github.com/darknigthmare/deadwall-last-enclosure/actions/runs/38313443986

Le commit de livraison supprime les fichiers ponctuels d'intégration et ajoute une vérification permanente en lecture seule et la documentation. Le code du jeu est identique au commit de fusion testé.

## Résultats terminés

71/71 tests ciblés, 39/39 contrôles navigateur d'activation/aperçu/sauvegarde/Continuer, 50/50 contrôles d'arrivée et d'identité de campagne. Aucun incident JavaScript ou de requête dans ces deux parcours. Mobile émulé.

Audit graine 17117, révisions 7 et 8 : 3 000 programmes, 2 374 recettes compatibles, 2 951 étages ; 342 occurrences d'équipements ajoutées (190 palettes, 141 machines, 11 caisses). 340 intérieures, deux extérieures. Les minima manquants passent de 3 056 à 2 716 (340 résolus). 132 unités demandées à cette nouvelle couche restent refusées. Aucun nouveau butin. Les variantes héritées ne sont pas des architectures indépendantes.

Les 66 fichiers contenus dans CI/stations170-preflight/reviewed-source.zip ont été comparés à leur manifeste SHA-256. Ce ZIP est une collecte de fichiers rapprochés de la branche, pas un installateur ni le jeu complet : ne pas le décompresser sur votre dépôt comme un patch.

## Distinction des preuves

CI/ contient les rapports originaux du runner GitHub, son audit complet, ses captures et les sources vérifiées. L'étape de publication automatique de ce run a échoué faute de permission workflow du jeton CI. La publication a ensuite été effectuée par le connecteur GitHub autorisé, avec les objets Git exacts déjà vérifiés. Aucun droit n'a été augmenté.

local-raster/ contient un contrôle Chromium 144 en mémoire, avec trois vrais atlas du projet. 24 images contrôlées, dont 12 appels de sprites, quatre rotations et aucun pixel hors emprise. Ce contrôle isolé n'est ni une campagne ni une navigation réseau.

local-controls/ distingue dix tests d'identité réussis et les sept tests de distribution réussis séparément. Le log de la première exécution parallèle est conservé : 37 tests réussis et la distribution interrompue par les ressources, puis relancée seule avec succès. La suite générale locale a rencontré @napi-rs/canvas manquant et la limite de 120 secondes ; aucune réussite globale locale n'est revendiquée.

## Activation

Au dépôt D-17 : Monde & relais → COMPLÉTER ATELIERS ET STOCKAGES (révision 8 volontaire).
Aperçu : case Compléter ateliers et stockages ; les couches précédentes sont incluses sans effacer leurs choix.

Les machines sont statiques et non alimentées ; les caisses/palettes ajoutées ne créent aucun stock. Les espaces absents, jardins encore simplifiés, ports, tunnels, échangeurs et systèmes spécialisés restent des chantiers distincts. Aucun résultat Windows de la nouvelle livraison ni validation globale n'est inclus dans ce pack ; consulter les Actions du commit publié.

## Vérification finale sur le commit publié

La suite permanente 38314612484 a maintenant terminé ses deux jobs avec succès sur b8a8e3338465b8c02ec6316d29fa25793f49a129 : 24/24 tests de la sélection permanente (déjà recouverts en partie par les 71 tests de fusion), 39/39 contrôles stations, 50/50 contrôles arrivée, audit complet identique (342 ajouts ; 2 716 minima restants). Les rapports originaux sont inclus dans CI-commit-final/. Les empreintes des deux archives et les identifiants de révision ont été vérifiés.

La CI générale 38314612257 confirme aussi le succès des jobs Windows (fabrication, extraction et deux lancements) et commandes tactiles sur ce même commit. Le portable se trouve sur GitHub, pas dans ce petit pack de preuves : https://github.com/darknigthmare/deadwall-last-enclosure/actions/runs/38314612257/artifacts/11776396678 . La suite générale avec endurance est toujours non certifiée dans ce rapport.
