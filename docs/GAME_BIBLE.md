# Bible du jeu — DEADWALL : La Dernière Enceinte

> Document de référence pour la cohérence du projet : univers, piliers,
> systèmes de jeu, liens entre systèmes et direction des prochaines évolutions.
> État du jeu décrit : **1.74.0**, sauvegarde générale **v20**.

## 0. Mode d'emploi

### 0.1 Place dans la documentation

1. `docs/ORIGINAL_BRIEF.txt` reste la source première.
2. **Cette bible** fixe l'intention, la cohérence et les décisions de direction.
3. `GAME_DESIGN.md`, `ARCHITECTURE.md`, `BALANCING.md` et les documents de
   livraison décrivent le détail de ce qui est livré.
4. Les valeurs chiffrées vivent dans `src/core.js` ; la bible ne les duplique
   que pour situer un ordre de grandeur. En cas d'écart, le code fait foi pour
   l'état livré et la bible fait foi pour la direction.

### 0.2 Trois niveaux de vérité

Chaque affirmation de ce document porte l'un de ces statuts :

| Marque | Sens |
|---|---|
| **[LIVRÉ]** | Présent dans le jeu 1.74.0 et vérifiable dans le code ou les docs. |
| **[DÉCISION]** | Tranché par l'auteur du projet (sessions de cadrage du 10 novembre 2026). À respecter, pas encore forcément implémenté. |
| **[PROPOSITION]** | Proposé par la bible pour combler un trou. À valider ou corriger avant implémentation. |

Une **[DÉCISION]** ou une **[PROPOSITION]** n'est jamais une fonctionnalité
livrée. Chaque chantier qui en découle suit les règles d'`AGENTS.md` : valeurs
dans `src/core.js`, sauvegarde versionnée, tests, `npm run check`, aucun
système supprimé.

### 0.3 Décisions de cadrage enregistrées

| Sujet | Décision |
|---|---|
| Piliers | Siège/enceintes **et** construction de la mégacité en priorité conjointe ; survie au sol et logistique restent présents et servent les deux premiers. |
| Fin de partie | Mode infini, avec l'arc facultatif de D-17 dont l'épilogue n'arrête pas la partie. |
| Origine de l'infection | Jamais expliquée. |
| Chantiers prioritaires | Clarté et prise en main, profondeur du siège, fin de jeu mégacité, exploration et monde. |
| Exploration | Unifiée en trois échelles lisibles, sans supprimer de couche existante. |
| Eau | Ressource de cité à part entière, sans jauge de soif individuelle. |
| Fin de jeu | Districts autonomes, sacrifice et reconquête, grands ouvrages, lois et rationnement. |
| Première heure | Systèmes révélés âge par âge. |
| Le joueur | Successeur de Luc : il reprend le quart d'un dépôt déjà tenu. |
| Autres humains | Communautés alliées discrètes **et** factions humaines hostiles ou ambiguës (pillards, cannibales, autres). |
| Récit | Registre et Chroniques racontent un seul groupe de personnes ; les auteurs sont reliés. |
| Compagnons | Un arc court par compagnon, déclenché par le jeu, sans cinématique. |
| Monde | Procédural et **sans bord**, avec des lieux générés à découvrir, un terrain modifiable et des graines réellement différentes. |
| Hordes | Marée visible à l'horizon, pyramides de corps, murs colossaux, brèche catastrophe, et de **rares abominations géantes** cohérentes avec le ton. |
| Absence du joueur | La cité **se défend vraiment** : la simulation continue pendant l'exploration. |
| Déplacement | Véhicules à entretenir, avant-postes bâtis, routes à sécuriser, marche et campement. |
| Rythme de l'exploration | Entre deux vagues au début ; pendant les vagues dès que la cité est autonome. |
| Combat contre des humains | Joué au sol, rare et coûteux. |
| Sort des factions | Destructibles **et** absorbables. Les six factions proposées sont validées ; d'autres s'y ajoutent. |
| Sort des compagnons | Blessés d'abord ; la mort définitive survient après un certain nombre de blessures graves. |
| Chute du centre pendant l'absence | Dernier carré : un délai pour rentrer et reprendre le centre. |
| Relief | Par paliers : plateaux, falaises, cuvettes, pentes. |
| Ampleur des hordes | Des milliers à l'écran : premiers rangs simulés, gros de la horde en masses agrégées. |
| Monde sans bord | Réservé aux nouvelles campagnes. |
| Travaux de terrain | Permis dans toute l'emprise de la cité et des avant-postes. |
| Pénurie d'eau | Ralentit, fait partir des habitants, puis tue si elle dure. |
| Révélation par âge | Interface seulement : aucun prérequis déplacé. |
| Abominations | De nouvelles s'ajoutent aux trois existantes ; certaines rôdent en région. |
| Coopération | Vraie coopération : un hôte et jusqu'à trois invités, qui rejoignent ou quittent une campagne en cours. |
| Blessures des compagnons | Trois ; une longue convalescence efface une marque. |
| Délai du dernier carré | Fixé par l'état de la cité, sans chrono arbitraire. |
| Mort du Commandant | La relève reprend, mais la cité en sort fragilisée. |
| Durée d'une campagne | 15 à 25 h jusqu'à Mégaville III. |
| Matériel visé | Un ordinateur portable courant, dans un navigateur. |
| Ordre des chantiers | Prise en main d'abord. |
| Propositions validées | Sens de « D-17 », fusion des auteurs, quatre factions et trois abominations supplémentaires, six lois et cinq grands ouvrages de base. |
| Après le dernier carré | Une cité à reconquérir : centre repris, districts perdus à reprendre un par un. |
| Factions par campagne | Quatre à six sur dix, tirées et placées par la graine ; les Relais toujours présents. |
| Pause en coopération | Aucune : le temps ne s'arrête jamais à plusieurs. |
| Relève en coopération | L'hôte incarne la relève. |
| Lois | Liste validée, complétée par des lois plus dures. |
| Grands ouvrages | Liste validée, complétée. |
| Corps après l'assaut | Une vraie filière (fosse ou bûcher), et des corps laissés trop longtemps rendent malade. |
| Campagnes existantes | Reçoivent les nouveautés indépendantes du nouveau monde, par activation volontaire. |
| Validations | Cinq lois dures, six grands ouvrages ajoutés, table de révélation par âge. |
| Maladie des corps | Affaiblit, puis tue si rien n'est fait. |
| Avant-postes | Aucun plafond fixe : limités par les moyens. |
| Convalescence | Trois assauts à l'hôpital pour effacer une marque. |
| Récit | Trois chapitres de plus, liés aux âges tardifs et déclenchés par des faits de jeu. |
| Saisons | Quatre saisons longues sur la durée d'une campagne. |
| Jour et nuit | Assauts surtout la nuit, parfois le jour. |
| Habitants | Visibles dans la cité ; une douzaine de figures nommées, promouvables responsables de district. |
| Durée d'une saison | Comptée en assauts. |
| Assauts de jour | Dès la Forteresse (âge 4), environ un sur six, jamais deux de suite. |
| Son | Enregistrements acceptés pour les hordes ; musique plus présente aux grands moments. |
| Image | Planche de référence validée avant tout chantier de faction ou d'abomination. |

---

## 1. Identité

### 1.1 Phrase d'intention

Une poignée de survivants transforme physiquement un dépôt municipal en cité
fortifiée à plusieurs enceintes, puis la défend nuit après nuit contre des
hordes qui grossissent avec elle.

### 1.2 Les deux courbes

Tout le jeu oppose deux courbes qui montent ensemble **[LIVRÉ]** :

- la puissance et le confort de la cité ;
- la **signature** de la cité, qui attire des hordes plus nombreuses.

Aucun système ne doit permettre à la première courbe de s'échapper
définitivement de la seconde. C'est le test de cohérence le plus important de
cette bible.

### 1.3 Piliers et règle d'arbitrage **[DÉCISION]**

| Rang | Pilier | Ce que le joueur doit ressentir |
|---|---|---|
| 1 | **Tenir les enceintes** | Chaque nuit a une géographie : un front, une porte faible, une brèche, un repli, une reconquête. |
| 1 | **Bâtir la mégacité** | La cité grandit à vue d'œil, du refuge à la mégaville, et chaque âge change sa silhouette. |
| 2 | **Survivre au sol** | Le personnage reste utile jusqu'au bout : porter, tirer, réparer, sortir. |
| 2 | **Faire tenir la chaîne** | Munitions, nourriture, eau, énergie : on perd souvent par pénurie avant de perdre par brèche. |

Règle d'arbitrage quand deux systèmes se contredisent :

1. La décision qui rend le **siège plus lisible et plus géographique** ou la
   **croissance plus visible** l'emporte.
2. Un système de rang 2 n'est justifié que s'il **alimente** un pilier de
   rang 1 : une ressource qui ne finit ni dans un mur, ni dans une arme, ni
   dans un habitant est un système orphelin.
3. La difficulté monte par **le nombre, les fronts et la pression**, jamais
   d'abord par les points de vie.

### 1.4 Les trois identités du joueur **[LIVRÉ]**

| Identité | Âges | Geste dominant |
|---|---|---|
| Survivant | 1–2 | Récolter, porter, tirer, construire soi-même. |
| Commandant | 3–5 | Placer, automatiser, former, sécuriser les routes. |
| Gouverneur | 6–11 | Arbitrer énergie, munitions, renforts et secteurs entre plusieurs enceintes. |

Le personnage reste jouable à tous les âges. Une identité s'ajoute, elle ne
remplace pas la précédente.

### 1.5 Cibles **[DÉCISION]**

| Cible | Valeur | Conséquence |
|---|---|---|
| Durée d'une campagne | **15 à 25 h** jusqu'à Mégaville III, soit environ deux heures par âge | Remplace l'ancienne cible de 6 à 10 h, jamais mesurée. À vérifier par des campagnes humaines. |
| Matériel | **Ordinateur portable courant**, puce graphique intégrée, navigateur | Les marées de plusieurs milliers reposent sur les masses agrégées (§8.6), pas sur la puissance de la machine. |
| Joueurs | Un, ou **deux à quatre** en coopération (§7.12) | Tout système doit rester jouable seul. |

### 1.6 Interdits

Ce que DEADWALL refuse, quel que soit le chantier :

- zombies fluorescents, explosions organiques, pouvoirs surnaturels ;
- difficulté fondée sur des barres de vie : les abominations géantes existent
  mais restent rares, annoncées et bornées (§3.5) ;
- renforts ennemis téléportés, IA de chasse omnisciente ;
- guérison, vaccin, résurrection, explication de l'origine ;
- sauvetage promis, auteur de document déclaré vivant ou sauvé ;
- stock, dégât ou tirage aléatoire créés par un effet visuel ou sonore ;
- récompense donnée pour une simple lecture ; cinématique non sautable ;
- suppression d'un système existant pour en simplifier un nouveau ;
- humains transformés en armée : voir §4.6.

---

## 2. Univers

### 2.1 Cadre **[LIVRÉ]**

- **Époque** : contemporaine, jamais datée. Les documents portent « date
  illisible » ou « non datée ».
- **Lieu** : une région tempérée francophone, sans nom de pays, finie
  (24 576 m de côté).
- **Villes fixes** : Les Verrières, Val-des-Ormes, Saint-Roch, La Briqueterie,
  Moulin-Neuf, Bois-Mort. Les autres agglomérations tirent leur nom d'une
  réserve (Les Aubiers, Montbrune, Les Granges, La Rive, Fontvieille…).
- **Six quartiers abandonnés** autour du dépôt : Maisons sans voix, Arcades
  muettes, Camp des veilleurs, Cour des citernes, Terminus des cendres,
  Passage du dernier feu.

### 2.2 D-17

- **[LIVRÉ]** Un ancien dépôt municipal de 128 × 128 m, entouré de cinq
  districts d'annexes. Ce n'est pas une frontière : « nous gardons un endroit
  où revenir ».
- **[DÉCISION]** « D-17 » est le **Dépôt n° 17** des services techniques
  intercommunaux : une désignation administrative banale, peinte sur un
  portail. Le nom n'a aucune portée mystérieuse ; c'est ce qui le rend
  crédible.
- **[DÉCISION]** « La Dernière Enceinte » n'est pas un lieu. C'est le nom
  que les habitants donnent à l'enceinte qu'il reste à tenir cette nuit-là,
  quelle qu'elle soit.
- **Écriture** : « D-17 » dans tout texte affiché. « D17 » est réservé aux
  identifiants internes et ne doit jamais apparaître à l'écran.

### 2.3 Chronologie commune **[DÉCISION : auteurs reliés]**

Les événements d'avant l'arrivée du joueur forment une seule suite :

1. Coupure d'eau et délestages électriques.
2. Ordre de verrouiller les locaux techniques.
3. Barrages fermés, puis ordre contraire : « laisser sortir les familles ».
4. Départ du dernier convoi.
5. Luc et ceux qui restent gardent le dépôt ouvert comme point de retour.
6. Le dépôt se vide. On ne sait pas comment.
7. **Le joueur arrive et reprend le quart.**

Le temps écoulé entre 5 et 7 n'est jamais chiffré. Les traces (poussière,
végétation, rouille) suggèrent des mois, pas des années.

### 2.4 L'infection : ce que l'on sait et ce que l'on ne saura pas

**[DÉCISION]** L'origine n'est jamais expliquée, ni par un document, ni par
un personnage, ni par l'épilogue. Les mots « virus », « épidémie » et
« origine » restent absents des textes joués.

Ce que les survivants ont appris à leurs dépens, et que le jeu applique :

| Fait observé | Règle de jeu |
|---|---|
| Une partie des morts se relève. | Risque de réanimation de 30 % après 75 à 150 s **[LIVRÉ]**, pour le survivant joué et, dans les nouvelles campagnes, pour toute unité morte au sol dans la cité (§8.7). Règle fictionnelle d'équilibrage, pas une estimation médicale. |
| Une morsure n'est pas un diagnostic. | Aucune contagion simulée aujourd'hui **[LIVRÉ]**. Une chaîne de quarantaine reste une piste (§9.4). |
| Les infectés suivent le bruit, la lumière et la masse. | Signature et champ de flux **[LIVRÉ]**. |
| Ils ne guérissent pas. | Aucun soin, aucun retour **[LIVRÉ]**. |

Les rumeurs contradictoires sont permises dans les documents trouvés, à
condition qu'aucune ne soit confirmée et qu'elles se contredisent entre elles.

### 2.5 Le joueur **[DÉCISION]**

- Le **Commandant** n'a ni nom ni voix. Il arrive de la route, seul ou avec un
  petit groupe selon le départ choisi.
- Il n'est pas le premier occupant du dépôt : **il succède à Luc**, dont il
  trouve le registre ouvert. Il devient en revanche le **premier Commandant de
  la cité**, parce que personne avant lui n'a bâti d'enceinte.
- À sa mort, une **relève** reprend le poste : Éclaireuse, Manutentionnaire ou
  Bâtisseuse **[LIVRÉ]**. La fonction survit à la personne ; c'est le thème
  central du jeu.
- **[DÉCISION]** La mort du Commandant **fragilise la cité** : le moral
  chute, les consignes d'absence et les ordres de district sont suspendus un
  temps, et son corps peut se relever comme celui de n'importe qui. La
  fonction survit, mais la passation a un prix. Les valeurs vivent dans
  `src/core.js`.

Corrections de texte à prévoir :

- « premier responsable de D-17 » → « premier commandant de D-17 » ;
- « Trois ouvriers ont choisi d'y rester avec vous » doit suivre l'effectif
  réel du départ choisi ;
- accorder la fiche du Manutentionnaire (« un réfugié », corrigé depuis : « Une réfugiée ») avec les deux autres
  relèves, ou assumer trois genres différents de façon explicite.

**[LIVRÉ]**, nouvelles campagnes : la mort du Commandant coûte 25 de moral et suspend les consignes d'absence et les ordres de district (priorités, garnisons, ravitaillement, nouvelles affectations) jusqu'à la fin de la vague suivante. Son corps suit la chance et le délai ordinaires de réanimation ; les marques des compagnons sont conservées. Les trois corrections de texte sont en place.

### 2.6 Ceux d'avant : les auteurs de documents **[DÉCISION]**

Le Registre (6 dossiers) et les Chroniques (8 dossiers) décrivent **les mêmes
personnes au même endroit**. Les scènes en double deviennent deux regards sur
un même événement.

| Personne | Rôle avant | Regard associé | Statut de la fusion |
|---|---|---|---|
| **Luc** | Agent municipal, dernier gardien du dépôt | Chroniques : le quart, la porte qu'on garde | [LIVRÉ] |
| **Émile R.** | Agent technique | « E.R. » du Registre et Émile des Chroniques sont la même personne : la lumière de service, le fusible absent | [DÉCISION] |
| **Sami V.** | Répartiteur bénévole devenu conducteur | « Sami » et « Sami V. » du Registre sont la même personne | [DÉCISION] |
| **Oumar** | Conducteur | Second conducteur du dernier convoi, avec Sami V. | [DÉCISION] |
| **Nora** et **Héloïse** | Soignantes | Deux soignantes du même dispensaire : les soins sans diagnostic | [DÉCISION] |
| **Lina** et **Solène** | Habitantes | Deux voisines de la même rue : la liste des voisins, le mot sous la porte | [DÉCISION] |
| **Aline**, **Basile** | Habitants | Témoins du barrage et des ordres contradictoires | [LIVRÉ] |

Règles qui ne changent pas **[LIVRÉ]** :

- le sort de ces personnes reste **inconnu** ;
- ce ne sont pas des PNJ présents, et aucun ne revient ;
- aucun appel radio ne les déclare vivants.

Aline et Basile sont reliés au barrage par leur signature (« témoin du barrage ») et par une ligne du carnet affichée sous leurs documents relevés (`D.barrage`). Leurs documents ne sont pas réécrits ; leur sort reste inconnu.

### 2.7 Les quatre compagnons **[DÉCISION : arc court]**

Chaque compagnon reçoit une origine, un lien avec « ceux d'avant » et quatre
étapes d'arc. Une étape se déclenche par un **fait de jeu**, s'affiche comme un
entretien court et lisible plus tard dans le registre, et ne donne aucune
récompense de lecture.

| Compagnon | Rôle [LIVRÉ] | Origine et lien [DÉCISION] | Question de l'arc |
|---|---|---|---|
| **Léa** | Éclaireuse, signale les hordes | Habitait la rue de Lina et Solène ; cherche leur liste de voisins. | Continuer à chercher, ou accepter de compter les vivants ? |
| **Samir** | Soins | Ancien aide-soignant du dispensaire de Nora et Héloïse. | Que vaut un soin sans diagnostic ? |
| **Inès** | Réparations | Apprentie d'Émile R. ; connaît le dépôt mieux que le Commandant. | Réparer ce qui était, ou bâtir autre chose ? |
| **Malik** | Tir | Réserviste affecté au barrage le jour des ordres contradictoires. | À qui obéit-on quand il n'y a plus d'ordre ? |

Déclencheurs proposés, identiques pour les quatre afin de rester lisibles :

1. **Rencontre** : première affectation du compagnon.
2. **Trace** : relevé sur place du document lié à son passé.
3. **Épreuve** : première nuit où son secteur subit une brèche ou une perte.
4. **Choix** : atteinte de l'âge Ville avec le compagnon vivant ; le
   Commandant lui confie un district (§8.2) ou le garde à ses côtés.

Pour lever la confusion de noms, **Samir** ne s'abrège jamais en « Sami ».

**Blessures et mort [DÉCISION]**

- Un compagnon qui tombe est d'abord **blessé gravement** : évacué, soigné,
  indisponible un temps.
- Chaque blessure grave laisse une marque. **La troisième est la dernière
  survécue** : la suivante est mortelle. Le seuil vit dans `src/core.js`.
- Une **convalescence de trois assauts** à l'hôpital, sans combattre ni
  commander, efface une marque. Soigner un compagnon, c'est s'en priver au
  moment où il sert le plus.
- Le joueur **voit** le compte : un compagnon marqué deux fois est un
  compagnon qu'on n'expose plus sans raison.
- Une mort est définitive. L'arc s'arrête là où il en était, son district
  change de responsable, et son nom entre au registre.
- Un compagnon mort peut se relever comme n'importe qui (§2.4). Le jeu ne
  met pas cette scène en avant ; il ne l'empêche pas non plus.

**Première tranche livrée [LIVRÉ]**

Léa, Samir, Inès et Malik ont chacun leur origine, leur lien avec « ceux
d'avant » et **quatre entretiens**, soit seize textes
(`src/chronicles131-data.js`, déclencheurs dans `src/chronicles131.js`).

| Étape | Fait qui l'ouvre |
|---|---|
| Rencontre | Le compagnon est recruté et vivant. |
| Trace | Le dossier lié à son passé est relevé sur place (Registre), ou le document de terrain correspondant est collecté (Chroniques). |
| Épreuve | Pendant un assaut, une brèche s'ouvre ou un secteur est perdu. |
| Choix | La cité atteint l'âge Ville. |

- Une étape s'annonce une fois, se relit au carnet et **ne donne rien**.
- Un compagnon mort ne parle plus.
- Correspondances retenues : Léa et la liste de Lina ; Samir et la fiche de
  Nora ; Inès et le cahier d'Émile R. ; Malik et les deux ordres du barrage.
- Les signatures d'Émile R., Nora, Héloïse, Solène et Oumar sont reliées,
  sans réécrire leurs documents.
- Une campagne en cours consigne en silence ce qui est déjà vrai ; une nuit
  passée ne compte jamais comme Épreuve.
- Test `tests/companion-arcs217.test.cjs`.

Écart d'origine, levé par la troisième tranche ci-dessous : l'Épreuve n'était liée à aucun secteur et le Choix n'offrait pas de décision. Le jeu limite à deux compagnons à la fois : une campagne voit deux arcs en même temps.

**Deuxième tranche livrée [LIVRÉ]**, nouvelles campagnes seulement

Blessures, marques, convalescence et mort (`src/companion-wounds219.js`, `C.CompanionWounds219Rules`, test `tests/companion-wounds219.test.cjs`).

- Un compagnon ne s'expose aujourd'hui qu'en sortie. Chaque infecté à moins de 2 m use sa tenue (4 comptés au plus) ; à zéro, il tombe. Aucun tirage : un infecté isolé laisse 40 s, une mêlée de quatre en laisse 10.
- Tomber, c'est une blessure grave : une marque, évacuation, indisponibilité jusqu'à la fin d'un assaut. Trois marques sont survécues ; la suivante est mortelle.
- Une convalescence de trois assauts efface une marque. Elle demande un bâtiment de soins debout — Clinique, Hôpital de ville ou Centre hospitalier (décision du 5 décembre 2026 : dès la clinique) ; un assaut passé sans lui ne compte pas. Entré blessé en convalescence, un compagnon doit toujours son assaut d'indisponibilité : interrompre avant la fin de cet assaut le laisse blessé, pas en service. Le compagnon ne sort ni ne s'entraîne.
- Le compte se lit dans la fiche « Blessures de l'équipe » et dans la fiche de l'équipe.
- Une mort est définitive : nom au registre des pertes, plus d'entretien ni d'affectation. Mort dans la cité, le compagnon laisse une dépouille ordinaire qui peut se relever ; mort en sortie, son corps reste hors des murs.
- Les marques appartiennent à la campagne : la relève du Commandant ne les efface pas.
- Une campagne antérieure garde des compagnons qui ne sont jamais blessés.

Écart : l'écran d'affectation ne montre pas encore la raison d'un refus, qui arrive par notification.

**Troisième tranche livrée [LIVRÉ]**, nouvelles campagnes seulement

- **Choix** : à l'âge 6, un compagnon portant deux marques propose une fois de rester veiller un secteur. Le Commandant le lui confie ou le garde ; la réponse est définitive. Huit répliques.
- **Veille** : un seul veilleur par côté. À priorité égale, les ingénieurs servent ce côté d'abord. Il peut changer de secteur ou quitter la veille.
- **Épreuve** : pour un compagnon en poste, elle s'ouvre quand son propre district ou secteur subit une brèche ou une perte.
- Un compagnon en poste ne part pas en sortie. Il peut tomber dans la cité et, s'il meurt, y laisser une dépouille.

Textes validés le 22 décembre 2026 ([RECIT_219.md](RECIT_219.md)). Le chapitre VII s'ouvre aussi après une reconquête (dernier carré, §7.15).

### 2.8 Vocabulaire canonique **[PROPOSITION]**

Un mot, un sens. Les textes affichés s'y conforment en partie : « secteur » et
« District » suivent la table (`src/sectors219.js`, `src/districts.js`), les noms
d'infectés aussi (§3.4). L'audit complet Migration / Vague / Assaut / Siège n'est
pas fait : la table reste à valider dans son ensemble.

| Terme | Sens unique |
|---|---|
| **Migration** | Mouvement d'infectés dans le monde, avant qu'il atteigne la cité. |
| **Horde** | Le groupe d'infectés lui-même. |
| **Vague** | Le numéro d'ordre d'une attaque contre D-17 (vague 7). Terme de comptage. |
| **Assaut** | La phase de jeu où la horde frappe les enceintes. |
| **Siège** | Un assaut qui a franchi au moins une enceinte et dure. |
| **Front** | Une direction d'attaque annoncée. |
| **Enceinte** | Un périmètre réellement fermé autour du centre. |
| **Secteur** | La zone comprise entre deux enceintes, ou une portion d'enceinte. |
| **District** | Un secteur doté d'un responsable et de stocks propres (§8.2). |
| **Âge** | Le palier de la cité, **numéroté de 1 (Refuge) à 11 (Mégaville III)**. |
| **Contact** | Un infecté rencontré hors de la cité, à l'échelle régionale. |

« Palier » reste un synonyme toléré d'« âge » dans les anciens documents. La
numérotation à partir de 0 est abandonnée.

Difficultés affichées : **Survivant**, **Standard**, **Brutal**. L'identifiant
interne `story` désigne Survivant et ne s'affiche pas.

---

## 3. Les infectés

### 3.1 Principe **[LIVRÉ]**

Un infecté est une personne d'avant. Sa dangerosité vient de ce qu'elle
portait, de ce qu'elle faisait et de son état, jamais d'une mutation.

### 3.2 Les dix profils de D-17 **[LIVRÉ]**

| Vague | Profil | Ce qu'il était | Ce qu'il impose au joueur |
|---:|---|---|---|
| 1 | Errant | Civil aux vêtements usés | Gérer la masse et les munitions. |
| 2 | Infecté récent | Contaminé depuis peu, encore mobile | Surveiller les amas de corps : il les franchit. |
| 3 | Briseur | Ouvrier en veste ocre | Protéger les structures (dégâts ×1,8 sur le bâti). |
| 4 | Infecté protégé | Policier, pompier ou militaire encore équipé | Concentrer le tir, compter les munitions. |
| 5 | Rampant | Blessé qui progresse au ras du sol | Fermer les positions basses, déblayer. |
| 6 | Traqueur | Silhouette en sweat à capuche | Ne laisser personne isolé hors des murs. |
| 7 | Hurleur | Infecté dont les cris agitent les proches | L'abattre tôt ; il accélère, il ne crée rien. |
| 8 | Engorgé | Infecté massif et très lent | Le tuer loin du mur : sa dépouille pèse 3,4. |
| 9 | Porte-bouclier | Agent antiémeute | Le prendre de flanc : bouclier frontal de 110°. |
| 11 | Fonceur | Infecté récent en tenue de sport | Poser des obstacles ; il s'épuise après son élan. |

Les profils spéciaux forment au plus 82 % d'une vague. La santé ne dépasse pas
+34 % ; c'est le nombre qui monte.

### 3.3 Règle de création d'un nouveau profil

Un profil n'entre dans le jeu que s'il répond « oui » aux quatre questions :

1. Peut-on dire **qui il était** en une phrase ?
2. Son effet vient-il d'un **équipement, d'un métier ou d'un état physique** ?
3. Le joueur dispose-t-il d'une **réponse par la position, le terrain ou le
   moment**, et pas seulement par plus de dégâts ?
4. Se **reconnaît-il à sa silhouette** au milieu de 700 autres ?

### 3.4 Harmonisation à faire

**[LIVRÉ, affichage seulement]** L'onglet des vestiges s'appelle
« VESTIGES » et la deuxième échelle d'exploration « Les routes » ;
« secteur » reste réservé à la cité. Les contacts de région portent dans le
guide les noms de D-17 quand le rôle est le même (Infecté protégé, Briseur,
Traqueur) ; profils, valeurs, identifiants et noms générés sont inchangés.
Le dossier des infectés dit que Hurleurs et Engorgés ne se forment que dans
les grandes masses, autour des cités. La fiche de la Manutentionnaire
s'accorde : « Une réfugiée ». Reste : audit complet Migration / Vague /
Assaut / Siège ; §6.2 et §7.9 disent encore « secteurs » pour la deuxième
échelle.

- Les contacts régionaux utilisent d'autres noms (« Agent protégé », « Ouvrier
  infecté », « Infecté mobile »). **[LIVRÉ]** Leurs profils et leurs valeurs
  sont gardés ; le guide affiche les noms de D-17 quand le rôle est le même :
  Infecté protégé, Briseur, Traqueur (`C.Clarity218Rules`, `src/core.js`).
- Hurleur et Engorgé n'existent pas en région. **[LIVRÉ]** Assumé
  dans la fiction : ils ne se forment que dans les grandes masses, donc autour
  des cités ; le dossier des infectés le dit.
- « Huit profils » ne figure plus que dans des documents historiques (§11, ligne 3).

### 3.5 Les abominations

**[LIVRÉ]** Le siège vertical contient déjà trois géants (`core.js`,
`vertical-siege176.js`) :

| Nom | Taille | Santé | Vitesse | Portée | Âge requis |
|---|---:|---:|---:|---:|---:|
| Porte-faille | 6 m | 700 | 1,1 m/s | 3 m | 7 |
| Porte-charniers | 12 m | 1 000 | 0,8 m/s | 4 m | 9 |
| Colosse de siège | 20 m | 1 500 | 0,6 m/s | 6 m | 11 |

Les âges suivent la convention 1 à 11 du §2.8 ; le code les note de 0 à 10.

Ils apparaissent à partir de la vague 25, tous les cinq assauts, selon l'âge
et le rempart construit, à **trois au plus**. Leurs attaques sont annoncées,
suivies d'une récupération, et ils ont des points faibles à la tête et aux
jambes. Un affût de précision leur est dédié.

**[DÉCISION]** Les abominations géantes font partie du jeu, à condition de
rester rares et cohérentes avec le ton. Cette décision **nuance le brief**,
qui écarte les « zombies fantaisistes transformés en boss » : elle l'encadre,
elle ne l'abolit pas.

Garde-fous :

1. **Rares.** Une abomination est un événement de fin de campagne, jamais un
   profil de vague ordinaire. Le plafond de trois présentes à la fois reste
   la règle, quel que soit leur type.
2. **Jamais seules.** Elles arrivent **dans** une horde et la rendent plus
   dangereuse ; elles ne la remplacent pas. Le nombre reste la menace.
3. **Annoncées.** On les voit venir de loin (§8.6) et elles portent un nom
   dans l'annonce du front.
4. **Battues par la position**, pas par l'usure : points faibles, affûts
   dédiés, terrain préparé, moment choisi.
5. **Inexpliquées.** Personne ne sait ce qu'elles sont. Aucun document ne le
   dit (§2.4). Les survivants constatent seulement qu'on n'en voit qu'au
   milieu des très grandes masses.
6. **Sobres.** Ni couleur vive, ni pouvoir, ni explosion. Une abomination est
   lourde, lente et abîmée.
7. **Elles laissent un problème.** Leur dépouille est un obstacle et une
   charge de corps considérable au pied du mur.

**[LIVRÉ], nouvelles campagnes** (`src/giant-roles219.js`, `C.GiantRoles219Rules`,
test `tests/giant-roles219.test.cjs`). Chacune a un rôle lisible dans le siège, tiré
de son nom ; points de vie, pas et coups sont inchangés, seul change ce qu'elle vise :

| Abomination | Rôle dans le siège | Réponse du joueur |
|---|---|---|
| Porte-faille | Ouvre : elle vise les portes et les pans déjà fissurés. | La ralentir avant le mur ; renforcer ou sacrifier la porte visée. |
| Porte-charniers | Élève : là où elle s'arrête, l'amas monte plus vite. | L'abattre loin du rempart ; brûler ou déblayer l'amas. |
| Colosse de siège | Franchit : elle menace directement le sommet d'un rempart de 12 à 24 m. | Affûts de précision, tir aux jambes, repli préparé. |

**[DÉCISION]** D'autres abominations s'ajoutent aux trois existantes, et
certaines **rôdent en région**, où elles menacent avant-postes et convois.

Trois nouvelles, validées, chacune avec un rôle que les trois premières
n'ont pas :

| Abomination | Où | Rôle | Réponse du joueur |
|---|---|---|---|
| **Comble-fossé** | Siège | Pousse devant elle corps et gravats : elle annule les fossés et les douves. | La stopper avant l'ouvrage ; recreuser au matin. |
| **Meneuse** | Région, puis siège | Les groupes sauvages s'agrègent autour d'elle : c'est le noyau d'une migration, visible de très loin. | L'abattre en région disperse la migration avant qu'elle atteigne la cité. |
| **Traîne-épave** | Région | Empêtrée dans des câbles et de la tôle qu'elle traîne ; elle barre les routes et renverse les véhicules légers. | La contourner, l'attirer hors de la route, ou l'abattre et dégager l'épave. |

Règles propres à la région :

- une abomination de région se **voit et s'entend de loin** : on choisit de
  l'affronter, on ne la découvre pas au détour d'un mur ;
- elle n'apparaît que dans les cantons éloignés, jamais aux abords d'une cité
  des premiers âges ;
- elle peut ruiner un poste, pas le prendre : seule une migration le fait ;
- la **Meneuse** relie les deux échelles : la tuer loin de la cité est la
  seule façon d'affaiblir une vague avant qu'elle n'arrive.

Toute nouvelle abomination passe les quatre questions du §3.3, sauf la
première : on ne sait pas qui elle était. C'est précisément ce qui la
distingue d'un infecté.

**Meneuse, première tranche livrée [LIVRÉ]**, nouvelles campagnes seulement
(`src/abominations217.js`, valeurs dans `C.Abominations217Rules`, test
`tests/abominations217.test.cjs`)

- À partir de la vague 12, une vague sur quatre est **menée**. Le choix
  dépend du numéro de vague et de la graine, sans tirage, et n'est jamais
  une vague de géants.
