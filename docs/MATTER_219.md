# Matières calculées des vues de dessus (219)

`src/matter219.js` donne aux vues 2D/2,5D de la cité, de la région et des intérieurs leurs matières, leur relief et leurs ombres.
Présentation seule : aucune image livrée, aucun tirage du jeu, aucune horloge, rien dans la sauvegarde. Valeurs : `Matter219Rules`
(`src/core.js`). La qualité « Économie » n'utilise rien d'ici et garde les peintres d'origine.

## Chaîne

1. **Hauteur.** Huit matières (herbe, terre, gravier, feuilles, bitume, béton, enduit, neige), 512 texels pour 16 m, sans couture.
2. **Normales et occlusion**, déduites de la hauteur.
3. **Éclairement** par la direction du soleil d'`atmosphere219.js`, en vingt pas par journée ; lumière neutre la nuit. La moyenne reste
   neutre : la matière ajoute du relief, jamais une teinte de scène.
4. **Usage.**
   - `ground` cuit des carrés de sol : le peintre donne des poids et des couleurs (`ground135.js`, `terrain-art217.js`) ; les matières se
     mêlent par leurs hauteurs, avec deux déformations à grande maille contre la répétition.
   - `over` et `wash` posent une matière sur une couleur déjà peinte (chaussées, dalles, murs, neige, ponts).
   - `relief` éclaire une planche livrée : hauteur tirée de sa luminance, puis seul l'écart entre le soleil réel et la lumière peinte est
     ajouté. Les acteurs, armes et effets en sont exclus.
   - `shade` garde les ombres portées et l'occlusion de contact dans un calque basse finesse ; la pénombre s'élargit avec la distance.
   - `dress` réunit planche et relief en un seul dessin tant que le côté reste sous `relief.whole` ; au-delà, `relief` pose une surcouche.
     La taille calculée fait partie de la clé : deux tailles du même dessin ne se chassent pas.
   - `cached` garde façades, cultures, cours, palissades et ruines en image. Un changement de lumière n'en repeint qu'une par image.
   - `plate` garde un fond fixe (sol de région, voies de la cité) dans un calque glissant : en marchant, seules les bandes découvertes
     sont peintes. Il cède au dessin direct près de l'eau, pendant un zoom ou un changement de neige ou de lumière.
5. **Neige.** Le peintre annonce la nature du dessin par `outside('toit')` ou `outside('arbre')`. Le manteau vient de la même hauteur
   que le relief : faces hautes et plates blanchies, creux, pentes raides, conduits et ouvrants dégagés. Un intérieur n'en reçoit jamais.
6. **Feuillage.** Le relief d'un arbre laisse passer un peu de lumière chaude quand le soleil est bas ; rien la nuit. Le calcul est fait avec
   la carte, sans coût par image.

## Coût

Au plus `rows` lignes et une carte de relief sont calculées par image. Tant qu'une carte manque, le dessin d'origine est affiché ; le sol
fin apparaît en fondu. Caches bornés : un calque `plate` par nom,
`relief.bytes`, `ground.keep` carrés de 1 Mio, `relief.keep` cartes, `kept` octets d'images détaillées.
Au palier automatique, quatre secondes lentes de suite à la définition minimale (`display-quality153.js`) rendent le dessin d'origine
jusqu'au prochain changement de réglage ou de taille.
`DeadwallMatter219.diagnostics()` donne le compte et la mémoire.

## Règles pour un nouveau peintre

- Garder le dessin d'origine comme repli : chaque appel rend `false` ou `null` quand il ne peut rien faire.
- Donner `unit` (unités du dessin par mètre) et, dans un repère tourné, `angle` : le motif reste aligné sur le vrai soleil.
- Un dessin de plus de quelques dizaines de formes passe par `cached`, avec dans sa clé tout ce qui change son apparence.
