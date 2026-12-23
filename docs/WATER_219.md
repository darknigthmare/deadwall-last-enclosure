# Surface de l'eau — 219

Cette tranche change l'aspect de l'eau, jamais son rôle. L'emprise, la profondeur, les gués, les ponts et les règles de
passage viennent toujours de la géométrie du jeu. Rien n'est tiré au hasard ni sauvegardé. Il n'y a ni bibliothèque ni
nouvelle image ; le moteur reste Canvas 2D et WebGL 1 natif.

## Une seule eau pour quatre vues

`src/water-surface219.js` porte le matériau et les données ; les réglages sont dans `C.WaterSurface219Rules`.

| Vue | Source de la géométrie | Point d'appel |
|---|---|---|
| Région (générations 8 à 11) et sol de la cité posé dessus | lignes et polygones de `hydrology165.js` | `water-art165.js`, `draw` |
| Cité de génération 12 | grille `terrain217.water` | `terrain-art217.js`, `drawGround` |
| Région sans bord | grille des cantons | `openworld217.js`, `paint` |
| Vue FPS des citadelles | grille `terrain217.water` | `lumen-fps219.js`, passe `WATER` |

La minicarte et l'atlas gardent leurs aplats.

## Champ de rivage

Pour chaque tuile du monde, le module calcule une fois la distance signée au rivage, la profondeur, le sens du courant, la
houle et la turbidité. Le contour est la distance nulle : il suit exactement l'emprise du jeu, sans dépendre du zoom. La
finesse d'une tuile suit l'échelle (0,25 à 16 m par texel), donc le nombre de tuiles à l'écran reste borné. Une seule
tuile est calculée par image, puis la couronne voisine est préparée d'avance. Au plus 64 tuiles sont gardées.

La limite entre mer et océan n'est pas un rivage : la profondeur y descend en continu de 2,2 à 18 m.

## Matériau

- **Vagues** : spectre périodique de 72 sinusoïdes, trois couches tournées, orientées et renforcées par le vent des fronts.
- **Courant** : les rides et les traînées d'écume descendent la rivière et tournent sans rupture aux raccords.
- **Profondeur** : absorption selon le trajet réel de la lumière, fond réfracté, caustiques sous peu d'eau.
- **Ciel reflété** : soleil, lune et nuages d'`atmosphere219.js`, les mêmes que l'ombre au sol et le ciel FPS.
- **Écume** : liseré de contact, rouleaux qui montent vers la plage, moutons par grand vent.
- **Grève** : sable ou vase, humide au bord, bord extérieur rongé par l'herbe. Elle remplace la bande unie.
- **Pluie** : anneaux d'impact. **Sillages** : autour des unités et infectés qui bougent dans l'eau.
- **Glace** : seulement si une saison déclare la rivière prise (`seasons219.riverFrozen()`).
- **FPS** : le décor proche se reflète par recherche dans le champ de hauteur, le reste vient du dôme du ciel ; au bord de
  la carte, la nappe se perd dans la brume.

## Qualité et repli

| Réglage | Effet |
|---|---|
| Économie | peintre d'origine |
| Automatique | surface animée ; demi-résolution si la cadence passe sous 30 images par seconde |
| Élevée | pleine résolution, même en rendu logiciel |

Le peintre d'origine tient la vue tant qu'une tuile manque, sans carte graphique, ou si un nuanceur est refusé. Les
animations réduites figent l'eau et coupent les impacts et les sillages. Le masque de nuit noire reste au-dessus.

## Eau de la cité

`src/city-water219.js` dessine puits, citernes et château d'eau avec le ciel, le gel et la pluie de ce module (`look`, `basin`,
`gauge`). C'est une lecture seule.

| Réserve | Niveau montré |
|---|---|
| Puits | débit réel de la saison : la nappe baisse l'été et l'hiver |
| Citerne | son eau, dans le tube de la cuve |
| Château d'eau | remplissage de l'ensemble des citernes : il n'a pas de réserve à lui |

En vue FPS, les niveaux et les teintes changent par vingt-quatrièmes : le décor fixe n'est renvoyé à la carte graphique qu'à un
changement de cran. En qualité économie, ni ride ni impact.

Règles, toutes dans `C.CityWater219Rules` :

- **Puits** : deux cases sur deux, à 40 cases du dépôt au plus. La horde l'abat pendant l'assaut avec la règle des grands
  ouvrages. Détruit, il ne verse plus et garde sa place ; il se relève au dépôt au prix du premier puits.
- **Réseau** (campagnes neuves) : à plus de 20 cases d'un puits debout, d'une citerne ou du château d'eau, une culture ou un
  bâtiment de soins ne reçoit que la moitié de son eau. L'eau non livrée reste aux citernes.
- **Élevage** : des bidons remplis aux citernes partent dans le véhicule et se vident dans l'abreuvoir d'un enclos. L'eau est
  perdue avec le véhicule.
- **Sauvegardes** : `network`, `sites` et `tank` sont facultatifs. Des puits sans place versent comme avant, sans risque ; leur
  donner une place est gratuit et facultatif.

## Limites

- La fréquence d'image n'a pas été mesurée sur une vraie carte graphique : l'environnement de contrôle n'a qu'un rendu logiciel.
- Les sillages des infectés de la région ne sont pas dessinés, seulement celui du Commandant.
- La forme large des lacs reste le polygone à 32 côtés du jeu : l'arrondir ferait mentir l'emprise.
- En génération 12, un cours d'eau régional suit les cases de 32 m de la grille.

## Contrôle

`tests/water-surface219.test.cjs`. Captures : `node scripts/capture-water219.mjs <port> <dossier> [scènes…]`.
Eau de la cité : `tests/city-water219.test.cjs`, `node scripts/capture-city-water219.mjs <port> <dossier> [scènes…]`.
Parcours : nouvelle campagne standard, sortir par une porte, marcher 430 m vers le nord jusqu'au pont de la rivière (graine 17117).