- Pendant la journée qui précède, une Meneuse se tient au bord de la carte,
  hors de portée des défenses : une Errante ordinaire, aux points de vie
  d'une Errante, immobile, signalée par un cercle sobre au sol et sur la
  carte réduite.
- Ce n'est pas elle qui est dangereuse, c'est le nombre qu'elle amène :
  **vivante au lancement de l'assaut, la vague compte 20 % d'infectés
  ordinaires de plus** ; **abattue avant, 12 % de moins**. Ni points de vie
  ni dégâts ne changent.
- Annonces à l'apparition, à l'alerte, à sa mort et à l'assaut ; ligne
  « Vague menée » dans le dossier de situation.

**Écart avec la feuille de route, assumé** : l'effet porte sur la vague qui
suit immédiatement l'élimination, pas sur la suivante. Ajouter ou retirer
des infectés en plein assaut casserait un contrôle de cohérence de la
sauvegarde, et cette section dit que tuer la Meneuse au loin est « la seule
façon d'affaiblir une vague avant qu'elle n'arrive ».

Réserves : équilibrage non joué. **Rien ne garde la Meneuse** et une sortie
de 13 s suffit à l'atteindre : un joueur attentif l'abattra presque
toujours, et la vague menée devient alors plus facile qu'une vague
ordinaire. Elle ne se défend pas tant qu'elle rassemble. Son poste n'est pas
vérifié contre le décor. Une cité étendue jusqu'au bord pourrait la tuer
avec ses défenses. Seule la sortie du Commandant a été vérifiée. Elle n'a
pas de silhouette propre et laisse une dépouille ordinaire. La lecture de
siège et l'annonce de migration donnent encore l'effectif avant l'écart.

**Deuxième tranche livrée [LIVRÉ]**

- Une **escorte** d'infectés ordinaires (types du plan, points de vie et
  dégâts inchangés) se tient immobile autour de la Meneuse : 6 à la
  première vague menée, 2 de plus à chaque suivante, 18 au plus et jamais
  plus de 8 % du plan. Elle est **prise sur l'effectif de la vague** :
  abattre l'escorte avant l'assaut réduit donc la vague.
- Elle se réveille si le Commandant approche à environ 8 m, si un tir passe
  à environ 5 m, si un membre est touché, ou si la Meneuse meurt. Dérangée,
  la Meneuse marche et frappe comme une Errante.
- Le poste est vérifié contre le décor : sol praticable et relié à la cité.
- L'annonce de migration et la lecture de siège donnent l'**effectif réel**
  (« 282 si la Meneuse vit, 207 si elle tombe »), la marée à l'horizon porte
  un repère MENEUSE, et la radio relaie la vague menée pendant une sortie.

Réserves de la deuxième tranche : équilibrage non joué. Une escorte
réveillée en plein jour marche sur la cité hors de l'assaut, une pression
diurne nouvelle. Une sortie bien armée reste une réponse fiable. Le réveil
ne tient pas compte de la ligne de vue.

**Troisième tranche livrée [LIVRÉ] : Comble-fossé et Traîne-épave**,
nouvelles campagnes seulement (module `abominationsSiege217`)

- Choix de la vague déterministe (numéro et graine), jamais une vague de
  géants ni une vague menée, jamais les deux ensemble ; trois abominations
  au plus à la fois.
- Aucune n'est ajoutée à la horde : une Errante déjà entrée le devient,
  avec ses points de vie, son pas et ses coups.
- **Comble-fossé** (vague 14, puis une sur 6, seulement si la cité a un
  fossé) : les corps tombés près d'elle comptent double dans les fossés et
  les douves. Abattue avant les ouvrages, elle n'a aucun effet.
- **Traîne-épave** (vague 18, puis une sur 7) : au contact d'un mur ou
  d'une porte, son épave ajoute 12 de charge de corps, une fois ; l'amas
  fait rampe plus tôt et se déblaie comme les corps.

Réserves : équilibrage non joué ; 12 de charge sur une porte peut ouvrir la
rampe dès le premier contact. La Traîne-épave est livrée au siège, alors que
cette section la place en région ; son épave n'est pas un objet de décor
déplacé. Pas de silhouette propre.

**Quatrième tranche livrée [LIVRÉ] : rôles des trois géants**, nouvelles campagnes seulement (`src/giant-roles219.js`, `C.GiantRoles219Rules`, `tests/giant-roles219.test.cjs`)

- **Porte-faille, ouvre** : quand elle choisit une cible, elle prend la porte ou l'ouvrage d'un pan déjà menacé le plus proche (100 m au plus). Sans porte ni pan fissuré, cible d'origine.
- **Porte-charniers, élève** : arrêtée contre un mur, chaque infecté abattu à moins de 5 m d'elle y pèse une fois de plus (charge de corps doublée), sur la même charge que lisent la rampe, l'amas et le déblaiement. Abattue loin du rempart : rien.
- **Colosse de siège, franchit** : elle marche sur le rempart de 12 à 24 m le plus proche.
- Points de vie, dégâts, pas, annonce et plafond de trois inchangés ; aucun tirage. Le rôle est annoncé une fois par géant et par ouvrage, marqué au sol (OUVRE, ÉLÈVE, FRANCHIT) et décrit dans la fiche « Rôles des géants », révélée à l'âge 7.

Réserves : équilibrage non joué. Une Porte-charniers au pied d'une porte double l'amas de toute la mêlée voisine ; la Porte-faille abrège la vie d'un pan déjà menacé. Le Colosse ne fait que choisir sa cible : il ne frappe pas le sommet ni la garnison. Le moteur garde son contournement : un géant bloqué par un autre ouvrage s'en prend d'abord à lui.

**Cinquième tranche livrée [LIVRÉ] : abominations de région**, nouvelles campagnes seulement (`src/region-abominations219.js`, `C.RegionAbominations219Rules`, `tests/region-abominations219.test.cjs`)

- Aucune n'est créée : le premier infecté d'une horde sauvage déjà présente en tient lieu, avec les points de vie d'un contact ordinaire. Jamais à moins de 6 km de D-17. Le choix de la horde se fait par hachage de la graine et de la vague, sans tirage ni flux de génération.
- **Meneuse de région** : au centre d'une migration lointaine, désignée pour la prochaine vague menée et annoncée avec sa direction et sa distance. Abattue en région avant le calme de cette vague, sa migration se disperse : pas de Meneuse au bord de la carte, pas de surcroît de 20 %, vague ordinaire. Sinon elle quitte la région et rassemble aux abords de D-17 comme avant.
- **Traîne-épave de région** : dans un attroupement lointain, à partir de la vague 10, une seule à la fois. À moins de 14 m, un véhicule léger (santé ≤ 130 : skate, vélo, moto) qui roule vers elle est arrêté net et prend 20 de dégâts, une fois ; un véhicule lourd est ralenti à 35 %. On peut toujours reculer ou la contourner. Abattue, son épave barre encore 6 m jusqu'à ce que le Commandant la dégage à pied (action « Dégager l'épave », à moins de 8 m). Pas d'autre avant 6 vagues.
- En sortie : cercle et nom sur place, repère au bord de l'écran avec la distance, annonce quand on l'entend (600 m).

Décision du 5 décembre 2026 : tuer la Meneuse en région rend la vague ordinaire ; cela n'applique pas la réduction de 12 % réservée à la Meneuse abattue au bord de la carte.

Réserves : jamais joué en vraie sortie. Atteindre le premier infecté d'une horde de 70 à 360 contacts à plus de 6 km est peut-être trop dur. La Traîne-épave ne ruine aucun convoi. Pas de silhouette propre.

**Suite livrée [LIVRÉ] : elles pèsent sur la carte.** La migration de la Meneuse marche vers D-17, en sortie comme hors sortie, et agrège les hordes à moins de 2 km, hors de vue, effectif conservé, 360 au plus ; sa vague reste ordinaire. Une Traîne-épave à moins de 2 km d'un avant-poste sans ravitaillement marche sur lui : annoncée au départ, puis à l'arrivée, elle le ruine en 120 s, sauf ravitaillement ou Commandant à moins de 400 m. La garnison survit et le poste se relève au dépôt. Un raid arrêté par l'eau peut ne jamais arriver.

**Suite livrée [LIVRÉ] : l'épave et les cartes** (nouvelles campagnes pour l'épave). Abattue, la Traîne-épave laisse un objet du décor : la caisse d'un fourgon, en travers de la route la plus proche. Elle arrête le pas, les véhicules, la vue et les balles : on la contourne ou on s'en couvre. Elle ne devient solide que lorsque son emprise est libre, pour n'enfermer personne. Elle se dégage à pied comme avant. La Meneuse, la Traîne-épave et l'épave sont portées sur l'atlas et la minicarte : depuis la cité, un arc (direction et distance de la fiche) ; en sortie, le point que la vue de région montre déjà.

Restent à faire : silhouettes propres (planches).

---

## 4. Les vivants hors de D-17

### 4.1 État livré et changement de cap

- **[LIVRÉ]** Le jeu 1.74.0 ne contient **aucune faction humaine hostile**.
  Les « camps hostiles » sont d'anciens camps occupés par des infectés ; les
  camps alliés réutilisent les relais existants. `LIVRAISON_1_60.md` et
  `NARRATIVE.md` formulent ce refus.
- **[DÉCISION]** Le monde accueillera désormais des communautés alliées
  discrètes **et** des groupes humains hostiles ou ambigus : pillards,
  cannibales et autres factions.

Cette décision **remplace** l'ancien refus. Elle ne remplace pas le brief :
les hordes restent la menace principale.

### 4.2 Principes non négociables

1. **Les humains sont peu nombreux.** Une faction compte des dizaines de
   personnes, jamais des centaines. Aucune ne peut assiéger D-17.
2. **Ils attaquent la chaîne, pas le mur.** Convois, fourgons, sites de
   récolte, relais, éclaireurs isolés. La cité ne tombe que par les hordes.
3. **Tout combat humain se paie trois fois** : en munitions, en bruit qui
   attire une migration, et en morts dont une partie se relève (§2.4).
4. **Chaque faction est reliée à une ressource et à un système existant.**
   Une faction sans lien mécanique n'entre pas dans le jeu.
5. **Toujours une issue sans tir** : troc, tribut, détour, dissuasion.
6. **Ton sobre.** Aucune complaisance, aucune scène gratuite. L'horreur des
   cannibales se lit dans des indices, pas dans un spectacle.
7. **Aucun survivant d'avant** (§2.6) ne réapparaît dans une faction.

### 4.3 Les factions

**[DÉCISION]** Les six factions ci-dessous sont validées.

| Faction | Qui ils sont | Ressource et système liés | Ce qu'ils font | Réponse du joueur |
|---|---|---|---|---|
| **Les Relais** (alliés) | Hameaux et écluses tenus par quelques familles : Les Granges, La Rive, Fontvieille. | Nourriture, eau, troc ; expéditions et routes de retour. | Échangent, hébergent une expédition, signalent une migration. | Entretenir la route, tenir parole, escorter. |
| **La Colonne** (neutre) | Convoi marchand itinérant, qui passe et repart. | Carburant, pièces, médicaments ; troc à taux variables. | Vend cher ce qui manque, achète les surplus, ne s'arrête jamais longtemps. | Stocker pour son passage ; protéger son étape. |
| **Les Rouleurs** (pillards) | Bande motorisée qui vit du carburant des autres. | Carburant ; fourgons, postes de secteur, expéditions. | Embuscades sur les routes, vol de cargaison, tribut exigé aux relais. | Escortes, routes sûres, dissuasion, ou tribut. |
| **La Garde de Saint-Roch** (autorité) | Reste d'une force publique : uniformes dépareillés, règlement intact. | Munitions, population ; lois et conscription (§8.5). | Réquisitionne, exige des recrues, offre une protection sous condition. | Coopérer et perdre de l'autonomie, ou refuser et perdre une route. |
| **Les Éteints** (secte) | Communauté convaincue que la lumière et le bruit appellent les morts. | Signature, énergie. | Sabotent générateurs et projecteurs isolés ; ne tuent pas. | Garder les installations, ou négocier une extinction partielle. |
| **La Tablée** (cannibales) | Hameau accueillant, trop bien nourri pour la saison. | Nourriture, population ; éclaireurs et petits groupes isolés. | Offrent le gîte, troquent une viande sans origine, font disparaître les isolés. | Lire les indices, ne jamais envoyer un isolé, rompre ou détruire. |

**[DÉCISION]** Quatre factions supplémentaires, validées :

| Faction | Qui ils sont | Ressource et système liés | Ce qu'ils font | Réponse du joueur |
|---|---|---|---|---|
| **Les Sans-Drapeau** (déserteurs) | Anciens soldats sans chaîne de commandement, bien armés, peu nombreux. | Munitions, armurerie. | Tiennent un pont ou un dépôt ; vendent leur protection ou la retirent. | Les payer, les contourner, les rallier, ou les déloger au prix fort. |
| **Les Bateliers** (communauté fluviale) | Familles vivant sur l'eau, hors d'atteinte des hordes. | Eau, poisson, transport ; hydrologie. | Transportent de lourdes charges par la rivière, loin des routes. | Tenir un quai ; garder le cours d'eau ouvert. |
| **La Fonderie** (récupérateurs) | Ouvriers retranchés dans une usine qu'ils démontent pièce à pièce. | Ferraille, machines ; grands ouvrages. | Fabriquent ce que la cité ne sait pas encore faire ; exigent de la nourriture. | Les nourrir régulièrement, ou perdre l'accès aux pièces. |
| **Les Enfants du Préau** | Des enfants et adolescents qui ont tenu seuls dans une école. | Population, moral, logements. | Se cachent, volent de la nourriture, ne font confiance à personne. | Gagner leur confiance par des actes ; aucun affrontement possible. |

Les Enfants du Préau ne sont jamais des adversaires : aucun combat, aucune
menace armée, aucune mise en danger montrée. Ils posent une seule question au
Commandant : ce qu'il fait d'une bouche de plus.

Remarque de cohérence : **les Éteints ont raison sur le fond**. La signature
attire réellement les hordes. C'est la faction qui commente le plus
directement la règle centrale du jeu.

### 4.4 Relations **[LIVRÉ]**

Cinq états par faction, sans jauge chiffrée affichée :

`Inconnue → Repérée → En contact → Entente | Tension → Hostile`

- Un état change par des **actes** (troc honoré, convoi attaqué, tribut
  refusé), jamais par un menu de diplomatie abstrait.
- Les états sont sauvegardés dans un module additif versionné.
- **Tirage par la graine [DÉCISION]** : une campagne compte **quatre à six
  factions sur les dix**, choisies et placées par la graine. Les Relais sont
  toujours présents. Deux campagnes n'ont pas les mêmes voisins, et la fiche
  de graine (§7.13) ne les révèle pas : on les découvre.
- **Campagnes existantes [DÉCISION]** : elles peuvent recevoir les factions
  par **activation volontaire** depuis le dépôt, avec migration additive,
  comme les extensions actuelles. La même règle vaut pour les lois, les
  districts, l'eau de cité et la filière des corps. Seuls le monde sans bord
  et le relief restent réservés aux nouvelles campagnes.

**[LIVRÉ]** (`src/factions219.js`, un fichier `src/faction-*219.js` par groupe.) Tirage par la graine, activation volontaire au dépôt et module sauvegardé sont en place. Les quatre voisins de troc utilisent Inconnue, Repérée, En contact, Entente et Tension (Fonderie seulement). La relation change par des actes : troc, ravitaillement, fret rendu, panier. L'oubli la refroidit. « Hostile » ne s'applique à aucun de ces quatre-là ; il vaut pour les groupes avec qui l'on peut se battre (`src/faction-combat219.js`), et une trêve se demande au dépôt. Rouleurs et Relais gardent leur règle d'origine (`src/factions217.js`).

### 4.5 Affrontements, destruction et ralliement **[DÉCISION]**

**Le combat contre des humains se joue au sol, et il est rare et coûteux.**

- Il arrive dans deux situations : une **embuscade** sur une route, ou
  l'**assaut d'un repaire** décidé par le joueur.
- Il est **bref et mortel** : peu d'adversaires, qui s'abritent, tirent juste
  et se replient. Aucun humain n'encaisse plus qu'un autre.
- Il se paie **trois fois** (§4.2) : munitions, bruit qui attire une
  migration, morts qui se relèvent des deux côtés.
- Il n'est jamais nécessaire pour avancer : chaque situation garde une issue
  sans tir.

**Une faction peut disparaître de deux façons.**

| Issue | Comment | Ce que la cité gagne | Ce que la cité perd |
|---|---|---|---|
| **Détruite** | Repaire pris et vidé | La route, le lieu, le stock sur place | Tout ce que la faction apportait : troc, transport, pièces, informations. Définitif. |
| **Ralliée** | Entente tenue dans la durée, puis une demande de la faction | Ses membres comme habitants, son lieu comme avant-poste, son savoir-faire | De la nourriture, des logements, parfois une loi imposée par l'accord |

- Une faction détruite ne revient pas. Son lieu reste, vide, et peut devenir
  un nid.
- Un ralliement n'est jamais offert : il se demande après des actes.
- Certaines factions ne se rallient pas : la Tablée ne peut être que tenue à
  distance ou détruite ; la Colonne ne s'arrête jamais.
- [LIVRÉ] Les Éteints n'entrent que dans une cité où l'extinction des feux est
  appliquée. Une campagne qui ne peut pas appliquer cette loi garde la lecture
  des faits. Abroger la loi rompt l'accord aussitôt.

### 4.6 Ce que les factions ne sont pas

- Pas une seconde horde : aucun assaut humain contre les enceintes.
- Pas un jeu de tir contre des humains : les rencontres armées sont brèves,
  rares et coûteuses.
- Pas une source de butin gratuit : détruire une faction supprime aussi ce
  qu'elle apportait.

### 4.7 Première tranche livrée **[LIVRÉ]**, nouvelles campagnes seulement

(`src/factions217.js`, valeurs dans `C.Factions217Rules`, test
`tests/factions217.test.cjs`)

Deux factions sur dix : **Les Rouleurs** (bande motorisée) et **Les Relais**
(Les Granges, La Rive, Fontvieille). Aucun hasard : tout suit le compteur de
retours chargés et le numéro de vague.

- **Relation** : une réputation entière par faction, montrée par les états
  de §4.4 (Inconnue, Repérée, En contact, Entente, Tension, Hostile), jamais
  par une jauge chiffrée. Seuls des actes la changent. Un relais ne devient
  jamais hostile.
- **Interception** : un fourgon d'expédition qui rentre avec au moins 20
  unités au coffre est repéré la première fois, puis barré tous les trois
  retours chargés. Les Rouleurs prennent 35 % du coffre, 24 unités au plus,
  carburant d'abord (50 % et 36 à l'état Hostile). Deux parades sans tir :
  deux fusiliers près du fourgon, ou un tribut de 6 carburant versé d'avance
  au dépôt. Personne ne tire, le fourgon n'est pas abîmé, le stock du dépôt
  n'est jamais touché.
- **Demande d'aide** : un relais demande de l'aide aux vagues 2, 5, 8…, en
  phase calme, pendant une vague. Un don pris au stock fait monter l'entente
  et rapporte, deux vagues plus tard, une contrepartie annoncée et plus
  petite que le don. Une demande ignorée fait baisser l'entente, sans autre
  sanction.
- Troisième parade : un avant-poste du côté par lequel le fourgon rentre
  (§7.14) ; le barrage n'a pas lieu et le tribut n'est pas consommé.
- Carte « Factions » dans le dossier de situation ; fiche et actions dans
  les opérations, groupe Région.

Réserves : jamais joué en partie réelle. L'escorte est sans doute trop
facile pour une grande cité (des fusiliers de garnison suffisent). Le tribut
est bon marché. « Entente » n'a encore aucun effet propre. Seul le fourgon
d'expédition local est concerné. Les factions n'ont aucune présence sur la
carte : ni lieu, ni silhouette, ni son.

**Deuxième tranche livrée [LIVRÉ]**

- **Repaires** : chaque faction tient un lieu régional déjà généré, choisi
  par une fonction pure du monde (Rouleurs : garage, casse, station-service
  ou entrepôt ; Relais : ferme, hameau ou longère), sans occupant infecté,
  ni remarquable ni avant-poste, à 1,2–4 km de D-17. Il ne se repère qu'en
  sortie, à 600 m, puis porte un repère en région et sur l'atlas.
- **Entente utile** : avec les Rouleurs, plus de barrage et un
  renseignement par vague contre 8 carburant (la prochaine vague menée, ou
  un lieu remarquable non repéré) ; elle s'entretient, sinon elle baisse.
  Avec les Relais, un échange par vague (16 bois contre 10 nourriture) et
  une recrue unique.
- **Escorte réelle** : seuls comptent les fusiliers hors des murs, le long
  du retour du fourgon ; la garnison des portes ne compte plus.
- **Assaut du repaire**, payé trois fois : aucun humain hostile n'est
  simulé, la garde est neutralisée par une section de 6 fusiliers au prix
  de 30 munitions, 2 fusiliers tués (3 si la bande est Hostile) et une
  signature +90 pendant 2 vagues. Gain : 20 carburant et plus de barrage.
  Perte définitive : tribut, renseignement et ralliement.
- **Ralliement** : demandé par les Rouleurs après 6 vagues d'Entente ; 40
  nourriture et 3 logements contre 3 fusiliers.
- **Tribut** indexé sur l'âge et les vagues, au plus 20 carburant.

Réserves : jamais joué en partie réelle. L'assaut est une opération résolue
à prix fixe, pas un combat joué. Les morts qui se relèvent ne sont pas
simulés. Aucune silhouette ni son de faction.

Suite : tirage par la graine, huit autres factions et combat au sol, ci-dessous.

**Voisins de troc [LIVRÉ], nouvelles campagnes ; anciennes campagnes sur activation volontaire au dépôt.** Chaque graine tire quatre à six factions ; Les Relais en sont toujours. La liste n'est jamais montrée : une faction se découvre par son passage ou à 600 m de son lieu, un site déjà généré, sans danger, à 1,2–6 km. **La Colonne** passe à la vague 3 puis toutes les quatre vagues et vend cher contre le surplus. **La Fonderie** échange des munitions contre ferraille et nourriture, et ferme si on l'oublie trois vagues. **Les Bateliers** rapportent bois et pierre en deux vagues, sauf l'hiver. **Les Enfants du Préau** prennent un peu de nourriture à un dépôt qui en a ; des paniers réguliers gagnent leur confiance, puis ils demandent à entrer. Ils ne travaillent pas, ne combattent pas et ne sont jamais des adversaires ; aucun enfant n'est montré. Les quatre factions armées ou ambiguës : ci-dessous.

**Factions armées ou ambiguës [LIVRÉ], nouvelles campagnes** (`src/faction-*219.js`). La Garde de Saint-Roch réquisitionne toutes les quatre vagues (munitions, vivres, un volontaire). Honorée, elle tient la route de son côté ; ignorée, elle la ferme aux véhicules, puis tire. La conscription la dispense du volontaire et conditionne son ralliement. Les Éteints abîment un générateur ou un éclairage isolé et non gardé, jamais une personne. Leur accord se lit sur les faits : moitié des éclairages au plus la nuit, bruit de la cité stable pour sa taille. La Tablée troque de la viande ; trois indices la font comprendre, un ouvrier seul hors des murs peut ne pas rentrer. Elle ne se rallie jamais. Les Sans-Drapeau protègent les fourgons de qui paie ; un premier contrat engage.

**Combat au sol [LIVRÉ]** (`src/faction-combat219.js`). Assaut décidé sur place avec quatre fusiliers, ou tir d'une faction hostile après sommation. Quatre à six défenseurs aux angles des murs, aux points de vie d'un fusilier ; ils visent, figent leur ligne, tirent, puis se replient. Le prix : munitions, hordes régionales attirées et signature accrue, morts dont une part se relève. Reculer, payer ou demander une trêve évite toujours le tir. Aucun humain n'attaque l'enceinte.

Un combat ne se fige pas : sans angle de tir, la section contourne le bâtiment ; si personne ne tire toujours, elle décroche et le lieu reste tenu. Une faction hostile n'ouvre pas le feu sur un Commandant qu'aucun angle ne voit. Limite : en coopération, l'invité ne voit pas les combattants.

---

## 5. La boucle et la carte de cohérence

### 5.1 La boucle à préserver **[LIVRÉ]**

`récolte → dépôt → construction → automatisation → fortification → horde → reconstruction`

Une journée de jeu suit quatre temps : **phase calme → alerte → assaut →
sécurisation**.

### 5.2 Ce que chaque système doit à la boucle

| Système | Étape servie | Reçoit | Produit | Règle d'or |
|---|---|---|---|---|
| Récolte et sac | Récolte | Gisements, vestiges, sites | Ressources portées | Rien n'est crédité avant l'arrivée au dépôt. |
| Dépôt et stockage | Dépôt | Ressources portées | Stock plafonné par ressource | Un stock plein ne gaspille rien : l'ouvrier garde son reliquat. |
| Chantiers | Construction | Stock engagé, travail | Structures | On finance, puis on construit physiquement. |
| Ouvriers et ordres | Automatisation | Nourriture, logement | Collecte, chantier, déblaiement | Un ordre déplace réellement quelqu'un. |
| Économie urbaine | Automatisation | Nourriture, logement, eau | Population, moral | La pénurie ralentit avant de tuer. |
| Énergie | Automatisation | Carburant | Défenses et industries alimentées | Les défenses passent avant le reste. |
| Enceintes et portes | Fortification | Bois, ferraille, pierre | Périmètres fermés | Une enceinte se juge à sa fermeture, pas à son nombre de murs. |
| Armurerie | Fortification | Ferraille, atelier | Armes, outils, montages | Tout est payé, porté et entretenu. |
| Escouades et spécialistes | Fortification | Nourriture, munitions, médicaments | Tir, soin, réparation | Personne ne ressuscite ni ne répare gratuitement. |
| Signature | Horde | Bâti, population, énergie | Taille des hordes | La cité ne devient jamais définitivement sûre. |
| Directeur de hordes | Horde | Signature, vague, difficulté | Fronts, effectifs, profils | Plus de monde et de fronts, pas plus de vie. |
| Pression des cadavres | Horde | Morts près des murs | Rampes, franchissements | Un mur seul ne suffit pas. |
| Crises et doctrines | Horde | Points d'analyse, événements | Choix à contrepartie | Chaque bonus s'achète une fois et se paie. |
| Réparation et déblaiement | Reconstruction | Matériaux, travail | Enceintes remises en état | Ce qui est détruit doit être rebâti, pas restauré. |
| Exploration | Récolte (au large) | Carburant, temps, risque | Ressources finies par lieu, recrues, récit | Chaque lieu s'épuise ; il faut aller plus loin, donc tenir plus de route. |
| Récit de D-17 | Toutes | Traces relevées sur place | Sens, pas de puissance | Lire ne rapporte rien ; aller voir, si. |

### 5.3 Test de cohérence d'une nouvelle fonctionnalité

Avant d'ajouter quoi que ce soit, répondre par écrit dans la spécification :

1. **Quelle étape de la boucle** sert-elle ?
2. **De quelle ressource existante** se nourrit-elle, et que rend-elle ?
3. **Fait-elle monter la signature**, ou a-t-elle une autre contrepartie ?
4. **Que voit le joueur au sol** quand elle agit ?
5. **Quel pilier de rang 1** renforce-t-elle (§1.3) ?
6. **À quel âge** apparaît-elle (§6) ?
7. **Quel fichier propriétaire** existant la porte, et quel test la couvre ?

Une fonctionnalité qui échoue aux questions 1, 2 ou 5 est refusée ou
reformulée.

### 5.4 Les sept ressources, plus une

| Ressource | Source principale | Débouché principal | Tension voulue |
|---|---|---|---|
| Bois | Forêts, vestiges | Logements, palissades | Abondant tôt, insuffisant tard. |
| Ferraille | Vestiges, sites | Acier, armes, réparations | Disputée entre murs et armes. |
| Pierre | Carrières | Béton, bâtiments lourds | Lourde à transporter. |
| Nourriture | Fermes, élevage, cueillette | Population, recrutement | Croît avec la cité. |
| Carburant | Sites, raffinerie | Énergie, véhicules | Convoité par les Rouleurs. |
| Munitions | Manufacture | Joueur, fusiliers, tourelles | Se vide en une nuit. |
| Médicaments | Clinique, ambulances | Soins | Rare par nature. |
| **Eau** | Pluie, berges, puits | Population, cultures, élevage, incendies | **[DÉCISION]** voir §7.3. |

---

## 6. Prise en main : les systèmes révélés par âge

### 6.1 Principe **[DÉCISION]**

Le jeu contient plus de systèmes qu'un nouveau joueur ne peut en lire. La
réponse n'est pas d'en retirer : c'est de **ne montrer que ceux de l'âge en
cours**.

Règles :

- La révélation porte sur **l'interface** (menus, onglets, raccourcis,
  objectifs). La simulation n'est jamais désactivée par un masquage.
- Chaque âge introduit **au plus trois systèmes**, chacun par un objectif
  court qui demande un geste réel.
- Une campagne chargée affiche tout ce que son âge **le plus haut atteint** a
  déjà ouvert : aucune sauvegarde ne perd un menu.
- Un réglage « Tout afficher » existe pour les joueurs expérimentés.
- Les âges acquis restent acquis après une perte **[LIVRÉ]**.

### 6.2 Table de révélation **[DÉCISION]**

