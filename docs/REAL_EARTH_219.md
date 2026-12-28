# Vraie Terre — « Le monde d'avant » (nom provisoire)

Nouvelle campagne posée sur un point réel du globe, à l'échelle 1:1. Le joueur choisit le lieu sur la carte du monde ; la cité, la région, la vue du dessus et la vue à la première personne utilisent le même relevé. Les autres campagnes ne changent pas : le module reste inactif et ne demande rien aux serveurs de cartes.

## Parcours du joueur

1. Menu principal → « Le monde d'avant » → recherche d'un nom ou glisser sur la carte.
2. Le relevé cherche une assise sèche et dégagée à moins de 400 m. En pleine mer, il refuse avec une phrase claire.
3. La cité (192 × 192 m) reçoit ses vraies rues, son relief, son eau et ses bâtiments. Construction, vagues et systèmes sont ceux du jeu.
4. En sortie, la région continue mètre pour mètre, sans bord. Les cantons (1 024 m) se relèvent autour du joueur ; un canton non relevé reste fermé.
5. **H**, ou le bouton du panneau régional, passe à la première personne : marche, fouille, tir, conduite, intérieurs et nuit.

## Données

| Donnée | Source | Usage |
|---|---|---|
| Bâtiments, rues, eaux, sols, commerces | OpenStreetMap par OpenFreeMap, tuiles z14 | cité et cantons |
| Voies ferrées de surface | mêmes tuiles z14 | décor : cité, région, minicarte, atlas, carte du menu |
| Climat | estimé par la latitude et l’altitude | saisons et végétation |
| Même source, z10 | OpenFreeMap | horizon jusqu'à 26 km |
| Altitudes | tuiles Terrarium | relief proche et lointain |
| Recherche d'un nom | Nominatim | menu seulement |

Crédits ODbL affichés dans le jeu. OpenCycleMap n'est pas branché : il demande une clé et rend les mêmes données OpenStreetMap sous un autre dessin. Les cabinets privés ne sont jamais nommés.

## Propriétaires

| Fichier | Rôle |
|---|---|
| `src/earth-map219.js`, `earth-source219.js`, `earth-data219.js` | carte du menu, requêtes, cache, décodage des tuiles, projection locale |
| `src/earth-city219.js`, `earth-region219.js` | relevé de la cité, des cantons, de l'eau et de l'horizon |
| `src/earth219.js` | menu, départ, sauvegarde, relevé au fil des sorties |
| `src/earth-art219.js` | dessin vu du dessus |
| `src/region-fps219.js`, `region-view219.js` | volumes et vue à la première personne de la région |
| `C.EarthRules219` (`src/core.js`) | tous les réglages |

La région réutilise le monde sans bord (génération 12). La vue à la première personne réutilise le moteur de la citadelle et lit la simulation régionale : ni stock, ni dégât, ni tirage, ni seconde horloge.

## Règles qui tiennent l'ensemble

