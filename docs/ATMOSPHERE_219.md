# Ciel, météo visible et lumière — 219

Cette tranche change ce que l'on voit, jamais ce qui se joue. Aucun stock, dégât, tirage, délai ou sauvegarde n'en
dépend. Le moteur reste celui du projet : Canvas 2D pour la cité et la région, WebGL 1 natif pour la vue FPS des
citadelles. Il n'y a ni bibliothèque ni nouvelle image.

## Un seul ciel pour toutes les vues

`src/atmosphere219.js` déduit l'état du ciel de ce que la partie possède déjà : graine, heure, temps actif, front météo et
intensité de pluie. Le même instant redonne le même ciel, en pause comme après un chargement.

| Donnée | Origine |
|---|---|
| Soleil, lune, couleur de la lumière | heure de la partie ; est le matin, sud à midi, ouest le soir |
| Couverture nuageuse | front en cours, fondue sur 70 s ; il ne pleut jamais d'un ciel clair |
| Dérive des nuages | vent des fronts, intégré dans le temps |
| Sol mouillé | pluie réelle, puis séchage en 150 s après un front pluvieux |
| Neige | en hiver, ce qui tombe est de la neige ; le sol blanchit avec la chute et fond en 960 s de partie |
| Brume | petit matin, et pluie |
| Éclairs | forte averse seulement, au plus un toutes les 9 s |

Une seule carte de nuages par graine (2 048 m de côté, sans couture) sert au ciel 3D, à l'ombre au sol de la vue FPS et à
l'ombre qui passe sur la cité vue de dessus. Une couverture de 40 % couvre bien 40 % de la carte.

## Vue FPS des citadelles

`src/lumen-fps219.js` reçoit les mêmes boîtes et les mêmes acteurs visibles que le peintre d'origine et change leur
éclairage :

- **ciel** : diffusion de Rayleigh et de Mie, crépuscule, disque solaire, lune, étoiles ;
- **nuages volumétriques** : marche de rayon de 44 pas, éclairés par le soleil ou la lune, avec ombre propre ; le ciel est
  peint par bandes dans un dôme, donc à coût constant ;
- **lumière indirecte** : un champ de hauteur coloré de 128 × 128 m, un cache de surface et un volume d'irradiance de
  64 × 64 × 8 points. Une lampe éclaire un mur, qui éclaire le sol. Les rebonds s'accumulent d'image en image ;
- **ombres** : deux cascades, 26 m (acteurs compris) et 112 m (décor), fondues l'une dans l'autre ; au palier élevé, la
  pénombre s'élargit avec la distance à l'obstacle ;
- **matières** (`src/matter-fps219.js`) : vingt matières procédurales avec couleur, relief, rugosité, métal et cavités, en
  mètres du monde. Un motif plus fin que le pixel s'efface en sa moyenne. Chaque sommet porte sa normale et sa matière ;
- **bâtiments, corps, armes** : socle, montants, couronnement, porte ; membres fuselés et silhouettes par sorte d'infecté ;
  fusils de la garnison, tourelles, arme de l'affût et traits des tirs réels. Emprises, hauteurs, collisions et tir sont
  ceux de la simulation ;
- **feuillage, toile, chair, neige** : une part de la lumière les traverse à contre-jour ; de nuit, une lampe se voit à travers les feuilles ;
- **peau** : diffusion sous la surface. La lumière s'étale par couleur, le rouge le plus loin : il adoucit le relief et déborde
  dans l'ombre (`MatterFps219Rules.under`). C'est une approximation par sommet éclairé, sans flou d'écran ;
- **tracés instanciés** (`src/instanced-fps219.js`, `ANGLE_instanced_arrays`) : infectés lointains et marée d'horizon sont un cube
  tracé autant de fois que de volumes. Pour 600 infectés, la préparation passe de 0,67 à 0,02 ms et l'envoi de 1,7 Mo à 43 Ko ;