| Âge | Nom | Systèmes révélés | Question posée au joueur |
|---:|---|---|---|
| 1 | Refuge | Récolte et sac, dépôt, chantier au sol, palissade, première horde | Vais-je tenir cette nuit ? |
| 2 | Camp fortifié | Ouvriers et ordres, caserne et fusiliers, générateur, portes et leurs trois modes | Qui travaille pendant que je me bats ? |
| 3 | Avant-poste | Acier, atelier et armurerie, clinique, secouristes et ingénieurs, pression des cadavres | Que se passe-t-il au pied de mon mur ? |
| 4 | Forteresse | Béton, manufacture de munitions, deuxième enceinte et diagnostic de fermeture, escouades, nuits noires | Où est-ce que je me replie ? |
| 5 | Ville | Tourelles lourdes, hôpital, logistique, doctrines et crises, **abords et secteurs** (échelles 1 et 2 de l'exploration), **eau de cité** | Qu'est-ce que je vais chercher dehors ? |
| 6 | Grande ville | Centrale et circuits, **districts**, territoires et fourgons, météo lisible | Qui commande quand je ne suis pas là ? |
| 7 | Métropole | Citadelle verticale et vue à la première personne, **région lointaine** (échelle 3), factions | Avec qui est-ce que je partage ce monde ? |
| 8 | Grande métropole | Services de grande capacité, **lois et rationnement** | Que suis-je prêt à imposer ? |
| 9 | Mégaville I | Grand ensemble fortifié, **sacrifice et reconquête** planifiés | Quel secteur puis-je perdre ? |
| 10 | Mégaville II | Tour de mégaville, complexe nourricier, **grands ouvrages** | Que laissera cette cité ? |
| 11 | Mégaville III | Réserve stratégique, croissance et survie continues | Jusqu'où ? |

**[DÉCISION]** Cette table ne porte que sur l'**interface**. Aucun prérequis
matériel, aucun coût et aucun seuil d'âge ne change : un système dont le
prérequis existant tombe plus tôt ou plus tard que sa ligne reste jouable
selon ses règles actuelles, et seul son menu attend l'âge indiqué.

### 6.3 La première heure

Objectif mesurable **[LIVRÉ pour la faisabilité, PROPOSITION pour le reste]** : un nouveau joueur, sans lire de texte
d'aide, doit en une heure avoir

1. récolté et déposé ;
2. financé et bâti un chantier ;
3. fermé une première enceinte de palissade avec une porte ;
4. survécu à trois vagues ;
5. recruté un ouvrier et vu la collecte s'automatiser.

Tout écran qui ne sert aucun de ces cinq points est masqué pendant l'âge 1.

**Mesure (décembre 2026)** : `tests/first-hour219.test.cjs` joue une campagne neuve
par les commandes du joueur, sans ressource ajoutée ni règle changée. Graine 17117,
difficulté standard, temps simulé : recruter 0 s, chantier 4 s, récolte 8 s, dépôt et
collecte automatique 11 s, enceinte fermée avec porte 53 s, trois vagues tenues à
18 min 04 s, cœur à 98 %. Graines 1 et 42 : trois vagues à 18 min 08 s et 19 min 38 s,
cœur à 57 % et 100 %. Sur les trois, les munitions sont à zéro à la fin de la vague 3.
Ce test prouve que les cinq points tiennent dans l'heure, pas qu'un nouveau joueur
les trouve seul : cela demande des parties humaines.

Le calme initial doit avoir **une seule valeur documentée par scénario et par
difficulté**, lue dans `src/core.js` (§11, point 4).

### 6.4 Première tranche livrée **[LIVRÉ]**

Une première tranche de la révélation par âge est en place. Elle masque
**douze entrées de menu** au début d'une campagne et les rouvre avec l'âge.

| Menu masqué | S'ouvre à l'âge |
|---|---:|
| Fusiliers, point de ralliement, dossier de l'équipe | 2 (Camp fortifié) |
| Spécialistes, sorties, siège et secours, entretien des lignes | 3 (Avant-poste) |
| Sections de fusiliers, logistique | 4 (Forteresse) |
| Bulletin météo | 5 (Ville) |
| Quartiers | 6 (Grande ville) |

- **Où** : table et module dans `src/age-reveal.js`, test
  `tests/age-reveal.test.cjs`. La table est une donnée de présentation : elle
  reste hors de `src/core.js`, qu'aucune règle ne lit pour elle.
- **Comment** : le module pose un attribut sur des contrôles existants. Il ne
  lit ni n'écrit aucun stock, aucune règle, aucun tirage, aucune sauvegarde.
- **Réglage** : « Afficher tous les menus dès le début », dans les
  paramètres, avec le rappel de ce que l'âge suivant ouvrira.
- **Campagnes chargées** : l'âge ne redescend jamais ; une campagne avancée
  retrouve tous ses menus.
- Les fusiliers et les spécialistes suivent le **prérequis réel** de leur
  recrutement, lu dans les données.

Écarts volontaires avec la table du §6.2, par prudence :

- Les **doctrines** restent visibles dès l'âge 1 : un objectif du début
  demande d'en lancer une.
- La **carte**, l'**exploration**, les **préparatifs**, le **journal**, les
  **secteurs** et le **catalogue de construction** ne sont jamais masqués.
- Les sorties s'ouvrent à l'âge 3 plutôt qu'à l'âge 5 : elles servent tôt.
- Les opérations, l'armurerie, l'élevage, la citadelle verticale et la
  coopération ne sont **pas encore** concernés.

Limites connues :

- Les **raccourcis clavier** des systèmes masqués restent actifs.
- Les parcours **automatisés** et l'atelier auteur gardent l'interface
  complète, pour ne pas fausser les contrôles existants ; `?agereveal=1`
  force le masquage.
- Aucun objectif nouveau n'accompagne encore l'ouverture d'un menu.

---

## 7. Les systèmes, un par un

Chaque fiche donne la règle, l'état livré et la direction. Les fichiers
propriétaires sont ceux à étendre ; ne pas créer de propriétaire concurrent.

### 7.1 Récolte, sac et dépôt **[LIVRÉ]**

- Sac unique partagé entre colis, ballots et cargaisons : 36 pour le
  Commandant, 32 à 44 selon la relève ; ceinture de 8 objets.
- Stockage : 500 au centre, +600 par entrepôt, +600 par réserve d'étage.
  Démontage remboursé à 0,4.
- Propriétaires : `game.js`, `loadout129.js`, `fieldcraft.js`, `core.js`.
- **Direction** : conserver tel quel. C'est le geste fondateur de l'âge 1.

### 7.2 Chantiers, routes et bâti **[LIVRÉ]**

- 91 modèles urbains, 21 ensembles métriques, trois générations de murs
  améliorables sans perdre position ni intégrité.
- Les routes avancées accélèrent aussi les infectés.
- Propriétaires : `core.js`, `game.js`, `settlement-plans.js`.
- **Direction** : le principe « une route sert aussi l'ennemi » est exemplaire
  et doit inspirer chaque confort tardif.

### 7.3 Eau : une ressource de cité **[DÉCISION]**

État livré : quatre réserves séparées, aux débits différents.

| Réserve | Capacité | Rôle actuel |
|---|---:|---|
| Citernes anti-incendie | 120 | Incendies (Siege 1.3) |
| Seau du joueur | 8 | Transport manuel |
| Abreuvoirs | 40 | Élevage |
| Tonneaux de pluie | 24 | Collecte (0,06/s sous la pluie) |

Direction :

- L'**eau** devient la huitième ressource de cité, avec **une seule unité**
  commune aux quatre réserves.
- **Pas de jauge de soif** pour le joueur ni pour les unités.
- **Sources** : pluie (tonneaux), berges (seau, puis pompe), puits et château
  d'eau aux âges suivants.
- **Débouchés** : population, cultures, élevage, incendies, clinique.
- **Pénurie [DÉCISION]**, en trois temps :
  1. **Ralentir** : rendement des fermes et moral en baisse ; incendies plus
     difficiles à éteindre.
  2. **Faire partir** : des habitants quittent la cité.
  3. **Tuer** : si la pénurie dure, les plus fragiles meurent, **dans les
     murs**, avec le risque de réanimation ordinaire (§2.4).
  Chaque temps est annoncé avant d'arriver ; la mort n'est jamais une
  surprise.
- **Lien avec la météo** : une suite de fronts secs devient une vraie menace
  de gouverneur.
- **Lien avec la fiction** : la coupure d'eau ouvre la chronologie (§2.3).
- Les quatre réserves restent des objets distincts ; seul leur contenu est
  unifié. Migration de sauvegarde additive et testée.
- Propriétaires à étendre : `core.js` (`Siege`), `husbandry191.js`,
  `campaign-water214.js`, `weather193.js`, `urban.js`.

#### Première tranche livrée **[LIVRÉ]**

- **La population boit.** À partir de l'âge Ville, chaque habitant puise dans
  les **citernes existantes** : 0,004 unité par seconde et par personne, soit
  12 unités par minute pour 50 habitants.
- **Une seule réserve.** Ce sont les citernes des incendies : l'eau bue
  n'éteint plus un foyer. Aucune eau n'est créée ; la pompe (électricité et
  carburant) et la pluie restent les seuls apports.
- **Pénurie, premier temps seulement.** Citernes vides : 180 s de délai,
  annoncé. Ensuite le moral baisse de 0,35 par seconde, la moitié de la
  famine. Le retour de l'eau l'arrête aussitôt.
- **Nouvelles campagnes** : suivies d'office. **Campagnes existantes** :
  inchangées jusqu'à une activation volontaire, au dépôt, sans coût.
- **Avant la Ville** : aucun besoin, aucune consommation.
- Fiche « Eau de la cité » dans les dossiers du carnet : réserve, besoin par
  minute, autonomie sans apport.
- Valeurs dans `C.CityWater215Rules` (`src/core.js`), module
  `src/city-water215.js`, test `tests/city-water215.test.cjs`. État
  sauvegardé comme module additif, sans changer la version de sauvegarde.

Les suites annoncées ici (temps de la pénurie, débouchés, puits, réseau, unité
commune, saisons) sont livrées : voir les tranches suivantes et le §7.10.

Ces valeurs n'ont été éprouvées par aucune campagne humaine.

#### Deuxième tranche livrée **[LIVRÉ]**

- **Pénurie, deuxième temps : les départs.** Après 7 min de citernes vides,
  la cité l'annonce ; à 10 min, un ouvrier sans affectation quitte la cité,
  puis un autre toutes les 2 min, six au plus. Ni le dernier ouvrier, ni un
  résident nommé, ni un habitant affecté ne partent. Un départ n'est pas une
  perte au combat.
- **Pénurie, troisième temps : les morts.** À 18 min, la cité l'annonce ; à
  21 min, le plus affaibli meurt dans les murs, puis un autre toutes les
  3 min, par le chemin de mort ordinaire. Les départs cessent alors. Le
  Commandant et le dernier ouvrier sont épargnés.
- **Le retour de l'eau arrête tout aussitôt** et réarme les seuils. Une
  reprise ne rejoue ni annonce, ni départ, ni mort.
- La fiche « Eau de la cité » indique le temps en cours, l'échéance suivante
  et les pertes dues à l'eau.
- L'état de la première tranche, s'il figure dans une sauvegarde, est
  accepté et converti sans effet rétroactif.

**Deuxième tranche [LIVRÉ]** (`src/age-reveal.js` table v2,
`src/age-goals218.js`, tests `age-reveal` et `age-goals218`).

- **Fiches d'opérations** : une fiche dont le système est encore fermé
  quitte la liste des opérations et y revient à l'âge lu dans ses règles :
  Corps et salubrité et Avant-postes (âge 3), Eau de la cité (âge 5), Lois
  de la cité (âge 8), Grands ouvrages (âge 10). Une fiche déjà ouverte reste
  lisible.
- **Districts et circuits** : la liste des districts attend l'âge 6. Le
  réglage des circuits électriques aussi, sauf si la cité a déjà une
  batterie : il s'ouvre alors tout de suite (décision du 5 décembre 2026 :
  on ne retire jamais un contrôle utile). Le constat de fermeture, la ligne
  de repli, les batteries et la lecture d'énergie restent visibles.
- **Raccourcis** : la touche d'un système masqué est retenue avec un rappel
  (G et T : ralliement, âge 2 ; K : entretien des lignes, âge 3 ; 4-5-6 :
  sections, âge 4). La touche V n'est jamais retenue.
- **Objectifs d'âge**, nouvelles campagnes seulement : chaque menu ouvert
  vient avec un objectif court tenu par un geste réel (recruter, poser un
  ralliement, choisir une section, ouvrir le menu). Trois au plus par âge,
  proposés jusqu'à un âge après le leur. Aucune récompense ni pénalité. Le
  premier, dès le Refuge, demande de recruter un ouvrier (§6.3).
- Écarts volontaires : Armurerie, Citadelle verticale, Factions, Radio et
  consignes, Repli et secteurs, Météo et Récupérateurs de pluie ne sont
  jamais masqués ; la coopération se règle hors partie.
- Limites : les options masquées d'une liste déroulante restent visibles
  sous Safari ; ouvrir le menu suffit à tenir la plupart des objectifs ; pas
  d'activation sur une campagne ancienne ; le §6.3 n'est pas vérifié écran
  par écran.

**Dépouilles [LIVRÉ]** : dans les nouvelles campagnes, les morts de soif
laissent un corps dans les murs, avec le risque de réanimation ordinaire
(§2.4). Le système vaut pour toute unité qui meurt dans la cité
(§8.7).

Le moral tombe à zéro vers 7 à 8 min de pénurie, bien avant les premiers
départs : cet enchaînement n'a pas été observé en partie.

#### Troisième tranche livrée **[LIVRÉ]**

Nouvelles campagnes seulement (`src/city-water219.js`, valeurs dans
`C.CityWater219Rules`, test `tests/city-water219.test.cjs`). Fiche « Puits et
usages de l'eau », révélée à l'âge Ville.

- **Débouchés.** Après la population, les **soins** (clinique, hôpitaux en
  service : 0,6 unité par minute chacun) puis les **cultures** (tout bâtiment
  qui produit réellement de la nourriture — alimenté, approvisionné, avec de
  la place en stock ; arrêté, il ne boit pas et ne déplace pas le prix du
  rationnement : 0,05 unité d'eau par unité de nourriture,
  soit 1,3 par minute pour une ferme protégée) puisent dans les citernes.
  Les incendies prennent ce qui reste.
- **Ralentir.** Mal servis, les soins et le rendement des cultures baissent en
  proportion, jusqu'à 50 %. Une annonce au manque, une au retour durable.
- **Puits.** Décidé au dépôt, chantier de 2 min, puis 3,6 unités par minute
  versées dans les citernes, sans courant ni carburant et jamais au-delà de
  leur capacité. Un puits aux âges 4 et 5, deux aux âges 6 et 7, trois aux
  âges 8 et 9, quatre ensuite. Le n-ième coûte n fois 60 pierre, 30 ferraille,
  20 bois. L'eau des puits est versée avant que la population boive : même
  citernes vides, elle sert la population d'abord, puis les soins, puis les
  cultures.
- **Une seule unité.** La fiche additionne citernes, seau, abreuvoirs et
  tonneaux. Le seau se verse désormais dans les citernes, au dépôt ou près
  d'une citerne, sans perte. Les quatre réserves restent des objets distincts.
- **Départs.** Faute d'ouvrier disponible, un autre habitant sans affectation
  ni nom part à son tour, le dernier arrivé d'abord, jamais le dernier de son
  métier.
- **Saisons.** Le module accepte un facteur sur l'apport des puits et sur les
  besoins des soins et des cultures (`g.cityWater219.seasonal`), borné de
  0,25 à 2.

Écarts et réserves :

- **L'élevage n'est pas un débouché automatique** : les enclos sont en région
  (voir la quatrième tranche pour le transport de l'eau).
- **Aucune migration de contenu** : les réserves s'échangeaient déjà à 1 pour
  1 ; seuls le compte commun et le retour du seau aux citernes sont nouveaux.
- Lien avec les saisons : §7.10.
- Campagnes existantes : inchangées, sauf décision au dépôt (§11.3, « Nouveautés »).
- Ces valeurs n'ont été éprouvées par aucune campagne humaine.

#### Quatrième tranche livrée **[LIVRÉ]** : l'eau a des lieux

- **Puits posés sur la carte.** La place se choisit au clic depuis le dépôt et se paie à la pose. La horde abat un puits comme un grand ouvrage ; il cesse de verser, garde sa place et se relève. Les puits d'une ancienne sauvegarde gardent leur débit ; leur donner une place est gratuit et facultatif.
- **Réseau, une seule règle** (campagnes neuves, ou suite de l'eau ouverte par « Nouveautés ») : à plus de 20 cases d'un puits debout, d'une citerne ou du château d'eau, une culture ou un bâtiment de soins ne reçoit que la moitié de son eau. L'eau non livrée reste aux citernes. Une goutte barrée marque le bâtiment.
- **Élevage.** Rien ne se transporte à distance : au dépôt, le véhicule charge des bidons aux citernes et les vide dans l'abreuvoir, garé près de l'enclos. Véhicule détruit, eau perdue.
- **L'eau se voit.** Citernes et château d'eau montrent leur niveau réel, les puits leur débit de saison, avec le ciel, la pluie et le gel, vus de dessus comme de la citadelle. Le château d'eau a sa silhouette propre : pieds de béton, conduite, cuve rivetée et dôme.

Réserves : trajet complet vers un enclos non joué ; équilibrage jamais éprouvé en partie longue ; un puits réserve sa place mais n'arrête personne, comme les grands ouvrages.

**Eau par la route et ruptures [LIVRÉ], nouvelles campagnes.** Les bidons d'un véhicule garé à 8 m au plus se remplissent à une berge d'eau douce de la région, sauf gel, et se vident dans les citernes au dépôt, sans perte ; ce qui n'entre pas reste à bord. Un puits, une citerne ou un château d'eau détruit fuit deux minutes : flaque visible du dessus et en vue FPS, trait vers les bâtiments qu'il laisse à demi-eau, avis et ligne « Rupture ». La fuite montre la perte, elle n'en ajoute pas.

### 7.4 Économie urbaine, énergie et signature **[LIVRÉ]**

- Consommation de 0,0065 nourriture/s par habitant ; une ferme donne 0,42/s.
- Sous 20 % de moral, les unités tombent à 82 % de leur vitesse.
- Énergie servie par priorité : défenses, clinique, industries.
- Signature = score du bâti + 2 × population + 2 × consommation électrique
  + 0,35 × nombre de structures. Effet : jusqu'à +80 % d'effectif.
- Propriétaires : `urban.js`, `power-grid.js`, `power-network173.js`,
  `vertical-network179.js`, `core.js`.
- **Habitants visibles et nommés [DÉCISION, première tranche LIVRÉE]** :
  - On **voit** les habitants circuler, travailler, puis se réfugier pendant
    l'assaut. C'est un dessin de la population réelle, pas une seconde
    simulation : aucun besoin individuel, aucune jauge par personne.
  - **Une douzaine de figures nommées** à la fois, chacune avec un métier.
    Leurs pertes entrent au registre, avec celles des compagnons.
  - Une figure nommée peut être **promue responsable de district** (§8.2)
    quand les quatre compagnons ne suffisent plus. Elle n'a pas d'arc
    narratif : c'est ce qui la distingue d'un compagnon.
  - Quand une figure meurt, une autre émerge de la population : la douzaine
    se renouvelle, les noms perdus restent au registre.
  - Un district perdu se lit dans la rue : des gens fuient vers l'enceinte
    intérieure.
  - Les prénoms viennent de la liste épicène existante ; aucun habitant
    nommé n'est l'un de « ceux d'avant » (§2.6).
- **Direction** : expliquer au joueur **une seule** lecture de l'énergie. Le
  ratio global devient l'indicateur de cité ; les circuits en sont le détail,
  révélé à l'âge 6. La signature doit être **visible et expliquée** dès
  l'âge 3 : c'est la règle la plus importante et la moins lisible du jeu.

**Habitants, première tranche livrée** (`src/citizens218.js`,
`C.Citizens218Rules`, `tests/citizens218.test.cjs`), nouvelles campagnes
seulement. Douze **figures nommées** sont des unités réelles de la cité :
prénom épicène et métier dérivés de la graine et de l'identifiant d'unité,
sans tirage. Une figure tuée ou partie entre au **registre des pertes** ;
une autre unité sort du rang ; un nom perdu n'est jamais redonné. Des
**silhouettes de rue**, une par habitant, 40 au plus (16 en qualité légère),
vont du logis au travail et à la place du dépôt, rentrent à l'alerte, et
fuient vers le dépôt quand leur côté de la cité est perdu. C'est un dessin :
ni besoin, ni jauge, ni collision. Les 36 prénoms épicènes et les métiers
sont ceux de `C.Citizens218Rules.data`, retenus le 5 décembre 2026. Restent à
faire : promotion en responsable de district (§8.2), pertes des compagnons
au registre (§2.7), fuite vers l'enceinte intérieure réelle, silhouettes en
vue à la première personne, activation des anciennes campagnes.

**Une seule lecture de l'énergie [LIVRÉ en partie]** : le panneau du réseau
s'ouvre sur « ÉNERGIE DE LA CITÉ : n % de la demande servie », le ratio du
bandeau ; batteries et circuits en sont le détail, et le réglage des
circuits attend l'âge 6 ou la première batterie.

### 7.5 Enceintes, portes et cadavres **[LIVRÉ]**

- Portes : automatique (alliés), ouverte (tous), verrouillée (personne). Une
  fermeture occupée est refusée.
- Une enceinte n'est « fermée » que si le centre est inatteignable depuis
  l'extérieur.
- Cadavres : +1 par mort ordinaire, +2,2 protégé, +3,4 Engorgé. Érosion de
  0,012/s ; un ouvrier déblaie 0,9/s.
- Propriétaires : `tactics.js`, `game.js`, `barricades134.js`,
  `fortification-pack.js`, `vertical-siege176.js`.
- **Direction** : voir §8.1.

### 7.6 Hordes **[LIVRÉ]**

- Effectif : `10 + 5v + 2,35 × v^1,62`, multiplié par la difficulté et
  l'attraction.
- Un front de plus tous les trois niveaux, quatre au plus. 720 infectés
  simultanés au plus.
- Huit migrations types, dont la tenaille (vague 10) et le débordement
  (vague 13). Nuits noires aux vagues 4, 7, 10, puis toutes les trois.
- Propriétaires : `game.js`, `core.js`, `battlefield.js`, `nightwatch.js`.
- **Jour et nuit [DÉCISION]** : la nuit reste le temps de l'assaut. Mais une
  migration peut arriver **de jour**, rarement : chantiers ouverts, ouvriers
  dehors, portes en mode automatique. Un assaut de jour est moins nombreux et
  mieux visible ; il frappe une cité qui ne l'attendait pas. Il apparaît
  **dès la Forteresse (âge 4)**, pour environ **un assaut sur six**, et
  **jamais deux de suite**. Il s'annonce
  comme les autres (§8.6) : rare ne veut pas dire sans préavis.

### 7.7 Ouvriers, escouades, spécialistes **[LIVRÉ]**

- Cinq ordres d'ouvriers : automatique, récolte, chantier, déblaiement, repli.
- Trois sections : Alpha, Bravo, Charlie.
- Secouriste : 6 PV/s. Ingénieur : 14 PV/s. Tous deux consomment.
- **Direction de vocabulaire [PROPOSITION]** : « spécialiste » désigne
  uniquement le secouriste et l'ingénieur. Les affectations temporaires
  (pompier, analyste, agent de quartier, récupération) s'appellent
  **détachements**. Les programmes de `frontier-specialists.js` s'appellent
  **programmes**. **[LIVRÉ en partie]** « Détachements » remplace
  « affectations spéciales » dans l'entretien des lignes ; le dossier
  d'équipe précise « spécialistes (secouriste et ingénieur) ». `frontier-specialists.js`
  n'affiche aucun nom de groupe : rien n'y emploie encore « programmes ».

### 7.8 Armurerie et équipement **[LIVRÉ]**

- Fabrication : 4 s + 1 s par kilogramme arrondi. Tout se paie, se porte et
  s'use.
- Propriétaires : `arsenal134.js`, `night-gear.js`, `interventions134.js`.
- **Direction** : chaque nouvel objet doit offrir un **compromis** (vitesse
  contre masse, impact contre matériaux), jamais une simple amélioration.

### 7.9 Exploration en trois échelles **[DÉCISION]**

État livré : cinq couches nées à des versions différentes. Aucune n'est
supprimée ; chacune est rangée dans une échelle.

| Échelle | Ce que voit le joueur | Couches rangées ici | Âge | Ce qu'elle rapporte à la cité |
|---|---|---|---:|---|
| **1. Les abords** | À pied depuis la porte, retour avant la nuit | Sorties 1.1, six quartiers, vestiges, cueillette, chasse et pêche | 1–5 | Ressources de tous les jours, traces du récit. |
| **2. Les secteurs** | Postes tenus et lignes de fourgons | Territoires 1.2 (6 secteurs), expéditions 1.13 (12 destinations) | 5–6 | Flux régulier, réserves finies, routes à garder. |
| **3. La région** | Carte lointaine, voyages de plusieurs jours | Monde régional G4 à G11, opérations de campagne (15), codex | 7+ | Recrues, sites rares, factions, grands ouvrages. |

Rythme **[DÉCISION]** :

- **Entre deux vagues** : l'échelle 1 se joue dans la phase calme, retour
  avant l'alerte. C'est l'exploration des âges 1 à 4.
- **Pendant les vagues** : les échelles 2 et 3 supposent une cité capable de
  tenir sans le Commandant (§7.15). C'est l'exploration des âges 5 et
  suivants.

Règles de cohérence :

- **Une seule carte**, avec trois niveaux de zoom, et un seul vocabulaire.
- Chaque sortie répond à un **besoin de la cité** affiché au départ : un
  chantier bloqué, une réserve basse, une route coupée.
- Chaque lieu est **fini** et ne se régénère pas ; le monde, lui, n'a pas de
  bord (§7.13). Aller plus loin coûte plus de carburant et plus de route à
  tenir : à terme, la cité doit produire ce qu'il devient trop cher d'aller
  chercher.
- Les six quartiers reçoivent une **position fixe** par rapport aux villes
  nommées, pour relier la carte locale à la carte régionale.
- Les versions de génération, flux aléatoires et identifiants restent ceux
  des campagnes existantes.
- Propriétaires : `frontier-*.js`, `expeditions.js`, `exploration-125.js`,
  `campaign-pack.js`, `field-atlas*.js`, `return-routes.js`.

#### Première tranche livrée **[LIVRÉ]**

Le carnet affiche, en tête des dossiers « Sur le terrain » :

- les **besoins de la cité** : eau en pénurie, munitions sous une salve,
  chantiers financés en attente, logements pleins, et les trois réserves les
  plus basses par rapport à leur plafond ;
- **où aller** : les trois échelles avec leurs entrées existantes, ouvertes
  par leurs onglets et fiches d'origine.

| Échelle | Entrées rangées |
|---|---|
| Les abords | Sorties, vestiges des six secteurs, plan de D-17, cueillette, chasse et pêche, trajets et récupération |
| Les secteurs | Quartiers et fourgons, expéditions et voiture |
| La région | Carte et exploration, voyages lointains, monde et relais, opérations de campagne |

- Une entrée voilée par l'âge n'est pas proposée. Le bilan de départ cite
  les mêmes besoins.
- Module `src/exploration-scales.js`, test
  `tests/exploration-scales.test.cjs`. Présentation seulement : aucun stock,
  tirage, règle ni état sauvegardé.
- Les réserves sont classées par taux de remplissage, sans seuil propre.
  « Munitions sous une salve » compare le stock au coût d'un tir de toutes
  les défenses et de tous les fusiliers : c'est le seul critère construit
  pour cette tranche.

**Une seule carte, trois échelles [LIVRÉ], toutes campagnes.** L'atlas porte une barre « La cité et ses abords / Les routes / La région ». L'échelle se lit dans le zoom : molette, pincement, boutons, touches 1, 2, 4, Page précédente et Page suivante passent de l'une à l'autre sans changer de carte. Sous la carte, chaque échelle montre ses besoins, ses lieux connus et ses dangers connus, avec « Centrer » quand la position est connue. Un anneau doré marque un lieu qui répond à un besoin, un triangle rouge un danger connu.

| Échelle | Lieux | Dangers |
|---|---|---|
| La cité et ses abords | gisements, vestiges, cueillette, gibier | fronts en alerte et à l'assaut, secteurs menacés, disputés ou perdus |
| Les routes | avant-postes, convois, relais, quartiers, haltes | routes coupées ou menacées, quartiers disputés ou perdus |
| La région | repère choisi, factions rencontrées, sites repérés, villes nommées | factions hostiles, migration annoncée, lieux notés dangereux |

La feuille de D-17 (M) se dézoome vers cette carte, et chaque échelle du carnet y mène. Aucun contrôle retiré ; « secteur » ne désigne plus que la cité. Module `src/one-map219.js`, présentation seule. Réserves : avant-postes, convois, routes coupées, factions et migration vérifiés par tests, pas joués ; le triangle d'une route coupée est posé sur le lieu desservi, pas sur le tronçon ; la première ouverture construit la région (environ 3 s).

#### Deuxième tranche livrée **[LIVRÉ]**

- **Un besoin, des lieux.** Sous chaque besoin de réserve, le carnet nomme
  les lieux connus qui en détiennent encore, au plus deux par échelle, du
  plus proche au plus lointain : nom, sorte de lieu, échelle, reste, cap et
  distance depuis le centre de D-17, bouton vers l'onglet ou la fiche
  d'origine. Un lieu vidé disparaît ; un lieu voilé par l'âge n'est ni
  proposé ni nommé. Sans lieu : « Aucune source connue : explorer plus
  loin. » L'eau renvoie à l'enceinte.
- **Vocabulaire unique des lieux** : gisement, vestige, cueillette,
  **quartier** (les six territoires), **halte d'expédition** (les douze
  destinations), site régional.
- **Une seule carte.** Les six quartiers et les douze haltes avaient déjà
  une position régionale : ils tiennent dans le carré de 128 m de D-17.
  Chacun reçoit un cap et une distance fixes depuis le centre et la ville
  nommée la plus proche. L'atlas les dessine au zoom de la cité (losange :
  quartier ; carré : halte repérée) ; un volet sous la carte les liste et
  cadre la vue.
- Module `src/exploration-needs217.js`, test
  `tests/exploration-needs217.test.cjs`. Présentation seulement, toutes
  campagnes : aucun stock, tirage, règle ni état sauvegardé.

Réserves : les sites régionaux ne sont relus que si la carte régionale a
déjà été dessinée dans la session (la construire coûte environ 4 s) ; cette
partie n'a pas été jouée. Chasse et pêche ne sont pas reliées. Les distances
sont à vol d'oiseau, sans durée ni carburant. **[DÉCISION]** L'entrée « Expéditions et
voiture » est voilée jusqu'à l'âge 5, comme les quartiers : les haltes
d'expédition ne sont plus proposées avant.

**Chasse et pêche comme sources [LIVRÉ]** : pour le besoin de nourriture, le carnet propose le gibier vivant, les dépouilles à préparer et les poissons à portée, à moins de 60 m du Commandant, comptés à ce que l'espèce donne encore. Seulement dehors ; le bouton ouvre « Chasse et pêche ». Présentation seule. Réserve : depuis la cité, rien n'est proposé.

« Les routes » ont leur fiche, « Routes et véhicules », ouverte depuis la carte de la deuxième échelle.

Le besoin « route coupée » et la durée de trajet sont livrés (« Territoires et routes »).

### 7.10 Météo, élevage, cueillette **[LIVRÉ]**

- Six fronts de quatre minutes ; la tendance suivante se lit dans les
  90 dernières secondes.
- **Ciel visible [LIVRÉ]** : soleil, nuages, pluie, sol mouillé et brume suivent
  l'heure et ces fronts dans toutes les vues, sans changer une règle
  ([ATMOSPHERE_219.md](ATMOSPHERE_219.md)).
- Élevage : enclos de 3 × 3 m, huit enclos de quatre animaux au plus.
- Cueillette : 16 espèces.
- **Saisons longues [DÉCISION]** : quatre saisons se succèdent sur la durée
  d'une campagne, par-dessus les fronts météo existants.

  | Saison | Ce qu'elle change | Systèmes touchés |
  |---|---|---|
  | Printemps | Crues, sols détrempés | Rivières, cuvettes, routes basses, fossés qui se remplissent |
  | Été | Sécheresse, incendies | Eau de cité, fermes, feu, bûchers |
  | Automne | Boue, brouillard | Véhicules, convois, préavis des hordes |
  | Hiver | Gel, nuits longues | Cultures à l'arrêt, eau gelée, corps conservés plus longtemps, assauts plus longs |

  - Une saison change la **question logistique** du moment, pas les règles.
  - Elle s'annonce : le joueur prépare l'hiver, il ne le subit pas.
  - **[DÉCISION]** Une saison se **compte en assauts** : « encore deux nuits
    avant l'hiver ». **[LIVRÉ]** Six assauts par saison
    (`C.Seasons219Rules.assaults`, `src/core.js`).
  - Le calcul des saisons, comme celui de la météo, ne consomme pas le flux
    aléatoire de la simulation.
- **Direction** :
  - la météo doit peser sur le siège (visibilité, boue, feu) et sur l'eau ;
  - le cuir doit trouver un second débouché (équipement, protections) ;
  - ces trois systèmes relèvent de l'échelle 1 et de l'âge 5.

**Eau visible (décembre 2026, [WATER_219.md](WATER_219.md)).** La surface de l'eau est commune à la région, à la cité et à
la vue FPS : vent, courant, profondeur, pluie et ciel s'y lisent. Elle montre l'emprise du jeu et ne la change jamais.

#### Saisons longues, première tranche **[LIVRÉ]**, nouvelles campagnes seulement

(`src/seasons219.js`, `C.Seasons219Rules`, test `tests/seasons219.test.cjs`)
- Printemps, été, automne, hiver : six assauts chacun, lus sur le numéro de vague. Aucun tirage, aucune horloge. Annonce à deux nuits puis une nuit du changement, avec ce qu'il faut préparer. Fiche « Saisons » dans RÉGION, après la météo et l'eau.
- **Printemps** : la terre tourne à la boue dès les ondées, véhicules ralentis même sur route, douves remplies et entretenues au quart de l'eau.
- **Été** : moitié moins de pluie recueillie, puits ×0,6, soins et cultures boivent ×1,5, incendies ×1,5, corps décomposés plus vite.
- **Automne** : véhicules et fourgons ×0,7 hors des routes, préavis ×0,7.
- **Hiver** : fermes et jardins à l'arrêt, serres de moitié, eau gelée (pluie ×0,4, puits ×0,5), corps conservés deux fois plus longtemps au pied des murs, maladie deux fois plus lente, arrivées plus espacées donc assauts plus longs, calme ×1,15. Cuisines, halles, conserveries, élevage et cueillette continuent.
- **Assauts de jour (§7.6)** : dès la Forteresse, un par saison, jamais deux de suite ni une nuit noire. Effectif ×0,8, préavis entier, annoncé au signal.
- La lumière du ciel prend une légère teinte de saison, sans effet de jeu.
- **Neige [LIVRÉ], affichage seul, toutes les vues** (`src/atmosphere219.js`, `src/sky-scene219.js`, `src/lumen-fps219.js`, `src/vertical-citadel175-render.js`, `C.Atmosphere219Rules.snow`) : l'hiver, les fronts de pluie tombent en flocons poussés par le vent réel ; le sol, les toits et les appuis blanchissent puis fondent. Qualité légère allégée. Aucun tirage, aucune règle : le gel de l'eau et des cultures reste celui de la saison.
- Limites : la neige ne ralentit personne ; les textes météo disent encore « pluie » en hiver ; les rivières ne débordent ni ne se traversent gelées (seul un lecteur existe) ; pas de feu de végétation ; bûchers et panneaux solaires inchangés ; convois d'avant-poste inchangés ; sol de région à pied inchangé. Aucune campagne humaine n'a éprouvé ces valeurs.

### 7.11 Citadelle verticale **[LIVRÉ]**

- Supports de 12, 24 et 48 m ; dalle à 180 pierre et 90 ferraille.
- Vue à la première personne en WebGL ; les deux vues partagent une seule
  simulation.
- Propriétaires : `vertical-citadel175*.js`, `vertical-siege176.js`.
- **Direction** : c'est la matérialisation du pilier « bâtir la mégacité ».
  Les grands ouvrages (§8.4) doivent s'y lire.

### 7.12 Coopération, scénarios, records, sauvegarde **[LIVRÉ]**

- Coopération : l'hôte fait autorité, le relais n'en a aucune sur le monde ;
  détail dans « État livré » plus bas et `docs/GUIDE_COOPERATION.md`.
- Quatre départs, trois difficultés. Records locaux, dix campagnes récentes,
  aucun bonus permanent.
- Sauvegarde v20, migrations en chaîne depuis la v2, puis modules additifs.
- **Coopération [DÉCISION]** : viser une **vraie coopération**, plusieurs
  joueurs dans la même cité.
  - L'image visée : l'un tient le mur pendant que l'autre explore. C'est la
    cité autonome (§7.15) avec un humain à la place des consignes.
  - C'est le chantier technique le plus lourd de cette bible : il faut une
    **autorité unique** sur le monde (un hôte), là où le relais actuel n'en a
    aucune, et une simulation qui ne dépend plus de l'écran d'un seul joueur.
  - **Format** : un hôte et jusqu'à **trois invités**, qui rejoignent ou
    quittent une campagne en cours.
  - La campagne appartient à l'hôte et ne tourne que lorsqu'il joue : pas de
    serveur persistant.
  - Une seule sauvegarde, celle de l'hôte. Les invités n'emportent rien.
  - Le Commandant reste unique ; les autres joueurs tiennent le rôle de
    responsables de district ou de chefs de sortie.
  - **Aucune pause à plusieurs.** En solo, le poste de commandement met
    toujours la simulation en pause. En coopération, le temps ne s'arrête
    jamais : on commande pendant que les autres jouent.
  - **Si le Commandant meurt**, l'hôte incarne la relève, comme en solo. Les
    invités gardent leur rôle.
  - Les records restent locaux et sans classement.
- Toute évolution de cette bible passe par un module de sauvegarde additif.


