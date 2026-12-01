# DEADWALL — Travaux parallèles locaux 172

**Publication GitHub : non effectuée.** La référence publiée conservée est `daaeaa7a582e5444fef7b9c7eb004ffe316b9076`.

## Contenu repris

0 fichiers de travail sont inclus sous `sources/`. Leur inventaire et leurs empreintes exactes figurent dans `MANIFESTE_REPRISE.json`. Les nouveaux modules de réseaux sont aussi disponibles sous `complements/`, avec un banc HTML autonome.

Les fichiers de la reprise précédente sont conservés : ils ne sont pas remplacés par les modèles de réseau. Cette archive ne constitue pas une attestation que tous les chantiers ont atteint le même niveau d’intégration.

## Réseaux électriques

Modèle radial de sources, tableaux, câbles et charges, capacité commune, priorité des charges, consommation à vide et en charge, stock de carburant borné, transferts conservatifs depuis un inventaire explicite, état de coupure, sauvegarde détachée et pause sans consommation. Les liaisons verticales doivent être déclarées. Aucune alimentation offerte lors de la création.

Ces fonctions sont des transitions de modèle. Il reste à les raccorder aux vrais objets de terrain, au contrôleur de travail, aux coûts de réparation, au rendu des lumières et au registre de sauvegarde du jeu.

## Ports, tunnels et échangeurs

Graphes avec bornes et liaisons explicites, modes piéton/véhicule/bateau, fermetures, trajets déterministes et niveaux séparés. Un croisement visuel ne devient pas une jonction. Tunnel avec accès et refuge piéton ; échangeur avec deux niveaux et quatre bretelles ; port demandant une côte et séparant le service terrestre du chenal nautique.

Ces graphes ne sont pas encore des ouvrages injectés dans la carte G8. Restent les emprises réelles, collisions, raccords au terrain, représentation complète, transitions des acteurs et interactions.

## Contrôles exécutés

La suite indépendante des réseaux est **réussie**. Résultat enregistré : `{"tests": 14, "pass": 14, "fail": 0, "cancelled": 0, "skipped": 0}`. Voir `complements/tests-reseaux.log` et `complements/tests-reseaux.exit`.

Le premier contrôle des fichiers de test 172 est enregistré séparément dans `etat-verification.json` et `tests.log` lorsqu’ils existent. Une limite de temps n’est pas une réussite. Les tests isolés de réseaux ne valident pas les anciens tests 172 par substitution.

## Limites et statut

Les 2 716 unités de mobilier sous les minima sont le comptage de référence de la passe 171. Aucun nouveau total global fiable n’est annoncé dans ce paquet. Les plans natifs, pièces répétées, étages et jardins de la reprise doivent être confrontés à leur audit complet avant de remplacer une génération historique.

Aucun nouveau succès de CI GitHub, de portable Windows, de PWA ou de campagne complète n’est revendiqué. La production et la branche principale ne sont pas modifiées.

## Utilisation du banc

Ouvrir `complements/BANC_RESEAUX.html` dans un navigateur. Il est autonome et ne lit pas les sauvegardes DEADWALL. Les réserves affichées appartiennent uniquement à sa fixture de test. Pour relancer les contrats : `node --test complements/networks.test.cjs`.

## Intégration

Ne pas recopier aveuglément les fichiers sur une branche récente. Le manifeste inclut les empreintes de la copie locale comparée quand elle est disponible. La comparaison locale ne remplace pas la vérification de la tête GitHub et de ses changements concurrents. Le dossier de réseaux peut être importé séparément sans activer de nouveaux obstacles dans une sauvegarde.