- **herbe** : touffes de quatorze brins sur le seul sol herbeux visible, de la teinte du sol, couchées par le vent réel, enfouies par la
  neige. Leur hauteur reste sous 0,6 m : un rampant dépasse toujours. Chaque touffe disparaît à sa propre distance ;
- **gerbes** : terre, éclats et étincelles, ou sang sombre selon ce que touche un tir réel ; rejaillissement de la pluie ; embruns des
  rives assez formées par grand vent ; braises des vrais feux. Chaque grain est une fonction pure du lieu et du temps de la
  partie : en pause, rien ne bouge. Un tir n'éclate qu'une fois ;
- **reflets** : Fresnel et rugosité sur vitre, tôle et sol mouillé ; au palier élevé, le décor retourné se reflète dans
  la nappe d'eau visible la plus proche, sinon dans les flaques ;
- **passes de lumière** (`src/post-fps219.js`) : tampon à virgule flottante, occlusion de contact et rayons du soleil et des
  projecteurs à mi-définition, halo des seules vraies sources, courbe ACES, lissage des contours. Un faisceau est un cône
  qui part de sa lampe et s'éteint avec la distance : hors de lui, l'air de la nuit reste noir. Le halo ne tourne que s'il a
  une source, et la profondeur est tracée d'abord : la matière n'est calculée que pour les pixels vus ;
- **Départ de tir** : flamme brève à langues inégales, posée sur la bouche de l'arme réellement peinte (`muzzleOf`), chez l'hôte comme chez l'invité ; taille et force dans `Atmosphere219Rules.fps.muzzle`.
- **Roues** : cylindres à jante (`Pen.wheel`, `src/plan-fps219.js`).
- **géants et abominations** : Porte-faille aux poings de béton, Porte-charniers et sa hotte de morts, Colosse bardé de tôle,
  dans la hauteur que touche le tir ; Comble-fossé, Traîne-épave et Meneuse portent leur fardeau, lu dans leur vue, que l'image
  de l'invité transmet (clé facultative `marks`). L'ombre d'un géant entre dans la cascade lointaine, refaite toutes les six images ;
- **visages et mains** : crâne, arcade, orbites, nez, mâchoire, cheveux ou coiffe des corps proches, tirés de l'identité ;
- **saut d'heure ou de météo** (partie rechargée, avance rapide) : la lumière accumulée est effacée puis refaite aussitôt ;
- **neige** (hiver) : flocons poussés par le vent réel, une à trois couches selon le palier, et sol à découvert blanchi par
  plaques puis entièrement ; les acteurs et les surfaces abritées restent nus. La nuit, le sol reste sombre et bleuté, les lampes l'éclairent
  pleinement. Flocons et pluie ajoutent leur lumière : ils n'assombrissent jamais ce qu'ils recouvrent ;
- **pluie** : filets, sol assombri, flaques ; perspective aérienne à la couleur du ciel ;
- **niveaux de détail** : arbres et rochers à trois niveaux (34 et 95 m), infectés simplifiés au-delà de 48 m ;
- **diffusion du relief** : carrés de 32 m envoyés du plus proche au plus lointain, 90 000 sommets au plus par image, et
  seuls les carrés dans le champ sont tracés.

### Qualité

| Réglage | Effet |
|---|---|
| Économie | vue d'origine |
| Automatique | palier 1 : passes de lumière, sans reflet plan ; si la cadence baisse, coupe d'abord occlusion, rayons et halo (palier 1 allégé), puis descend au palier 0 (matières seules, tracé direct), et ne rend la main qu'ensuite à la vue d'origine au-delà de 45 ms par image |
| Élevée | palier 2 : dôme de 1 024, ombres de 2 048, pénombre variable, reflet plan |

Herbe et gerbes suivent le palier : 32 m et 900 grains au palier élevé, 20 m et 360 grains au palier 1, 160 grains sans herbe au palier 1
allégé, rien au palier 0. Les animations réduites coupent les gerbes et le vent dans l'herbe.