**Avancement (rang 22) — cadrage et première tranche livrés.** Cadrage
dans `specs/cooperation/` (spec, plan, tâches). Constat : la coopération
actuelle n'est qu'une présence sans autorité, et aucun peintre ne dessine
encore les autres joueurs. La simulation n'étant pas rejouable à
l'identique, le choix est un **hôte qui fait autorité**, auquel les invités
n'envoient que des intentions. Tranche C1 : `src/coop-session217.js`,
protocole de session pur, non chargé par le jeu (admission par code, trois
places, rôles responsable de district et chef de sortie, intentions
validées, ordre stable, image bornée). Le jeu solo est identique au bit
près. Sept décisions restent à trancher avant de rendre la coopération
jouable (rôle de l'invité, transport, pause, sauvegarde de l'avatar, droits,
nombre d'invités, image).

**État livré (23 novembre 2026, décisions D1–D7 tranchées).** D1 : les deux rôles (responsable de district livré, chef de sortie livré en C7) ; D2 : relais WebSocket existant, sans autorité ; D3 : aucune pause tant qu'un invité est assis ; D4 : avatar non sauvegardé, son chargeur rendu au dépôt ; D5 : combattre et signaler seulement ; D6 : jusqu'à trois invités ; D7 : image bornée autour de l'invité. L'hôte est la seule autorité : un invité n'envoie que des intentions. Le responsable de district est un défenseur de la cité, ciblé comme une unité, qui tire sur le stock de l'hôte et revient au dépôt 8 s après une chute. « Un joueur tient le mur pendant qu'un autre explore » est vrai dès que l'hôte part en sortie. 

**Vues de l'invité (C6.2, 28 novembre 2026).** L'invité voit la cité de l'hôte comme lui : en 2,5D par défaut, en FPS depuis les yeux de son avatar, ou en vue de dessus (bouton VUE ou touche V). Les trois vues lisent la même image bornée envoyée par l'hôte et la font peindre par les peintres du jeu. L'invité ne simule rien : ni stock, ni dégât, ni tirage, ni horloge ; seule la position de son propre avatar est prédite, au plus un quart de seconde. Sans WebGL, la vue FPS cède la place à la vue de dessus. Réserves : sol plat en FPS chez l'invité (pas de relief de génération 12), géants de siège, tas de corps, cadavres, ressources et véhicules absents de l'image.

**Chef de sortie (C7) et reprise (C8).** Un invité peut explorer la région pendant que l'hôte tient le mur. Il part devant une jonction de D-17, marche à 3,5 m/s avec les collisions de la région, sans véhicule. Il affronte les occupants des lieux — mêmes identifiants, même santé au registre, poursuites séparées de celles de l'hôte —, fouille les lieux (E tenu) dans le même carnet de prélèvements que le Commandant et révèle les lieux qu'il approche. Son sac est versé au dépôt aux portes, à sa mort et à son départ, et compté dans chaque sauvegarde (D4). Un seul chef de sortie à la fois ; faune, véhicules et traces restent ceux de la bulle du Commandant. Un invité coupé garde son siège et son rôle 45 s et revient seul, onglet rechargé compris ; l'hôte qui perd le relais réessaie 30 s avec le même code. Trois invités vérifiés en navigateur. Réserves : la seconde bulle n'a ni étages, ni véhicule, ni faune, et les positions de ses contacts ne sont pas sauvegardées (seule leur santé l'est) ; l'hôte ne voit pas son chef de sortie sur la carte ; en génération 12 (sans bord), le rôle est refusé tant que les lieux de canton ne se fouillent pas par cette bulle.

### 7.12 bis Intro du studio et écran d'accueil **[LIVRÉ]**

Au lancement, un rideau de présentation (`src/intro-studio218.js`) recouvre le
menu principal : cartons « Darknigthmare Kingdoms Games Productions » (blason
original : écu de fer, couronne à trois fleurons, mur crénelé, lune, fissure
rouge), « présente », « un jeu de Darknigthmare », puis l'enceinte la nuit, la
horde au loin et le titre qui se fissure (environ 15 s, passable à tout
moment). L'écran d'accueil « Appuyez pour commencer » débloque le son et rend
la main au menu, intact. Présentation seule : aléa séparé à graine fixe, aucune
horloge de jeu, rien d'écrit dans la sauvegarde ; seule préférence locale :
« Passer l'intro au lancement ». Les navigateurs pilotés et `?intro=0` vont
directement au menu.

**Suite 219.** L'invité voit la cité que l'hôte défend : géants de siège, cadavres, gisements et quartiers dans ses trois vues ; véhicules en 2,5D et vue de dessus ; amas au pied des murs et relief des cartes « Sans bord » en 2,5D et FPS. Relief et abords sont refaits depuis la graine ; une empreinte différente laisse le sol plat et le dit. L'hôte exige la même révision d'image et refuse les autres en clair. Un invité dont le traitement échoue est retiré sans arrêter la partie. Le chef de sortie apparaît sur l'atlas, la minicarte et la vue régionales du Commandant. Réserves : la relève du Commandant arrête encore le temps, l'invité en est averti ; le chef de sortie ne monte pas aux étages, ne conduit pas, ne voit pas la faune et reste refusé en génération 12 ; terrassements, pose des grimpeurs et sol de biome des générations 6 à 11 ne sont pas montrés à l'invité.

### 7.13 Un monde procédural sans bord **[DÉCISION]**

#### D'où l'on part **[LIVRÉ]**

| Sujet | État en 1.74.0 |
|---|---|
| Taille | Région finie de 24 576 m de côté (8 192 m pour les générations 1 à 4). Constante dure dans `core.js`. |
| Découpage | 576 secteurs de 1 024 m ; arbres et rochers par morceaux de 256 m (25 en cache) ; 48 plans d'intérieurs en cache. |
| Génération | Routes et lieux créés **d'un bloc** au lancement (environ 7 s) : de l'ordre de 3 100 routes et 3 200 lieux par graine. |
| Variété | Depuis G6, la graine fixe la position de D-17, 34 agglomérations, le réseau routier, les biomes, cinq rivières et la côte. Quatre profils de paysage. |
| Biomes | 16 milieux tempérés. |
| Relief | **Aucun.** L'altitude n'est qu'un canal de climat ; le sol est plat ; seule l'eau a une profondeur. |
| Lieux | Tous visitables (un à trois niveaux), butin fini jamais régénéré, un à quatre occupants. Environ 41 % infestés, 53 % vides, 6 % alliés. |
| Terrain | Arbres, rochers et épaves se prélèvent et le prélèvement persiste. Aucun creusement, fossé ni talus. Aucune construction en région. |

Ce qui borne le monde aujourd'hui : la taille figée, la génération d'un bloc,
les identifiants de lieux limités à 10 000, les validateurs de sauvegarde
bornés à la taille de la carte, la côte qui longe les bords, et la carte
d'atlas calée sur l'étendue totale.

#### Direction : sans bord

- Le monde se génère **par cantons** au fil de l'avancée, à partir de la
  graine et des coordonnées du canton. Deux cantons voisins partagent leurs
  points de raccord (routes, cours d'eau) pour ne laisser aucune couture.
- **La limite n'est plus un mur, c'est le réservoir.** Un break parcourt
  environ 6 km avec un plein. Aller plus loin exige des dépôts, des
  avant-postes et des routes tenues (§7.14) : la portée du joueur devient une
  mesure de la puissance de sa cité.
- **Plus loin, plus rare et plus dur** : sites remarquables plus riches,
  migrations plus nombreuses, relais plus espacés.
- La côte et les grands cours d'eau deviennent des éléments de paysage, pas
  une clôture.
- Les identifiants portent les coordonnées de leur canton ; les registres de
  sauvegarde sont **creux** : ils ne retiennent que ce que le joueur a touché.
- **Nouvelles campagnes seulement [DÉCISION].** Le monde sans bord est une
  nouvelle génération de monde. Les campagnes existantes gardent leur région
  finie, leurs identifiants, leurs flux aléatoires et leurs prélèvements ;
  aucune n'est convertie.
- Propriétaires : `frontier-world.js`, `frontier-state.js`, `geography135.js`,
  `hydrology165.js`, `atlas-projection.js`, `core.js`.

**Avancement [LIVRÉ, sans effet en jeu]**

- **[DÉCISION]** Le monde sans bord passe avant le relief.
- Cadrage dans `specs/monde-sans-bord/` : inventaire de ce qui suppose un
  bord, architecture, tranches T0 à T7, risques, décisions D1 à D7.
- Première brique : `src/world-cantons217.js`, adressage pur des cantons de
  1 024 m (coordonnées signées, identifiants `K<cx>_<cy>`, sous-graines de
  canton, de couture et de sommet indépendantes de l'ordre de visite, anneau
  de chargement, cache borné). Le jeu ne la charge pas ; aucune génération
  1 à 11 ne la lit. La génération 12 est réservée et refusée partout tant
  que la tranche d'ouverture n'est pas livrée.
- Les deux inconnues techniques : un réseau routier connexe sans arbre
  couvrant global, et une hydrologie qui ne dépend plus d'un bord (la côte
  est aujourd'hui un des quatre bords).
- **Tranche T2 livrée, sans effet en jeu** : `src/world-canton-gen217.js`
  génère un canton de 1 024 m à partir de la graine et de ses coordonnées,
  indépendamment de l'ordre de visite. Relief en six paliers sur une maille
  de 32 m (palier 0 = mer), falaises là où deux mailles voisines diffèrent
  de plus d'un cran, rampes ailleurs ; milieu par maille parmi les 16
  existants ; cours d'eau qui descendent de canton en canton, lacs dans les
  cuvettes ; routes dont les passages aux coutures sont identiques vus des
  deux cantons et qui ne changent de palier que par une rampe ; lieux
  candidats sans plan d'intérieur. Page d'aperçu hors jeu :
  `node scripts/apercu-cantons217.mjs`. Coût : 1,8 ms par canton en médiane
  sous Node, 3 à 4 ms en navigateur, pour un budget de 8 ms.
- Réserves de T2 : rien n'a été joué, c'est un générateur de données et une
  image. Le réseau routier n'est pas entièrement connexe (92 à 99,5 % des
  cantons desservis selon la graine). **Les falaises sont minoritaires face
  aux rampes** (environ 17 arêtes contre 80 par canton) : pour qu'une
  falaise vaille une enceinte, il faudra durcir la règle. L'eau est
  clairsemée et sans vallée. Aucune agglomération, aucun décor, D-17 n'est
  pas encore placé.
- **[DÉCISION, livrée hors jeu]** Falaises fréquentes, rampes rares : un
  plateau doit être une enceinte naturelle avec quelques passages obligés à
  garder.
- **Tranche T3 livrée, sans effet en jeu** : tout changement de palier est
  une falaise, sauf aux **cols**, quelques mailles de rampe par contour de
  plateau. Un canton compte 87 à 102 arêtes de falaise pour 15 à 20 de rampe
  (T2 : 17 pour 80) et 4 à 5,5 cols. Les routes passent par les cols ; faute
  de col, elles taillent une rampe, qui devient un passage de plus à garder.
  Le réseau tient d'un seul tenant à 97,9–100 % des cantons desservis : seule
  la mer isole encore. Un cours d'eau coule dans 68 à 82 % des cantons hors
  hauts plateaux, avec fonds de vallée et lacs. Les agglomérations (hameau,
  bourg, ville) sont portées par les sommets de la grille, reliées entre
  voisines et entourées de lieux. **D-17 a son site de fondation dans le
  canton d'origine** : un plat de 128 m relié à une route, décrit par sa
  fiche (palier, falaise et eau les plus proches, cols à garder). Sur 50
  graines, 45 sites ont une falaise à 400 m ou moins et au moins un col à
  garder.
- Réserves de T3 : rien n'a été joué. « Une falaise vaut une enceinte » **se
  lit à l'échelle régionale, pas encore à celle de la cité** : la falaise la
  plus proche de D-17 est à une centaine de mètres, hors de la carte locale
  de 128 m, et le palier de D-17 s'ouvre presque toujours de plain-pied vers
  un canton voisin (1 plateau fermé sur 50 graines). Un grand plateau garde
  10 à 20 cols, ce qui dépasse « quelques passages ». Les rivières ne
  suivent pas toujours les vallées. Des noms d'agglomération en double sont
  possibles. Le coût dans le navigateur reste à mesurer au calme.
- **Plan d'ouverture et première brique (T6), sans effet en jeu** :
  `specs/monde-sans-bord/ouverture.md` ordonne dix tranches (O1 à O10)
  jusqu'à une partie en génération 12 jouable derrière l'option
  « expérimental », chacune avec ses preuves d'innocuité pour les campagnes
  existantes. Chemins critiques : monde régional → sauvegarde → ouverture,
  et carte de la cité à 192 m → fronts par côté ouvert → ouverture. O1 est
  livrée : `src/world-open217.js`, un monde régional hors jeu qui répond aux
  mêmes accesseurs que la région finie (lieu par identifiant, voisinage,
  limites toujours ouvertes, étendue infinie), avec un itinéraire limité à
  quelques cantons et un tirage de route par position pour les migrations.
  Réserves : rien n'a été joué ; les itinéraires suivent les mailles de
  32 m (détour de 1,2 à 2,4 fois le vol d'oiseau) ; une falaise n'est pas
  encore un obstacle en région. Cinq décisions restent ouvertes dans le
  plan (une falaise arrête-t-elle un tir ou la vue ? valeurs du repli des
  fronts ; vue à la première personne dès l'ouverture ; gel des règles de
  génération ; repli à 128 m si 192 m coûte trop).
- **Tranche O6a livrée, sans effet en jeu** : une carte de cité de 192 m
  peut être construite, hors partie, à partir de la carte locale de D-17 :
  paliers, falaises infranchissables, rampes, eau, routes et 192 gisements.
  Les falaises arrêtent survivants, infectés, chemins et horde ; la vue et
  la ligne de tir sont coupées d'en bas, pas d'en haut. Le calcul des
  chemins de la horde y coûte 12 à 28 ms grâce à un cache, contre 41 à
  47 ms pour la carte actuelle de 128 m : la décision de garder 192 m tient.
  Restent (O6b) : projectiles en vol, ouvriers, voirie et véhicule face aux
  falaises ; vivres et carburant dans les gisements.
- **[EXPÉRIMENTAL] Q1 livré : les six quartiers ont leur décor.** Dans une
  campagne sans bord neuve, chaque quartier reçoit son décor identitaire
  autour d'une place laissée libre : pavillons aux volets clos des Maisons
  sans voix ; galerie à arcades et étals des Arcades muettes ; tentes et
  mirador du Camp des veilleurs ; citernes et hangar de la Cour des citernes
  ; carcasse d'autocar et abris de quai du Terminus des cendres ; baraque,
  guérites et blocs du Passage du dernier feu. Des ruelles mènent à la place
  et des parcelles au cordeau restent libres pour bâtir. Le décor est tiré
  de la graine et du terrain seuls, posé sur le terrain atteint depuis le
  centre (jamais l'eau, une rampe ou une route) ; il ne coupe aucune case
  atteinte et barre le passage comme le reste du décor, sans arrêter la vue
  ni les tirs. Une campagne sans bord antérieure reste sans décor de
  quartier. Réserves : un quartier peut rester sans parcelle ; le décor ne
  se fouille pas ; la minicarte ne le montre pas.
- **[EXPÉRIMENTAL] T5.5 livré : nature des cantons.** Dans une campagne sans
  bord neuve, les cantons portent aussi des errants isolés tirés de leur
  milieu, qui font fuir la faune ; renards et sangliers y chassent et se
  défendent comme dans la région finie ; un animal de canton se capture dans
  un enclos et s'élève ; ramassages comestibles, bois mort et pierres se
  cueillent, en quantité finie. L'écologie est celle de la région finie : ni
  les bêtes abattues ni les ramassages épuisés ne reviennent, et le carnet «
  Nature des cantons » signale les cantons épuisés. Une campagne sans bord
  créée avant cette tranche reste sans ces nouveautés.
- **[EXPÉRIMENTAL] O10 livré : atlas et minicarte sans étendue fixe.** La
  carte ne montre que ce que le commandant a parcouru ; chaque canton
  traversé dévoile relief, routes, eaux et bourgs, le reste demeure dans le
  brouillard. Le rayon d'action se lit sur la carte (aller simple et retour
  à D-17). Pour une destination lointaine, le GPS trace la suite de passages
  entre cantons ; seul le tronçon proche est garanti. Affichage seul.
- **[EXPÉRIMENTAL] T5.4 livré : faune, épaves et migrations des cantons.**
  Dans une campagne sans bord neuve, chaque canton porte sa faune, tirée de
  la graine et du canton seuls, sur les règles de la région finie ; l'eau du
  canton décide des espèces des berges. Le monde garde seulement ce que le
  joueur a changé : bêtes abattues et épaves fouillées. Contacts naturels,
  enclos, cueillette et écologie : voir T5.5.
- **[EXPÉRIMENTAL] D-O4 tranché et livré : « le visité reste ».** Sous une
  autre révision du générateur, les cantons vus et la cité restent ceux de
  la création ; seuls les cantons jamais vus suivent le générateur courant.
  Les anciennes révisions sont gardées dans le jeu ; la sauvegarde ne porte
  que leurs limites (176 octets pour 60 cantons vus).
- **[EXPÉRIMENTAL] O9 livré : la génération 12 est jouable** derrière
  l'option « Sans bord — expérimental » : cité de 192 m adossée (D-O5),
  falaise qui arrête vue et tirs d'en bas (D-O1), même effectif concentré
  sur les côtés ouverts (D-O2), vue FPS dès l'ouverture (D-O3). D-O4
  « évoluer, puis geler » : une campagne garde la révision de sa création et
  reste jouable sous une autre (« monde révisé ») ; le gel interviendra au
  passage par défaut (T7). Limite à trancher avant le gel : une reprise sous
  une autre révision régénère aussi les cantons déjà visités et la cité, pas
  seulement les cantons non visités (tranché depuis : « le visité reste »,
  D-O4). Atlas sans étendue, GPS lointain, faune et épaves des cantons, qui
  restaient alors, sont livrés plus haut (O10, T5.4).
- **Siège adossé, plafond du passage unique (hors jeu)** : une cité adossée
  reçoit la même horde, mais son unique passage ne laisse entrer qu'un flot
  limité — au plus 1,5 par seconde, quelle que soit la largeur — et le reste
  attend au pied. La Meneuse et son escorte passent par le même goulot. La
  nuit est plus longue et les corps s'entassent sur un front court : la
  pression vient de la durée et des corps, jamais de points de vie.
- **Préalable O9 (a) livré, sans effet en jeu** : la cité adossée a ses
  quartiers. Les six quartiers, les points des chantiers de jour et les
  haltes d'expédition ne tombent jamais sur un plateau inaccessible, dans
  l'eau ou sur une rampe : ils sont posés sur le terrain atteint depuis le
  centre, d'après la graine seule. Les hameaux et stations de la carte plate
  n'existent pas sur ce monde. Réserves : quartiers sans décor propre,
  haltes au catalogue de la carte plate.
- **Préalable O9 (b) livré, sans effet en jeu** : en vue FPS, un tir suit
  le relief réel — d'en haut on touche ce qu'on voit en contrebas, d'en bas
  la falaise arrête toujours vue et tir (D-O1). La Meneuse rassemble la
  horde au bord d'un côté ouvert, jamais devant une falaise ou une eau qui
  ferme la cité ; l'abomination de siège est annoncée par un côté ouvert.
  Une reprise en pleine vague garde la répartition déjà jouée entre les
  côtés. À surveiller en O9 : sur une cité à un seul côté ouvert, la
  Meneuse, son escorte et son gain s'ajoutent au même front étroit.
- **Tranche O7 livrée, sans effet en jeu** : « une falaise vaut une
  enceinte ; une pente est une porte » est appliqué par le moteur sur la
  carte de terrain. La horde ne vient que par les côtés ouverts, en même
  nombre (D-O2). Une cité adossée se ferme avec moins de murs mais concentre
  la pression sur ses passages ; une rampe barrée est un point faible comme
  une porte, la falaise ne cède pas. Sur 3 000 graines, aucune cité n'a
  qu'une rampe pour accès : les cités à un seul côté ont un front de 32 à
  142 m. Risque mesuré : une cité à un côté de 32 à 64 m tombe plus vite que
  la même vague sur quatre fronts (plafond de passage inopérant au-dessus
  de ~28 m) ; valeur à confirmer en O9. Réserves : Meneuse et abomination
  de siège tirent encore leur côté parmi les quatre ; état du siège non
  sauvegardé (reconstruit à la reprise).
- **Tranche O6c livrée, sans effet en jeu** : D-O1 s'applique aussi au
  choix de cible — un tireur ne vise que ce qu'il voit depuis le palier de
  sa bouche (tourelles, fusiliers, affûts). L'entrée d'une citadelle est
  toujours sur le palier de son emprise. Réserve : règle centrée sur les
  cases et le palier du support, sans hauteur d'œil (un affût haut reste
  aveugle vers le plateau).
- **Tranche O8b livrée, sans effet en jeu (O8 complet)** : relief joué dans
  la vue FPS. Un cran mesure 4 m, un étage de citadelle et plus du double
  de la hauteur d'œil : d'en bas on ne voit rien par-dessus le rebord,
  d'en haut on domine le contrebas. Les rampes de 12 m (18°) sont les seuls
  passages ; une passerelle ne relie que deux supports du même palier.
  (D-O1 branchée sur les affûts en O6c.)
- **Tranche O6b livrée, sans effet en jeu (O6 complet)** : le haut d'une
  falaise est une position à tenir — on y voit et on y tire en contrebas,
  d'en bas on ne touche rien au-dessus ; la rampe est le seul passage entre
  paliers pour les survivants, les ouvriers, la voirie et la horde. Le
  champ de flux à 192 m coûte 2 à 5 ms. Réserves pour O9 : tourelles et
  soldats choisissent encore une cible sans lire la falaise (munition
  dépensée) ; le repli d'un infecté hors d'atteinte est un saut.
- **Tranche O8a livrée, sans effet en jeu** : le relief se dessine. Chaque
  palier est teinté ; la paroi visible se peint sous l'arête (4 m par cran,
  hauteur provisoire jusqu'à O8b) ; le rebord d'un plateau situé au sud
  cache le contrebas derrière lui ; rampes hachurées, eau et berge, routes
  de la carte locale, minicarte du terrain. D'en haut on voit le contrebas,
  d'en bas on ne voit pas le plateau. Réserves : acteurs non décalés par
  palier, moteur de quartiers encore lié aux lieux G1–G11 (O9/O10).
- **Tranche O3 livrée, sans effet en jeu** : une campagne sans bord se
  sauvegarde en ne gardant que les écarts (lieux repérés, prélèvements,
  occupants, cantons vus) ; une campagne synthétique de 60 cantons tient en
  9,8 Ko. La relecture ne génère que les cantons cités, 64 au plus (au-delà,
  contrôle de forme seul). Les validateurs de sauvegarde ne parcourent plus
  la liste complète des lieux. Le numéro de version des sauvegardes reste
  20 : sauvegardes actuelles identiques octet pour octet.
- **Tranche O5 livrée, sans effet en jeu** : la taille de la carte de la
  cité devient une donnée de la campagne (128 cases pour toute campagne
  actuelle, 192 prévus pour la génération 12) ; tous les systèmes de la
  cité, vue à la première personne comprise, la lisent. Un essai hors jeu à
  192 cases passe. Coût du calcul des chemins de la horde mesuré : ×2,4 à
  ×2,7 à 192 cases, surtout dû aux obstacles du décor — c'est eux qu'il
  faudra optimiser.
- **Tranche O2 livrée, sans effet en jeu** : les lieux du monde sans bord
  reçoivent emprise, genre, plan, accès et occupants, avec les mêmes
  fabriques que la région actuelle, de façon déterministe. Falaise et eau
  deviennent des obstacles : falaise infranchissable à pied et en voiture,
  rampes de col franchissables, eau bloquante hors des ponts. La règle de
  vue et de tir décidée est prête : une falaise arrête ce qui vient d'en
  bas, pas d'en haut. Réserves : moitié moins de lieux que dans la région
  actuelle ; une route coupe parfois l'angle d'une falaise près d'une rampe
  (moins de 0,2 % des points) ; la règle de vue n'est pas encore branchée
  sur les tirs de la cité.
- **Tranche O4, premier lot, sans effet en jeu** : douze lecteurs (atlas,
  fiche de graine, lieux remarquables, codex, carnet, opérations) ne
  parcourent plus la liste complète des lieux mais leur voisinage, sur les
  deux mondes. Sorties identiques au bit près sur les campagnes actuelles.
  Restent : les validateurs de sauvegarde (avec O3), la chronique, et la
  règle de sélection des lieux remarquables dans un monde sans bord
  (livrée depuis : par blocs de cantons, `C.WorldGradient219Rules.remarkable`,
  `src/remarkable217.js`).
- **[DÉCISION]** Ouverture du monde sans bord : une falaise arrête la vue
  et les tirs d'en bas, pas ceux d'en haut ; une cité à deux côtés ouverts
  reçoit la même vague, concentrée sur ces côtés ; la vue à la première
  personne est disponible dès l'ouverture expérimentale ; la carte de la
  cité reste à 192 m, quitte à optimiser le champ de flux. Reste ouvert :
  le gel des règles de génération à l'ouverture.
- **Consignes par district et sacrifice [LIVRÉ]** (§8.2, §8.3) : chaque
  district reçoit sa consigne — tenir, replier ses combattants, évacuer vers
  l'anneau intérieur, ou **sacrifier** —, appliquée en présence comme en
  absence, à la première brèche ou au premier pan menacé. Sacrifier laisse
  les portes du district ouvertes : une porte ouverte coûte au champ de flux
  autant qu'une case libre, la horde y est canalisée au lieu d'enfoncer les
  murs ; repli général derrière l'enceinte suivante ; reconquête en trois
  temps au matin (isoler, nettoyer, rétablir). Quand un pan menace, la
  fiche propose tenir, évacuer ou sacrifier le district. Une rupture ne crée
  plus qu'une seule brèche nommée. Réserves : le passage réel de la horde
  par la porte ouverte n'a pas été observé ; aucune pénalité de moral ou de
  production n'existe pour un secteur « perdu » ; la maladie reste comptée
  pour toute la cité (une répartition par district est seulement affichée).
- **Tranche T5 livrée, sans effet en jeu** : la taille de la carte de la
  cité se lit désormais sur son propriétaire au lieu de constantes — monde
  de la cité, champ de flux des hordes, déplacements, apparitions,
  projectiles, sortie vers la région, expéditions, minicartes. La carte
  reste de 128 m ; un parcours de quatre minutes avec une vague donne le
  même état au bit près avant et après. Restent en clair : le cœur de la
  grille, la voirie, quelques validateurs, la vue à la première personne.
- Hors jeu : le site de D-17 reçoit une **prime de rive** (l'eau ferme un
  côté pour 5 graines sur 400, 0 avant ; un gué en ralentit un pour 25) et
  les falaises de la carte locale ne suivent plus les mailles de 32 m (bord
  décalé de quelques mètres, mêmes régions et mêmes cols). **Raréfier les
  cols n'a pas abouti** : la moitié des passages d'un plateau sont des
  rampes taillées par les routes, et les variantes essayées enfermaient des
  plateaux. Pistes : un propriétaire global par plateau, ou une trame
  routière moins dense.
- **Tranche T4 livrée, sans effet en jeu** : `src/world-local217.js` dérive
  du canton d'origine la carte locale de D-17, case de 1 m par case :
  paliers, falaises infranchissables, rampes de col, eau, routes. Pour
  chacun des quatre côtés, il dit s'il est ouvert à une horde, fermé par
  une falaise, ou réduit à des passages à tenir (rampe de 12 m, pont,
  goulet), puis vérifie par un calcul de chemins qu'aucune cité n'est
  enclavée. Il donne aussi des gisements candidats et une fiche de site
  (« Adossée à une falaise à l'est, ouverte au nord, au sud et à l'ouest »).