- **Sauvegarde** : le lieu, la cité relevée et les lieux découverts sont dans la sauvegarde ; la reprise ne demande aucune carte. Les cantons se redemandent ensuite. Un canton pas encore relu garde ses lieux connus (découverts, signalés, détruits) ; ce qui dépend de son terrain (bêtes, errants, cueillette, enclos, objets d'extérieur) y est contrôlé sur la forme seule. Quand des cartes arrivent ou repartent, `openworld217.refresh` renouvelle les mondes gardés par les contrôles.
- **Chroniques, bureau et tournées** : pistes et signalements se choisissent autour de D-17, une fois ce voisinage relevé ; le bureau trie par direction. Le guidage suit les rues relevées, puis donne le cap.
- **Climat** : `City.climate` ajoute un degré de latitude tous les 150 m d’altitude et rend une zone : tropical (moins de 20°), doux (39°), tempéré (57°), froid (66°), polaire. Elle est montrée avant de fonder, figée au départ (`climate` dans la sauvegarde) et lue par `src/seasons219.js` : une zone remplace certaines saisons à la même place et de même durée, dans les bornes de `C.Seasons219Rules`. Les bois relevés deviennent pinèdes, forêts humides ou conifères. C’est une estimation : ni mousson, ni désert, ni courant marin n’est lu.
- **Soleil** : `noon` (`src/atmosphere219.js`) donne la hauteur du soleil à midi selon la latitude et le rang de la saison ; il passe au nord dans l’hémisphère sud. Affichage seul (ciel, ombres, lumière des vues 2D et 3D), pour toute campagne sur la vraie Terre, avec un minimum de 14° : pas de nuit polaire. Les heures de lever et de coucher suivent les phases de la partie, car la durée du jour est un réglage d’équilibre. L’invité de coopération garde le soleil ordinaire : l’hôte ne lui envoie aucune coordonnée.
- **Noms** : sommets (avec altitude), eaux et lieux-dits des tuiles, en français quand la carte le donne. En première personne, jusqu’à quatre sommets dégagés sont nommés de jour et par temps clair : `summits` (`src/region-fps219.js`) écarte ceux que cachent le relief ou une façade proche. Affichage seul. Un canton déjà gardé sur l’appareil reste sans ces noms.
- **Manière de bâtir** : `City.manner` choisit, d’après de grandes régions du monde, la teinte des murs et des toits et le dessin des baies : pierre et balcons, brique, terre et chaux, galeries, ou enduit ; une partie des immeubles de 45 m et plus est vitrée partout. Portes et vitrines du rez-de-chaussée sont tirées de la position, sans tirage de partie, et n’ouvrent sur rien. C’est une estimation, en affichage seul : aucune façade réelle n’est relevée. L’invité de coopération garde les façades ordinaires.
- **Lumière des rues** : le champ de hauteur suit la vraie forme de chaque face, et l’exposition s’adapte à la part de ciel vue (`openAt`, `adaptOf`, `src/lumen-fps219.js`), en région et de jour seulement.
- **Volumes superposés** : un immeuble caché dans un plus haut n’est pas dessiné ; sinon le plus haut avance de quelques centimètres (`nested`).
- **Rail** : seules les voies à l’air libre sont relevées (ni tunnel, ni métro profond). Décor seul : ni obstacle, ni train ; un pont ferré se passe à pied. Le relevé du refuge évite de poser le centre sur les voies.
- **Ponts** : `chains` raccorde les tronçons que les cartes coupent à chaque tuile, puis `decks` (`src/earth-region219.js`) tend un tablier d’une rive à l’autre. Quand un pont sort du canton, la carte est lue 512 m plus loin pour que les deux cantons lui donnent la même hauteur. L’eau garde sa marque sous l’ouvrage (`UNDER`) et la case se traverse, comme avant. En première personne, on monte par une rive, on reste dessus, et l’on passe dessous depuis la berge ou la rue : affichage seul, la simulation régionale reste à plat. Dalle, garde-corps et piles sont calculés (`C.EarthRules219.bridges`) ; leurs faces sont marquées `hung` pour ne pas remplir le champ de lumière jusqu’au sol.
- **Ponts de la cité** : un pont marqué dans les cartes franchit aussi un lac, un canal large ou un bras de mer (avant, la rue s’arrêtait à la rive). Sous lui, l’eau est notée comme une rivière. Il compte comme un passage : la horde s’y resserre, et c’est lui que le jeu signale. `parapets` (champ facultatif du relevé, comme `rails`) garde les garde-corps, dessinés vus du dessus et en première personne. En première personne, le tablier part à fleur de rive, se bombe au milieu et laisse voir l’eau dessous (`bridges`, `src/terrain-fps217.js`) ; ce bombement vaut pour toute campagne posée sur la vraie Terre. Affichage seul : la simulation garde ses paliers.
- **Surface de l’eau** : une nappe continue, tendue sur une maille de 16 m (`surface`, `src/region-fps219.js`), dont le lit se déduit.
- **À pied** : `City.foot` ajoute aux rues les voies que les cartes rangent à part : rues piétonnes, sentiers, escaliers et passerelles. Un trottoir qui double une rue est omis, pas sa passerelle. Sans elles, les canaux de Venise étaient infranchissables. Ces voies comptent comme des rues étroites (code 3) pour la marche, le guidage et les lieux. Champ `ways` de la sauvegarde : absent d’une campagne plus ancienne, qui garde ses cantons.
- **Berges** : en première personne, le sol descend sur 3 m jusqu’au vrai bord de l’eau de la carte (`shore`), au lieu de suivre des mailles de 2 m. En ville, le quai reste minéral. Les coupes de tuiles et l’axe d’un fleuve ne créent pas de rive.
- **Campagnes d’avant les climats** : sans champ `climate`, elles gardent leurs saisons, leurs milieux et leurs cantons sans rail, à l’octet près.
- **Eau** : rivières, lacs et mers relevés arrêtent la marche et servent à la faune, aux berges et à la pêche. Un lac ou une mer est plan ; une rivière suit sa vallée.
- **Missions de services** : chaque mission prend le premier lieu découvert qui convient. Une découverte de plus ne la déplace jamais.
- **Lieux de canton** : relais, verrous, barricades, lampes, équipe, dépouilles, contrats, avant-postes et missions acceptent `K…:site:…` (`C.PlaceId219`). Cela corrige aussi le monde ouvert ordinaire.
- **Factions** : les Rouleurs, les Relais et leurs voisins tiennent de vrais lieux (station-service, école, auberge…) à 1,2 à 2 km de la cité. Le choix attend que tout ce voisinage soit relevé et ne change plus ensuite ; ces cantons restent en mémoire.
- **Fenêtre de volumes** : elle suit le joueur, mais herbe, grain des matières, neige, vagues et ombre des nuages gardent leur place dans le monde.
- **Qualité** : « Économie » garde des volumes unis sans ciel calculé.

## Limites connues

- Bâtiments extrudés : hauteur relevée, façades et toits calculés. Une hauteur absente est estimée.
- Seuls les lieux à fouiller ont un intérieur.
- Coopération : l’invité voit la cité relevée (relief, eau, rues, bâtiments) dans ses trois vues. L’hôte la lui envoie par morceaux dans le second décor lent, sans nom ni coordonnées ; l’invité la refait, vérifie l’empreinte et refuse un relevé mal formé (sol plat, annoncé). Le chef de sortie reste réservé aux campagnes à région finie.
- Ponts : dans la cité, un pont qui enjambe une rue ou une gorge reste au niveau du sol relevé, sans piles ; passer dessous est impossible. La forme des ouvrages est estimée : ni arche, ni hauban, ni échangeur surélevé en terrain plat. Quand une rive est à plus de 512 m du canton, un décalage de hauteur est possible à la couture. Un canton déjà gardé sur l’appareil reste sans tablier.
- Voies à pied : passages couverts et souterrains omis ; un véhicule peut emprunter une passerelle.
- Aucune mesure sur carte graphique réelle ; aucune partie longue jouée à la main.
- Sans connexion, on reprend et on joue la cité, mais aucun nouveau canton ne s'ouvre.

## Vérifier

```bash
node --test tests/earth219.test.cjs tests/region-fps219.test.cjs tests/place-id219.test.cjs tests/earth-factions219.test.cjs tests/coop-earth219.test.cjs tests/earth-cold219.test.cjs tests/open-tour219.test.cjs tests/earth-climate219.test.cjs
```

Ces essais utilisent un bourg inventé (`tests/helpers/earth-town219.cjs`), sans réseau.