### Techniques demandées, et où elles sont

| Technique | État |
|---|---|
| Albédo | la couleur des matières est séparée de la lumière : l'ombre peinte est retirée, la teinte linéarisée, puis éclairée |
| Instanciation matérielle | ajoutée : foule, herbe, gerbes. Sans objet en Canvas 2D (vues de dessus), qui n'a pas de tracé par exemplaires |
| Cartes d'ombre | présentes : deux cascades et pénombre |
| Diffusion atmosphérique | présente : Rayleigh et Mie, perspective aérienne |
| Diffusion sous la surface | complétée : peau, lampe à travers les feuilles |
| Particules | complétées : impacts, pluie, embruns, braises ; fumée et poussière existaient |
| Rayons du soleil | présents : marche dans les cascades, soleil et projecteurs |
| Courbe filmique | présente : ACES ajustée en FPS, approchée dans les vues de dessus |

La vue d'origine reste complète. Elle est reprise sans interruption si une extension manque, si un nuanceur est refusé, si un
tracé échoue ou si la machine n'a pas de carte graphique. Sans tampon flottant, seules les passes de lumière manquent.
Sans tracé par exemplaires, la foule repasse par le maillage ordinaire ; herbe et gerbes manquent seules.

## Cité et région, vues de dessus

`src/sky-scene219.js` ajoute l'ombre des nuages, l'ombre portée des bâtiments et des arbres selon l'heure, les flaques, les
impacts de pluie, la brume du matin, la teinte du jour, le halo des lampes et les éclairs. En région, seuls les nuages, la
teinte, la brume et la pluie s'appliquent. À l'intérieur d'un lieu, rien n'est ajouté.

En **hiver**, le sol de la cité et de la région blanchit sous les bâtiments et les acteurs, et des flocons remplacent les
traits et les impacts de pluie. La neige ne change aucune règle : ni vitesse, ni visibilité, ni bruit. La qualité
« Économie » garde un voile uni, moins de flocons, et en vue FPS une seule couche.

La **nuit noire** garde son masque : ni lune, ni étoile, ni halo au-dessus. Les animations réduites coupent les éclairs et
les impacts de pluie.

La région se charge déjà par carrés de 256 m avec prélecture vers l'avant (voir
[WORLD_STREAMING_1.31.md](WORLD_STREAMING_1.31.md)) ; cette tranche n'y touche pas.

## Ce que ce rendu n'est pas

- Ce n'est pas le Lumen d'Unreal Engine. C'est le même principe (cache de surface, traçage logiciel, volume d'irradiance)
  sur un champ de hauteur : il ne connaît pas le dessous d'une passerelle et adoucit les détails de moins de deux mètres.
- Un seul plan de reflet existe par image : deux nappes à des hauteurs différentes ne reflètent pas toutes deux le décor.
- Les rayons s'arrêtent à 85 m et sont plafonnés, pour que la horde reste lisible à contre-jour.
- L'herbe ne porte pas d'ombre et ne se couche pas sous les pas. Les gerbes n'éclairent rien autour d'elles.
- Les modèles 3D restent des volumes simples. Des personnages et bâtiments détaillés demandent de vrais modèles.
- La météo ne change toujours ni la visibilité, ni le déplacement au-delà des règles de [WEATHER193.md](WEATHER193.md).

## Réglages et vérification

Toutes les valeurs sont dans `Atmosphere219Rules` et `MatterFps219Rules` (`src/core.js`). Tests :
`tests/instanced-fps219.test.cjs`, `tests/matter-fps219.test.cjs`, `tests/atmosphere219.test.cjs` et
`tests/terrain-fps217.test.cjs`, qui vérifie que la vue d'origine garde la même suite d'appels WebGL. Captures :
`scripts/capture-atmosphere219.mjs` et `scripts/capture-instanced219.mjs`.