- **Site adossé et cadre de 192 m** (choix de l'agent, à valider) : le site
  n'exige plus qu'un plat de 64 m, choisi contre une falaise, et le cadre
  jouable passe de 128 à 192 m. Sur 50 graines, 38 ont un côté fermé ou
  réduit à un passage (29 un côté fermé), contre 0 auparavant ; la falaise
  est à 32 m du centre, à l'échelle des murs. Agrandir seulement la carte à
  256 m n'en donnait que 4. Sur 400 graines, aucune cité enclavée. Exemple,
  graine 17117 : un couloir est-ouest entre deux falaises, deux fronts
  seulement.
- Réserves de T4 : rien n'a été joué, c'est une description et une image.
  12 graines sur 50 restent ouvertes des quatre côtés. **L'eau ne ferme
  aucun côté.** Les falaises suivent les mailles de 32 m : traits droits,
  angles droits. Le terrain derrière une falaise est de l'espace mort dans
  le cadre (58 % du cadre utile en moyenne). **Équilibrage à décider à
  l'ouverture** : la même vague sur deux côtés ouverts au lieu de quatre
  concentre la pression ; trois côtés fermés et une rampe de 12 m
  pourraient être trop faciles. Consommer cette grille touche la taille de
  la carte locale (35 fichiers), les collisions, le champ de flux, les
  enceintes et les deux vues : liste dans `specs/monde-sans-bord/tasks.md`.
- **Tranche T1 achevée, sans effet en jeu** : tous les lecteurs de la taille
  de région passent par les accesseurs de `frontier-world.js` — acteurs,
  faune, atlas, recherches de lieu par identifiant, les huit validateurs de
  sauvegarde, et un préfiltre de voisinage `sitesNear`. Les nombres 8 192 et
  24 576 restants sont nommés : ce sont des schémas historiques fixes, pas
  des bornes de monde. Preuve : mondes G1 à G11 identiques avant et après,
  sauvegarde relue dans les deux sens, 2 100 falsifications de coordonnées
  aux mêmes verdicts. `specs/monde-sans-bord/tasks.md` recense les parcours
  de la liste complète des lieux qui restent incompatibles avec un monde
  sans bord : c'est la matière des tranches suivantes.
- **[DÉCISION]** Le relief par paliers entre dans la **même** nouvelle
  génération que le monde sans bord : une seule rupture, quitte à reculer
  l'ouverture.
- **[DÉCISION]** Le monde sans bord s'ouvre d'abord comme option
  « expérimental » à la création de partie ; la région finie reste le
  défaut tant qu'il n'est pas éprouvé.
- **[DÉCISION]** La mer est gardée comme zone basse de la carte, et non
  plus comme bord.

#### Direction : des lieux à découvrir

Trois rangs de lieux, pour que l'exploration ait des souvenirs :

| Rang | Fréquence | Exemple | Ce qu'on y gagne | Ce qu'on y risque |
|---|---|---|---|---|
| **Ordinaire** [LIVRÉ] | Des milliers par région | Maison, commerce, atelier | Butin courant | Un à quatre occupants |
| **Remarquable** [LIVRÉ, première tranche] | Quelques-uns par canton | Hôpital, caserne, dépôt de carburant, silo, gare de triage, barrage, émetteur | Une chose que la cité ne fabrique pas encore : machine, plan, pièce de grand ouvrage, recrue qualifiée | Un **nid** : des infectés qui stagnent en masse |
| **Singulier** [LIVRÉ, `src/singular219.js`, nouvelles campagnes] | Trois à cinq par région | Un lieu nommé, lié au récit ou à une faction | Une trace, une rencontre, une décision | Propre au lieu |

**Aménagement des lieux ordinaires [LIVRÉ]** (`src/site-design219.js`, audit `scripts/audit-sites219.cjs`). Un lieu régional se lit d'un coup d'œil : l'allée joint la route, les places joignent l'allée, un sentier part d'une porte et mène à ce qu'on vient chercher. Dedans, les meubles s'adossent, les portes restent libres et chaque objet convient à l'usage de la pièce. Aucun meuble de finition ne contient de butin. Un lieu déjà vu ne change pas sans l'accord du joueur. Une grande pièce montre son usage : rangées face au bureau, rayonnages en travées, guichets et file, îlots d'atelier, palettes en travées, avec des allées d'au moins 1,2 m. Un sentier ne mène qu'à un équipement utile, par un tronc commun et des embranchements. Les 95 territoires G10 ouverts (routes, quais, digues) et le raccord des accès sont traités par `src/open-ground219.js` (§7.14, « Territoires ouverts »).

**Codex des bâtiments et des zones [LIVRÉ], toutes campagnes.** Le Guide de survie décrit chaque bâtiment constructible (130 fiches) et chaque type de zone (148 fiches, dont 7 pour le monde sans bord). Les chiffres sont lus dans les règles à l'affichage ; seuls l'usage et le conseil de pose sont écrits. Une zone ne cite que les lieux déjà repérés. Le filtre « Utile maintenant » relie les besoins de la cité aux bâtiments accessibles à l'âge atteint et aux lieux qui fournissent la ressource manquante. « Construire » ouvre le catalogue sur le bâtiment ; le catalogue et l'inspection mènent à sa fiche. Textes provisoires (`src/codex-guide219-data.js`). Restent à faire : une fiche propre aux huit lieux `campaign205-*` ; les réserves des routes, ports, réseaux et quartiers, absentes du filtre.

- Les 4 000 plans du codex servent de matière première ; il manque surtout
  des **lieux qui comptent**, pas des plans.
- Un lieu remarquable se **voit de loin** (château d'eau, cheminée, pylône) :
  on choisit d'y aller, on n'y tombe pas par hasard.
- Un nid vidé peut se repeupler si une migration passe : rien n'est acquis
  hors des murs.

**Première tranche livrée [LIVRÉ] : lieux remarquables et nids**, nouvelles
campagnes seulement (`src/remarkable217.js`, valeurs dans
`C.Remarkable217Rules`, test `tests/remarkable217.test.cjs`)

- Les lieux remarquables sont des lieux **déjà générés**, promus par une
  fonction pure du monde : usage lu sur leur nom (hôpital, caserne, dépôt de
  carburant, silo, gare, barrage, émetteur, château d'eau, centrale),
  emprise d'au moins 400 m², deux au plus par canton de 4 km, à 1 km
  d'écart. Soit 39 à 48 lieux par région. Aucun lieu créé, déplacé ni
  renommé.
- **Vu de loin** : une silhouette (château d'eau, cheminée, pylône) avec nom
  et distance, sur l'atlas et en vue de région, visible à 2,5 km. Un seul
  lieu peut être désigné **objectif de sortie**, avec cap et distance.
- **Nid** : 10 à 16 infectés au lieu de 1 à 4, immobiles tant qu'on ne les
  dérange pas. Ce sont les occupants ordinaires : seul leur nombre change.
- **Récompense** : un lot annoncé d'avance sur la fiche (médicaments,
  munitions ou carburant, 24 à 36 unités), chargé sur place une fois le nid
  vidé, une seule fois.

- **[DÉCISION]** Aucun nid à moins de 1 km de D-17 : un lieu plus proche
  reste ordinaire (`homeClearance`).

Réserves : aucun combat réel contre un nid n'a été joué. Les lots cumulés font environ 1 300 unités rares par région, à
surveiller. Le classement par nom a ses approximations (une clinique
vétérinaire compte comme hôpital). La minicarte de région ne porte aucun
repère.

**Deuxième tranche livrée [LIVRÉ] : repérage en sortie, repeuplement**

- **Vu de loin, repéré** : un lieu remarquable se voit de loin (2,5 km) —
  silhouette, nom, distance, sur l'atlas, en vue de région et en point
  sobre sur la minicarte de région. Ce « vu de loin » n'est jamais
  sauvegardé. Le lieu n'est **repéré** (nid et lot connus) qu'en sortie, le
  Commandant dehors à 600 m ; **depuis la cité, rien n'est repéré**. On peut
  désigner comme objectif un lieu seulement vu de loin, sans apprendre son
  nid.
- **Repeuplement** : une migration qui passe à moins de 400 m d'un nid
  vidé, loin du Commandant, sur un lieu **sans avant-poste**, y ramène 4 à
  8 infectés. Chaque migration ne repeuple qu'une fois, un lieu au plus
  trois fois. Le lot emporté ne revient pas. Un avant-poste protège donc
  son lieu.
- Les noms d'usage sont corrigés à l'affichage (clinique vétérinaire,
  station de pompage…) sans changer la sélection des campagnes existantes.

Réserves : non éprouvé en partie réelle. Les migrations ne bougent qu'en
sortie, donc le repeuplement se produit surtout pendant une sortie. Une
clinique vétérinaire reste du genre « hôpital » (lot de médicaments) : la
corriger aurait changé la liste des lieux des campagnes existantes.

**Troisième tranche livrée [LIVRÉ] : trouvailles et lieux singuliers**, nouvelles campagnes seulement (`src/site-prizes219.js`, `src/singular219.js`, valeurs dans `C.SitePrizes219Rules` et `C.Singular219Rules`, tests `tests/site-prizes219.test.cjs`, `tests/singular219.test.cjs`)

- **Trouvailles** : un lieu remarquable sur quatre garde, en plus de son lot, une chose que la cité ne fabrique pas. Elle est fixée par la graine et l'identifiant du lieu, connue une fois le lieu repéré, prise sur place une seule fois quand le nid est vidé.
  - **Plan** : chaque pose du bâtiment rend 20 % de son prix (mirador, ferme, dortoir, entrepôt, générateur, clinique).
  - **Machine** : un bâtiment de production se pose avant son âge, de deux âges au plus (scierie, centre de recyclage, concasseur, micro-raffinerie, manufacture de munitions) ; plus loin, la machine attend.
  - **Pièce de grand ouvrage** : la prochaine tranche lancée coûte 25 % de moins ; une pièce par tranche, quatre en réserve au plus.
  - **Recrue qualifiée** : un secouriste ou un ingénieur rejoint D-17 sans coût, dès qu'un logement est libre.
  - Un plan ou une machine que la cité a déjà vaut une pièce.
- **Rang singulier [DÉCISION : trois à cinq par région]** : des lieux déjà générés, à 3 km au moins de D-17, espacés de 4 km, jamais remarquables. Vus de loin sans nom, repérés en sortie à 600 m (nom et trace), puis une décision sur place à deux issues, prise une seule fois : emporter (un lot dans le sac, le moral baisse) ou laisser (le moral monte). Le prix est annoncé avant le choix. Chaque lieu est lié au récit ou à une faction ; le lien est gardé avec la décision.

Réserves : rien n'a été joué en partie réelle. Les huit textes sont validés (22 décembre 2026). Le lieu hôte est tiré sans regard pour son usage (un « Relais muet » peut tomber dans une librairie).  Le plan est une remise après la pose. La recrue ignore l'âge et le bâtiment requis.

**Suite livrée [LIVRÉ] : des lieux qui se défendent et dont on se souvient** (`src/singular219.js`, nouvelles campagnes).
- **Menace propre** : chaque lieu singulier a son danger, dit par sa trace au repérage, sur la fiche et avant le choix. Des infectés ordinaires de plus (2 à 10), un geste qui s'entend (Relais muet 300 m, Citerne 200 m) ou une approche fermée aux véhicules (Péage, blocs, pneus et piquets visibles jusqu'à la décision). Jamais de points de vie. On ne décide pas avec un infecté en vue à moins de 5,5 m. Ces infectés comptent pour vider un lieu avant d'y fonder un avant-poste.
- **Faction liée** : vider un lieu des Relais ou des Rouleurs coûte un cran de relation, le respecter en rend un. C'est dit avant le choix. Faction jamais rencontrée : le cran attend la rencontre, sans révéler si elle existe.
- **Monde sans bord** : un lieu par histoire, huit en tout, d'environ 5 à 16 km de D-17, lus canton par canton à l'approche.
- **Repères** : lieux singuliers aussi sur la minicarte ; trouvailles connues marquées d'une étoile tant qu'elles restent à prendre.

Les huit traces de danger sont validées (`docs/RECIT_219.md`). Réserves : dix infectés de plus au Dernier poste, c'est peut-être dur au pistolet. Vue de l'invité non vérifiée pour l'épave.

#### Direction : un terrain modifiable

Le moteur est en 2D et 2,5D : la transformation du terrain se fait **par
cases sur la grille existante**, pas par blocs en volume.

| Travail [LIVRÉ, nouvelles campagnes] | Effet de jeu | Lien de cohérence |
|---|---|---|
| Fossé (`src/earthworks217.js`) | Ralentit et canalise la horde | Les corps finissent par le combler : il se déblaie comme un mur. |
| Douve (`src/earthworks217.js`) | Fossé en eau | Consomme l'eau de cité (§7.3). |
| Talus (`src/earthworks217.js`, couvert dans `src/groundworks219.js`) | Protège un tireur, surélève un mur | Fait avec la terre du fossé : l'un ne va pas sans l'autre. |
| Défrichage (`src/groundworks219.js`) | Dégage un champ de tir | Le bois récolté est un prélèvement ordinaire. |
| Carrière (`src/groundworks219.js`) | Gisement de pierre creusé par le joueur | Reste une cicatrice visible sur la carte. |
| Remblai (`src/earthworks217.js`) | Referme un fossé ; réparer une route n'est pas fait | Coûte de la pierre ou de la terre. |

Règles :

- Tout travail de terrain est un **chantier** : financé, puis accompli
  physiquement par le joueur ou les ouvriers.
- Il modifie le **coût de passage** lu par le champ de flux des hordes ; il
  ne crée pas de règle parallèle.
- Il est **persistant** et enregistré dans un registre creux, comme les
  prélèvements actuels.
- **[DÉCISION]** Les travaux sont permis dans **toute l'emprise de la cité
  et des avant-postes** (§7.14), pas en pleine région.

#### Direction : un relief par paliers **[DÉCISION]**

Le sol passe de plat à **quelques niveaux francs** : plateaux, falaises,
cuvettes, et des pentes pour passer de l'un à l'autre.

| Ce que le relief apporte | Lien de cohérence |
|---|---|
| Des **points de vue** | On voit la marée venir de plus loin (§8.6). |
| Des **murs adossés** | Une falaise vaut une enceinte ; une pente est une porte. |
| De l'**eau qui descend** | Rivières, cuvettes inondables, château d'eau en hauteur (§7.3). |
| Des **passages obligés** | Les cols et les rampes canalisent hordes et convois. |
| Des **sites qui diffèrent** | La graine change vraiment la façon de bâtir. |

Règles :

- Paliers discrets, pas de pente continue : le jeu reste lisible vu de
  dessus, et les collisions restent sur la grille.
- Le champ de flux des hordes lit le relief comme un coût : une falaise est
  infranchissable, une rampe est un goulet.
- Fossés et talus deviennent le relief **fait par le joueur** : mêmes règles,
  même registre.
- Le relief n'existe que dans la nouvelle génération de monde.
- C'est un chantier lourd : rendu, vision, eau, construction, citadelle
  verticale. À mener **avec** le monde sans bord, puisque les deux exigent
  une nouvelle génération.

#### Direction : des graines qui comptent

- Une graine se **partage** : elle recrée la carte, pas le combat.
- Chaque campagne affiche une **fiche de graine** : milieu dominant, eau,
  densité urbaine, distance aux premiers lieux remarquables.
- La graine doit changer la **stratégie d'ouverture** : une cité de plaine
  sans pierre ne se bâtit pas comme une cité de plateau sans eau.

**Première tranche livrée [LIVRÉ] : le milieu de la cité**, nouvelles
campagnes seulement (`src/biome217.js`, valeurs dans `C.Biome217Rules`, test
`tests/biome217.test.cjs`)

Constat de départ : le milieu où tombe D-17 ne changeait **que le décor**.
Ni les gisements, ni la météo, ni l'eau, ni les fermes ne le lisaient.

- Le milieu d'ouverture est relevé une fois à la fondation, sur 169 points
  dans un carré de 1 536 m centré sur D-17, puis **figé dans la
  sauvegarde**.
- Les 16 milieux sont rangés en cinq familles. Chacune donne un avantage et
  une contrainte, appliqués à des calculs existants **[DÉCISION : ampleur
  modérée, ±10 à 20 %]** :

| Famille | Avantage | Contrainte |
|---|---|---|
| Forêt | Récolte du bois +15 % | Fermes protégées −10 % |
| Plaine cultivée | Fermes protégées +15 % | Récolte de la pierre −15 % |
| Zone humide | Pluie des citernes +20 % | Récolte de la ferraille −15 % |
| Hauteurs pierreuses | Récolte de la pierre +20 % | Pluie des citernes −15 % |
| Friche urbaine | Récolte de la ferraille +20 % | Récolte du bois −15 % |

- Les facteurs de récolte changent la **cadence** (à la main et par les
  ouvriers), pas la quantité des gisements. La génération et le placement ne
  changent pas.
- Une annonce unique au lancement, et une fiche « Milieu de la cité » dans
  le carnet.

Réserves : jamais joué en partie réelle. Il n'existe pas de milieu
« littoral » (la côte relève de l'hydrologie), donc pas de famille
littorale. Sur les huit graines de référence, quatre tombent en forêt.

**Deuxième tranche livrée [LIVRÉ] : le milieu sur la production, la nature et les gisements**, nouvelles campagnes seulement (`src/biome-nature219.js`, valeurs dans `C.BiomeNature219Rules`, test `tests/biome-nature219.test.cjs`)

- **Production automatisée** : scierie, concasseur, complexe de granulats, centre de recyclage et usine de valorisation reprennent le facteur de récolte de la famille.
- **Nature** : la durée du geste change, pas la quantité.

| Famille | Avantage | Contrainte |
|---|---|---|
| Forêt | Cueillette +20 % | Pêche −10 % |
| Plaine cultivée | Préparation du gibier +15 % | Cueillette −10 % |
| Zone humide | Pêche +20 % | Préparation du gibier −10 % |
| Hauteurs pierreuses | Préparation du gibier +15 % | Pêche −15 % |
| Friche urbaine | Pêche +10 % | Cueillette −15 % |

- **Gisements de D-17 [DÉCISION du 5 décembre 2026 : ±15 %]** : une seule fois, à la fondation, la quantité des gisements du type avantagé monte de 15 % et celle du type contraint baisse de 15 % (bois, pierre, ferraille seulement). Aucun gisement n'est créé, déplacé ni retiré ; la génération ne change pas. La fiche de graine continue d'afficher les quantités générées. L'ajustement est posé à la fondation de la campagne, avant tout pas de simulation : la famille est relevée par une sonde des milieux (`biomeProbe`, même relevé que `biome217`, sans construire la région). Les petits décors récoltables (souches, gravats) gardent la quantité de la graine. Une sauvegarde de fondation écrite avant ce correctif reçoit la richesse à sa reprise ; aucun pas de simulation ne modifie la quantité d'un gisement.

Réserves : jamais joué en partie réelle. Le **placement** suit aussi le milieu depuis la troisième tranche, plus bas. Le facteur de nature vaut pour toute la région.

**Troisième tranche livrée [LIVRÉ] : le placement des gisements de D-17**, nouvelles campagnes au plan métrique seulement (`src/biome-nature219.js`, valeurs dans `C.DepositLayout219Rules`, test `tests/deposit-layout219.test.cjs`)

**Carte de D-17 [LIVRÉ]** (`C.CityLayout219Rules`, audit `scripts/audit-city-layout219.cjs`, test `tests/city-layout219.test.cjs`). Elle se lit par l'usage. Une voie secondaire s'arrête au bord de la chaussée, une impasse finit en placette, chaque maison de hameau a son allée. Dans une campagne neuve au plan métrique, les ruines bordent les rues, les véhicules, postes et tentes tiennent le bord des voies, les réservoirs et conteneurs s'adossent à un point de service, les gravats et arbres calcinés à une ruine ; chaque décor cherche sa place d'usage à moins de 35 m de son lieu. Une carte trop pleine garde la place de la graine. Les anciennes campagnes gardent leur placement et reçoivent seulement le nouveau dessin des voies. Le quart nord-est reste la réserve de construction. Réserve : la création d'une carte très pleine prend 1 à 3 s de plus (2 cartes sur 12 mesurées).

| Famille | Gisements groupés |
|---|---|
| Forêt | Bois en massifs serrés, nourriture en lisière, pierre en affleurements écartés |
| Plaine cultivée | Nourriture en champs groupés, bois en haies et bosquets, pierre en tas d'épierrement |
| Zone humide | Nourriture en fourrés de cueillette, bois en rideaux d'arbres, ferraille regroupée au sec |
| Hauteurs pierreuses | Pierre en barres rocheuses, bois en bosquets abrités |
| Friche urbaine | Ferraille en casses, carburant au milieu des casses, bois en bosquets à l'écart |

- Ni les quantités, ni les types, ni les identifiants ne changent. Les deux gisements de chaque type les plus proches du centre restent en place, comme le décor.
- La campagne garde la version et la famille du placement ; « Rejouer cette carte » rend la même carte. Une campagne d'avant garde la sienne au bit près.
- Une carte trop pleine pour ses amas garde la place de la graine, et la fiche « Milieu et nature » le dit.
- Mesure sur 320 graines : aucun échec, un repli, distance moyenne au centre inchangée (médiane +0,3 %, de −3,4 % à +4,4 %).

Réserves : jamais joué en partie réelle. Hors gisements de départ, la nourriture à moins de 37,5 m baisse en plaine (399 → 153) et en zone humide (437 → 162) : ouverture à surveiller. La friche urbaine est rare (2 graines sur 320). Le monde sans bord garde ses propres gisements.

**Première tranche livrée [LIVRÉ] : la fiche de graine**, toutes campagnes
(`src/seed-card217.js`, présentation seule, test
`tests/seed-card217.test.cjs`)

- Le carnet, classement « Sur le terrain », affiche sous les échelles
  d'exploration une fiche de graine repliable : graine et profil de paysage,
  milieu dominant et milieux voisins autour de D-17, rivière et côte les
  plus proches (ou « aucune eau proche »), densité urbaine en un mot (isolé,
  rural, périurbain, urbain), gisements de bois, de pierre et de ferraille à
  portée de marche du centre, premiers lieux de la carte, et un conseil
  d'ouverture déduit de ces seuls faits.
- Deux boutons copient la graine seule ou la fiche entière.
- Au menu, une ligne sous le champ de graine résume la carte en cours.
- La fiche est une fonction pure du monde déjà généré : aucun tirage, aucun
  état sauvegardé. Elle compte les gisements à leur quantité d'origine et ne
  change donc pas avec la récolte.

Réserves : elle nomme des agglomérations, une carrière ou une casse avant
leur reconnaissance. Les cartes d'avant G6 n'ont ni milieu ni eau relevés.

**Deuxième tranche livrée [LIVRÉ] : la fiche qui compte et l'aperçu avant le
départ**

- La fiche affiche la **famille de milieu** de la campagne avec son avantage
  et sa contrainte chiffrés ; une campagne d'avant la règle n'affiche aucun
  effet. Le conseil d'ouverture part de ces effets réels (« Forêt : bois
  +15 %, fermes −10 % — ouvrez en bois, prévoyez plus de fermes »).
- Les **trois lieux remarquables les plus proches de D-17** sont nommés avec
  leur genre, leur direction et leur distance, mesurée depuis le centre de
  la cité. **[DÉCISION, livrée] Divulgation : nom et distance seulement.**
  Le nid et le lot ne s'affichent que dans le carnet, pour un lieu déjà
  repéré, et dans leur état réel : nid, nid vidé avec lot à charger, reste
  du lot, lot emporté. L'aperçu au menu ne les montre jamais.
- **Aperçu avant le départ** : au menu, sous le champ de graine, le bouton
  « Aperçu de la carte » trace à part la région de la graine saisie et
  affiche sa fiche. Le calcul ne part que sur clic, un seul à la fois, et
  son résultat est gardé par graine. Aucune campagne n'est créée, aucune
  sauvegarde touchée.
- L'aperçu utilise les versions de région que le départ choisirait (une
  même fonction, `DeadwallWorldPack131.startVersions`, sert au départ réel
  et à l'aperçu) : il est identique à la fiche du carnet après le départ,
  hors gisements locaux.

**Troisième tranche livrée [LIVRÉ]** : l'aperçu trace la région **en
arrière-plan** (Web Worker), le menu reste utilisable pendant le calcul.
Si l'arrière-plan est refusé ou échoue, la page trace elle-même et prévient
que le menu ne répond pas pendant ce temps. Un départ ou une reprise
abandonne l'aperçu en cours. L'aperçu dit qu'il ne vérifie pas la carte
locale et qu'une carte impraticable est remplacée au départ (§11.4).

Réserves : le calcul dure toujours 7 à 9 s. Il ne fige plus le menu sur le
web, mais le fige encore dans l'application de bureau et la version
autonome en un fichier, qui n'autorisent pas l'arrière-plan (déduit de leur
configuration, non lancé). L'aperçu ne compte pas les gisements à portée du
centre. **[Corrigé depuis]** Un lieu n'est plus repéré depuis la cité (§7.13, lieux remarquables, deuxième tranche). Le repérage a été
simulé par sauvegarde, pas joué.

**Travaux de terrain** (direction « un terrain modifiable », plus haut)

**Première tranche livrée [LIVRÉ] : le fossé**, nouvelles campagnes seulement
(`src/earthworks217.js`, valeurs dans `C.Earthworks217Rules`, test
`tests/earthworks217.test.cjs`)

- Le fossé se choisit au catalogue, onglet Défense, dès l'âge Refuge, et se
  pose case par case dans l'emprise de la cité (44 cases autour du centre).
  La pose coûte 4 bois ; la case est ensuite creusée à la main en 10 s de
  travail, par les ouvriers (après les autres chantiers) ou par le
  Commandant immobile à portée.
- Un fossé ouvert ralentit l'infecté qui le traverse (vitesse ×0,55) et
  ajoute un coût de passage : une partie de la horde le contourne quand le
  détour est court. Il ne bloque aucun passage, n'inflige aucun dégât et ne
  gêne ni les ouvriers ni le Commandant.
- Les infectés abattus dans le fossé ou à son bord y tombent. Chaque case
  absorbe 6 corps ; au-delà elle est comblée et n'a plus d'effet. L'ordre
  « déblayer » existant, et la corvée de déblaiement (§8.5), vident les
  fossés après les murs, à la même cadence.
- Le fossé n'est pas un ouvrage du monde : il tient dans un registre à part,
  sauvegardé par case, pour ne jamais devenir un obstacle attaquable.

Réserves : aucun assaut réel n'a été joué ; l'effet sur le choix des fronts
n'a pas été observé. Une ligne simple devant un front dense sera vite
comblée. À 4 bois, un joueur peut tapisser les approches (256 cases au
plus). Un clic par case, pas de tracé en ligne. Le fossé n'est pas dessiné
dans la vue à la première personne. Le Commandant creuse dès qu'il reste
immobile près d'un fossé, sans geste explicite. Le remblai est gratuit,
alors que la direction le veut payant.

**Deuxième tranche livrée [LIVRÉ] : talus, douve, remblai, tracé en ligne**

- Chaque case de fossé creusée laisse sa **terre**. Le **talus** la consomme
  (2 terre, 6 s de travail) contre un mur ou au bord d'un fossé. Adossé à
  un mur, il faut **8 corps de plus pour franchir l'amas** : la règle de
  franchissement du jeu est relue, pas remplacée, et un amas plus haut passe
  toujours. Au bord d'un fossé ouvert, il ralentit encore la traversée
  (×0,85). On peut l'araser, sa terre est rendue.
- La **douve** est un fossé mis en eau avec l'eau de cité (4 par case, puis
  un entretien continu). Elle ralentit davantage (×0,4) et absorbe 12 corps,
  qui restent dans l'eau et comptent pour la salubrité (§8.7). En pénurie,
  elle se vide et redevient un fossé.
- Le **remblai** coûte 1 terre ou 2 pierre, puis 5 s de travail.
- Fossé et talus se **tracent en ligne** par glissé, avec aperçu et coût
  total (32 cases au plus).
- Tout travail à la main du Commandant demande **ACTION / E**.
- La sauvegarde de la première tranche est convertie.

Réserves : rien n'a été joué en vraie vague.

**Troisième tranche livrée [LIVRÉ] : carrière, défrichage, couvert du talus,
vue à la première personne**, nouvelles campagnes seulement
(`src/groundworks219.js`, valeurs dans `C.Groundworks219Rules`, test
`tests/groundworks219.test.cjs`).

- La **carrière** se choisit au catalogue, onglet Industrie, dès l'âge Camp
  fortifié. C'est un chantier d'une case dans l'emprise de la cité : 10 bois
  et 6 ferraille, puis 24 s de travail des ouvriers ou du Commandant
  (ACTION / E). Ouverte, elle devient un gisement de 220 pierre, récolté
  comme les autres. Épuisée, elle reste une **cicatrice** sauvegardée où
  rien ne se bâtit. Trois carrières par campagne, épuisées comprises.
- Le **défrichage** marque des arbres de l'emprise (autour du Commandant, ou
  ceux qui masquent un poste de tir). Les ouvriers en récolte les abattent
  d'abord ; le bois est un prélèvement ordinaire. Un arbre debout cache aux
  tourelles et aux fusiliers l'infecté qui passe dessous, sauf à moins de
  5 cases : défricher dégage le champ de tir.
- Le **talus protège un tireur** : un fusilier ou le Commandant posté sur un
  talus dressé ne reçoit que 70 % des dégâts d'un infecté au contact.
- Plus de **mise en eau** d'une douve de l'alerte à la fin de l'assaut.
- Les lectures de risque (entretien de la ligne, coordination, amas de
  corps) comptent le talus adossé : elles n'annoncent plus un franchissement
  avant qu'il ait lieu.
- Fossés, douves, talus et carrières sont dessinés dans la **vue à la
  première personne**.

Réserves : aucune vague réelle n'a été jouée. Dans la vue à la première
personne, un fossé est une dalle sombre bordée de déblais, pas un creux. Le
couvert des arbres est une règle nouvelle, jamais éprouvée. Les soldats ne
vont pas d'eux-mêmes se poster sur un talus. Les invités de la coopération
voient ces travaux depuis « Ce que voit l'invité » (§7.14).

**Travaux de terrain et convoi d'eau [LIVRÉ].** La garnison ravitaillée creuse un fossé, puis lève un talus, un chantier à la fois, payés au dépôt et décidés sur place. Ils augmentent l'effectif que l'avant-poste tient face à une migration. Une migration tenue éboule le fossé ; la garnison le recreuse. Un avant-poste à 300 m au plus d'une eau douce peut envoyer de l'eau aux citernes à la place du butin, par la même route, avec les mêmes pertes.

**[LIVRÉ, expérimental] Gradient de distance.** Dans le monde sans bord, s'éloigner de D-17 est plus dangereux et plus riche. Cinq bandes : Environs (moins de 2 km, inchangés), Arrière-pays (6 km), Lointain (12 km), Confins (24 km), Au-delà des confins. Les relais s'espacent, les lieux infestés se multiplient, les infectés et les hordes sont plus nombreux, les réserves plus garnies. Les points de vie ne changent jamais. Les lieux remarquables existent aussi dans les cantons ; leur nid et leur lot grossissent avec la distance. Le poste affiche la bande et un message annonce l'entrée dans une bande plus lointaine. Le visité reste : une campagne antérieure garde sa cité et ses cantons vus ; seuls ses cantons jamais vus suivent le gradient. [DÉCISION Q21] La génération 12 reste une option expérimentale, sans gel des règles.

#### La vraie Terre **[LIVRÉ, nom provisoire « Le monde d'avant »]**

Une campagne peut naître sur un point réel du globe, à l'échelle 1:1. Le lieu
remplace la graine ; les règles, la boucle et la difficulté restent celles du
monde sans bord. Vues du dessus et à la première personne lisent la même
simulation. Contrat, sources et limites : `docs/REAL_EARTH_219.md`.

### 7.14 Se déplacer dans le monde **[DÉCISION]**

#### Véhicules à entretenir

**[LIVRÉ]** Neuf véhicules pilotables : skate, vélo, moto, compacte, break,
buggy, fourgon, bus, camion. Vitesses de 6,2 à 20 m/s, coffres de 4 à 260,
réservoirs de 10 à 65. Santé de 45 à 760 ; épave à zéro. Une révision du
moteur réduit la consommation de 20 % sur 2 000 m. Aucune panne au hasard.

**[LIVRÉ], nouvelles campagnes** (`src/roads219.js`, `src/garage219.js` ; détail plus bas)

- **Usure plutôt que hasard** : une panne vient d'un entretien négligé, que
  le joueur pouvait prévoir.
- **Remorquage** d'une épave par un véhicule plus lourd.
- **Bruit** : un moteur attire, selon sa taille. Le vélo reste le véhicule de
  l'éclaireur.
- **Garage** de cité : entretien, remise en état, abri. Reste **[PROPOSITION]** :
  la modification des véhicules et le chargement des convois au garage.

#### Avant-postes bâtis

**[LIVRÉ]** Un relais s'ouvre dans un lieu sécurisé ou allié : 8 s, 8 bois et
4 ferraille, capacité 120, repos possible. Un lieu sécurisé peut être
réinfesté. Dans une campagne d'avant les avant-postes, rien ne se construit au loin.

**[LIVRÉ], nouvelles campagnes** (`src/outposts217.js`, `C.Outposts217Rules.ranks`).
Le relais devient le premier rang d'un **avant-poste** :

| Rang | Ce que c'est | Ce qu'il permet |
|---|---|---|
| Relais | Un coffre et un lit | Point de retour, dépôt, repos |
| Poste | Une garnison deux fois plus solide, fossé et talus possibles | Lot de convoi et portée radio plus grands |
| Avant-poste | Une garnison trois fois plus solide | Convois les plus lourds, radio la plus longue ; plus bruyant |

- Mêmes règles que la cité : chantier, garnison nourrie, signature locale.
  Reste **[PROPOSITION]** : enceinte réellement fermée, dépôt de carburant et
  garage au loin.
- Un avant-poste **peut tomber**. Il n'attire pas de vague numérotée mais des
  migrations et, plus tard, des factions (§4).
- **Aucun plafond fixe [DÉCISION]** : on tient autant d'avant-postes qu'on
  peut en nourrir, en garnir et en relier par une route gardée. La limite est
  logistique, comme partout ailleurs dans le jeu.

#### Routes à sécuriser

**[LIVRÉ]** Les routes servent au guidage et aux chemins de retour. Dans les
nouvelles campagnes elles se sécurisent (`src/roads219.js`), par quatre états par
tronçon :

`Inconnue → Reconnue → Dégagée → Gardée`

- **Dégager** : retirer les épaves, déjà démontables aujourd'hui.
- **Garder** : un avant-poste ravitaillé au bout de la route.
- Une route gardée est **rapide et sûre** ; les fourgons des territoires et
  les convois l'empruntent seuls.
- Règle déjà vraie dans la cité et qui reste vraie ici : **une bonne route
  sert aussi l'ennemi**. Une route gardée guide les migrations vers D-17.

#### À pied et campement

**[LIVRÉ]** Quatre bivouacs au plus, 600 s chacun, 12 bois et 6 ferraille ;
repos contre 3 vivres. Torche, feu de camp et lanterne fonctionnent en
région. Un bivouac n'arrête ni la nuit ni les vagues.

**[LIVRÉ], nouvelles campagnes** (`src/roads219.js` ; l'obscurité est peinte par
`src/frontier-art.js` et `src/visibility146.js`). La nuit dehors pèse :

- un feu **protège et signale** à la fois : chaleur et visibilité contre
  attraction locale ;
- les nuits noires s'appliquent aussi en région ;
- une sortie à pied de plusieurs jours impose de choisir **où dormir** avant
  la tombée de la nuit.

#### Deux tranches livrées **[LIVRÉ]** : avant-postes, routes gardées, butin réel

Nouvelles campagnes seulement (`src/outposts217.js`, valeurs dans
`C.Outposts217Rules`, test `tests/outposts217.test.cjs`).

- **Avant-poste** : décidé au dépôt de D-17, sur un lieu régional déjà vu,
  infesté puis vidé de ses occupants (ou un lieu remarquable dont le nid est
  vidé), relié à D-17 par la route. Deux fusiliers quittent la cité ; 30
  bois, 20 ferraille, 20 nourriture et 20 munitions sont pris au stock.
  Ouvert dès l'âge « Avant-poste ».
- **[DÉCISION, livrée]** **Aucun plafond par âge** : on en tient autant
  qu'on a de fusiliers et de stock.
- **Entretien** : à chaque vague, en phase calme, 2 nourriture du dépôt par
  avant-poste. Non ravitaillée, une garnison ne garde plus sa route et
  n'envoie pas de convoi, jusqu'au prochain ravitaillement payé. C'est la
  vraie limite une fois le plafond retiré.
- **Route gardée** : l'itinéraire routier existant entre D-17 et
  l'avant-poste, tant qu'il tient et qu'il est ravitaillé. Un fourgon qui
  rentre de ce côté n'est pas barré par les Rouleurs (§4.7).
- **[DÉCISION, livrée]** **Convoi sur le butin réel** : à chaque vague, en
  phase calme, 16 unités au plus du butin du lieu arrivent seules au dépôt,
  contre 2 carburant. Le convoi prélève dans le registre régional, par le
  même chemin que la fouille à la main : ce que le Commandant a pris n'est
  plus au convoi, et inversement. Les contenants verrouillés restent sur
  place ; les ouvrir relance le convoi. Sans carburant ou dépôt plein, il
  reste sur place.
- **Abandon** : au dépôt. Les deux fusiliers rentrent ; le coût reste perdu.
- **Radio** : elle porte à 3 000 m de D-17 et de chaque avant-poste (§7.15).
- Un avant-poste créé avant la deuxième tranche garde son lieu et sa
  garnison et repart sur le butin réel restant.

Réserves : jamais joué en partie réelle. Un avant-poste ne peut pas tomber
et n'a pas de signature. « Côté gardé » est la direction de l'avant-poste,
pas le tracé de la route. Les fusiliers rendus sont des fusiliers neufs. Le
convoi n'est pas dessiné, et vide les ressources dans un ordre fixe, sans
choix du joueur. Sur les lieux proches de la graine 17117, le butin
prenable est surtout de la ferraille (44 à 99 unités par lieu), les
ressources rares étant souvent sous clé. 16 unités pour 2 carburant et 2
nourriture restent sans doute généreux.

Livrés depuis : rangs et chantier sur place, chute et réinfestation, états de
route, routes suivies par l'ennemi, rappel par les routes gardées, fourgons des
territoires, entretien des véhicules (ci-dessous et chapitre des avant-postes).
La signature locale aussi : le bruit d'un avant-poste porte selon son rang.

#### Troisième tranche livrée **[LIVRÉ]** : rangs, chute, signature, retour

- **Rangs** : Relais, puis Poste (40 bois, 30 ferraille, 20 pierre,
  1 min 30 de chantier), puis Avant-poste (60 bois, 50 ferraille, 30
  pierre, 20 munitions, 2 min 30), décidés sur place en sortie. Chaque rang
  agrandit le convoi (16, 24, 32), étend la radio (3, 4, 5 km), rend la
  garnison plus solide (elle tient contre 120, 240, 360 infectés) et plus
  bruyante.
- **Chute** : pendant une sortie, une migration plus nombreuse que ce que
  la garnison tient (moitié moins sans ravitaillement) fait tomber
  l'avant-poste : fusiliers tués, route plus gardée, convois arrêtés, lieu
  réinfesté de 3 à 6 infectés. Annoncé, radio comprise.
- **Signature** : en sortie, le bruit d'un avant-poste infléchit les
  migrations et meutes voisines vers lui — diversion et risque de chute.
- **Retour** : par un côté gardé, le budget de retour du Commandant ne
  compte plus la marge de détour.

Réserves : jamais joué. Les hordes de la région ne marchent qu'en sortie :
un avant-poste ne tombe jamais pendant que le Commandant est dans la cité.
La diversion est faible (environ 14 % du cap d'une migration) et ne réduit
pas les vagues. Un Relais risque d'être très fragile pendant les sorties
longues. « Une bonne route sert aussi l'ennemi » est livré par la tranche
suivante.

#### Quatrième tranche livrée **[LIVRÉ]** : états de route, entretien, nuit dehors

Nouvelles campagnes seulement (`src/roads219.js`, valeurs dans `C.Roads219Rules`, test `tests/roads219.test.cjs`).

- **« Les routes », deuxième échelle** : la fiche « Routes et véhicules » compte les tronçons par état et indique le plus proche à reconnaître et le plus proche à dégager.
- **États** : Inconnue → Reconnue (60 % du tronçon parcouru) → Dégagée (deux épaves au plus démontées jusqu'au bout, aucune Traîne-épave en travers) → Gardée (route d'un avant-poste ravitaillé). Seul le parcours est sauvegardé ; le reste est relu des faits.
- **Une bonne route** : vitesse +8 % dégagée, +15 % gardée ; usure moindre.
- **Elle sert aussi l'ennemi** : une migration à moins de 350 m d'une route gardée la remonte vers D-17, jusqu'à 900 m de la cité.
- **Usure** : en mètres réels, pleine à 12 000 m. Au-delà de 40 %, le véhicule ralentit, de 30 % au plus. Il ne tombe pas en panne et n'est jamais perdu. Entretien au prorata, 12 ferraille et 4 bois au plus, au dépôt ou dans le sac.
- **Nuit dehors** : sans feu, abri ni véhicule, l'endurance revient deux fois moins vite. Un feu protège mais attire, plus loin encore par nuit noire. Une halte choisie avant la nuit (bivouac, feu, avant-poste, relais) et tenue 40 s rend 15 points de vie au matin.

Réserves : jamais joué en partie réelle. L'usure ne ralentit pas dans D-17.

**Territoires et routes [LIVRÉ]** (`src/roads219.js`, `src/outposts217.js`). Un territoire vaut ce que vaut sa route. Le lot d'un avant-poste quitte le lieu et roule vers D-17 pendant un temps qui suit la distance, l'état de la route et la saison ; ce qui part est ce qui arrive ou ce qui est perdu. Une horde proche en prend une part, moindre si la route est gardée ; une Traîne-épave l'arrête. Une route coupée se dit : le carnet nomme le tronçon et ce qui le rouvre. Un véhicule en panne se fait remorquer depuis D-17, plus cher et plus lentement qu'un retour au volant. Le moteur attire selon le véhicule et l'allure. Le Commandant rappelé gagne du temps sur les routes gardées, sans jamais être déplacé. Campagnes neuves seulement.

**Un seul lieu, deux regards [LIVRÉ], toutes campagnes.** La vue FPS de la citadelle montre le quartier de la vue 2,5D : mêmes maisons et mêmes toits, mêmes stations, clôtures, épaves et arbres. `src/plan-fps219.js` lit le plan, les nœuds, le garage et le véhicule en service ; il ne crée ni stock, ni tirage, ni collision. Un gisement épuisé disparaît ; un grand véhicule fouillé reste, portière ouverte. Ces volumes ne bloquent pas la visée : ce choix relève de la simulation, pas du rendu.

**Lumière et matière en vue FPS [LIVRÉ].** Le rendu reste sobre : terre, acier patiné, béton, lumière sodium. Un effet de lumière vient toujours d'une source présente dans la partie. Rayons, brume et halo sont plafonnés pour que la horde se lise de nuit comme à contre-jour. Une silhouette dit la nature réelle de l'infecté ; elle ne change ni sa taille, ni sa zone touchée, ni sa force.

**Herbe et gerbes en vue FPS [LIVRÉ].** Une gerbe vient toujours d'un fait de la partie : tir réel, pluie, vague formée, feu en cours. Terre, éclats et étincelles, sang sombre et bref : ni jet spectaculaire, ni couleur vive. L'herbe reste sous la hauteur d'un rampant et ne cache rien à la visée. Rien n'est tiré ni sauvegardé. Voir `docs/ATMOSPHERE_219.md`.

**Matières calculées [LIVRÉ], vues de dessus.** Le relief vient de la matière et du vrai soleil, jamais d'une teinte ajoutée : terre, acier patiné, béton, sodium. Le sol reste moins contrasté que les infectés, et chaque acteur a une assise sombre. La nuit reste noire hors des vraies lampes. Rien n'est tiré ni sauvegardé. Un état de panne ne cache jamais le bâtiment : il le refroidit et le signale par une pastille. La neige se pose sur ce qui est dehors, jamais dans un intérieur. Voir `docs/MATTER_219.md`.

**Armes de récupération et apparences [LIVRÉ].** Une arme se choisit pour un usage : se taire, attirer, percer, repousser, tenir une porte. Le bruit, la masse, l'usure et la munition en sont le prix. Rien de futuriste. Une apparence rappelle un fait vécu par la cité (vague tenue, route gardée, compagnon perdu, saison passée). Elle ne s'achète pas, ne se tire pas au sort et n'a aucun effet de jeu. En vue FPS, l'hôte sert un affût : c'est l'affût qui tire. Son arme personnelle reste accrochée au flanc, visible et inerte. Le Commandant vu par un joueur invité porte l'arme qu'il a réellement en main.

**Ce que voit l'invité [LIVRÉ].** Il lit la même ville que l'hôte : eau, terrassements, garage, avant-postes, lieux singuliers et volumes du plan. L'hôte envoie des états ; l'invité refait depuis la graine ce qui ne change pas. Aucun de ces dessins ne crée de stock, de dégât ni de tirage. Au loin, il voit moins d'arbres que l'hôte, car il ne reçoit que les 160 gisements les plus proches.

**Territoires ouverts [LIVRÉ], toutes campagnes.** Un lieu sans bâtiment montre son usage au sol (`src/open-ground219.js`) : chaque voie mène quelque part, et chaque accès rejoint une route.

**Garage de la cité [LIVRÉ], nouvelles campagnes.** Il abrite les véhicules rentrés, avec leur coffre, leur réservoir et leur usure. Il a six places. Il remet structure et usure à neuf, au calme, pour moins cher que dehors, et reçoit directement ce qu'une dépanneuse ramène. Un seul véhicule roule à la fois. Un garage détruit emporte tout ce qu'il contient ; occupé, il ne se démonte pas. Réserves : équilibrage non joué. Les véhicules garés se voient en FPS (`src/plan-fps219.js`) et chez l'invité (« Ce que voit l'invité »).

### 7.15 La cité autonome **[DÉCISION]**

#### D'où l'on part **[LIVRÉ]**

- Quand le Commandant est en région, **D-17 continue d'être simulée en temps
  réel** : vagues, ouvriers, production, tourelles, fusiliers.
- Le joueur absent n'est plus ciblé par les infectés de la cité.
- Une alerte s'affiche à chaque passage en phase d'alerte ou d'assaut ; le
  tableau régional montre la phase en cours de D-17.
- Avant le départ, un bilan signale les postes sans munitions ou sans
  courant et l'état du centre.
- Il n'existe **ni radio, ni retour d'urgence** : il faut revenir
  physiquement à la porte.
- Si le centre tombe pendant l'absence, la campagne est perdue.
- **Incohérence** : l'escalade verticale, la population verticale et les
  meutes sauvages sont **en pause** pendant l'absence. Une partie de la cité
  se défend, une autre attend le joueur.

#### Direction

1. **Tout ou rien.** Pendant l'absence, tous les systèmes de siège tournent,
   ou aucun. La pause partielle du siège vertical est à lever en premier.
2. **Consignes d'absence.** Avant de sortir, le Commandant fixe une posture
   pour chaque district (§8.2) : tenir, se replier sur une enceinte donnée,
   sacrifier un secteur. Les responsables l'appliquent ; ils n'improvisent
   pas.
3. **Radio.** Un poste radio transmet des messages **factuels** : front
   annoncé, brèche, secteur perdu, munitions basses. Sa portée dépend des
   émetteurs des avant-postes. Hors de portée, c'est le silence, et le
   silence fait partie de la tension.
4. **Rappel.** Pas de téléportation. Le rappel trace le chemin le plus rapide
   par les routes gardées. Rentrer à temps est une affaire de routes, donc de
   préparation.
5. **Estimation honnête.** À la porte, le bilan de départ indique ce que la
   cité peut raisonnablement tenir sans le Commandant. C'est une estimation,
   jamais une garantie.
6. **Le dernier carré [DÉCISION].** Si le centre tombe pendant l'absence du
   Commandant, la campagne n'est pas perdue sur-le-champ :
   - les survivants se replient dans un **dernier réduit** ;
   - un **délai** s'ouvre, annoncé par radio si elle porte ;
   - le Commandant doit **rentrer et reprendre le centre** avant la fin du
     délai ;
   - passé ce délai, ou si le réduit tombe, c'est la défaite.
   **Aucun chrono arbitraire** : le réduit tient tant qu'il a des
   défenseurs, des munitions et des vivres. Une cité préparée tient
   longtemps ; une cité négligée, presque pas. Le joueur voit ce qu'il reste
   au réduit, pas un compte à rebours.
   **Après la reprise : une cité à reconquérir.** Le centre est repris, mais
   les districts sont perdus : bâtiments dégradés mais debout, population
   réduite, secteurs à reprendre un par un selon les règles du §8.3. Les âges
   et connaissances acquis restent acquis. Le dernier carré n'efface pas la
   cité ; il transforme la campagne en reconquête.
   La règle ne vaut **que pour l'absence** : un centre détruit sous les yeux
   du Commandant reste une défaite immédiate.

#### L'autonomie comme progression

| Âges | La cité sans le Commandant | Exploration possible |
|---|---|---|
| 1–2 | Ne tient pas une nuit | Abords, entre deux vagues |
| 3–4 | Tient une vague ordinaire, pas une brèche | Abords, retour avant l'alerte |
| 5–6 | Tient si les consignes sont bonnes | Secteurs, pendant une vague |
| 7+ | Tient plusieurs nuits, perd parfois un district | Région, plusieurs jours |

L'autonomie se **gagne** : c'est la récompense de l'automatisation, des
districts et des routes. Elle est le lien direct entre le pilier « bâtir la
mégacité » et l'exploration.

Propriétaires : `frontier.js`, `departure130.js`, `frontier-ui.js`,
`vertical-siege176.js`, `vertical-population181.js`, `game.js`.

#### Première tranche livrée **[LIVRÉ]**

Direction 1, « tout ou rien » : pendant une sortie régionale, D-17 est
désormais **simulée en entier**.

- **Siège vertical** : pression des faces, ascension, chute, escaliers,
  passerelles et attaques de palier continuent.
- **Personnel vertical** déjà affecté : trajets, livraisons, réparations,
  soins et gardes continuent.
- **Bandes errantes** : elles restent **suspendues** pendant l'absence,
  comme avant. Une première version les faisait avancer : le parcours de
  terrain de la CI a montré qu'une cité des premiers âges tombait alors en
  moins de quatre minutes, sans avoir subi une seule vague. Les lever
  demandera une règle de distance ou de délai, donc un équilibrage.
- Le Commandant absent n'est ni visé ni blessé par un grimpeur, et sa
  position mémorisée à la limite n'encombre plus aucun passage.
- Les **ordres** (affecter, transférer, rappeler, bâtir) exigent toujours sa
  présence : la cité n'improvise pas.
- La première arrivée de la horde sur un chemin de ronde est annoncée une
  fois par les notifications ordinaires, qui restent affichées en région
  comme les annonces de brèche, de secteur perdu et de pénurie d'eau.
- Test `tests/absence-coherence216.test.cjs`. Aucune valeur d'équilibrage,
  format de sauvegarde inchangé.

Conséquences à connaître :

- **L'absence est plus dangereuse qu'avant aux âges tardifs** : un rempart
  peut être escaladé pendant que le Commandant est sorti. Aucun
  rééquilibrage n'a été fait.
- Les cités sans rempart vertical ne sont pas concernées.

Livrés depuis, dans ce chapitre : radio et portée, consignes d'absence,
estimation au départ, bandes errantes sous condition d'équité, dernier carré.
Le rappel par les routes gardées aussi (« Territoires et routes »).

**Radio et consignes, première tranche [LIVRÉ]**
(`src/city-radio217.js`, valeur dans `C.CityRadio217Rules`, test
`tests/city-radio217.test.cjs`)

- **Radio, toutes campagnes** : pendant une sortie en région, un répartiteur
  (Sami V.) relaie les faits de D-17 : front annoncé, assaut, brèche nommée,
  secteur perdu ou repris, mur qui menace de céder, amas imminent ou
  franchi, pénurie d'eau, moral au plus bas, centre gravement endommagé,
  munitions communes épuisées.
- Chaque fait est daté et annoncé une fois par épisode ; jamais quand le
  Commandant est sur place, ni à la reprise d'une sauvegarde. Une
  aggravation est réannoncée, une amélioration non.
- Le poste s'affiche pendant la sortie ; les douze derniers messages restent
  dans le carnet, onglet Situation.
- **Consignes, nouvelles campagnes seulement** : avant de sortir, le
  Commandant fixe une consigne pour toute la cité : tenir la ligne, replier
  les combattants à la première brèche, ou repli général à la première
  brèche. La cité l'applique seule, une fois par vague, par les ordres de
  repli existants, et lève le repli quand l'assaut est fini. Si le
  Commandant rentre avant, c'est à lui de le lever.
- Aucune règle de combat nouvelle. Les bandes errantes restent en pause
  pendant l'absence.

Réserves : jamais joué en vraie partie ; la brèche vue au navigateur venait
d'un mur détruit par script. **[LIVRÉ ensuite]** La radio porte à 3 000 m
de D-17 et de chaque avant-poste (§7.14), nouvelles campagnes seulement ;
la consigne d'absence s'applique toujours, même hors de portée. L'absence, c'est la sortie
régionale seulement. Risque du repli général en absence : les ouvriers
cessent de produire jusqu'à la fin de l'assaut, les portes peuvent être
closes au retour, et les sections restent groupées au centre après la
levée. À valider côté récit : Sami V. est-il bien vivant à D-17 ?

La consigne d'un district s'affiche avec son responsable, sa garnison et sa réserve (§8.2). Elle s'applique même si le poste est vacant.

**Rappel par les routes [LIVRÉ]** (nouvelles campagnes) Avant la nuit, si la radio porte, D-17 rappelle le Commandant : le chemin le plus rapide selon l'état des routes est tracé en région et sur la carte, avec la distance, la durée et la part gardée. Il peut aussi être demandé depuis la fiche. Le Commandant n'est jamais déplacé.

Sacrifier un secteur : §8.3. Dernier carré et estimation : plus bas.

**Dernier carré, estimation et bandes errantes [LIVRÉ]**, nouvelles campagnes (`src/last-stand219.js`, `C.LastStand219Rules`, test `tests/last-stand219.test.cjs`)

- **Dernier carré** : si le centre tombe pendant une sortie en région, les survivants tiennent un réduit : l'enceinte intérieure si elle est encore fermée, sinon le dépôt. Il tient tant qu'il a des défenseurs, des munitions et des vivres, consommés au rythme ordinaire. Aucun compte à rebours : l'encart montre ce qu'il reste. Que l'un des trois manque, et c'est la défaite.
- **Prix du repli** : les autres secteurs sont perdus selon le §8.3 ; un quart des non-combattants, les plus éloignés, n'atteint pas le réduit ; les bâtiments restent debout, à 60 % d'intégrité au plus. Hors de l'enceinte intérieure, plus rien ne produit.
- **Coups portés au centre** : une petite part atteint les défenseurs.
- **Reprise** : le Commandant rejoint le centre, abords dégagés à 10 m. Le centre repart à 25 %. Âges et connaissances restent acquis ; les secteurs se reprennent un par un.
- **Radio** : elle annonce la chute, puis l'affaiblissement. Hors de portée, rien n'est annoncé ni affiché.
- Un centre détruit sous les yeux du Commandant reste une défaite immédiate.
- **Estimation à la porte**, toutes campagnes : nombre de vagues que la cité peut tenir seule (5 au plus) et ce qui manquerait d'abord, présenté comme une estimation.
- **Bandes errantes** : pendant l'absence, à partir de l'âge 5, après une vague tenue, à plus de 34 m du centre et deux fois plus espacées. Jamais pendant un dernier carré.

Limites : jamais joué à la main. L'estimation ignore le terrain, les fronts et les réparations.

---

## 8. Profondeur du siège et fin de jeu

### 8.1 Rendre chaque nuit mémorable **[DÉCISION : priorité]**

Une nuit réussie se raconte en une phrase : « La porte est a cédé, on a tenu
la deuxième enceinte, on a repris l'atelier au matin. »

| Besoin | État d'origine | Direction, et ce qui en est livré |
|---|---|---|
| Lire les fronts | Annonce du ou des fronts | **[LIVRÉ en partie]** Le front nomme son côté et la ligne exposée (`siege-readout.js`, `sectors219.js`) ; l'effectif annoncé est celui de toute la vague, le jeu tirant le front de chaque arrivée à son entrée. |
| Vivre la brèche | Chute d'un mur ou d'une porte | **[LIVRÉ]** La brèche est un **événement nommé** : alerte, côté, ouvrage, compte des infectés entrés (`fallback-order.js`, `breach217.js`, `breach-signs219.js`). |
| Se replier | Repli des escouades vers une redoute | **[LIVRÉ]** Un **ordre de repli par enceinte**, qui déplace garnison et ouvriers d'un seul geste (`fallback-order.js`). |
| Choisir | Secteurs sacrifiables en phase d'alerte | **[LIVRÉ]** Sacrifice depuis le dossier des secteurs, tant que la ligne est fermée (`sectors219.js`) ; la carte du pan menacé propose tenir, évacuer, sacrifier (`breach-signs219.js`). |
| Gérer le terrain | Pression des cadavres | **[LIVRÉ]** Amas **visible et lisible** : hauteur, seuil, franchissement imminent (`corpse-heaps217.js`). |
| Conclure | Récompenses de vague | **[LIVRÉ]** Un **bilan de nuit** : secteurs perdus et repris ; pertes ; munitions tirées (`siege-readout.js`). |

Aucune de ces directions n'ajoute de vie aux infectés. Toutes ajoutent de la
géographie.

#### Première tranche livrée **[LIVRÉ]**

Le dossier **Situation** s'ouvre désormais sur deux cartes :

- **Signature de la cité** : la valeur, ses quatre parts (bâtiments achevés,
  population, consommation électrique, nombre de structures) et son effet sur
  la vague en cours, en pourcentage et en nombre d'infectés supplémentaires.
- **Dernière nuit** : durée, infectés éliminés, équipiers perdus, structures
  perdues, tirs du commandant. Une phrase de bilan est aussi annoncée une
  fois, à la sécurisation.

Détails :

- Module `src/siege-readout.js`, test `tests/siege-readout.test.cjs`.
- Présentation seulement. L'effet sur la horde est **lu** dans le plan de
  vague du moteur, sans recopier sa formule ; le bilan est **lu** dans le
  registre des nuits déjà tenu par la citadelle, jusque-là visible seulement
  au fond d'un dossier.
- Une campagne reprise ne répète pas l'annonce de l'ancienne nuit.

**Munitions de la garnison [LIVRÉ].** Le bilan de nuit sépare les tirs du
Commandant, les munitions des équipiers (fusiliers, gardes de rempart,
ouvriers armés) et celles des tourelles (au sol, caissons, affûts de
citadelle). Elles sont comptées au tir, jamais au ravitaillement. Une nuit
antérieure au relevé n'affiche pas ces lignes. Le poste de tir tenu par le
Commandant et les tirs des invités ne sont comptés nulle part.

Fronts nommés et secteurs perdus ou repris : §8.3.

#### Repli sur l'enceinte intérieure et brèches nommées **[LIVRÉ]**

**[DÉCISION]** Les deux ordres de repli existent, côte à côte, dans l'onglet
Situation du carnet :

| Ordre | Ce qu'il fait | Ce qu'il ne touche pas |
|---|---|---|
| **Repli des combattants** | Les trois sections se replient vers le centre. | Ouvriers et portes. |
| **Repli général** | Sections, ouvriers et spécialistes rentrent ; les portes de l'enceinte intérieure sont verrouillées dès que plus personne n'est dehors. | Rien n'est fermé tant qu'un équipier, ou le Commandant, est dehors. |
| **Lever le repli** | Les portes verrouillées par l'ordre retrouvent leur mode précédent ; les ouvriers reprennent. | Les sections attendent un nouveau point de ralliement. |

- **Enceinte intérieure** : la zone qu'on atteint depuis le centre sans
  franchir un mur ni une porte, quel que soit le mode de la porte. Avec
  plusieurs enceintes, c'est la plus proche du centre.
- Sans enceinte fermée, le repli général replie tout le monde et ne
  verrouille rien : le jeu le dit.
- **Brèche nommée** : quand un mur ou une porte tombe pendant l'alerte ou
  l'assaut, l'annonce donne le **côté** (nord, est, sud, ouest), l'ouvrage, et
  le nombre d'infectés déjà dans l'enceinte intérieure.
- Module `src/fallback-order.js`, test `tests/fallback-order.test.cjs`.
- L'ordre **compose des commandes existantes** (repli des sections, ordre de
  repli des ouvriers, mode des portes) avec leurs propres refus. Il n'ajoute
  ni valeur d'équilibrage, ni stock, ni dégât, ni tirage, et ne modifie pas
  `src/core.js`.

Limites :

- L'ordre de repli en cours, les portes qu'il a verrouillées avec leur mode
  précédent, les brèches ouvertes et la ligne de repli choisie sont
  **sauvegardés** (module additif `fallback217`). Une reprise ne réannonce
  rien ; une sauvegarde plus ancienne se charge sans ordre ni brèche.
- Le repli des seuls combattants vise toujours le centre, comme le repli
  général des campagnes déjà commencées.
- Le repli général est le premier pas du sacrifice de secteur (§8.3), sans
  encore l'évacuation des stocks ni l'état « perdu ».

**Repli dans l'enceinte choisie [LIVRÉ], nouvelles campagnes** (`src/fallback-order.js`, test `tests/sectors219.test.cjs`). Le repli général se fait dans la ligne choisie. Chaque habitant rejoint le logement réel le plus proche où il reste de la place ; à défaut le centre, à défaut un point près d'une porte. Les sections tiennent un point près des portes de cette ligne. Rien n'est verrouillé avant le dernier passage. Une porte que le Commandant tenait fermée se rouvre en passage allié tant que quelqu'un doit la franchir, puis se referme. Si l'enceinte tombe, le repli passe à celle encore fermée. L'ordre est sauvegardé en cours de route.

Réserves : densité de monde aux portes d'une grande cité non mesurée. Après « Lever le repli », les sections sans garnison attendent un nouveau ralliement.

### 8.2 Districts autonomes **[DÉCISION]**

- Un **district** est un secteur fermé doté d'un **responsable**, d'une
  **garnison**, de **stocks propres** et d'un rang de **priorité**.
- Il s'appuie sur le diagnostic topologique existant : pas de district sans
  périmètre réellement fermé.
- Le responsable peut être un compagnon (§2.7) ou un habitant nommé.
- **En temps calme** : le district se ravitaille et répare selon sa priorité.
- **En assaut** : trois ordres par district — *tenir*, *évacuer*, *sacrifier*.
- **Contrepartie** : chaque district ajoute de la signature et immobilise des
  stocks. Dix districts mal reliés perdent plus sûrement qu'un seul bien tenu.
- Révélé à l'âge 6.

#### Première tranche livrée **[LIVRÉ]**

Le jeu reconnaît **toutes les enceintes fermées** autour du centre, de
l'intérieur vers l'extérieur : « Enceinte intérieure », « Deuxième
enceinte », « Troisième enceinte »… Un **district** est la zone d'une
enceinte moins celle des enceintes intérieures ; le reste est « Dehors ».
Une porte reste une limite quel que soit son mode. Pas de district sans
périmètre réellement fermé.

- L'onglet Situation du carnet liste chaque district avec des faits
  comptés : bâtiments achevés, logements, équipiers par rôle, portes et leur
  mode, ouvrages en service et fragiles, infectés présents.
- Dès qu'il y a deux enceintes fermées, le Commandant choisit la **ligne de
  repli général** : tout le monde rentre (au centre, ou dans cette enceinte pour les nouvelles campagnes), et ce
  sont les portes de l'enceinte choisie qui sont verrouillées, et seulement
  quand plus personne n'est au-delà. Si cette ligne tombe, le repli revient
  à l'enceinte encore fermée.
- Module `src/districts.js`, test `tests/districts.test.cjs`. Lecture
  seule : aucune valeur d'équilibrage, aucun stock, dégât, tirage ni état
  sauvegardé. Le seuil de mur fragile est celui du relevé de champ de
  bataille.

#### Deuxième tranche livrée **[LIVRÉ]** : districts commandés, nouvelles campagnes seulement

À partir de l'âge 6 (`src/district-command219.js`, `C.DistrictCommand219Rules`, test `tests/district-command219.test.cjs`).

- **Responsable** : un compagnon ou une figure nommée, un seul poste par personne. Mort ou inapte, il laisse le poste vacant, annoncé une fois. Un district est *commandé* s'il a un responsable et une enceinte réellement fermée.
- **Garnison** : une section existante tient un point près d'une porte, sans poursuite. Elle suit les ordres de repli et regagne son district au calme, repli levé. Un ralliement du Commandant la reprend.
- **Réserve** : des lots de bois, ferraille et pierre pris au dépôt, qui ne servent qu'aux réparations du district par les ingénieurs. Au calme, le dépôt recomplète une réserve entamée. Rendue au dépôt dans la limite du stockage ; rien n'est créé ni perdu.
- **Priorité** : basse, normale ou haute. Ordre des ingénieurs, après la priorité donnée à la structure, et du ravitaillement.
- **Contrepartie** : signature par district commandé, stocks immobilisés, compagnons retirés des sorties.
- Un compagnon en poste est blessé gravement si son côté est perdu.

Limites : les postes suivent le rang de l'enceinte. Si l'intérieure cède, la suivante devient le rang 1 ; le rang laissé vide est suspendu, sans perte. Une enceinte ouverte rend sa réserve inutilisable jusqu'à sa refermeture. Jamais joué en conditions réelles.

Le repli se fait dans l'enceinte choisie (§8.1). L'effet de « sacrifier » sur les réserves est livré, §8.3 ; « évacuer » laisse la réserve en place tant que le secteur n'est pas perdu.

### 8.3 Sacrifice et reconquête **[DÉCISION]**

Le brief demande de « perdre un secteur, se replier puis le reconquérir ».
Cette étape devient un système à part entière.

États d'un secteur :

`Tenu → Menacé → Perdu → Contesté → Repris`

- **Sacrifice volontaire** : une évacuation ordonnée sauve la population et
  une part des stocks, puis scelle les portes intérieures. Abandonner à temps
  doit toujours valoir mieux que perdre.
- **Secteur perdu** : les infectés y stagnent. Les structures se dégradent
  mais ne disparaissent pas. Le secteur ne produit plus et ne compte plus dans
  les capacités ; il compte encore dans la signature.
- **Reconquête** : une opération de jour en trois temps.
  1. **Isoler** : refermer la brèche extérieure.
  2. **Nettoyer** : éliminer ce qui est resté dedans.
  3. **Rétablir** : déblayer les corps, réparer, rouvrir les portes.
- Une reconquête rend les structures à leur intégrité restante : reprendre
  coûte moins cher que rebâtir.
- Révélé à l'âge 9, mais la perte et la reprise simples existent dès qu'il y a
  deux enceintes.

#### Première tranche livrée **[LIVRÉ]**

L'onglet Situation du carnet affiche l'**état des quatre secteurs** de la
cité (nord, est, sud, ouest) et, quand une ligne est ouverte, la
**reconquête en trois temps**.

| État | Ce qui le déclenche |
|---|---|
| Tenu | Ligne intacte, aucun contact. |
| Menacé | Ligne intacte, mais contacts ou murs fragiles de ce côté pendant l'alerte ou l'assaut. |
| Contesté | Un mur ou une porte de ce côté est tombé ; personne n'est encore entré. |
| Perdu | La ligne est ouverte **et** des infectés sont à l'intérieur. |
| Repris | La brèche est rebâtie : annoncé une fois, puis le secteur redevient tenu. |

Reconquête, lue sur l'état réel :

1. **Isoler** : fait quand chaque brèche est recouverte par un mur ou une
   porte en service.
2. **Nettoyer** : fait quand plus aucun infecté n'est près du centre.
3. **Rétablir** : fait quand les deux premiers le sont et que le repli est
   levé.

- Les annonces « Secteur nord perdu » et « Secteur nord repris » paraissent
  une fois par changement.
- Tout est **déduit de faits déjà calculés** : contacts et murs fragiles par
  le relevé de champ de bataille existant, brèches par la chute réelle d'un
  ouvrage. Aucune valeur d'équilibrage, aucun effet sur la simulation.
- Dans `src/fallback-order.js`, test `tests/fallback-order.test.cjs`.

#### Deuxième tranche livrée **[LIVRÉ]** : le secteur est un district, nouvelles campagnes seulement

`src/sectors219.js`, `C.Sectors219Rules`, test `tests/sectors219.test.cjs`.

- **Un secteur est la zone d'un district** : une enceinte moins l'enceinte intérieure. Percée, l'enceinte garde son rang jusqu'à sa refermeture. L'enceinte intérieure garde le centre : elle peut être contestée, jamais perdue par cette règle.
- **Perte**, dès deux enceintes : 6 infectés ou plus dans le secteur, plus nombreux que ses défenseurs, pendant 8 s. Ses stocks et sa réserve de district sont perdus. Ses bâtiments ne produisent, ne logent, ne stockent ni ne tirent plus ; leur signature reste.
- **Dégradation** : lente, jusqu'à 35 % d'intégrité, sans jamais supprimer un ouvrage. Elle cesse quand le secteur est isolé et le jour revenu.
- **Stagnation** : un infecté entré sur trois, 16 au plus, reste dans le secteur et va sur qui s'approche. Il n'empêche pas la fin de l'assaut.
- **Sacrifice**, à partir de l'âge 9 : tout le monde se replie derrière l'enceinte précédente, verrouillée ensuite ; les portes du secteur restent ouvertes. 70 % des stocks du secteur et toute sa réserve sont sauvés, la dégradation est deux fois plus lente et s'arrête à 50 %. Abandonner à temps vaut toujours mieux que perdre : c'est vérifié par test.
- **Reconquête** : isoler, nettoyer, rétablir (de jour, repli levé). Les structures reviennent à leur intégrité restante.
- **Bilan de nuit** sauvegardé : secteurs perdus et repris. Les brèches et les fronts nomment l'enceinte touchée.
- Les campagnes commencées avant gardent l'état des côtés, simple constat.
- **Bâtir dans un secteur perdu** : l'ouvrage reste arrêté jusqu'à la reprise ; un mur, lui, sert à isoler.

Limites : jamais joué à la main. Déblayer les corps n'est pas exigé pour rétablir. Le secteur perdu figure parmi les dangers de la carte à trois échelles (`src/one-map219.js`).

### 8.4 Grands ouvrages **[DÉCISION]**

- Projets géants bâtis **par tranches sur plusieurs nuits**, qui changent la
  silhouette de la cité.
- Chaque tranche est un chantier ordinaire : financé, puis construit
  physiquement. Une tranche inachevée est une faiblesse pendant l'assaut.
- Chaque ouvrage résout un problème de mégacité **et** en crée un.

| Ouvrage [DÉCISION] | Ce qu'il apporte | Ce qu'il coûte |
|---|---|---|
| Chemin de ronde continu | Garnison mobile entre deux fronts | Une brèche y coupe la circulation. |
| Château d'eau et réseau | Eau de cité sans portage | Un point unique à défendre. |
| Beffroi d'alerte | Fronts annoncés plus tôt | Forte signature. |
| Grand dépôt | Stocks de district mutualisés | Tout perdre d'un coup. |
| Grande centrale | Énergie pour toutes les défenses | Carburant, signature, Éteints. |

**[DÉCISION]** Ouvrages ajoutés, validés :

| Ouvrage | Ce qu'il apporte | Ce qu'il coûte |
|---|---|---|
| Rempart colossal | Une enceinte de 24 à 48 m, bâtie par tranches (§8.6) | Des nuits entières avec un pan inachevé. |
| Grandes douves | Un fossé en eau sur tout un front | Vide la réserve d'eau en période sèche ; se comble de corps. |
| Pont-levis | Une porte qui se retire au lieu de tenir | Coupe aussi la sortie de ses propres défenseurs. |
| Gare de convois | Chargement et départ de plusieurs convois à la fois | Un grand portail de plus à défendre. |
| Émetteur régional | Radio jusqu'aux cantons lointains (§7.15) | Forte signature ; attire les factions. |
| Nécropole | Bûchers et fosses à l'échelle d'une mégacité (§8.7) | Fumée permanente, donc signature ; moral du district voisin. |

Un ouvrage ne crée pas de quatrième génération de mur : les trois générations
restent la règle. Révélé à l'âge 10.

**Première tranche livrée [LIVRÉ]**, nouvelles campagnes seulement
(`src/great-works217.js`, valeurs dans `C.GreatWorks217Rules`, test
`tests/great-works217.test.cjs`)

- À l'âge Mégaville II, la cité peut lancer deux grands ouvrages depuis le
  dépôt : le **Beffroi d'alerte** et la **Nécropole**.
- Chaque ouvrage compte trois tranches. Une tranche est payée sur le stock,
  puis construite en 60 s. Le chantier s'arrête de l'alerte à la fin de
  l'assaut, et quand aucun ouvrier n'est présent. Une seule tranche par
  ouvrage et par nuit : un ouvrage demande donc au moins trois nuits.
- **Un ouvrage inachevé n'a aucun effet**, ni bénéfice ni prix.
- Achevé, le beffroi allonge l'alerte avant l'assaut de 8 s ; la nécropole
  accélère de moitié le déblaiement des corps par les ouvriers. Chacun
  ajoute à la signature de la cité (+120 et +80) : c'est leur prix.
- L'avancement se lit dans le dossier de situation (carte « Grands
  ouvrages ») et sur un repère dessiné au-dessus du dépôt.

Réserves : rien n'a été joué en conditions réelles ; l'âge a été forcé par
une sauvegarde modifiée. **Écart avec la direction** : la tranche est un
minuteur sans bâtiment ni emprise, la silhouette de la cité ne change pas,
et une tranche inachevée n'est pas une faiblesse pendant l'assaut. Le prix
en signature est presque symbolique avec la courbe ouverte (environ 1 %
d'infectés en plus). La carte « Signature » affiche un total qui inclut les
ouvrages, mais pas dans ses quatre parts.

Suite : deuxième et troisième tranches ci-dessous.

**Deuxième tranche livrée [LIVRÉ] : le chantier posé sur la carte**

- Un grand ouvrage occupe une **emprise choisie par le joueur** dans la
  cité, à 44 cases au plus du dépôt : 4 × 4 cases pour le beffroi, 8 × 6
  pour la nécropole. Pose comme au catalogue (aperçu, clic, Échap),
  gratuite, déplaçable tant qu'aucune tranche n'est lancée. Aucun ouvrage
  ne peut ensuite se poser dessus ; l'emprise ne ferme aucune case.
- **La silhouette grandit à chaque tranche** : 8, 16 puis 24 m pour le
  beffroi ; 2, 3,5 puis 5 m pour l'enceinte de la nécropole. Une tranche en
  chantier apparaît en échafaudage.
- **Une tranche inachevée est une faiblesse** : pendant l'assaut, chaque
  infecté présent dans l'emprise lui retire 2 s de chantier par seconde, au
  plus la moitié de la tranche par assaut. Aucun dégât, rien de repayé.
- Achevée, la nécropole sert la filière des corps (§8.7) : bûcher 1,5 fois
  plus rapide, fosses de 240 corps au lieu de 120.
- La carte « Signature » compte les grands ouvrages et le bûcher comme une
  cinquième part.
- Une campagne de la première tranche garde son avancement ; ses ouvrages
  restent sans emprise, sauf si le joueur leur en choisit une.

Réserves : l'emprise n'est pas un ouvrage du monde (pas de points de vie, la
horde ne la vise pas : elle la piétine en passant). Bien abritée à
l'intérieur, elle ne risque rien. La vue à la première personne ne montre
pas la silhouette. Rien n'a été joué en conditions réelles.

Suite : troisième tranche ci-dessous.

**Troisième tranche livrée [LIVRÉ] : ouvrages de cité et ouvrage du monde** (`src/great-works219.js`, valeurs dans `C.GreatWorks219Rules`, test `tests/great-works219.test.cjs`). Nouvelles campagnes d'office ; une campagne plus ancienne les suit par une décision prise au dépôt à partir de Mégaville II, gratuite et sans retour, qui ouvre aussi le beffroi et la nécropole.

- Quatre ouvrages de plus, fiche « Ouvrages de cité », bâtis par le même chantier que les deux premiers (trois tranches, emprise choisie, une tranche par nuit) :
  - **Chemin de ronde continu** : fusiliers ×1,3 en déplacement, de l'alerte à la fin de l'assaut ; la première brèche de la nuit coupe la circulation jusqu'au matin.
  - **Grand dépôt** : les réserves des districts commandés sont mises en commun pour les réparations ; s'il perd une tranche une fois achevé, toutes sont perdues d'un coup.
  - **Pont-levis** : sert la porte la plus proche, à 8 cases au plus de son emprise. Il se manœuvre au dépôt, hors assaut. Pont levé, la porte est fermée à tous, encaisse la moitié des dégâts et n'est plus un point faible pour la horde ; personne ne sort ni ne rentre par là.
  - **Gare de convois** : chaque convoi d'avant-poste charge un lot double ; signature +60, et la horde s'en détourne à 6 cases au lieu de 3.
- **Ouvrage du monde** : pendant l'assaut, tout ouvrage posé qui a au moins une tranche debout est une cible. Les infectés à 3 cases de son emprise, sans mur entre eux, s'en détournent ; 8 au plus s'en occupent à la fois, avec leurs dégâts ordinaires. Sa tranche la plus haute a 1 500 ou 2 400 points de vie. À zéro, elle est détruite avec le chantier posé dessus : elle se relance et se repaie, et l'ouvrage n'agit plus d'ici là. Une tranche qui a tenu est reprise au matin.
- **Prix en moral du voisinage** : la nécropole achevée abaisse le plafond du moral de 3 points par logement à 12 cases de son emprise, 20 au plus.

Réserves : équilibrage non joué (âge et assaut forcés). Un ouvrage bien abrité ne risque rien, et il peut servir de leurre à huit infectés. La vue à la première personne ne montre ni silhouette ni frappe. Le « moral du district voisin » est un plafond du moral global, faute de moral par district.

**Ouvrages de réseau [LIVRÉ]** (`src/great-works219.js`, test `tests/great-works-net219.test.cjs`). Les cinq derniers ouvrages du tableau sont jouables à partir de Mégaville II. Le château d'eau remplit les citernes sans porteur et les vide en partie s'il tombe. Les grandes douves mettent en eau tous les fossés de leur front aux frais des citernes. La grande centrale alimente le réseau contre du carburant ; les Éteints la coupent si personne ne la garde et qu'aucun accord ne les retient. L'émetteur porte la radio à 12 km et rapproche les barrages des Rouleurs. Les onze grands ouvrages ont une silhouette en vue à la première personne.

### 8.5 Lois et rationnement **[DÉCISION]**

- Une **loi** est une politique de cité à contrepartie visible.
- Nombre de lois actives limité par l'âge ; un changement prend effet après un
  délai, jamais au milieu d'un assaut.

| Loi [DÉCISION] | Effet | Contrepartie |
|---|---|---|
| Demi-rations | Moins de nourriture consommée | Moral en baisse continue. |
| Extinction des feux | Signature réduite la nuit | Production nocturne arrêtée, défenses moins éclairées. |
| Conscription | Ouvriers armés pendant l'assaut | Production et chantiers à l'arrêt, pertes civiles. |
| Quarantaine des arrivants | Moins de réanimations dans les murs | Accueil retardé, logements immobilisés. |
| Corvée de déblaiement | Corps retirés plus vite après l'assaut | Journée de récolte perdue. |
| Rationnement de l'eau | Réserve d'incendie préservée | Rendement des fermes en baisse. |

**[DÉCISION]** Lois plus dures, validées :

| Loi | Effet | Contrepartie |
|---|---|---|
| Portes closes | Plus aucun réfugié accueilli : vivres et logements préservés | Croissance arrêtée ; ceux qu'on refuse meurent devant les murs et s'ajoutent à la horde. |
| Expulsion des mordus | Aucune réanimation dans les murs | Chaque blessé mordu est perdu, soignable ou non ; moral en forte baisse ; les secouristes peuvent refuser. |
| Travail forcé des ralliés | Les membres d'une faction ralliée travaillent sans compter | Risque de fuite, de sabotage, et rupture avec les factions voisines. |
| Justice expéditive | Les pillards pris sont exécutés : les embuscades se raréfient | Les Rouleurs deviennent hostiles pour de bon ; les morts se relèvent ; un compagnon peut s'y opposer. |
| Garde des morts | Tout mort de la cité est veillé jusqu'à certitude | Mobilise des habitants à chaque décès ; aucune surprise la nuit. |

Règles propres aux lois dures :

- Le jeu **ne juge pas** et ne récompense pas : il montre le prix. Aucune
  loi dure n'est la bonne réponse évidente.
- Chacune a un **visage** : un compagnon, un secouriste ou un habitant nommé
  réagit par un acte, pas par un discours.
- Elles sont **réversibles**, mais ce qu'elles ont coûté ne revient pas.
- Ton sobre (§9.3) : on constate, on ne met pas en scène.
- Elles relèvent du thème « ne rien promettre de faux » : une cité qui
  ferme ses portes cesse d'être « un endroit où revenir », et le récit doit
  pouvoir le dire.

#### Première tranche livrée **[LIVRÉ]**

À la Grande métropole, la cité peut promulguer au dépôt trois lois
(`src/city-laws217.js`, valeurs dans `C.CityLaws217Rules`) :

| Loi | Effet | Prix |
|---|---|---|
| Demi-rations | Nourriture consommée −50 % | Moral −0,12/s (−0,04/s net du regain ordinaire) |
| Rationnement de l'eau | Eau puisée −30 % ; citernes préservées pour les incendies | Moral −0,10/s (−0,02/s net) |
| Corvée de déblaiement | Après chaque assaut repoussé, les ouvriers déblaient 30 s à cadence ×1,5 | Ni récolte ni chantier pendant la corvée |

- Une loi à l'âge 8, deux aux âges 9 et 10, trois à l'âge 11. Tout changement
  prend effet après 60 s, **jamais de l'alerte à la fin de l'assaut**.
- Nouvelles campagnes : suivies d'office. Campagnes existantes : activation
  volontaire au dépôt. État sauvegardé comme module additif.
- Aucune ressource créée : les demi-rations restituent au plus ce qui vient
  d'être consommé.
- Test `tests/city-laws217.test.cjs`.

Écarts et réserves :

- **Extinction des feux** : reportée à cette tranche, la signature étant alors
  plafonnée ; livrée à la troisième tranche, ci-dessous.
- Rationnement de l'eau : dans les nouvelles campagnes (`src/city-water219.js`),
  la loi rationne aussi les cultures et se paie en rendement (−20 %) tant
  qu'au moins une culture produit ; sans culture en service, elle garde son
  prix en moral. Dans les campagnes antérieures, elle coûte toujours du moral.
- Le moral n'agit dans le jeu qu'en dessous de 20 : avec une seule loi de
  rationnement, il faut environ 33 min pour y descendre. Le prix est
  probablement trop doux.
- Aucune de ces valeurs n'a été éprouvée par une campagne humaine.

#### Deuxième tranche livrée **[LIVRÉ]**, nouvelles campagnes seulement

Six lois de plus (`src/city-laws219.js`, valeurs dans `C.CityLaws219Rules`, test `tests/city-laws219.test.cjs`). Même âge, même délai de 60 s, même gel de l'alerte à la fin de l'assaut ; le plafond compte ensemble les neuf lois.

| Loi | Effet | Prix |
|---|---|---|
| Conscription | De l'alerte à la fin de l'assaut, les ouvriers sans affectation tirent au point de ralliement | Production et chantiers d'ouvrier arrêtés ; des civils meurent en première ligne |
| Quarantaine des arrivants | Tout arrivant est isolé 2 min ; mort à l'isolement, il ne se relève pas | Accueil retardé, un logement vide de plus par isolé |
| Portes closes | Personne n'entre, recrues comprises | Croissance arrêtée ; à chaque venue, 2 à 5 refoulés s'ajoutent à la horde suivante |
| Expulsion des mordus | Aucun corps ne reste dans les murs | Après l'assaut, tout blessé d'un infecté est chassé ; moral −6 par expulsé ; une fois sur deux, les secouristes refusent de soigner 2 min |
| Justice expéditive | Un barrage des Rouleurs sur deux est prévenu | Rouleurs hostiles pour de bon ; trois exécutés rejoignent la horde ; un compagnon de l'équipe cesse de sortir |
| Garde des morts | Un corps veillé ne se relève pas | Deux habitants immobilisés 90 s par mort |

- « Mordu » veut dire blessé par un infecté : aucune contagion (§2.4), l'étiquette tombe avec la guérison. Dès l'âge des lois, un réfugié sur deux arrive mordu et meurt en 90 s sans soins complets.
- Abroger ne rend rien : la fiche garde le compte de ce qui a été payé.
- Six visages, un geste chacun ([RECIT_219.md](RECIT_219.md)).

Réserves : aucune campagne humaine. La quarantaine et les refoulés pèsent peu, faute de réfugiés nombreux.

#### Troisième tranche livrée **[LIVRÉ]**, nouvelles campagnes seulement

Deux lois de plus dans `src/city-laws219.js` (valeurs dans `C.CityLaws219Rules.lightsOut` et `.forcedLabour`, test `tests/city-laws219.test.cjs`). Même âge, même délai, même gel pendant l'assaut ; le plafond compte ensemble les onze lois.

| Loi | Effet | Prix |
|---|---|---|
| Extinction des feux | Signature propre à la cité −40 % (bâtiments, population, courant, structures) | De l'alerte à la fin de l'assaut : toute production arrêtée ; lampes, projecteurs, logements et ateliers sans courant ; tourelles et fusiliers repèrent à 80 % de leur portée ; une nuit noire se tient sans projecteur |
| Travail forcé des ralliés | Les adultes des factions ralliées travaillent comme ouvriers, cadence ×1,5 | Ils sont désarmés ; moral −0,10/s ; chaque matin 40 % de risque d'une fuite, sinon 25 % d'un sabotage ; toute entente avec les voisins libres rompue |

- L'extinction ne s'ouvre que là où la signature n'a pas de plafond (§11.3). Ouvrages, feux de corps et districts se voient toujours. La fiche donne l'effectif de la prochaine vague avec et sans la loi : de −9 % à la Grande métropole à −5 % à Mégaville III, sur des signatures supposées.
- Restent éclairés : le dépôt, les soins et les postes de tir. Le Commandant garde sa visée.
- L'accord des Éteints lit la loi. Conclu sous elle, il se rompt si on l'abroge : la cité redevient bruyante.
- Le travail forcé ne touche ni les réfugiés, ni les recrues, ni les Enfants du Préau, qui ne sont pas des unités.
- La confiance des voisins libres tombe en Tension (les enfants : à zéro) et ne remonte pas tant que la loi dure. L'abrogation rend les fusils aux ralliés restés, rien d'autre.
- Une campagne qui suivait déjà les six lois les garde et ne reçoit pas ces deux-là.

Réserves : aucune campagne humaine. Le prix de l'extinction paraît lourd pour son gain, surtout en fin de partie ; la coupler à la conscription l'allège, à surveiller. Un rallié revenu d'une section d'assaut perd son étiquette et échappe à la loi. Le sabotage abîme un bâtiment sans arrêter sa production. L'invité voit encore les lampes allumées. Les deux gestes d'habitants sont validés (23 décembre 2026) ; les messages de fuite et de sabotage restent à valider.

Les lois prolongent les quatre crises existantes : une crise est un choix
ponctuel, une loi est un choix durable. Révélées à l'âge 8.

### 8.6 Le siège à grande échelle **[DÉCISION]**

L'image visée : une marée qui vient de l'horizon, s'écrase contre un mur
immense, s'y entasse jusqu'à le déborder, et parfois le perce.

#### La marée à l'horizon

**[LIVRÉ]** Les infectés apparaissent au bord du carré local de 128 m, après
un préavis de 10 s (15 s avec la doctrine de reconnaissance), un message et
une sirène. Rien n'est visible de loin. Les hordes régionales (jusqu'à
18 groupes de 360) n'existent que lorsque le joueur est en région. C'était
l'état d'origine, et c'est encore celui des campagnes qui n'ont pas adopté la marée.

**[LIVRÉ], nouvelles campagnes** (`src/tide219.js`, `src/horde-horizon217.js` ; tranches plus bas)

- **Une seule horde, deux échelles.** La vague qui frappe D-17 est une
  migration qui a traversé la région. Elle ne naît plus au bord de la carte.
- **On la voit venir** depuis les remparts et la vue à la première personne :
  une masse lointaine, dessinée à moindre détail, qui grossit.
- **Le préavis se gagne** : guet, beffroi, Léa, avant-postes et radio
  l'allongent. Sans eux, on reste à quelques secondes.
- **En région**, le joueur peut croiser la migration en marche vers sa cité.
  Il peut la suivre, la prévenir, ou rentrer.
- La foule lointaine est un **dessin de la simulation**, pas une seconde
  simulation : elle ne crée ni dégât ni tirage.

**Première tranche livrée [LIVRÉ], présentation seulement**

- Pendant l'alerte et l'assaut, une masse sombre de silhouettes se tient au
  bord de la carte du côté de chaque front encore attendu
  (`src/horde-horizon217.js`). Elle grossit pendant le préavis et s'amenuise
  à mesure que la file se vide.
- Le dossier Situation indique « Horde en approche : fronts — N contacts
  restant à entrer ».
- Aucune silhouette n'est un infecté : ni dégât, ni tirage, ni horloge.
  240 silhouettes au plus, 96 en qualité légère ; positions déterministes.
- L'effectif n'est pas partagé entre fronts : le jeu tire le front de chaque
  arrivée au moment où elle entre.
- Test `tests/horde-horizon217.test.cjs`.

**Passe visuelle [LIVRÉ]**

- La masse est une foule : une avant-garde de silhouettes entières (tête,
  épaules, tronc, jambes, parfois bras tendus) devant des rangs serrés de
  têtes, sur une base sombre et un voile de poussière. Vues de face au nord,
  de dos au sud, de profil à l'est et à l'ouest.
- Trois densités : une petite vague arrive par paquets, une vague moyenne
  tient tout le bord, une marée s'épaissit sur environ cinq mètres.
- Elle se tient à la limite de ce que l'interface cache, sur les quatre
  côtés ; un libellé « HORDE · EST » marque le bord quand elle est hors
  champ.
- Elle est peinte avec le sol : acteurs, véhicules et bâtiments passent
  dessus, et aucune figure n'est posée autour du Commandant.
- Au plus 240 silhouettes entières et 1 440 têtes de rang (96 et 192 en
  qualité légère).

Réserves, constatées dans un navigateur :

- La masse **entre de 8 à 12 m dans la carte** selon l'interface : un
  rempart extérieur bâti loin serait dessiné par-dessus elle.
- Les têtes de rang sont carrées, d'aspect « briques » de près.
- Est et ouest restent moins imposants que nord et sud ; une petite vague
  reste discrète ; en nuit noire on voit des têtes, pas des corps.
- L'animation n'a pas été observée à l'écran, seulement testée.
- La masse ne se voit que si le bord de la carte est à l'écran : pas encore
  « depuis le rempart ».

**Deuxième tranche livrée [LIVRÉ], nouvelles campagnes** (`src/tide219.js`, `C.Tide219Rules`)

- **Le préavis se gagne.** Au signal, des secondes s'ajoutent à l'alerte du moteur (10 s, +5 reconnaissance, +8 beffroi) : guet +2 s par mirador ou tour de veille achevé (trois au plus), Léa valide dans l'équipe +4 s, avant-poste ravitaillé relayé par la radio +3 s (deux au plus), migration repérée +5 s. Plafond : +20 s. Le brouillard d'une saison réduit ce gain comme le reste ; un assaut de jour garde le sien.
- **Une seule horde, deux échelles (première tranche).** Au calme de chaque vague, une horde « Migration » déjà présente en région, à 900 m au moins de D-17, est tenue pour le noyau de la vague, par hachage de la graine et du numéro de vague. Aucune horde n'est créée ni retirée. Si la Meneuse de région mène cette vague, c'est sa migration.
- **En région**, cette migration marche vers D-17 ; une route gardée la guide en priorité. Le Commandant à moins de 550 m, ou un avant-poste ravitaillé à moins de 900 m, la repère : elle est marquée (« MIGRATION · VAGUE n »), le préavis s'allonge et, sur carte plate, hors vague menée, la vague frappe d'abord de son côté. Ce qu'on y abat avant l'alerte est retiré de la vague, jusqu'à 15 % de son effectif.
- **On la voit venir depuis le rempart** : dans la vue à la première personne de la citadelle, la masse est dessinée au bord de chaque front attendu, en trois rangs de blocs sombres (240 boîtes au plus, 72 en qualité légère). Elle grossit sur toute la durée de l'alerte et s'amenuise quand la file se vide. Lecture seule : ni dégât, ni tirage.
- Tests `tests/tide219.test.cjs`, `tests/horde-horizon217.test.cjs`.

Réserves, constatées dans un navigateur :

- Non repérée, elle ne change ni le préavis ni le premier front. Pendant une vague menée, le côté n'est pas aligné.
- Depuis un affût à 7,5 m, la masse est une bande irrégulière à 70 m et un simple liseré au-delà de 110 m.

**Deuxième tranche livrée [LIVRÉ] : la migration est la vague.** Même effectif annoncé, même part perdue. Elle marche au pas d'un homme (1,4 m/s), par la route, que le Commandant soit dehors ou non, et attend à 400 m. À l'assaut elle quitte la région ; sa place revient plus tard à une autre migration, à la cadence ordinaire. Sur cité de terrain, elle oriente le premier front si ce côté est ouvert.

Réserves de cette tranche : si le Commandant l'a sous les yeux à l'assaut, elle reste devant lui comme arrière-garde alors que la vague frappe entière ; c'est le seul cas où le même effectif existe à deux endroits, et l'abattre alors ne retire rien. Le nombre de corps en région n'est pas celui de la vague : seule la part abattue compte des deux côtés. Équilibrage non joué.

#### Les pyramides de corps

**[LIVRÉ]**

- Au sol : seuls l'Infecté récent et le Rampant franchissent un mur, quand la
  charge de corps dépasse son seuil. Le franchissement n'a pas d'animation ;
  huit marques au plus signalent l'amas.
- En hauteur : l'amas a une vraie hauteur (charge ÷ 16, en mètres). La charge
  compte les corps **et** les vivants pressés contre le mur. L'ascension
  commence quand l'amas atteint le sommet ; 24 grimpeurs au plus. Le rendu
  est un empilement de six gradins.
- **Limite constatée** : un rempart de 48 m demande une charge de 768, soit
  plus de vivants que le plafond de 720 infectés simultanés. Il était donc
  presque inatteignable ; les masses agrégées lèvent cette limite dans les
  nouvelles campagnes (`src/horde-mass219.js`).

**[LIVRÉ]** (`src/corpse-heaps217.js`, `src/horde-mass219.js`, `src/corpse-chain217.js`,
`src/siege-view219.js` ; détail plus bas). Les corps de l'amas sont dessinés un à un,
600 au plus :

- **Montrer la pyramide** : des corps et des vivants dessinés un à un sur
  l'amas, à partir de la même charge. Le calcul ne change pas ; l'image, si.
- **La pyramide est vivante** : elle monte par la base. Tirer dans la base,
  l'incendier ou la déblayer la fait s'affaisser.
- **Elle se prépare** : un fossé la retarde, des Hérissons la désorganisent,
  un Porte-charniers l'accélère (§3.5).
- **Des milliers à l'écran [DÉCISION]** : les premiers rangs sont simulés un
  à un, comme aujourd'hui ; le gros de la horde est fait de **masses
  agrégées**.
  - Une masse a un effectif, une position et une direction. Elle pèse sur le
    mur, nourrit la pyramide et **se déverse** dans la simulation détaillée à
    mesure que les premiers rangs tombent.
  - Tirer dans une masse y tue réellement : l'effectif baisse, les munitions
    sont dépensées, les corps comptent.
  - Le plafond de 720 reste celui des infectés **détaillés** ; il ne borne
    plus la taille de la horde.
  - Cible de cadence : un ordinateur portable courant (§1.5). Une masse
    coûte le prix d'un seul objet, quel que soit son effectif.
  - Un mur de 48 m redevient débordable par une très grande horde, sinon il
    n'a pas d'enjeu.
- Une pyramide ne se forme jamais sans le nombre : c'est l'expression directe
  de la règle « plus de monde, pas plus de vie ».

**Rempart colossal [LIVRÉ].** Le rempart colossal surélève un pan droit de seize murs existants, en quatre tranches de 24 à 48 m, une par nuit au plus. Ce n'est pas une génération de mur : le pan garde ses murs, leurs points de vie et leurs réparations. Inachevé, il est plus fragile qu'un mur nu. Achevé, il n'encaisse mieux que s'il est gardé. Un mur perdu fait tomber une tranche. 

Achevé, il se tient. Six fusiliers de la cité au plus montent par un escalier posé côté cité, au pas d'un homme chargé, et tirent du faîte avec les munitions communes. Le pied du pan reste hors d'angle : le rempart ne remplace pas les défenseurs au sol. Si un mur du pan cède, ceux qui se tenaient dessus tombent, les autres redescendent. Des projecteurs, payés à part, éclairent devant le pan de l'alerte au matin ; ils coûtent du courant et de la signature, et une coupure rend le noir. En sortie, le rempart achevé se voit de loin et indique le chemin du retour, moins bien sous la pluie, et la nuit s'il n'est pas éclairé.

**Masses agrégées [LIVRÉ], nouvelles campagnes** (`src/horde-mass219.js`, test `tests/horde-mass219.test.cjs`). Le plafond de 720 ne vaut que pour les infectés détaillés. Au-delà, la suite de la vague forme une masse par front : un effectif et une position. Elle marche, use les ouvrages qu'elle touche, charge la pyramide des remparts de citadelle et comble les premiers rangs à mesure qu'ils tombent. Elle est comptée dans la file de la vague, jamais en plus : l'assaut ne finit que lorsque file, masses et infectés sont vidés. Tirer dedans tue un infecté réel, sans point de vie gonflé. Un rempart de 48 m peut être débordé, mais seulement par une très grande horde massée sur un même front.

La garde en hauteur, au rempart colossal comme à la citadelle, vise aussi les masses : chaque mort y retire un infecté réel. Limites : équilibrage jamais joué, garnison comprise ; en coopération, l'invité ne reçoit pas la hauteur de la garnison ; elle ne suit pas l'ordre de retraite des sections, mais le sien.

**Lecture de l'amas au sol [LIVRÉ], présentation seulement**
(`src/corpse-heaps217.js`, test `tests/corpse-heaps217.test.cjs`)

| État | Charge | Ce qu'on voit contre la face extérieure |
|---|---|---|
| Épars | Moins de 50 % du seuil | Quelques corps |
| Haut | 50 à 85 % | Un talus continu |
| Imminent | 85 à 100 % | Le talus atteint la crête, liseré ambré |
| Franchi | Au-delà | Les corps couvrent le mur, liseré rouge et chevrons |

- **Le seuil dépend de chaque infecté, pas du mur** : les infectés agiles
  ont chacun le leur, de 15 à 32 corps. Les premiers passent à 15, tous
  passent au-delà de 32. L'affichage prend le premier franchissement pour
  repère.
- Une annonce signale « imminent » puis « franchi », une fois par épisode,
  jamais à la reprise. Le dossier Situation donne l'amas le plus haut par
  côté et le temps de déblaiement d'un ouvrier.
- 600 corps dessinés au plus (240 en qualité légère). Aucune règle
  modifiée, aucun état sauvegardé. Les remparts de citadelle gardent leur
  rendu en gradins.

Réserves : corps en découpes à plat ; la hauteur se lit par l'emprise et la
densité, pas par un volume ; l'amas épars est presque invisible de nuit ; la
montée pendant un vrai combat n'a pas été observée ; dans un cas extrême de
180 murs chargés visibles, le dessin coûte 8 à 14 ms par image en rendu
logiciel.

**Amas et corps [LIVRÉ]** (`corpse-chain217.js`, `horde-mass219.js`). Un amas se brûle sur place contre du carburant : il éclaire, fume, attire et menace ce qui est inflammable à côté. Des tirs visés à son pied, ou une explosion, le font glisser : la rampe baisse, les grimpeurs retombent, les corps restent à traiter. Au sol comme à la citadelle, l'amas monte aussi par les vivants arrêtés contre le mur, masses comprises. Des porteurs affectés emportent dépouilles et corps d'amas vers la fosse, le bûcher, la nécropole ou le dépôt ; ils ne vont chercher aucun corps pendant l'alerte ni l'assaut. La minicarte signale les amas imminents, franchis ou en feu.

**Ce que l'on voit du siège [LIVRÉ]** (`src/siege-view219.js`). Un infecté qui franchit un mur le fait sous les yeux du joueur : il monte l'amas, passe la crête, bascule et retombe. Une brèche montre la presse réelle : sans entrant, pas de poussière. La vue de citadelle montre les mêmes amas, feux, fissures et dépouilles que la vue 2,5D. L'invité voit le siège de l'hôte et, chef de sortie, l'affrontement de région, sans rien y décider. Ces images lisent la simulation et ne la modifient jamais.

La vue de citadelle montre aussi la fumée des amas et des bâtiments en feu, la poussière des brèches franchies et celle des murs frappés, éclairées par l'heure et penchées par le vent. Un entrant se reconnaît à son pas vers l'intérieur, jamais à sa seule présence : une brèche devant laquelle la horde est arrêtée ne poudroie pas, et une reprise de sauvegarde n'invente aucun flux. L'invité voit les grimpeurs des remparts à la hauteur où l'hôte les voit.

L'invité voit aussi la poussière des murs frappés et les bâtiments en feu, en vue de cité et en vue de citadelle. L'hôte transmet les ouvrages touchés et la chaleur des foyers ; l'invité ne fait que les peindre. La poussière de mur se voit désormais aussi en vue de cité chez l'hôte.

#### Les murs colossaux

**[LIVRÉ]** Remparts de 12, 24 et 48 m, dalles jusqu'à 72 m, quatre affûts,
logements et réserves suspendus, vue à la première personne.

**[LIVRÉ]** (`src/great-works219.js`, « Rempart colossal » plus haut), sauf la relève
de la garnison, qui reste **[PROPOSITION]** :

- Un rempart colossal est un **grand ouvrage** (§8.4) : bâti par tranches,
  sur plusieurs nuits, visible pendant qu'il monte.
- Il se voit **depuis la région** : c'est un repère pour le joueur qui
  rentre, et une raison de plus pour la signature de grimper.
- Il a une **vie** : chemin de ronde, garnison, relève, projecteurs. Un mur
  vide ne défend rien.
- Les trois générations de matériau restent la règle ; la hauteur est une
  dimension de plus, pas une quatrième génération.

#### La brèche catastrophe

**[LIVRÉ]** Une notification signale qu'une structure détruite ouvre le
secteur. La chute d'un rempart ne termine pas la partie.

**[LIVRÉ], nouvelles campagnes** (`src/breach217.js`, `src/breach-signs219.js`,
`src/siege-view219.js`, `src/sectors219.js`). Le moment le plus fort du jeu, et le plus rare :

1. **Des signes avant-coureurs** : intégrité basse, fissures visibles, poids
   de la pyramide, abomination en approche. Une brèche catastrophe se
   prévoit ; elle n'est jamais un coup du sort.
2. **La rupture** : un pan entier ou une porte cède d'un coup, et non case
   par case.
3. **L'engouffrement** : la horde change de direction vers l'ouverture. Le
   champ de flux le fait déjà ; il faut le montrer.
4. **La décision** : tenir, évacuer ou sacrifier le district (§8.2), dans les
   secondes qui suivent.
5. **Le lendemain** : le secteur est perdu, puis repris (§8.3).

Une brèche catastrophe ne termine jamais la partie à elle seule : seule la
chute du centre de commandement le fait.

**Première tranche livrée [LIVRÉ], nouvelles campagnes seulement**
(`src/breach217.js`, valeurs dans `C.Breach217Rules`, test
`tests/breach217.test.cjs`)

- **Le pan menacé** : une suite droite d'au moins 4 ouvrages de mur voisins,
  portes comprises, tous sous 30 % de leur solidité. Il est annoncé une
  fois (« Le mur nord menace de céder sur 4 ouvrages. ») et figure dans le
  dossier « Pans menacés ». Réparer un seul de ses ouvrages au-dessus du
  seuil lève la menace.
- **La rupture** : si un ouvrage d'un pan déjà annoncé est détruit, le reste
  du pan cède dans le même instant, 6 ouvrages au plus, avec une annonce
  unique (« Rupture au nord : 5 ouvrages ont cédé d'un coup. »).
- Elle n'ajoute aucun dégât aux ouvrages sains, ne tire aucun hasard, ne
  crée ni infecté ni ressource, n'emporte jamais le centre et ne déclenche
  pas d'autre rupture. Un pan ne tourne pas le coin.
- Le seuil de fragilité est celui du relevé de champ de bataille : il n'y en
  a qu'un.
- Les campagnes commencées avant gardent la chute ouvrage par ouvrage.

**Risque d'équilibrage, jamais joué** : les ruptures pourraient être
fréquentes en début de partie, alors qu'elles doivent rester rares. Les
infectés frappent souvent plusieurs palissades voisines, qui passent vite
sous 30 %. Une ouverture d'une case peut devenir une ouverture de huit, et
une section postée sur le pan peut perdre plusieurs équipiers d'un coup.
**[DÉCISION]** Réglage retenu : 4 ouvrages pour menacer, 6 emportés au
plus (auparavant 3 et 8). Leviers restants : passer à 5, ou réduire encore
le nombre d'ouvrages emportés.

**Deuxième tranche livrée [LIVRÉ] : signes avant-coureurs** (`src/breach-signs219.js`, `C.BreachSigns219Rules`, `tests/breach-signs219.test.cjs`), présentation seule, sans sauvegarde

- **Fissures** : chaque ouvrage d'un pan menacé porte trois fissures, toujours les mêmes pour un ouvrage donné ; un trait clair marque le pan sur la carte réduite. Réparer un ouvrage au-dessus du seuil les efface.
- **Poids de l'amas** : signalé quand la charge de corps moyenne du pan atteint 8 par ouvrage.
- **Abomination en approche** : géant qui vise un ouvrage du pan ou se tient à moins de 13 m, Comble-fossé, Traîne-épave ou Meneuse dérangée à cette distance.
- Carte « SIGNES DE BRÈCHE » dans le dossier de situation ; chaque signe est annoncé une fois par pan, jamais au chargement. Une campagne d'avant la règle des pans n'a aucun signe.

Réserves : non joué. Les fissures sont peu lisibles sous un amas dessiné. Le seuil de 8 est arbitraire.

**Tenir, évacuer, sacrifier [LIVRÉ].** Quand un pan menace un district, la carte « Signes de brèche » propose les trois décisions, chiffrées sur l'état réel : personnes à replier, portes verrouillées, stocks perdus ou laissés, moral, bâtiments et logements arrêtés. Le choix devient la consigne du district : aucun second système. Il s'applique aussitôt pendant l'alerte ou l'assaut, sinon à l'alerte si le mur menace encore. Changer d'avis dans la même vague est suivi. Sacrifier reste voilé jusqu'à sa révélation.

**Une brèche nommée par rupture [LIVRÉ].** Des ouvrages voisins tombés dans le même relevé (0,5 s) comptent pour une seule brèche, même en angle, dans l'état des côtés comme dans celui des districts. Chaque emplacement reste à rebâtir pour la refermer.

Réserves : aucun assaut complet joué. Si le volet « Situation » est replié, seule la notification prévient du mur menacé. Une décision prise pendant un repli déjà en cours attend.

### 8.7 La filière des corps **[DÉCISION]**

**[LIVRÉ]** Un ouvrier en déblaiement retire la charge de corps au pied d'un
mur ; la charge disparaît. Les corps dessinés s'effacent après 100 s.

**Direction** : un corps déblayé **va quelque part**, et un corps laissé sur
place **rend malade**.

| Destination | Coût | Contrepartie |
|---|---|---|
| **Bûcher** | Carburant ou bois, un emplacement | Fumée : signature en hausse tant qu'il brûle. Rapide. |
| **Fosse** | Travail, emprise au sol hors des murs | Lent ; la place finit par manquer ; une fosse pleine se referme. |
| **Laissés sur place** | Rien | Rampe pour la prochaine horde, et maladie dans le secteur voisin. |

Maladie :

- Des corps laissés trop longtemps près d'un secteur habité y dégradent la
  **santé** et le **moral**. L'effet est local, progressif et annoncé.
- **[DÉCISION]** Si rien n'est fait, la maladie **tue** les plus fragiles,
  dans les murs, avec le risque de réanimation ordinaire. Même gradation que
  la pénurie d'eau (§7.3) : affaiblir, puis tuer, jamais par surprise.
- Il mobilise la clinique et consomme des médicaments : la filière des corps
  devient une affaire de gouverneur, pas seulement d'ouvriers.
- Ce n'est **pas** la contamination qui relève les morts : aucune confusion
  avec l'infection, dont rien n'est expliqué (§2.4).
- La pluie et la chaleur accélèrent ou ralentissent l'effet : lien avec la
  météo.

Cohérence :

- La charge de corps au pied du mur garde ses règles actuelles ; la filière
  commence **après** le déblaiement.
- Un bûcher est un choix de signature, une fosse un choix d'espace : les deux
  courbes du §1.2 s'y retrouvent.
- La corvée de déblaiement (§8.5) et la Nécropole (§8.4) en sont la loi et
  le grand ouvrage.
- Propriétaires : `game.js`, `core.js` (`WORKER_RULES`), `urban.js`,
  `weather193.js`.

**Première tranche livrée [LIVRÉ]**, nouvelles campagnes seulement, à partir
de l'âge Avant-poste (`src/corpse-chain217.js`, valeurs dans
`C.CorpseChain217Rules`, test `tests/corpse-chain217.test.cjs`)

- Un corps retiré d'un mur ou d'un fossé, par un ouvrier ou par le
  Commandant, reste **« à traiter »**. La charge au pied du mur garde ses
  règles.
- **Bûcher** : décidé au dépôt, au bois ou au carburant. Il consume vite
  (90 corps par minute), ajoute 60 à la signature tant qu'il brûle, fume, et
  s'éteint seul faute de corps ou de combustible. On peut l'éteindre avant
  un assaut.
- **Fosse** : 20 bois et un chantier d'ouvriers. Lente (15 corps par
  minute), sans signature, arrêtée pendant les assauts ; pleine à 120 corps,
  elle se referme et il faut en ouvrir une autre.
- **Maladie** : les corps laissés (à traiter, plus la charge au pied des
  murs) au-delà d'un seuil proportionné à la population rendent la cité
  malade, par paliers annoncés d'avance comme la pénurie d'eau : grâce de
  2 minutes, baisse du moral, malades affaiblis un à un, puis mort des plus
  fragiles par le chemin de mort ordinaire. Les médicaments du dépôt évitent
  une mort, à moindre dose avec une clinique en service. La pluie hâte le
  mal, le temps sec le ralentit ; repasser sous le seuil arrête tout.
- La corvée de déblaiement et la Nécropole accélèrent le déblaiement, donc
  l'arrivée des corps à traiter.
- Carte « Corps et salubrité » dans le dossier de situation.

Réserves : rien n'a été joué en partie réelle. **Risque principal** : les
vagues tardives laissent des centaines de corps et le calme est court ; la
maladie pourrait devenir chronique dans une grande cité. Le seuil par
habitant est une estimation, à éprouver en priorité. Trois baisses de moral
peuvent se cumuler (eau, demi-rations, maladie). **Écarts avec la
direction** : la maladie est à l'échelle de la cité, pas du secteur ; le
bûcher et la fosse sont des emplacements tenus par le module, dessinés sous
le dépôt, pas des ouvrages posés, donc la fosse n'est pas encore un vrai
choix d'espace. Le Commandant ne tombe jamais malade. La radio ne relaie pas
la maladie.

L'ouverture de la filière à l'âge Avant-poste est annoncée une fois ; la
radio relaie les paliers de maladie pendant une sortie.

**La filière a des lieux [LIVRÉ], nouvelles campagnes.** Les limites ci-dessus ne valent plus que pour les campagnes commencées avant : elles gardent leur fosse sous le dépôt et leur maladie de cité.

- **La fosse (4 × 3 cases) et le bûcher (3 × 3) se posent sur la carte.** On décide au dépôt, puis on marche jusqu'à la place. La fosse se creuse hors des murs, à 8 cases au moins d'un logement et 48 au plus du dépôt ; loin, le trajet la ralentit. Elle s'arrête quand la horde rôde à côté, et la horde peut l'éventrer : la moitié de ses corps est de nouveau à traiter. Refermée, elle garde son sol six assauts. Le bûcher se place librement, éclaire et finit par embraser le bois voisin ; allumé, il attire les coups.
- **La maladie frappe un secteur d'abord.** Chaque secteur a son seuil et ses habitants touchés, et le moral baisse à leur mesure. Au palier « fièvre », le mal gagne lentement les secteurs voisins habités : des malades, jamais des morts. L'état des secteurs, les alertes et la radio nomment le lieu.
- **Chaleur** : par temps sec d'été, les corps se dégradent plus vite au lieu de moins vite.
- **La Nécropole** garde 240 corps au froid sans rendre malade et en met 6 par minute au tombeau, même pendant l'assaut, sans combustible ni terrain.

Réserves : aucune partie longue jouée. Sur trois graines du banc, 11 vagues malades passent à 7 et 7 malades à 0. Dans un modèle à deux enceintes, une cité de 100 habitants qui néglige ses corps est malade 35 % du temps, contre 11 % avant ; bien tenue, elle ne l'est plus. Règle validée par l'utilisateur le 23 décembre 2026. L'invité ne voit ni la fosse ni le bûcher.

#### Dépouilles des unités **[LIVRÉ]**, nouvelles campagnes seulement

- Toute unité qui meurt dans la cité (combat, chute, soif, fièvre des
  charniers) laisse une **dépouille** au point de chute. Un départ n'est pas
  une mort et ne laisse rien.
- **Réanimation ordinaire** (§2.4) : 30 % des corps se relèvent, 75 à 150 s
  après la mort, là où ils sont tombés. Le corps relevé est un marcheur
  ordinaire de 65 points de vie au plus : la menace vient du nombre de
  morts, pas de sa robustesse.
- Le sort d'un corps est fixé par la graine et son numéro : aucun tirage de
  simulation, et recharger ne le change pas. La fiche n'annonce jamais quel
  corps se relèvera.
- **Parade** : le Commandant emporte un corps frais en restant à côté,
  ACTION / E maintenue 4 s. Passé 150 s, un corps ne se relèvera plus et la
  cité le ramasse. Dans les deux cas il rejoint les corps à brûler ou à
  ensevelir.
- Chaque mort est annoncée avec son lieu ; chaque réanimation aussi.
- Fiche « Dépouilles » dans les dossiers D-17. Valeurs dans
  `C.UnitRemains218Rules` (`src/core.js`), module `src/unit-remains218.js`,
  test `tests/unit-remains218.test.cjs`.

- Une unité **tuée en hauteur** (étage ou escalier de citadelle) est descendue au pied de son support, à l'accès par où elle montait. Porteurs, Commandant et corps relevés n'agissent qu'au sol. Celle qui meurt de sa chute reste où elle s'est écrasée. Un mort laisse un corps, jamais deux.

- **Morts hors de la cité [LIVRÉ].** Un compagnon tué en sortie et chaque défenseur d'un avant-poste tombé restent au lieu réel, sous leur nom. La règle de réanimation est celle de la cité ; un corps froid n'est pas ramassé tout seul. Le Commandant le prend dans ses bras, ce qui le ralentit, le charge à son véhicule ou le ramène à pied : rentré à D-17, il rejoint la filière des corps. S'il meurt en route, ou si le véhicule est détruit, le corps reste sur place.

Réserves : ces valeurs n'ont été éprouvées par aucune campagne humaine. Un corps au véhicule ne prend pas de place au coffre. Porter un corps n'empêche pas de tirer. Aucun repère sur la carte régionale : le lieu est donné par le message et la fiche « Dépouilles ».

### 8.8 Ce que la fin de jeu ne doit pas devenir

- Une suite de chiffres plus grands sans décision nouvelle.
- Un menu de gestion qui dispense de descendre au sol.
- Une cité si sûre que la signature ne compte plus.
- Un mur si haut qu'aucune horde ne peut l'atteindre.
- Une exploration si confortable que l'absence ne coûte rien.

---

## 9. Récit

### 9.1 Structure **[LIVRÉ]**

- **Registre de D-17** : six traces relevées sur place, une décision au dépôt
  par secteur, quatre chapitres persistants.
  1. Le point de retour
  2. Une place derrière les murs
  3. Ce qu'ils ont laissé
  4. La dernière enceinte
- **Chroniques de D-17** : huit dossiers de trois documents, trois scènes,
  quatre entretiens.
- L'épilogue ne termine pas la simulation : « Vous n'avez ni retrouvé tous les
  disparus, ni arrêté la contamination. »
- Propriétaires : `narrative.js`, `chronicles131-data.js`,
  `campaign-intro132.js`.

**Trois chapitres de plus [DÉCISION]**, liés aux âges tardifs. Chacun se
déclenche par un fait de jeu, s'ajoute au registre et ne termine rien.

| Chapitre | Déclencheur | Ce qu'il raconte |
|---|---|---|
| V. Ceux à qui l'on confie | Premier district confié à un responsable | Le Commandant n'est plus partout. La fonction se partage. |
| VI. Les autres | Première faction ralliée ou détruite | D-17 n'est plus seule ; ce qu'elle fait aux autres dit ce qu'elle est. |
| VII. Revenir | Cité reconquise après un dernier carré, ou Mégaville III atteinte | « Un endroit où revenir » : la phrase de Luc, vérifiée ou démentie par la campagne. |

- **[LIVRÉ]** Titres et textes validés le 22 décembre 2026 ([RECIT_219.md](RECIT_219.md)) : `src/narrative.js`, test
  `tests/narrative.test.cjs`. Une version par campagne pour VI et VII. La reconquête attend le dernier carré (§7.15).
- Le chapitre VI a deux versions, selon que la première faction a été
  ralliée ou détruite. Aucune n'est présentée comme la bonne.
- Les lois dures (§8.5) peuvent colorer le chapitre VII : une cité aux
  portes closes n'écrit pas la même dernière page.
- L'épilogue du chapitre IV reste en place et reste vrai.

### 9.2 Thèmes

1. **Un endroit où revenir.** D-17 n'est pas une frontière.
2. **La fonction survit à la personne.** Luc, puis le Commandant, puis la
   relève.
3. **Ne rien promettre de faux.** Ni guérison, ni sauvetage.
4. **Compter les vivants.** Le registre est un acte, pas un souvenir.

### 9.3 Ton d'écriture

- Sobre, administratif et humain : des quarts, des listes, des faits.
- Phrases courtes. Aucun lyrisme, aucune ironie.
- Un document trouvé ne dit jamais plus que ce que son auteur pouvait savoir.
- Le mot « guérison » reste barré.

### 9.4 Pistes ouvertes **[PROPOSITION]**

- **Chaîne de quarantaine** : arrivants, morsures, isolement. La règle est livrée
  (loi de quarantaine, `src/city-laws219.js`, §8.5) ; le récit qui l'accompagne ne
  l'est pas.
- **Voix des Relais** : quelques visages vivants hors de D-17, sans jamais
  confirmer le sort de « ceux d'avant ». Aucun visage ni témoignage
  n'est écrit : les Relais demandent de l'aide, échangent et proposent une recrue
  (`src/factions217.js`).

---

## 10. Direction artistique et sonore **[LIVRÉ]**

- **Image** : poste de commandement de terrain. Terre, acier patiné, béton,
  végétation sale, éclairage sodium. Palette olive, or et acier.
- **Bâti** : assemblé, rapiécé, réparé. Jamais futuriste, jamais impeccable.
- **Lisibilité** : une silhouette se reconnaît dans la masse. C'est une
  contrainte de jeu avant d'être une contrainte d'image.
- **Ambiance** : pluie, nuit, fumée, étincelles, impacts, corps persistants.
- **Nuits noires** : masque noir réel, torche et projecteurs.
- **Son [LIVRÉ]** : entièrement synthétisé, sans fichier audio. Musique
  discrète, sons mécaniques, sirènes, signal radio procédural.
- **Son [DÉCISION]** :
  - Des **enregistrements** sont acceptés pour la masse des hordes : la
    rumeur d'une marée, le piétinement, la pression contre un mur. Chacun
    porte une fiche de provenance et de licence, comme les images.
  - Une **musique plus présente** accompagne les grands moments : marée à
    l'horizon, brèche catastrophe, dernier carré, reconquête. Elle se tait
    dans le travail ordinaire : le silence reste la règle, la musique
    l'exception.
  - La synthèse reste le socle et le repli : le jeu doit sonner juste sans
    aucun fichier.
  - Le son continue de **lire** la simulation : la rumeur suit l'effectif
    réel de la horde, elle ne l'annonce jamais à sa place.
  - Pas de voix jouée : la règle « ni doublage » demeure.
- **Provenance** : toute image conserve sa fiche de provenance.
- **Règle** : peintres, animations, effets et sons **lisent** les actions
  accomplies. Ils ne créent ni stock, ni dégât, ni tirage de simulation.

**Planches de référence [DÉCISION]** : avant tout chantier de faction ou
d'abomination, une planche validée fixe la silhouette, la palette et le signe
matériel. Aucune image de jeu n'est produite avant cette validation. La
planche rejoint les fiches de provenance.

Pour les factions (§4.3) : chaque groupe humain se reconnaît à un **signe
matériel** sobre (un véhicule, un brassard, une absence de lumière), jamais à
un costume de fiction.

**Son de la horde, première tranche [LIVRÉ]** (`src/horde-audio219.js`, présentation seule, sans fichier audio)

- **La rumeur suit l'effectif réel** : un grondement synthétisé lit, pendant l'alerte, la vague annoncée à mesure que le préavis s'écoule, puis les infectés debout et ceux qui restent à entrer. Le piétinement suit les seuls infectés présents. Au calme sans infecté, en pause, en sortie ou onglet caché, la rumeur se tait.
- **Musique aux grands moments** : un motif grave de neuf secondes au plus à la marée (alerte d'au moins 120 contacts), à la rupture d'un pan et à la reprise d'un district sacrifié. Le motif du dernier carré se joue une fois, quand le centre tombe et que le réduit se forme (`src/last-stand219.js`). Le Commandant est alors en sortie : il l'entend si la radio porte jusqu'à lui. Un motif n'en recouvre jamais un autre et ne se rejoue pas à la reprise d'une partie.
- Tout passe par le volume général. Coût fixe d'une dizaine de nœuds pour la nappe, libérée après trois secondes de silence.
- Test `tests/horde-audio219.test.cjs`.

Restent à faire : les enregistrements avec fiche de provenance et de licence ; le réglage à l'oreille.

---

## 11. Incohérences relevées dans la documentation

Écarts constatés entre documents ou entre documents et code. À corriger dans
un chantier documentaire dédié ; aucun ne demande de changer une règle de jeu.

| # | Écart | Où | Correction attendue |
|---:|---|---|---|
| 1 | Version annoncée 1.65.0 | `PROJECT_MANIFEST.md`, `CHANGELOG.md` | Aligner sur 1.74.0 ; ajouter les versions 1.66 à 1.74. |
| 2 | Sauvegarde décrite en « version 2 » | `ARCHITECTURE.md` | Décrire la v20 et les modules additifs. |
| 3 | « Huit profils d'infectés » | `ROADMAP.md`, `SCENARIOS.md`, `ENEMY_CONTENT.md`, `AUDIT_STORY_RELEASE.md` | Dix profils (§3.2). |
| 4 | Calme initial : 82/112/64 s contre 210 s | `SCENARIOS.md`, `BALANCING.md` | Une valeur par scénario et difficulté, lue dans `core.js`. |
| 5 | Feuille de route périmée | `ROADMAP.md` | Retirer des exclusions ce qui est livré : break, relais de coopération, incendies, logements suspendus. |
| 6 | Âges numérotés depuis 0 ou depuis 1 | `vertical175/README.md`, `SPECIALISTS.md`, `DEFENSES_193.md`, `CAMPAIGN_CONTRACTS_194.md` | 1 à 11 partout (§2.8). |
| 7 | Élevage : « aucun transfert », « aucun puisage » | `HUSBANDRY_191.md`, `EXTENSION_SURVIE_191.md` | Mentionner seau, soins et colis livrés depuis. |
| 8 | Tableaux « à traiter » déjà traités | `UNDERCOVERED_SYSTEMS_199.md`, `_200.md` | Marquer le transport et l'identité de carte comme faits. |
| 9 | « Aucune fusion » alors que le code est présent | `LIFECYCLE_202.md`, `PRODUCT_TRANSPORT_203.md` | Mettre à jour le statut. |
| 10 | Biomes : « ni rivière, ni animaux » | `BIOMES_1_35.md` contre `docs/codex/README.md` et le code | Marquer la 1.35 comme historique. |
| 11 | « Camp de pillards » dans une fiche de conception | `docs/codex/HABITAT.md` contre `LIVRAISON_1_60.md` | Désormais cohérent avec §4 ; préciser le statut non livré. |
| 12 | « Trois ouvriers » quel que soit le départ | `src/narrative.js` | Suivre l'effectif réel (§2.5). |
| 13 | « trois vagues » contre « trois migrations » | `NARRATIVE.md`, `src/narrative.js` | Vocabulaire canonique (§2.8). |
| 14 | Sami, Sami V., Samir | `src/narrative.js`, `src/chronicles131-data.js` | Fusion et règle d'écriture (§2.6, §2.7). |
| 15 | « Registre v5 » ambigu | `vertical175/CHANTIERS_VERTICAUX.md` | Préciser qu'il s'agit d'un registre interne. |
| 16 | Identifiant `D17:` potentiellement affiché | `src/coop.js` | Vérifier qu'il ne paraît jamais à l'écran. |
| 17 | Siège et population verticaux en pause pendant l'absence, alors que le reste de la cité est simulé | `vertical-siege176.js`, `vertical-population181.js` | Tout simuler ou tout suspendre (§7.15). |
| 18 | Rempart de 48 m hors d'atteinte : charge requise 768, plafond 720 | `vertical-siege176.js`, `core.js` | Masses agrégées (§8.6). |
| 19 | « Véhicules pilotables » exclus, alors que neuf sont livrés | `ROADMAP.md`, `GAME_DESIGN.md` §4 | Mettre à jour. |
| 20 | Trois géants livrés, alors que le brief et `GAME_DESIGN.md` §14 écartent boss et mutations | `docs/vertical175/README.md`, `GAME_DESIGN.md` | Renvoyer à l'encadrement du §3.5. |

Les lignes 12, 13, 14, 16, 17 et 18 touchent du code ou des textes joués :
elles demandent un test.

### 11.1 État des corrections

Passe du 10 novembre 2026 :

| Lignes | État |
|---|---|
| 1, 2, 3, 5, 6, 8, 11, 15, 19, 20 | **Corrigées** dans les documents cités, par une correction directe ou une note de mise à jour en tête des documents historiques. |
| 4 | **Requalifiée** : les deux valeurs sont vraies. 82, 112 et 64 s sont les durées historiques ; le premier calme affiché vaut `(210 + durée historique − 82) × difficulté`. `SCENARIOS.md` l'explique désormais. |
| 7 | **Corrigée en partie** : notes ajoutées. « Aucun puisage à distance » reste exact ; seul le sort des produits bruts avait changé. |
| 12, 13, 14 | **Corrigées** dans `src/narrative.js`, avec un test dans `tests/narrative.test.cjs`. Le chapitre I ne suppose plus d'effectif ; « E.R. » est écrit Émile R. ; le répartiteur est Sami V. |
| 9, 10 | **Non confirmées** à la relecture : les formulations relevées n'ont pas été retrouvées telles quelles. Aucun changement. |
| 16 | **Vérifiée** : `D17:` est une clé interne de l'espace de coopération, validée par motif et jamais affichée. Aucun changement. |
| 17 | **Résolue** par « tout simuler » (§7.15, première tranche). |
| 18 | **Résolue** dans les nouvelles campagnes par les masses agrégées (`src/horde-mass219.js`, §8.6) ; ailleurs, sur décision au dépôt. |

L'accord de la fiche de la Manutentionnaire (§2.5) est corrigé : « Une réfugiée ».

### 11.2 Défauts du jeu relevés en passant

Deux défauts de la version d'origine (`main`) faisaient échouer la CI par
intermittence, quel que soit le contenu d'une demande de fusion.

| Défaut | Constat | Correction |
|---|---|---|
| **Nouvelle partie impossible sur certaines graines** | En contenu actuel, le décor métrique ne trouvait aucune parcelle libre sur de rares graines (relevées : 3033422227, 139741324, 4075956896 ; aucune sur 60 tirées en série). La création s'interrompait à mi-chemin. | Cause : `packMetricScenery202`, `src/exploration-125.js`. `src/map-recovery216.js` reprend la création avec une autre carte et l'annonce au joueur. Une graine qui fonctionne donne exactement le même monde qu'avant. Test `tests/map-recovery216.test.cjs`. |
| **Test de libellés sensible à la police** | `tests/expedition-art159.test.cjs` mesurait du texte avec la police du système et échouait sur l'image actuelle des machines de CI. | Le test vérifie le contrat de retour à la ligne sur n'importe quelle police, et les vrais noms avec une largeur de caractère fixe. |

### 11.3 La signature cesse d'agir avant la fin de partie

Constat fait en livrant les lois, sur la version d'origine :

- L'effet de la signature sur l'effectif d'une vague est plafonné à +80 %,
  atteint dès une signature de **288** (`C.wavePlan`, `signature / 360`
  borné à 0,8).
- Or il faut un score de bâtiments de **420** pour atteindre la Grande
  métropole, et ce score entre entier dans la signature.
- À partir de là, agrandir la cité n'attire plus un infecté de plus, et la
  réduire ne change rien.

Cela contredit la règle centrale du §1.2 : les deux courbes cessent de
monter ensemble vers le milieu de la progression. Tant que cette courbe
n'est pas revue, **aucune décision de fin de jeu fondée sur la signature n'a
d'effet** : grands ouvrages, beffroi, Éteints.

**[DÉCISION]** La courbe devient **sans plafond** :

- identique à aujourd'hui tant que l'attirance reste sous +80 % ;
- au-delà, elle continue de monter, de plus en plus lentement : environ
  +110 % à la Grande métropole, environ +150 % à Mégaville III ;
- elle ne s'applique qu'aux **nouvelles campagnes** ; les campagnes en cours
  gardent la courbe plafonnée.

**[DÉCISION]** Le **moral agit par paliers**, dans les nouvelles campagnes
seulement. Aujourd'hui il ne pèse qu'en dessous de 20 (vitesse ×0,82). Il
doit ralentir progressivement, et plus tôt :

- le travail des ouvriers (récolte, chantiers, déblaiement) ;
- le déplacement de tous ;
- la cadence de tir des fusiliers ;
- et, à un moral très bas qui dure, faire partir des habitants.

Sans cela, le prix des lois de rationnement (§8.5) met environ 33 minutes à
se faire sentir.

**[LIVRÉ], nouvelles campagnes seulement** (`src/balance217.js`, valeurs dans
`C.Balance217Rules`, test `tests/balance217.test.cjs`) :

- **Signature sans plafond** : identique à l'ancienne courbe jusqu'à +80 %
  (signature 288), puis toujours croissante et de plus en plus lente : +94 %
  à 420, +110 % vers 600, +125 % vers 1 000, +150 % vers 2 600. La fiche
  « Signature et moral » et la lecture de siège affichent la courbe en
  vigueur.
- **Moral par paliers** : ×0,94 sous 60, ×0,88 sous 40, ×0,82 sous 20, sur le
  déplacement des unités, sur la récolte, les chantiers et le déblaiement
  des ouvriers, et sur la cadence de tir des fusiliers.
- **Départs** : sous 10 de moral pendant cinq minutes, un ouvrier quitte la
  cité, puis un autre toutes les trois minutes, après annonce. Jamais le
  dernier ; jamais en double d'une pénurie d'eau, qui a ses propres départs.
- Les campagnes commencées avant gardent la courbe plafonnée et le seul
  ×0,82 sous 20 ; ailleurs, sur décision au dépôt. Un plan de vague déjà tiré n'est
  jamais recalculé.

Conséquences à connaître, **jamais jouées** :

- À signature 600, une vague compte environ 17 % d'infectés de plus
  qu'avant ; à 2 600, environ 39 % de plus. Le plafond d'infectés simultanés
  étale ce surplus : les nuits seront plus longues autant que plus denses.
- Une **spirale** est possible : moral bas, donc ouvriers et fusiliers plus
  lents, donc moins de récolte et de feu, donc pertes et famine, donc moral
  plus bas, puis départs. Le plancher ×0,82 et le dernier ouvrier épargné la
  bornent.
- Une **famine continue fait maintenant partir des ouvriers** au bout
  d'environ sept minutes.
- Le prix des lois de rationnement se sent dès 60 de moral : cinq à six
  minutes de demi-rations au lieu d'environ 33.

**[DÉCISION]** Le Commandant n'est **pas** ralenti par le moral : le moral
pèse sur la cité, pas sur la maniabilité du personnage joué. « Le
déplacement de tous » s'entend des habitants et des équipes.

Restent à décider : si les spécialistes, les gardes de palier et les travaux
affectés (routes, récupération, expéditions) suivent aussi les paliers.
L'activation pour les anciennes campagnes est livrée (paragraphe suivant).
Les grands ouvrages, le beffroi et les Éteints pèsent désormais sur une
signature qui compte jusqu'au bout.

**Nouveautés des campagnes plus anciennes [LIVRÉ]** (`src/campaign-renewal219.js`, `C.CampaignRenewal219Rules`, inventaire dans `docs/CAMPAIGN_RENEWAL_219.md`). Une campagne commencée avant un système peut l'adopter par lot : cité, défense, horde, région, autres vivants, grands ouvrages. La décision se prend au dépôt, à pied et au calme ; elle est gratuite et sans retour. Rien ne s'ouvre seul. Le monde, les stocks, les bâtiments et les tirages ne changent pas à l'ouverture, et un échec rend l'état antérieur. Pas de rattrapage : l'année commence au printemps, la vague en cours n'a pas de Meneuse, les Éteints attendent un intervalle. Restent fermés, raison dite au joueur : lieux remarquables et trouvailles, richesse des gisements, monde sans bord. Là où ce document dit « nouvelles campagnes seulement », lire « d'office dans les nouvelles, sur décision dans les autres », sauf pour ces trois-là.

### 11.4 Limites de la reprise de carte

Limites de la première correction du défaut de génération (§11.2) :

- La **cause est traitée** (217) : sur une carte saturée, les grandes ruines
  n'avaient plus de parcelle avec un mètre de dégagement. La seule pièce
  restée sans parcelle est désormais replacée avec un dégagement réduit par
  paliers (`C.Scenery217Rules` : 1 m, 0,5 m, contact), sans recouvrement,
  sans tirage et sans perdre de gisement. Les graines 3033422227,
  139741324, 4075956896 et 1168806633 démarrent avec leur graine.
- **Écart assumé** au contrat « un mètre partout » : sur ces cartes
  saturées seulement, quelques grandes ruines ont entre 0,5 m et 1 m de
  dégagement. Le palier « contact » n'a été atteint sur aucune graine
  observée.
- Balayage de 300 graines : 1 échec avant, 0 après ; 299 cartes saines
  identiques au bit près. Ce balayage est court : une carte encore plus
  saturée lancerait la même erreur et serait reprise par
  `src/map-recovery216.js`, qui reste le filet de sécurité.
- Test `tests/seed-scenery217.test.cjs`.
- **Mesure élargie (218)** : sur 5 012 graines (5 000 tirées, plus les
  graines de référence et relevées), aucune ne lance plus « Décor métrique
  sans parcelle libre ». 25 graines (0,5 %) ont besoin du repli 217 : toutes
  au palier d'un demi-mètre, deux pièces au palier d'un mètre en bordure ;
  le palier « contact » n'est jamais atteint. Sans le repli, les quatre
  graines connues échouent encore à l'identique : c'est bien la cause. Carte
  la plus serrée observée : 3782534468 (cinq pièces à un demi-mètre). Une
  campagne déjà créée par la reprise de carte se recharge avec sa carte de
  reprise ; une nouvelle campagne sur la même graine prend sa propre carte.
  Tests `tests/metric-scenery-seeds218.test.cjs`, `tests/map-
  recovery216.test.cjs`.
- Une graine **saisie à la main** qui se révèle impraticable est remplacée
  elle aussi, avec l'annonce. Une **recette de carte rejouée** n'est jamais
  remplacée : l'erreur d'origine est conservée.

La fiche du Commandant est corrigée (« premier commandant de D-17 ») depuis
le chantier de l'eau de cité, qui modifiait déjà `src/core.js`. Ce fichier est
couvert par les preuves d'inspection du codex
(`docs/codex/suivi-monde2026/`) : toute modification impose de régénérer
l'inspection, environ cinq minutes.

---

## 12. Feuille de route de la bible

Ordre **validé** : la prise en main d'abord, pour rendre lisible ce qui
existe avant d'ajouter. Chaque chantier passe par une spécification, suit le test de
cohérence (§5.3) et se termine par `npm run check`.

État vérifié dans le code en décembre 2026. « Livré » : le parcours de la dernière
colonne existe dans le jeu, en général dans les nouvelles campagnes et sur décision
au dépôt dans les autres (§11.3). Presque aucun n'a encore été joué par une personne.

| Rang | Chantier | Pilier servi | Propriétaires principaux | Parcours joueur observable |
|---:|---|---|---|---|
| 0 | Nettoyage documentaire (§11) — livré ; à refaire à chaque lot | Tous | `docs/`, `PROJECT_MANIFEST.md`, `CHANGELOG.md` | Les documents disent la même chose que le jeu. |
| 1 | Révélation par âge (§6) — livrée | Clarté | `age-reveal.js`, `ui.js` | Une nouvelle partie masque douze menus, rouverts âge par âge. |
| 2 | Signature visible et bilan de nuit (§7.4, §8.1) — livré | Siège | `siege-readout.js`, `urban.js`, `balance217.js` | Le joueur voit pourquoi la horde grossit et ce qu'il a tenu. |
| 3 | Brèche nommée et repli par enceinte (§8.1) — livré | Siège | `fallback-order.js`, `breach217.js`, `sectors219.js` | Une porte cède, un ordre replie la garnison. |
| 4 | Eau de cité (§7.3) — livrée | Chaîne | `city-water215.js`, `city-water219.js`, `water-surface219.js` | Une sécheresse fait baisser les fermes. |
| 5 | Exploration en trois échelles (§7.9) — livrée | Monde | `exploration-needs217.js`, `one-map219.js`, `field-atlas*.js` | Une seule carte, trois zooms, un besoin affiché. |
| 6 | Sacrifice et reconquête (§8.3) — livré | Siège | `sectors219.js` | Un secteur est abandonné puis repris au matin. |
| 7 | Districts (§8.2) — livrés | Mégacité | `districts.js`, `district-command219.js` | Un compagnon tient un district sans le joueur. |
| 8 | Lois (§8.5) — livrées | Mégacité | `city-laws217.js`, `city-laws219.js` | Une loi change un chiffre et son contraire. |
| 9 | Grands ouvrages (§8.4) — livrés | Mégacité | `great-works217.js`, `great-works219.js` | La silhouette de la cité change en plusieurs nuits. |
| 10 | Récit relié et arcs des compagnons (§2.6, §2.7) — livré | Récit | `narrative.js`, `chronicles131-data.js`, `companions-pack.js`, `companion-wounds219.js` | Un entretien suit une nuit difficile. |
| 11 | Factions (§4) — livrées | Monde | `factions217.js`, `factions219.js`, `faction-*219.js` | Un fourgon est intercepté ; un relais demande de l'aide. |
| 12 | Cité autonome cohérente (§7.15) : siège vertical, consignes, radio, dernier carré — livrée | Siège, Monde | `city-radio217.js`, `last-stand219.js`, `frontier.js` | Un message radio annonce une brèche pendant une sortie. |
| 13 | Marée à l'horizon (§8.6) — livrée | Siège | `tide219.js`, `horde-horizon217.js` | La horde se voit depuis le rempart avant la sirène. |
| 14 | Pyramides visibles et masses agrégées (§8.6) — livrées | Siège | `corpse-heaps217.js`, `horde-mass219.js`, `siege-view219.js` | Un amas déborde un rempart de 24 m ; tirer dans sa base l'affaisse. |
| 15 | Brèche catastrophe (§8.6) — livrée | Siège | `breach217.js`, `breach-signs219.js`, `sectors219.js` | Un pan cède, la horde s'engouffre, un district est sacrifié. |
| 16 | Avant-postes, routes gardées, entretien des véhicules (§7.14) — livrés ; modification au garage et enceinte d'avant-poste non faites | Monde | `outposts217.js`, `roads219.js`, `garage219.js` | Un convoi roule seul sur une route gardée. |
| 17 | Travaux de terrain : fossés, talus, douves, carrière, défrichage (§7.13) — livrés | Siège | `earthworks217.js`, `groundworks219.js` | Un fossé ralentit un front, puis se comble de corps. |
| 18 | Lieux remarquables, nids et lieux singuliers (§7.13) — livrés | Monde | `remarkable217.js`, `singular219.js`, `site-prizes219.js` | Un château d'eau vu de loin devient un objectif de sortie. |
| 19 | Monde sans bord et relief par paliers (§7.13) — livré en option expérimentale (génération 12), pas encore par défaut | Monde | `openworld217.js`, `world-open217.js`, `world-*217.js` | Une nouvelle campagne n'a plus de bord ; une falaise sert d'enceinte. |
| 20 | Filière des corps et maladie (§8.7) — livrée | Siège, Chaîne | `corpse-chain217.js`, `citizens218.js`, `unit-remains218.js` | Un bûcher fume après l'assaut ; un secteur négligé tombe malade. |
| 21 | Nouvelles abominations, dont celles de région (§3.5) — livrées ; planches propres non faites | Siège, Monde | `abominations217.js`, `giant-roles219.js`, `region-abominations219.js` | Abattre une Meneuse au loin réduit la vague suivante. |
| 22 | Vraie coopération (§7.12) — livrée ; chef de sortie refusé sur une carte sans bord | Tous | `coop-host217.js`, `coop-session217.js`, `coop-sortie218.js`, `coop-ui217.js` | Un joueur tient le mur pendant qu'un autre explore. |

Le dernier carré est livré avec le rang 12. Le monde sans bord et la
coopération sont placés en fin de liste parce qu'ils touchent la génération,
les identifiants, la sauvegarde et l'autorité sur la simulation. Les rangs 12 à 18 lui donnent d'abord une
raison d'exister : sans avant-postes ni routes, un monde plus grand n'est
qu'un monde plus vide.

Les rangs 1 à 3 ne demandent presque aucune règle nouvelle : ils rendent
lisible ce qui existe. C'est le meilleur rapport entre effort et effet.

---

## 13. Questions encore ouvertes

Les grandes orientations sont tranchées. Ce qui reste relève du réglage et
se décide au début du chantier concerné.

1. **Mesure de durée** : qui joue les campagnes de référence qui vérifient
   la cible de 15 à 25 h ?
2. **Valeurs** : assauts par saison, délais des lois, seuils de maladie et de
   pénurie, portée de la radio sont fixés dans `src/core.js`, avec tests. Reste à
   les éprouver dans des parties humaines.
3. **Enregistrements sonores** : quelle source et quelle licence ?
4. **Textes** : les chapitres V à VII, les répliques et les témoins sont écrits,
   validés et dans le jeu ([RECIT_219.md](RECIT_219.md)). Restent les libellés
   d'interface provisoires signalés par chaque chantier.
5. **Propositions restantes** : le vocabulaire canonique (§2.8, §7.7), la
   première heure vue par un nouveau joueur (§6.3), la modification des véhicules
   au garage, l'enceinte, le carburant et le garage d'un avant-poste (§7.14), la
   relève sur un rempart colossal (§8.6), les pistes de récit du §9.4.

## 14. Faire vivre ce document

- Toute décision de direction se note ici **avant** son implémentation.
- Une **[PROPOSITION]** validée devient **[DÉCISION]** ; une décision livrée
  devient **[LIVRÉ]**, avec la version du jeu.
- Une valeur chiffrée citée ici se vérifie dans `src/core.js` à chaque
  livraison qui la touche.
- Un document de livraison qui contredit la bible doit le dire explicitement
  et proposer la correction de l'un ou de l'autre.
