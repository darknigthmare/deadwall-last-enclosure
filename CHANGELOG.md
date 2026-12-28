# 1.74.0 — Récupérateurs et eau de service

- **Le monde d'avant** (nom provisoire) : choisissez un lieu sur la carte de la Terre et fondez-y la cité, à l'échelle 1:1, avec ses vraies rues, ses bâtiments, son relief et ses eaux. La région continue sans bord, vue du dessus ou à la première personne (H), à pied ou au volant, avec les vraies montagnes à l'horizon. Données OpenStreetMap ; connexion nécessaire pour relever un nouveau lieu. Voir `docs/REAL_EARTH_219.md`.
- **Le monde d'avant, climat** : les saisons et les bois suivent la latitude et l'altitude du lieu choisi : pluies et saison sèche sans gel sous les tropiques, hivers doux au sud, deux saisons de gel près des pôles. Le climat estimé s'affiche avant de fonder. Nouvelles campagnes seulement.
- **Le monde d'avant, rues** : les façades suivent la région du monde (pierre et balcons à Paris, brique à New York et à Londres, terre et chaux à Marrakech, galeries à Tokyo, tours vitrées), avec portes et vitrines. Les rues étroites ne sont plus noires en plein jour, l'herbe ne pousse plus sur les toits et les volumes superposés ne scintillent plus.
- **Le monde d'avant, noms** : les vrais sommets se nomment à l'horizon en vue 3D, avec leur altitude et leur distance ; rivières, lacs, quartiers et hameaux portent leur nom au sol et sur la carte régionale, deux fois plus fine.
- **Le monde d'avant, soleil** : sa hauteur à midi et la longueur des ombres suivent la latitude et la saison ; au sud de l'équateur, il passe au nord. Affichage seul, la durée du jour ne change pas.
- **Le monde d'avant, rail** : les vraies voies ferrées de surface se voient dans la cité, en région, sur les cartes et en vue 3D ; leurs ponts se passent à pied. Nouvelles campagnes seulement.
- **Le monde d'avant, ponts** : en vue 3D, les vrais ponts et viaducs franchissent enfin l'eau, les vallées et les rues, avec tablier, garde-corps et piles ; on passe dessus comme dessous. Vus du dessus, ils ont une ombre et des bords. La surface des rivières n'a plus de fissures. Affichage seul, nouvelles campagnes.
- **Le monde d'avant, à pied** : rues piétonnes, sentiers, escaliers et passerelles sont relevés ; Venise se traverse enfin. En vue 3D, berges et quais suivent la vraie ligne de l'eau. Voies à pied : nouvelles campagnes seulement.
- **Le monde d'avant, ponts de la cité** : autour du refuge aussi, les vrais ponts franchissent lacs, canaux et bras de mer, avec garde-corps et eau visible dessous. Un pont est un point de passage pour vous comme pour la horde. Franchissement et garde-corps : nouvelles campagnes seulement.
- **Le monde d'avant, coopération** : l'invité voit les vrais bâtiments, rues, relief et eaux de la cité de l'hôte dans ses trois vues. Révision d'image 223 : hôte et invités doivent avoir la même version.
- **Le monde d'avant, factions** : Rouleurs, Relais et voisins s'installent dans de vrais lieux autour de la cité, et leurs repaires se repèrent en sortie ; en monde ouvert ordinaire aussi. En vue 3D, le sol ne change plus d'aspect quand on avance, et un bond de souris parasite ne retourne plus la vue.
- **Correction, sauvegardes** : sur la vraie Terre, une armoire forcée, une bête abattue, un errant tué ou une cueillette rendaient la partie illisible après rechargement de la page ; elle se relit désormais sans carte. Dans tout monde sans bord, une étape de tournée ou une torche posée à l'ouest ou au nord de D-17 ne bloque plus la sauvegarde.
- **Monde sans bord, carnet** : le bureau de renseignement, les tournées et les Chroniques y fonctionnent. Sur la vraie Terre, le guidage lointain suit les rues relevées puis donne le cap, et les cantons visités comptent comme bourgs pour la campagne.
- **Correction, monde ouvert** : relais de ravitaillement, verrous, barricades, éclairages posés dans un lieu, équipe, dépouilles, contrats et avant-postes acceptent les lieux des cantons. Les missions de services y sont de nouveau proposées. Un bivouac peut se monter à l'ouest et au nord du refuge.
- **Neige** : l'hiver, les fronts de pluie tombent en flocons poussés par le vent, et le sol blanchit puis fond, en FPS comme en vue de dessus. Affichage seul, allégé en qualité légère.
- **Dernier carré** : son motif musical s'entend en sortie, une fois, si la radio porte jusqu'au Commandant.
- **Correction** : un infecté pouvait rester figé contre l'angle d'une maison de la carte et empêcher la vague de finir.
- **Correction** : sur un téléphone en paysage, la liste de construction était masquée par le bouton de fiche.
- **Rendu FPS** : brique, enduit, bois, tôle, tuile, béton, bitume, terre, herbe, pierre et feuillage ont un vrai relief ; murs, bâtiments, infectés et garnison ont une silhouette. Pénombre douce, occlusion de contact, reflets du décor dans l'eau et les flaques (qualité Élevée), rayons du soleil et des projecteurs, halo des vraies sources, courbe ACES. « Économie » garde la vue d'origine ; « Automatique » coupe d'abord occlusion, rayons et halo sur une machine lente. Faisceaux en cône et nuit noire préservée. Trois silhouettes de géants, fardeau visible des abominations, chez l'invité aussi. Visages, coiffes et mains propres à chaque infecté et à chaque garde ; nuages en bancs à base plate ; flamme de tir à la bouche de l'arme ; roues rondes ; plus de lumière de jour après un saut d'heure.
- **Correction** : un ouvrier dont le gisement venait d'être vidé par un autre changeait d'état au chargement d'une partie.
- **Herbe, gerbes et foule en vue FPS** : l'herbe pousse sur le sol et se couche au vent ; un tir soulève la terre, arrache des éclats ou du sang ; la pluie rejaillit, les vagues projettent des embruns, les feux des braises. La peau diffuse la lumière. Les infectés lointains coûtent bien moins au processeur. Affichage seul.
- **Rendu de la cité et de la région** : herbe, terre, gravier, bitume, béton, enduit et neige sont calculés et prennent la lumière du vrai soleil. Les planches ont du relief, les ombres s'adoucissent avec la distance ; façades, cultures, cours, ruines et ponts sont redessinés. La brume se forme en nappes et l'eau reflète ses berges. « Économie » garde le rendu précédent ; le réglage automatique y revient sur une machine trop lente. Neige : toits, arbres et véhicules à l'arrêt se couvrent d'un manteau qui laisse voir creux et conduits. Les bâtiments sans courant restent visibles, plus froids, avec une pastille « éclair barré ».
- **Arsenal et apparences** : douze armes de survivants rejoignent l'armurerie : arc, arbalète, lance-pierres, pistolet de détresse, carabine de petit calibre, mitraillette d'atelier, canon scié, cloueuse, fusil de rempart, perche, portière-bouclier et hache de secours. Traits et fusées se préparent au dépôt ; les traits se reprennent au sol. Dans les nouvelles campagnes, une arme peut se trouver en fouille, sans changer le butin existant. Vingt-sept apparences pour les armes, la tenue et le véhicule s'ouvrent sur des faits de la campagne et se choisissent à l'armurerie. Elles ne changent aucune valeur et sont visibles des invités.
- **Armes en vue FPS** : les 52 armes de l'arsenal, les dix affûts et les postes déployés ont leur volume, avec recul, rechargement et éclair tirés des tirs réels. Tenues, apparences d'arme et livrées y sont visibles. Les livrées couvrent toute la flotte vue du dessus et l'image du chef de sortie. L'onglet Apparences tient dans une liste, quel que soit le râtelier.
- **Vue FPS de la cité** : maisons, arrière-cours, stations, ruines, clôtures, épaves, réservoirs, conteneurs, tentes, pylônes, lampadaires, arbres et gisements apparaissent aux mêmes places, orientations et dimensions que sur la carte. Les véhicules rentrés se voient à la porte du garage, le véhicule en service là où il est garé. La qualité basse simplifie ces volumes. Aucun effet sur le tir, les collisions ou la sauvegarde.
- **Coopération, eau et terrain** : l'invité voit les puits, le niveau des citernes, les fuites, les véhicules au garage, les fossés et les talus. En sortie, il voit les travaux d'avant-poste, les lieux singuliers et leurs traces. Sa vue FPS montre les maisons, stations, clôtures, arbres et véhicules aux mêmes places que chez l'hôte.
- **Faisceaux de nuit** : plus de bandes entre deux projecteurs, et un voile environ quatre fois moins coûteux dans nos mesures.
- **Territoires ouverts** : voies raccordées, abords, berges, quais et voies ferrées dessinés au sol, et trois accès isolés rejoignent la route. Toutes les campagnes, sans effet sur le butin ni les parcours.
- **Filière des corps** : fosse et bûcher posés sur la carte, maladie et moral par secteur avec contagion bornée, chaleur d'été, nouveau rôle de la Nécropole (nouvelles campagnes). Bûcher et amas en feu partagent le nouveau dessin d'incendie.
- **Carte** : une seule carte de la cité à la région, en trois échelles, avec besoins, lieux et dangers connus.
- **Gisements** : dans les nouvelles campagnes, ils se groupent selon le milieu (massifs, champs, barres rocheuses, casses). Quantités et départ inchangés.
- **Codex** : 130 fiches de bâtiments et 148 fiches de zones, filtre « Utile maintenant », liens vers le catalogue, l'inspection et la carte. Panneau de construction de nouveau utilisable à 390 px.
- **Coopération** : l'invité voit les lampes que l'hôte a éteintes, le rempart colossal, sa garnison en hauteur et ses projecteurs. Le chef de sortie voit l'épave de la Traîne-épave, et elle l'arrête.
- **Nuit** : faisceaux des projecteurs du rempart fondus vers les bords et avec la distance, chez l'hôte comme chez l'invité. L'invité voit la même nuit, la fosse, le bûcher, les fosses refermées et tous les grands ouvrages dans ses trois vues ; les postes en hauteur partent du bon palier.
- **Corps en région** : marqués sur l'atlas et la minicarte. On ne porte qu'un fardeau à la fois ; un corps dans les bras interdit de tirer, de frapper et de recharger.
- **Lois** : un rallié parti avec une section retombe sous le travail forcé à son retour. Les Éteints ne rejoignent D-17 que si l'extinction des feux est appliquée ; l'abroger rompt leur accord.
- **Garage de la cité** : véhicules à l'abri, remise en état moins chère, arrivée directe des remorquages. La jauge affiche le réservoir et le coffre du modèle en service.
- **Avant-postes** : fossé et talus, qui augmentent la tenue et s'éboulent ; convois d'eau vers les citernes.
- **Eau** : bidons remplis à la berge ; un point d'eau détruit fuit et montre les bâtiments touchés.
- **Carte de D-17** : raccords de voies, trottoirs, placettes, allées, passages piétons et parvis redessinés, aussi sur la minicarte et en vue FPS. Nouvelles campagnes : décor rangé par usage, bien moins de gisements dans les épaves, devant les portes ou derrière les murs ; nourriture plus proche en plaine et en zone humide.
- **Lieux régionaux** : nouvelles campagnes, meubles contre les murs, portes dégagées, objets accordés à la pièce, pièces nues garnies, clôtures jointes. Toutes les campagnes, allées de gravier, stationnements reliés, sentiers depuis la porte, sols selon la pièce, motif noir des sols corrigé. Grands bâtiments composés par usage, sentiers courbes et moins nombreux, finition étendue aux territoires G10 et aux parcs 205. Campagnes existantes à région finie : action facultative « Ranger les lieux régionaux », dans Paramètres › Compatibilité. Monde sans bord : les cantons déjà visités restent identiques.
- **Habitants** : les passants de la cité prennent la figure animée des ouvriers, en toiles éteintes, au lieu d'une silhouette grise.
- **Région** : l'épave de la Traîne-épave est un vrai obstacle ; abominations, trouvailles et lieux singuliers connus sont sur l'atlas et la minicarte ; chaque lieu singulier a son danger et peut engager une faction ; lieux singuliers aussi en monde sans bord. Un avant-poste ne se fonde plus tant que les infectés propres au lieu, nid compris, sont debout.
- **Rempart colossal** : garnison au faîte, projecteurs alimentés par le réseau, silhouette visible en sortie. Les gardes de citadelle visent aussi les masses.
- **Bâtiments en feu** : langues de feu montantes, fumée poussée par le vent réel, braises et lueur remplacent les formes plates en vue de cité, chez l'hôte et chez l'invité.
- **Morts hors de la cité, vue de l'invité** : un compagnon tué en sortie et les défenseurs d'un avant-poste tombé laissent un corps nommé, à ramener à D-17 (campagnes où les dépouilles sont actives). L'invité voit la poussière des murs frappés et les bâtiments en feu. Révision d'image 222 : hôte et invités doivent avoir la même version.
- **Deux lois de cité de plus** (nouvelles campagnes) : extinction des feux, qui réduit la vague contre une nuit sans production et une visée plus courte ; travail forcé des ralliés, payé en moral, fuites, sabotages et confiance des voisins.
- **Repli et brèches** : le repli général se fait dans l'enceinte choisie, habitants aux logements et sections près des portes (nouvelles campagnes). Quand un mur menace, la carte propose tenir, évacuer ou sacrifier, effets chiffrés. Une rupture porte un seul nom. Le bilan de nuit compte les munitions des équipiers et des tourelles.
- **La migration est la vague** (nouvelles campagnes) : la migration repérée en région porte l'effectif de la vague, marche vers D-17 même quand le Commandant est rentré, et quitte la région à l'assaut. La part abattue en chemin manque à la vague, 15 % au plus. Sur cité de terrain, elle oriente le premier front si ce côté est ouvert. La Meneuse agrège les hordes proches. Une Traîne-épave peut ruiner un avant-poste sans ravitaillement ; elle est annoncée deux fois et le poste se relève au dépôt.
- **Eau de la cité** : les puits se posent sur la carte, la horde peut les abattre et ils se relèvent au dépôt. Loin de tout point d'eau, soins et cultures ne reçoivent que la moitié de leur eau (campagnes neuves). Le véhicule porte l'eau des citernes aux enclos de la région. Puits, citernes et château d'eau montrent leur niveau, avec le ciel, la pluie et le gel. Château d'eau redessiné. Les anciens puits gardent leur débit.
- **Siège visible, finitions** : fumée des amas et bâtiments en feu, poussière des brèches et des murs frappés en vue de citadelle. L'invité voit les grimpeurs des remparts. Plus de flux affiché sans entrant, y compris après une reprise. Une unité tuée en hauteur laisse son corps au pied de l'accès (campagnes où les dépouilles sont actives). Révision d'image 221 : hôte et invités doivent avoir la même version.
- **Siège visible** : franchissement des murs animé, flux aux brèches proportionné aux entrants, amas, feux, fissures et dépouilles en vue de citadelle. Coopération : l'invité voit feux, brèches et combats de factions.
- Convois d'avant-poste en transit, visibles sur la carte, avec temps restant, pertes et arrêt sur route barrée.
- Besoin « route coupée » pour les avant-postes et les quartiers : tronçon et remède nommés, portes fermées comprises.
- Dépanneuse pour le véhicule laissé sans carburant en région.
- Bruit du moteur selon le véhicule et la vitesse ; C au volant réduit l'allure.
- Rappel à D-17 plus rapide sur route gardée. Anciennes campagnes inchangées.
- **Amas et corps** : Un amas se brûle sur place contre du carburant : il éclaire, fume, attire et menace ce qui est inflammable à côté. Des tirs visés à son pied, ou une explosion, le font glisser : la rampe baisse, les grimpeurs retombent, les corps restent à traiter. Au sol comme à la citadelle, l'amas monte aussi par les vivants arrêtés contre le mur, masses comprises. Des porteurs affectés emportent dépouilles et corps d'amas vers la fosse, le bûcher, la nécropole ou le dépôt ; ils ne vont chercher aucun corps pendant l'alerte ni l'assaut. La minicarte signale les amas imminents, franchis ou en feu.
- Anciennes campagnes : la fiche « Nouveautés de la campagne » du carnet ouvre, par lots et sur décision au dépôt, les systèmes arrivés depuis. Sans décision, rien ne change.
- Cinq grands ouvrages de plus : château d'eau, grandes douves, grande centrale, émetteur régional et rempart colossal, chacun avec son bénéfice et son prix.
- Les onze grands ouvrages se voient depuis la citadelle à la première personne, étage par étage, chantier compris.
- Les sauvegardes existantes sont conservées ; les nouveaux ouvrages y partent de zéro.
- Masses de la horde (nouvelles campagnes) : au-delà de 720 infectés présents, le reste de la vague entre sur la carte en masses qui poussent, pèsent sur les murs et remplacent les premiers rangs. Visibles en 2,5D et depuis la citadelle ; effectif restant au dossier Situation. Les anciennes campagnes ne changent pas.
- Quatre factions armées ou ambiguës : Garde de Saint-Roch, Éteints, Tablée, Sans-Drapeau. Relations, trêve, ralliement (sauf la Tablée) ou destruction définitive, lus par le chapitre VI.
- Combat au sol contre des vivants, bref et évitable. Nouvelle fiche « Affrontements ».
- Le tirage des voisins des campagnes neuves change ; les campagnes commencées gardent les leurs.
- Carnet : fiches d'action en colonnes plus larges, boutons mieux cadrés, unités et ponctuation insécables, noms d'âge corrects (« Mégaville II »).
- Absence (nouvelles campagnes) : si le centre tombe pendant une sortie, les survivants tiennent un dernier carré ; rentrez et reprenez le centre.
- À la porte, une estimation de ce que la cité peut tenir sans vous (toutes campagnes).
- Les bandes errantes visent aussi la cité pendant une sortie, à partir de l'âge 5.
- La mort du Commandant pèse sur le moral et suspend consignes et ordres de district jusqu'à la fin de la vague suivante.
- Ouvrages de cité (bible §8.4) : chemin de ronde continu, grand dépôt, pont-levis et gare de convois, bâtis par tranches. Pendant l'assaut, tout grand ouvrage debout devient une cible de la horde : une tranche détruite se relance et se repaie. La nécropole achevée plafonne le moral selon les logements voisins. Nouvelles campagnes d'office ; activable au dépôt sur une campagne plus ancienne, avec le beffroi et la nécropole.
- Dossier « D-17 » : fiches réécrites pour le joueur, sans vocabulaire de fabrication.
- **Marée (K14)** — Nouvelles campagnes : le préavis se gagne (guet, Léa, avant-postes relayés par la radio, migration repérée ; +20 s au plus) ; une migration de région porte chaque vague, marche vers D-17, se repère, se marque, s'entame, et la vague frappe d'abord de son côté. Toutes campagnes : la masse à l'horizon se voit depuis la vue à la première personne de la citadelle ; rumeur et piétinement synthétisés suivent l'effectif réel ; un court motif grave marque la marée, la rupture et la reconquête. Fiche « Marée et préavis » dans les opérations de D-17.
- Voisins : La Colonne, La Fonderie, Les Bateliers et Les Enfants du Préau rejoignent Rouleurs et Relais. Chaque campagne en réunit quatre à six selon sa graine. Fiche « Voisins », carte de situation, repères sur l'atlas et en région. Les anciennes campagnes peuvent les accueillir depuis le dépôt, sans perdre leurs relations.
- Registre : variante du chapitre VI quand les enfants sont accueillis.
- **Secteurs perdus et repris** (nouvelles campagnes) : un district envahi s'arrête, ne loge ni ne stocke plus et se dégrade lentement, sans disparaître. Quelques infectés y restent jusqu'à la reconquête : isoler, nettoyer, rétablir.
- **Sacrifice ordonné** à partir de l'âge 9 : abandonner un district à temps sauve 70 % de ses stocks et toute sa réserve.
- Le carnet affiche l'état de chaque district et le bilan de la nuit, désormais sauvegardé. Brèches et fronts nomment l'enceinte touchée.
- Monde sans bord (expérimental) : plus on s'éloigne de D-17, plus les infectés et les hordes sont nombreux, les relais rares et les réserves garnies. Rien ne change à moins de 2 km.
- Monde sans bord : lieux remarquables et trouvailles présents dans les cantons, nid et lot croissants avec la distance.
- Monde sans bord : bande de distance affichée au poste et annoncée en route ; décor des quartiers visible sur la minicarte de la cité.
- Les campagnes sans bord existantes gardent leur cité et leurs cantons déjà vus.
- Coopération : l'invité voit géants, amas, cadavres, gisements, véhicules, quartiers, abords et relief. Une version différente du jeu est refusée avec un message ; le relais doit être mis à jour avec le jeu. Un invité fautif n'arrête plus l'hôte. Le chef de sortie est visible sur l'atlas, la minicarte et la vue régionale du Commandant. L'invité est averti quand la relève fait attendre la cité ; l'introduction rejouée ne l'arrête plus.
- **Saisons** (nouvelles campagnes) : quatre saisons de six assauts, annoncées à l'avance, qui pèsent sur l'eau, les cultures, les incendies, les corps, les véhicules, les douves et le préavis. Dès la Forteresse, un assaut par saison frappe en plein jour, moins nombreux.
- Routes et véhicules (nouvelles campagnes) : tronçons Inconnue, Reconnue, Dégagée, Gardée ; routes gardées plus rapides, mais suivies par les migrations ; rappel tracé vers D-17 ; usure et entretien des véhicules ; froid, feu et halte de nuit en région.
- **Districts commandés** (nouvelles campagnes, âge 6) : responsable, garnison, réserve de réparation et priorité pour chaque enceinte fermée. Chaque district commandé ajoute de la signature et immobilise des stocks.
- **Veille des compagnons** : un compagnon deux fois marqué propose de rester veiller un secteur ; confiez-le-lui ou gardez-le à vos côtés. Un compagnon en poste tombe si son côté est perdu.
- La part de signature « Grands ouvrages et bûcher » devient « Grands ouvrages, bûcher et districts ».
- **Lois dures** (nouvelles campagnes, dès la Grande métropole) : conscription, quarantaine des arrivants, portes closes, expulsion des mordus, justice expéditive, garde des morts. Plafond commun avec les trois premières lois ; prix visible avant de décider, coût payé visible ensuite.
- Une unité blessée par un infecté est dite « mordue » jusqu'à sa guérison. Dès l'âge des lois, un réfugié sur deux arrive blessé et doit être soigné.
- Un corps veillé ou expulsé ne se relève pas.
- **Carnet du Commandant lisible partout** : les anciens panneaux sombres prennent le fond papier. Plusieurs dossiers (sortie, expéditions, âges, siège) avaient un texte sombre sur fond sombre.
- **Registre : chapitres V à VII** : un responsable de district, une faction ralliée ou détruite, une mégaville achevée ouvrent chacun une page. Répliques des compagnons, gestes des lois et lieux singuliers : textes validés.
- **Surface de l'eau** : une seule eau pour la région, la cité et la vue FPS. Vagues selon le vent, courant qui descend les rivières, profondeur et fond visibles, caustiques, reflets du ciel et du décor, écume et rouleaux, grèves, impacts de pluie et sillages. Présentation seule : emprise, gués et ponts inchangés ; l'ancien peintre reste le repli. Voir [docs/WATER_219.md](docs/WATER_219.md).
- **Ciel, météo visible et lumière** : un seul ciel pour toutes les vues, déduit de l'heure et des fronts météo. Vue FPS des citadelles : ciel à diffusion atmosphérique, nuages volumétriques, lumière indirecte, ombres en deux cascades, pluie et flaques, niveaux de détail, relief diffusé par carrés ; repli automatique sur la vue d'origine. Cité et région : ombre des nuages, ombres portées selon l'heure, flaques, brume, teinte du jour, éclairs. Présentation seule. Voir [docs/ATMOSPHERE_219.md](docs/ATMOSPHERE_219.md).
- Eau de cité, suite (nouvelles campagnes) : les soins et les cultures puisent dans les citernes après la population et ralentissent quand l'eau manque ; puits décidés au dépôt, sans courant ni carburant ; compte commun des quatre réserves et seau versable dans les citernes ; lors d'une pénurie, d'autres habitants que les ouvriers peuvent partir ; la loi « Rationnement de l'eau » se paie en rendement des cultures. Fiche « Puits et usages de l'eau ».
- Compagnons (nouvelles campagnes) : blessures graves en sortie, trois marques survécues, convalescence de trois assauts dans un bâtiment de soins (dès la clinique), mort définitive inscrite au registre ; fiche « Blessures de l'équipe ». Aline et Basile reliés au barrage (signatures et lien au carnet, textes provisoires).
- **Abominations** : rôles des trois géants (la Porte-faille vise portes et pans fissurés, la Porte-charniers arrêtée double le poids des corps au pied du mur, le Colosse marche sur le rempart de 12 à 24 m) ; signes avant-coureurs d'une brèche (fissures sur la carte, poids de l'amas, abomination en approche) ; abominations de région à 6 km au moins de D-17 (Meneuse au cœur d'une migration, à abattre au loin pour garder la vague ordinaire ; Traîne-épave qui renverse les véhicules légers et laisse une épave à dégager). Nouvelles campagnes seulement ; points de vie et dégâts inchangés.
- **Lieux et nature**, nouvelles campagnes : lieux singuliers (trois à cinq par région, une décision sur place), trouvailles des lieux remarquables (plan, machine, pièce de grand ouvrage, recrue qualifiée), milieu de la cité appliqué à la production automatisée, à la cueillette, au gibier, à la pêche et à la richesse des gisements de D-17. Le carnet relie le besoin de nourriture au gibier et à la pêche. Aucune carte existante ne change.
- **Dépouilles des unités** : dans les nouvelles campagnes, toute unité qui meurt au sol dans la cité laisse un corps ; 30 % se relèvent après 75 à 150 s, en marcheur ordinaire, dans les murs. Le Commandant peut emporter un corps frais (E, 4 s) ; un corps froid est ramassé et rejoint la filière des corps. Les morts de soif et de fièvre suivent la même règle. Anciennes campagnes inchangées.
- **Habitants** (bible §7.4) : douze figures nommées prises parmi les unités réelles, registre des pertes (morts et départs), relève par une autre unité ; silhouettes de rue proportionnelles à la population, qui rentrent à l'alerte. Nouvelles campagnes seulement ; aucune règle de jeu modifiée.
- **Travaux de terrain, troisième tranche** (nouvelles campagnes) : carrière (gisement de pierre fini, cicatrice persistante), défrichage ordonné et couvert des arbres pour les tireurs de la cité, couvert du talus pour un tireur, plus de mise en eau des douves en alerte, lectures de risque relues avec le talus, fossés, douves, talus et carrières dans la vue à la première personne.
- **Clarté** — révélation par âge, deuxième tranche : fiches d'opérations fermées masquées, liste des districts à l'âge 6, circuits à l'âge 6 ou dès la première batterie, raccourcis des systèmes masqués retenus. Objectifs d'âge pour les nouvelles campagnes, dont « recruter un ouvrier ». Une seule lecture de l'énergie ; panneau du réseau rendu lisible. Vocabulaire : onglet VESTIGES, échelle « Les routes », noms de D-17 pour les contacts de région dans le guide, « Une réfugiée » pour la Manutentionnaire. Aucune règle de simulation ni aucun monde généré ne change.
- CI : les reçus natifs acceptent les sous-modules optionnels épinglés (Gitlinks opaques) ; les six lots natifs échouaient sur `main` depuis leur ajout.
- Graines au décor saturé : mesure sur 5 012 graines (aucun échec, 0,5 % passent par le repli d'un demi-mètre) ; tests de démarrage, de jeu, de sauvegarde et de reprise sur leur propre carte ; une campagne issue de la reprise de carte se recharge à l'identique.
- **Coopération : vues de l'invité, chef de sortie, reprise** : l'invité bascule entre 2,5D, FPS et vue de dessus (bouton VUE ou touche V) ; nouveau rôle « chef de sortie » qui explore la région, fouille et combat, son butin versé au dépôt de l'hôte ; reconnexion automatique pendant 45 s après une coupure, un onglet rechargé ou un relais redémarré ; trois invités vérifiés en navigateur. Image de l'hôte v2, ≈15,6 Ko sur 436 bâtiments et 700 infectés (borne 30 000). Correctif : la sauvegarde de l'hôte pendant le pas des infectés n'est plus refusée quand un invité est assis.
- Monde sans bord (expérimental) — décor des six quartiers de la cité (maisons, étals, ruelles, parcelles constructibles libres), lu par le pas, le flux et la pose comme le décor existant ; nouvelles campagnes sans bord seulement.
- Monde sans bord (expérimental) — nature des cantons : errants de canton, prédation, enclos et capture des animaux de canton, cueillette de canton, carnet « Nature des cantons » ; les anciennes campagnes ne changent pas.
- **Équilibrage : passages étroits et déblaiement au calme.** Monde sans bord (expérimental) : sur une cité ouverte sur deux côtés, chaque passage de moins de 128 m laisse entrer au plus 1 infecté par seconde pour 32 m (3 pour 96 m, proportionnel à sa largeur), Meneuse et escorte comprises ; même effectif, vague plus longue. Corps et salubrité : au calme, les ouvriers déblaient le pied des murs 25 % plus vite (campagnes où la filière des corps est active) ; vagues tardives malades au banc de 20/64 à 13/64, une cité négligée reste au palier 6.
- **Intro du studio et écran d'accueil** : au lancement, une intro d'environ 15 s, passable à tout moment (clic, touche, toucher) — « Darknigthmare Kingdoms Games Productions » et son blason, « présente », « un jeu de Darknigthmare », puis l'enceinte la nuit, la horde au loin, les braises et le titre « DEADWALL — The Last Enclosure » qui se fissure. Ensuite un écran d'accueil animé, « Appuyez pour commencer », qui débloque le son et ouvre le menu principal. Réglage « Passer l'intro au lancement » (propre à l'appareil) ; mouvement réduit : simples fondus. Rien n'est écrit dans la sauvegarde.
- **Coopération hôte/invité (tranches C2–C5)** : un joueur ouvre sa cité depuis le menu de pause (« OUVRIR MA CITÉ ») et donne un code ; un ami la rejoint depuis le menu principal (« REJOINDRE UNE CITÉ ») comme responsable de district. Il se déplace, vise, tire avec les munitions de l'hôte (chargeur de 30), signale un point et désigne le district qu'il tient ; construction, lois, ordres et dépenses restent au Commandant. Une seule simulation, celle de l'hôte, envoie une image bornée à 8 images/s. Tant qu'un invité est assis, ni la pause ni les dossiers n'arrêtent le temps. L'avatar n'est pas sauvegardé. Relais : `npm run coop`. Guide : [docs/GUIDE_COOPERATION.md](docs/GUIDE_COOPERATION.md).
- Monde sans bord (expérimental), O10 : l'atlas suit le joueur dans une fenêtre glissante sur les cantons parcourus (15 km de côté au plus), brouillard ailleurs ; rayon d'action réel du véhicule (cercle, et ellipse de retour à D-17) et autonomie sur la minicarte ; GPS au-delà de 25 cantons par le réseau des passages de couture (tracé approché, premier tronçon détaillé) ; le libellé « GPS RÉGIONAL » ne reste plus affiché au retour. Correctif : le carnet de l'atlas ne plante plus quand un lieu est repéré dans un monde sans bord.
- Monde sans bord (expérimental) — faune, épaves et migrations dans les cantons : mêmes espèces, densités et comportements que la région finie ; seuls les animaux abattus sont sauvegardés, canton par canton ; les véhicules garés se fouillent et se démontent ; les migrations suivent les routes des cantons. Une campagne sans bord créée avant cette version reste sans faune.
- Monde sans bord (expérimental) — D-O4 « le visité reste » : une campagne reprise sous une autre révision du générateur garde ses cantons déjà vus et sa cité ; seuls les cantons jamais visités suivent le générateur courant. Coutures raccordées (arêtes de falaise de 11,9 % à 0,23 %). Message « Monde révisé » à la reprise.
- Monde sans bord, tranche O6a (hors jeu) : carte de cité de 192 m née de son canton, falaises dans les collisions et le calcul des chemins de la horde, règle de vue et de tir des falaises.
- **Monde sans bord — expérimental (O9)** (guide : [docs/GUIDE_SANS_BORD.md](docs/GUIDE_SANS_BORD.md)) : nouvelle option de menu « MONDE : Sans bord — expérimental » (la région finie reste le défaut), dans « Carte personnalisée et bilans ». Une nouvelle campagne y commence dans une cité de 192 m adossée au relief de sa graine (falaises et eau ferment des côtés ; la horde garde son effectif et se concentre sur les passages ouverts) et sort en voiture dans une région de cantons d'un kilomètre sans limite, préparés un par image. La fiche de graine décrit côtés fermés et passages. La campagne porte la révision du générateur ; s'il évolue, elle reste jouable et est signalée « monde révisé ». Correctifs : retour au volant d'une voiture à gabarit réel, sauvegarde du siège adossé hors vague, angle mort d'un affût sur un plateau.
- Monde sans bord (hors jeu) — siège adossé : toute cité à un seul côté ouvert, quelle que soit sa largeur, reçoit au plus 1,5 infecté par seconde par son passage ; la Meneuse et son escorte prennent leur place dans ce même débit. Même effectif total, mêmes points de vie, vague plus longue. Harnais de mesure corrigé (la relève du Commandant figeait la partie) ; relevés d'O7 complets. Campagnes G1–G11 identiques octet pour octet.
- Maladie de fin de partie réglée : pendant l'assaut et la sécurisation, la maladie ne compte plus que le quart des corps au pied des murs (`sickness.siegeWalls` 0,25) ; au calme, tout compte. Au banc, vagues tardives malades de 50/56 à 20/56, aucun départ ; une cité négligée reste au palier 6. Rampes et brèches inchangées. Correctif aussi : point faible d'un géant mesuré depuis son propre palier en vue FPS sur terrain.
- Monde sans bord, préalable O9 (a) (hors jeu) : une cité de terrain de 192 m vit sans contournement — six quartiers et les haltes d'expédition posés sur le terrain atteint (fonction pure de la graine), chantiers de jour bornés par la carte de la campagne, plan de la carte plate retiré du terrain, CARTE [M] du terrain, routes du terrain lues par `fieldcraft`, travaux de terrain sur 192 cases, sauvegarde d'une cité G12 validée et reprise sur son terrain. Correctif : une carte locale de 192 m n'était jamais admise par la validation de sauvegarde. Carte plate identique octet pour octet.
- Monde sans bord, préalable O9 (b) (hors jeu) : en vue FPS sur terrain, tir, visée automatique, éclats et gardes de palier suivent le relief peint — viser un infecté d'un autre palier le touche, une cible cachée par la falaise d'en bas reste ni vue ni touchée (D-O1). La Meneuse et l'abomination de siège ne prennent plus leur côté que parmi les côtés ouverts, au bord de la carte de 192 m. L'état du siège adossé est porté par la sauvegarde (additif, version 20 inchangée). Campagnes G1–G11 identiques octet pour octet.
- Filière des corps : correctif — quand la fosse prenait les derniers corps pendant que le bûcher brûlait, l'état devenait invalide et la sauvegarde échouait (« Filière des corps 217 invalide »). Le bûcher s'éteint désormais. Trouvé par le banc d'équilibrage.
- Banc d'équilibrage par simulation (`scripts/balance-soak217.cjs`) : campagne neuve jouée jusqu'à la vague 25 sur les huit graines de référence par trois stratégies scriptées ; verdicts consignés dans `docs/BALANCING.md`. Aucune règle modifiée.
- Monde sans bord, tranche O7 (hors jeu) : siège adossé. Sur une cité de terrain, les fronts sont tirés parmi les seuls côtés non clos et les infectés entrent par leurs passages ; un plan qui demande plus de fronts se replie — même effectif, réparti au prorata de la largeur, jamais plus de points de vie (D-O2) ; une cité à un seul front plafonne l'entrée à 0,25 arrivée par seconde et par mètre, le reste attend au pied. L'annonce et la lecture de siège nomment les côtés ; la masse lointaine ne se tient que sur les côtés ouverts. Falaises et eau profonde comptent comme murs indestructibles dans les relevés d'enceinte ; une rampe se barre comme une porte ; la brèche n'affecte jamais une falaise ; pas de fossé sur une rampe. Campagnes G1–G11 inchangées octet pour octet.
- Monde sans bord, tranche O6c (hors jeu) : la falaise arrête aussi la visée d'en bas (D-O1) — tourelles, fusiliers, caisson et visée tactile ne choisissent plus une cible cachée, les affûts de la citadelle ne voient ni ne touchent un infecté du plateau depuis le contrebas ; support de citadelle refusé si son entrée tombe sur l'autre palier ou dans l'eau ; sur un monde de terrain, l'eau profonde reste un obstacle, les gisements se replacent sans franchir de falaise et le repli d'un infecté hors d'atteinte n'est plus défait. Cartes actuelles inchangées octet pour octet.
- Monde sans bord, tranche O8b (hors jeu) : la vue à la première personne des affûts montre le relief de la cité de 192 m — paliers de 4 m, parois à strates, rampes en plan incliné, rivières et lacs abaissés ; citadelles, infectés, équipe et gisements posés sur leur palier ; depuis le contrebas, un infecté au-dessus d'une falaise n'est pas affiché (D-O1). Escalier, chute et passerelles ne franchissent plus une falaise. Campagnes existantes : même rendu WebGL et mêmes sauvegardes.
- Monde sans bord, tranche O6b (hors jeu) : dans la cité de 192 m, les falaises arrêtent les tirs partis d'en bas mais pas ceux partis d'en haut (D-O1) ; ouvriers, voirie et convois passent par les rampes ; un infecté posé hors d'atteinte se replie sur l'accès le plus proche ; le décor se replace sur un seul palier, à sec, hors rampe. Parties actuelles : parcours de 240 s identique octet pour octet.
- Monde sans bord, tranche O8a (hors jeu) : rendu 2D/2,5D d'une cité de génération 12 — paliers teintés, falaises peintes du côté bas avec leur hauteur projetée, rebords qui masquent le contrebas, rampes lisibles, eau et son lit, routes tirées de la carte locale, minicarte du terrain. Une falaise coupe la vue vers le haut (D-O1). Campagnes existantes : appels de dessin et sauvegardes identiques.
- Coopération : cadrage (`specs/cooperation/`) et protocole de session hôte/invité, non chargé par le jeu.
- Collecteurs d'eau de pluie des haltes G11 : remise en service, remplissage sous la pluie et puisage au seau. Guide : [docs/LIVRAISON_1_74.md](docs/LIVRAISON_1_74.md).
- Révélation de l'interface par âge, première tranche : douze entrées de menu masquées au début d'une campagne puis rouvertes avec l'âge ; réglage « Afficher tous les menus dès le début ». Présentation seulement : aucune règle, aucun coût ni aucune sauvegarde ne change. Les raccourcis clavier restent actifs. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §6.4.
- Lecture de siège : le dossier Situation affiche la signature de la cité, ses quatre parts et son effet sur la vague en cours, ainsi que le bilan de la dernière nuit, annoncé une fois à la sécurisation. Présentation seulement, lue dans le plan de vague et le registre des nuits existants. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §8.1.
- Repli sur l'enceinte intérieure : deux ordres dans le carnet, repli des combattants et repli général avec verrouillage des portes une fois tout le monde rentré, plus « lever le repli ». Les brèches sont annoncées avec leur côté et le nombre d'infectés déjà à l'intérieur. L'ordre compose les commandes existantes des sections, des ouvriers et des portes. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §8.1.
- Eau de cité, première tranche : à partir de l'âge Ville, la population puise dans les citernes existantes, les mêmes que pour les incendies. Citernes vides, puis 180 s de délai, puis baisse du moral. Nouvelles campagnes suivies d'office ; campagnes existantes inchangées jusqu'à une activation volontaire au dépôt. Module de sauvegarde additif `cityWater215`, sans changement de version. Valeurs non éprouvées par une campagne humaine. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §7.3.
- Secteurs et reconquête, première tranche : le carnet affiche l'état des quatre côtés de la cité (tenu, menacé, contesté, perdu) et, quand une ligne est ouverte, la reconquête en trois temps (isoler, nettoyer, rétablir). Les secteurs perdus et repris sont annoncés. État déduit de faits déjà calculés, sans effet sur la simulation. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §8.3.
- Cité autonome, première tranche : pendant une sortie régionale, le siège vertical et le personnel vertical affecté sont désormais simulés comme le reste de D-17. Le Commandant absent n'est ni visé ni compté comme obstacle. Les bandes errantes restent suspendues pendant l'absence, comme avant. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §7.15.
- Districts, première tranche : toutes les enceintes fermées autour du centre sont reconnues et listées avec leurs faits ; le repli général peut verrouiller l'enceinte choisie. Lecture seule. Détail : §8.2.
- Eau de cité, deuxième tranche : quand la pénurie dure, départs d'ouvriers (à 10 min, annoncés à 7), puis morts (à 21 min, annoncées à 18). Le retour de l'eau arrête tout. Les morts de soif ne se relèvent pas : les unités ne laissent pas de dépouille. Valeurs non éprouvées. Détail : §7.3.
- Exploration en trois échelles, première tranche : le carnet affiche les besoins de la cité et range les entrées d'exploration existantes en abords, secteurs et région. Présentation seulement. Détail : §7.9.
- Fiche de graine, troisième tranche : ni la taille du nid ni le lot d'un lieu remarquable ne sont montrés avant qu'il soit repéré ; le carnet montre ensuite l'état réel. L'aperçu de la carte au menu se calcule en arrière-plan, le menu reste utilisable.
- Avant-postes, deuxième tranche : le convoi ramène le butin réel du lieu (partagé avec la fouille à la main) ; plus de plafond par âge ; entretien de 2 nourriture par vague, faute de quoi la route n'est plus gardée.
- Avant-postes et routes gardées, première tranche (nouvelles campagnes) : avant-poste établi au dépôt sur un lieu régional vidé, garnison de deux fusiliers retirée de la cité, route gardée qui écarte le barrage des Rouleurs de ce côté, convoi automatique d'un fonds fini à chaque vague contre du carburant, abandon qui rend les hommes, portée radio de 3 km autour de D-17 et des avant-postes.
- Fiche de graine, deuxième tranche : milieu de la cité chiffré, trois lieux remarquables les plus proches, conseil fondé sur ces effets ; au menu, « Aperçu de la carte » montre la fiche d'une graine saisie sans démarrer de campagne.
- Abominations du siège (nouvelles campagnes) : Comble-fossé (les corps tombés près d'elle comptent double dans les fossés) et Traîne-épave (son épave ajoute 12 de charge de corps au mur qu'elle touche), désignées parmi les infectés ordinaires de la vague.
- Avant-postes, troisième tranche : rangs Relais, Poste, Avant-poste ; chute sous une migration et réinfestation ; bruit qui oriente les hordes ; retour sans marge de détour par un côté gardé.
- Monde sans bord, tranches O3 et O5 (sans effet en jeu) : sauvegarde creuse des campagnes sans bord ; taille de la carte de la cité portée par la campagne.
- Correction : la vérification de l'archive Windows extrait correctement l'archive (module Archive de Windows PowerShell).
- Factions, deuxième tranche : repaires repérés en sortie, effets d'Entente (renseignement, échange, recrue), escorte mesurée hors des murs, assaut du repaire payé trois fois et ralliement des Rouleurs, tribut indexé.
- Districts : consigne par district (tenir, replier, évacuer, sacrifier), sacrifice d'un secteur avec reconquête au matin, décision sur un pan menacé, une seule brèche nommée par rupture.
- Grands ouvrages, deuxième tranche : chantier posé sur la carte avec aperçu, silhouette qui grandit par tranche, tranche inachevée piétinée pendant l'assaut, nécropole au service du bûcher et des fosses, cinquième part « Grands ouvrages et bûcher » dans la signature.
- Monde sans bord, tranche O4 (premier lot) : douze lecteurs ne parcourent plus la liste complète des lieux ; aucun effet en jeu, sorties identiques.
- Monde sans bord, tranche O2 (hors jeu) : lieux complets du monde sans bord ; falaises et eau comme obstacles ; règle de vue et de tir des falaises.
- Monde sans bord : plan d'ouverture expérimental en dix tranches et monde régional de la génération 12, hors jeu (aucun effet sur les parties).
- Meneuse, deuxième tranche : escorte d'infectés ordinaires prise sur l'effectif de la vague, poste vérifié contre le décor, effectif réel dans l'annonce de migration et la lecture de siège, repère sur la marée, relais radio (vague menée et maladie), annonce de l'ouverture de la filière des corps.
- Lieux remarquables, deuxième tranche : repérage en sortie seulement (vu de loin depuis la cité, sans nid ni lot), repeuplement partiel d'un nid vidé par une migration sauf sous avant-poste, repères sur la minicarte de région.
- Travaux de terrain, deuxième tranche : terre des fossés, talus (8 corps de plus pour franchir le mur adossé), douve à l'eau de cité (vidée en pénurie), remblai payant, tracé en ligne, geste ACTION / E pour le travail à la main.
- Vagues menées (nouvelles campagnes) : à partir de la vague 12, une vague sur quatre est précédée d'une Meneuse postée au bord de la carte pendant la journée. Vivante à l'assaut : +20 % d'infectés ordinaires. Abattue avant : −12 %. Aucun point de vie ni dégât modifié.
- Filière des corps et maladie, première tranche (nouvelles campagnes, âge Avant-poste) : les corps déblayés restent à traiter ; bûcher au bois ou au carburant (signature +60 tant qu'il brûle), fosse lente de 120 corps ; au-delà d'un seuil de corps laissés, maladie par paliers annoncés (moral, malades, morts) que les médicaments peuvent éviter.
- Monde sans bord, tranche T4 (hors jeu) : carte locale de D-17 dérivée de son canton — côtés ouverts, fermés ou réduits à un passage, fronts vérifiés par calcul de chemins, gisements candidats, fiche du site. Site adossé, cadre de 192 m.
- Monde sans bord, tranche T3 (hors jeu) : relief durci (falaises fréquentes, cols rares), routes par les cols, eau plus présente, agglomérations, site de fondation de D-17 dans le canton d'origine avec sa fiche.
- Monde sans bord, tranche T1 : accesseurs de limite sur le monde régional. Aucun effet en jeu ; mondes et sauvegardes G1 à G11 inchangés.
- Monde sans bord, tranche T2 (sans effet en jeu) : générateur de canton avec relief par paliers, eau, routes et lieux candidats (`src/world-canton-gen217.js`), sonde de coût et page d'aperçu hors jeu.
- Correction : ouvrir la fiche « Milieu de la cité » ne fige plus le milieu dans la sauvegarde.
- Milieu de la cité (nouvelles campagnes) : le milieu dominant autour de D-17 donne un avantage et une contrainte — forêt (bois +15 %, fermes −10 %), plaine cultivée (fermes +15 %, pierre −15 %), zone humide (pluie des citernes +20 %, ferraille −15 %), hauteurs pierreuses (pierre +20 %, pluie −15 %), friche urbaine (ferraille +20 %, bois −15 %). Annonce au lancement et fiche dans le carnet.
- Révélation par âge : l'entrée « Expéditions et voiture » est voilée jusqu'à l'âge 5. Lieux remarquables : aucun nid à moins de 1 km de D-17.
- Correction : les cartes dont le décor ne trouvait « aucune parcelle libre » (graines 3033422227, 139741324, 4075956896, 1168806633) démarrent désormais avec leur graine. Les autres cartes sont inchangées.
- Lieux remarquables et nids (nouvelles campagnes) : deux lieux au plus par canton se voient de loin sur l'atlas et en vue de région ; l'un peut devenir l'objectif de sortie. Chacun abrite un nid de 10 à 16 infectés immobiles ; le nid vidé, le lot annoncé se charge sur place, une seule fois.
- Carnet, « Sur le terrain » : chaque besoin de la cité propose les lieux connus encore approvisionnés, avec reste, cap, distance et bouton d'ouverture ; les lieux vidés ou voilés par l'âge ne sont pas proposés. Repères fixes des six quartiers et des haltes repérées sur la carte régionale.
- Fiche de graine dans le carnet (Sur le terrain) : milieu, eau, densité urbaine, ressources d'ouverture, conseil et premiers lieux de la carte, avec copie de la graine ou de la fiche ; résumé de la carte en cours au menu. Présentation seule, toutes campagnes.
- Monde sans bord : cadrage (`specs/monde-sans-bord/`) et brique d'adressage des cantons (`src/world-cantons217.js`, `C.WorldCantons217Rules`). Aucun changement en jeu ; mondes existants identiques.
- Grands ouvrages, première tranche (nouvelles campagnes) : à l'âge Mégaville II, Beffroi d'alerte et Nécropole se bâtissent en trois tranches payées au dépôt, une par nuit. Achevés, ils allongent l'alerte et accélèrent le déblaiement, au prix d'une signature plus forte.
- Factions, première tranche (nouvelles campagnes) : les Rouleurs barrent la route d'un fourgon chargé tous les trois retours, sauf escorte ou tribut ; les Relais demandent de l'aide à vagues fixes et rendent une contrepartie différée. Aucun hasard, personne ne tire.
- Cité autonome : radio de D-17 pendant les sorties (messages datés du répartiteur, journal de douze messages) et consignes d'absence — tenir la ligne, replier les combattants ou repli général à la première brèche. Consignes pour les nouvelles campagnes seulement.
- Travaux de terrain, première tranche (nouvelles campagnes) : le fossé. 4 bois par case puis 10 s de creusement ; ralentit les infectés (×0,55) sans jamais bloquer ; se comble de corps (6 par case) jusqu'au déblaiement.
- Brèche catastrophe, nouvelles campagnes seulement : un pan d'au moins quatre ouvrages de mur voisins sous 30 % de solidité est annoncé comme menacé ; si l'un d'eux tombe, le pan cède d'un coup, six ouvrages au plus. Aucun dégât ajouté aux murs sains, aucun hasard. Jamais joué en partie réelle. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §8.6.
- Amas de corps lisibles : chaque mur montre son amas contre sa face extérieure, en quatre états, avec une annonce quand un franchissement devient imminent. Présentation seulement.
- Marée à l'horizon, passe visuelle : foule de silhouettes sur les quatre côtés, peinte sous les acteurs, avec un repère de bord quand elle est hors champ.
- Signature et moral, nouvelles campagnes seulement : l'attirance des hordes n'a plus de plafond (identique à l'ancienne jusqu'à +80 %, puis +110 % vers une signature de 600 et +150 % vers 2 600) ; le moral ralentit par paliers le déplacement des unités, le travail des ouvriers et le tir des fusiliers, et fait partir des ouvriers quand il reste très bas. Les campagnes en cours gardent les règles d'origine. Jamais joué en partie réelle. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §11.3.
- Repli sauvegardé : l'ordre de repli en cours, les portes verrouillées avec leur mode précédent, les brèches ouvertes et la ligne de repli choisie survivent à une reprise, sans réannonce. Module de sauvegarde additif `fallback217`.
- Lois de cité, première tranche : à la Grande métropole, demi-rations, rationnement de l'eau et corvée de déblaiement, chacune avec son prix ; une à trois lois selon l'âge, changées après 60 s et jamais pendant un assaut. Valeurs non éprouvées. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §8.5.
- Arcs des compagnons : seize entretiens déclenchés par des faits de jeu, sans récompense ; signatures des auteurs reliées. Détail : §2.7.
- Marée à l'horizon, présentation : la horde attendue se voit au bord de la carte du côté de chaque front. Peu lisible à l'est et à l'ouest sur ordinateur. Détail : §8.6.
- Carte impraticable : sur de rares graines, le décor ne trouvait aucune parcelle libre et la nouvelle partie s'interrompait. La création reprend désormais avec une autre carte, annoncée au joueur ; les graines qui fonctionnent donnent le même monde qu'avant. Le test de libellés d'expédition ne dépend plus de la police de la machine. Détail : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) §11.2.
- Récit : le chapitre I ne suppose plus d'effectif de départ ; deux signatures du registre sont précisées.
- Direction du projet : [docs/GAME_BIBLE.md](docs/GAME_BIBLE.md) fixe les piliers, l'univers, la cohérence entre systèmes et les décisions de cadrage. La bible ne modifie aucune règle livrée.

# 1.66.0 à 1.73.0 — Résumé

Chaque version est décrite par son guide ; ce résumé ne remplace pas leurs portées et limites.

- 1.73 — Équipements et haltes vivantes : actions de terrain sur le mobilier des haltes G11. [Guide](docs/LIVRAISON_1_73.md).
- 1.72 — Haltes et parcs résidentiels : génération G11, quatre familles de lieux, au plus huit implantations par graine. [Guide](docs/LIVRAISON_1_72.md).
- 1.71 — Codex mondial et parcours verticaux : 80 types et 4 000 plans métriques. [Guide](docs/LIVRAISON_1_71.md).
- 1.70 — Rives et réseaux. [Guide](docs/LIVRAISON_1_70.md).
- 1.69 — D-17 à échelle humaine : dimensions et placement des bâtiments. [Guide](docs/LIVRAISON_1_69.md).
- 1.68 — Chantiers et expéditions : six ensembles de construction. [Guide](docs/LIVRAISON_1_68.md).
- 1.67 — Sorties et lignes de défense : cueillette, six fronts météo. [Guide](docs/LIVRAISON_1_67.md).
- 1.66 — Faune et survie : chasse, pêche et enclos. [Guide](docs/LIVRAISON_1_66.md).

# 1.65.0 — Maintenance après audit (PR)

- Rendu FPS : orientation des acteurs, marche liée au déplacement réel, buffers réutilisés et géométrie statique invalidée par ses données.
- Entrées : clic droit sans tir, propriétaires des pointeurs et neutralisation de sécurité ; accès verticaux dans le HUD classique.
- Livraison : manifeste public partagé et ordre explicite des 32 modules intégrés au Codex, sans double chargement ni changement de carte.
- Validation : parcours sur `dist`, nouvelles régressions, suites de qualité dans la matrice et marge de durée native sans retirer l'endurance.
- Portée et limites : [docs/AUDIT_FIXES_183.md](docs/AUDIT_FIXES_183.md). Les résultats de la PR ne sont pas ceux des anciens rapports.

## Historique conservé

# 1.60.0 — Ouvrages, territoires et services de terrain

- G10 : contrats des 626 programmes auparavant exclus, dont 300 sans plan natif et 326 sans contexte territorial ; implantation conditionnée par la graine, l'emprise et les accès, avec 96 essais au maximum par candidat.
- Activation volontaire depuis G8 ou G9 au dépôt, dans Monde & relais ; G8 inclut aussi les ajouts G9. Lieux, identifiants, prélèvements et possessions antérieurs conservés ; activation refusée si elle recouvre un support ou un acteur conservé.
- Ouvrages & services : accès, bassins, aiguillages et soins payés dans le sac après un travail temporisé et revalidé. Interruption sans débit ; réalisations permanentes sauvegardées et soins limités à la santé utile.
- Présentation : trois atlas originaux, 48 découpes pour 24 familles à deux variantes, composants mécaniques séparés observant les travaux et l'état réels ; chargement à la demande, sans remplacer les images historiques.
- Guide : les 4 000 programmes restent consultables ; filtre des 626 programmes G10 et accès aux vrais contrôleurs de terrain, sans révéler de lieu inconnu ni activer une extension à la consultation.
- Portée : 18 fiches issues de six parents conservent des prescriptions multiniveaux partiellement adaptées et signalées. Camps hostiles abandonnés occupés par des infectés ; trains, bateaux et réseau d'eau potable ne deviennent pas des services pilotables.
- Validation et publication 1.60 liées à leurs propres reçus ; ni durée humaine Standard de 6–10 heures, ni cadence sur matériel physique, ni qualification commerciale déduite de cette extension. Guide : [docs/LIVRAISON_1_60.md](docs/LIVRAISON_1_60.md).

# 1.50.0 — Onze âges, nouveaux choix

- D-17 : 20 bâtiments distincts pour les paliers intermédiaires et tardifs, six évolutions à même emprise, coûts, prérequis et effets dans le catalogue du moteur.
- Voirie : pavés, béton et voie logistique ; rénovation payée et travaillée au sol, avantage du revêtement précédent conservé jusqu'à l'achèvement, accélération des infectés également effective.
- Hérissons : quatre montages mécaniques à réserves finies ; compagnons : quatre formations spécialisées payées et temporisées, sans nouveau rôle d'unité ni détection distante.
- Urbanisme : quatre cours tardives à financer puis construire ; Préparatifs : catalogue consultable des onze âges avec coûts et conditions réels.
- Présentation : quatre atlas originaux, 20 sprites distincts, batterie affichant sa charge réelle et canons suivant leur orientation de combat.
- Observation des nouvelles casemates, mitrailleuses et tour de veille soumise à la portée, aux obstacles et à la nuit ; courant requis selon le poste. Industries et abris nouveaux intégrés aux incendies ordinaires.
- Évolutions industrielles : régulateur incompatible à retirer explicitement avant paiement ; les réserves compatibles sont conservées. Nouvelles formations : une menace physique suspend le travail et libère les mains pour se défendre, sans perdre le temps payé.
- Sauvegarde générale v20 et générations G1–G7 conservées ; extensions strictes des registres existants. QA `test:city`, distributions et cache PWA 1.50.0. Résultats consignés après exécution dans les preuves courantes.

# 1.49.0 — D-17, du refuge à la mégaville

- Vérification transactionnelle des onze âges, des bâtiments finaux, de la logistique et de Continuer ; scènes tardives préparées explicitement distinguées d’une campagne humaine.
- Capacité de stockage requise et manquante affichée dans Préparatifs depuis les coûts et bâtiments vivants.
- Six images originales pour l’architecture et les travaux de D-17 ; intégration web/PWA/autonome, provenance et replis graphiques conservés.
- Documentation des onze vrais noms et seuils ; mesures séparées du travail, de la production et du début automatisé, sans durée humaine entière inventée.

# 1.48.0 — Bastions & ateliers

- D-17 : Avant-porte hérissée (17 fondations) et Redoute de maintenance (27), coûts complets du catalogue et passages physiques, côtés ouverts sans enceinte annoncée à tort.
- Placement tactile : le clic de fin du geste qui pose un aperçu est consommé avant les commandes du carnet rouvert, pour conserver l’aperçu et empêcher un financement involontaire ; l’interaction suivante reste disponible.
- Hérissons : Entrave de cheville et Lames de contact, six déclenchements payés depuis le sac, fabrication temporisée, lignes physiques, délais et reprise des réserves finies.
- Infectés : Porte-bouclier dès la vague 9, protection frontale et flancs exposés ; Fonceur dès la vague 11, préparation, ruée droite et récupération, collisions ordinaires et santé modeste.
- Armurerie : Marteau d’assemblage, Arrache-clous de chantier et Carabine monocoup récupérée, coûts, masse et usure réels, outils spécialisés à fabriquer au même atelier opérationnel.
- Crafting : travail refusé ou interrompu avec les outils de chantier occupés ; IDs du prototype JavaScript rejetés avant mutation des objets sauvegardés.
- Sauvegarde : anciens budgets à huit types prolongés par deux comptes nuls, plan courant et buffer conservés ; orientation et étape des nouveaux profils, montages et objets prêts persistants.
- Présentation : silhouettes vectorielles originales des outils, protection et ruée lisibles, nombre de profils du bestiaire issu du catalogue.
- Nouvelle QA `test:defenses`, distinguant actions natives et scènes avancées préparées ; métadonnées et cache PWA 1.48.0, sauvegarde v20 et G1–G7 conservés. Résultats finaux dans les preuves de livraison actuelles.

# 1.47.0 — Fronts & ravitaillement

- Assauts : tenaille éligible à la vague 10 et débordement latéral à la vague 13, fronts cardinaux par échelon, mêmes effectifs et santé.
- Colonnes de rupture : poids de composition appliqué au Briseur réel (`breacher`), identifiant historique `breakers` conservé.
- Fortifications : appoints chronométrés de six cartouches ou quatre-vingts points de réparation depuis le sac, coûts et accès revalidés avant paiement unique.
- Préparatifs : échelons annoncés et état des remparts alliés, accès ordinaires aux portes, sections et entretien ; directions ennemies limitées aux contacts observés.
- Reprise : ordre du buffer validé de 64 types maximum conservé séparément des effectifs à tirer ; compatibilité des longues files historiques maintenue.
- Parcours navigateur `test:preparations`, transactions finies et reprises exactes couverts par régressions ; résultats complets dans les preuves courantes.
- Métadonnées et cache PWA 1.47.0 ; sauvegarde générale v20, G1–G7, références et livrables historiques conservés.

# 1.46.0 — Veille & expéditions

- Contacts cartographiques soumis à la vision partagée des acteurs physiques, à leur portée en mètres et aux obstacles/étages ; aucune position ennemie conservée après perte de vue. HUD, Commandement, GPS régional et atlas utilisent le même service.
- Survie : ration de marche, relève abritée et pansement léger ; coûts, temps et soutien physique revalidés.
- Exploration : ballot compact de douze ressources et dépôt physique dans une cache finie, sans crédit au dépôt de D-17.
- Fortification : caisson compact de douze cartouches et filet large de vingt-quatre points, sans agrandir les équipements historiques.
- Compagnons : exercices payés d’escorte et d’appui après spécialisation, effets soumis aux ordres et à la formation.
- Contrats : Relais sanitaire et Retour de réserve, colis fragiles, une tentative par campagne et échéance de trois vagues.
- D-17 : relais de veille et cour de soins, devis complets et fondations normales, passages centraux libres.
- Reprise : les positions des décors d’une sauvegarde courante restent stables près des constructions autorisées ; packing initial et migrations anciennes conservés.
- Nouveau parcours navigateur `test:visibility`, distinguant départ/mouvement/Continuer natifs et scènes préparées de visibilité. Résultats finaux dans le rapport de validation courant.
- Sauvegarde générale v20, générations G1–G7 et archives historiques conservées. Destination Vercel existante identifiée ; publication attestée uniquement par une livraison et une vérification distantes réussies.

# 1.45.0 — Commandement & terrain

- D-17 : score construit restant vers le prochain âge, potentiel conditionnel des chantiers payés, coûts/manques/prérequis des modèles et accès réel à la gestion des chantiers.
- Repli : arrivée subordonnée à l'accès physique, détour autour des épaves et diagnostic bloqué conservé ; sauvegarde sans déplacement ni ressources supplémentaires.
- Contacts : les Traqueurs abandonnent immédiatement une proie absente de D-17, sans ajouter de scan ni masquer les alliés restés sur place.
- Survie : les préparations reconnaissent les contacts physiques régionaux de succession et s'interrompent avant paiement lorsqu'une menace survient ; même étage, lieu et ligne physique conservés.
- Sac & Relais : aperçus en lecture seule, boutons et raisons synchronisés avec les transactions réelles, montants acceptés et reliquats conservés.
- Région mobile : dock compact en paysage et parcours natif `test:terrain` sur quatre formats, sans stocks, positions ou temps injectés.
- Preuves navigateur 1.45 : campagne native 196/196, tactique avec fixtures 34/34 ; aucun collecteur d'erreur navigateur/réseau ne signale d'erreur. Résultats complets et contrôles d'archives consignés séparément après validation.
- Format général v20, générations G1–G7, coûts et dépendances conservés ; archives historiques préservées.

# 1.44.0 — Terrains & reconquête

- Terrain : dessertes privées goudronnées reconnues par la marche et son bruit en G4–G7 ; G1–G3, géométrie, intérieurs, RNG et prélèvements conservés.
- Escaliers : diagnostic partagé entre actions et boutons, distance/direction affichées, refus clavier expliqués, contraintes d'arrivée et de manipulation conservées.
- Survie : démontage du bivouac gardé par l'état réel, blessure interrompant le pansement, graine/biome/sol consultables dans le dossier.
- Supervision : alerte logistique liée aux rations ou aux munitions effectivement disponibles après la consigne de réserve.
- Reconquête : remise en chantier historique confirmée et revalidée, coût plein et placement normal, capacités seulement après achèvement physique.
- Siège : présents, attente, fronts et prochain échelon visibles, pause réelle et accès d'alerte en paysage après Personnel.
- Lecture et commandes : rail d'alerte compact pendant la consultation de Personnel, défilement tactile stable, déplacement repris maintenu après fermeture du commandement et raison visible du refus Fin du jour.
- QA : parcours natif sur une autre graine, scénarios d'assaut et de reconstruction avec fixtures explicites ajoutés à la CI.
- Validation complète sur sources figées : 2482/2482 tests avec endurance, aucun échec, annulation ou test ignoré ; syntaxe de 202 fichiers vérifiée, build de 209 fichiers publics, code de sortie 0.
- Parcours navigateur 1.44 sur sources figées : campagnes natives 148/148 et 208/208 sur quatre formats ; scènes avancées d'assaut 69/69, reconstruction 16/16 et repli/récompense 34/34. Zéro erreur navigateur/réseau enregistrée. Les contrôles des archives finales sont consignés séparément après fabrication.

# 1.43.0 — Repli & préparatifs

- Sections : repli physique vers la redoute sélectionnée ou le centre, riposte sans poursuite, destination et accès bloqué indiqués ; perte de la redoute suivie d’un repli vers le centre.
- Siège : annonces des fronts et alerte du centre visibles dans le HUD ; accès PRÉPARATIFS, PORTES et SECTIONS aux contrôleurs existants, avec pause et focus conservés.
- Objectifs : critère acquis et récompense entière réservés quand le stockage est plein ; déficit par ressource affiché, reprise de l’attente et versement unique sans dépasser la capacité.
- Sauvegardes : champs optionnels compatibles avec v20, anciennes campagnes conservées et imports incohérents refusés avant mutation.
- Livraison : guide sélectionné selon la version des archives ; parcours de campagne par commandes réelles ajouté à la QA et à la CI, livrables 1.42 préservés.
- Commandement : briefing des préparatifs amené dans la zone visible et croix de fermeture accessible en paysage, y compris pendant la pause.
- Validation sur sources figées : 2410/2410 tests avec endurance, aucun échec ou test ignoré, syntaxe de 198 fichiers vérifiée ; campagne par commandes réelles sur quatre formats (148 contrôles réussis) et scènes avancées avec fixtures explicites (34 contrôles réussis).

# 1.42.0 — Consolidation

- Poste de commandement : correction d’un token CSS vide qui interrompait l’installation dans le vrai DOM.
- HUD : réserves et commandes placées explicitement, objectif courant visible dès le départ, pause plus compacte et pictogrammes SVG.
- Sauvegardes : export compact réimportable et remplacement accompagné lorsque le stockage local est indisponible ; état de la copie de secours signalé séparément.
- Génération G7 : classement et recherche des parcelles accélérés, pools de biomes réutilisés pendant la construction ; géométrie et réserves préservées sur l’échantillon comparé.
- Livraison : archives web/autonome reproductibles, manifeste d’intégrité, QA navigateur actuelle et contrôle natif fondé sur tous les fichiers publics.
- Développement : dépendances de tests verrouillées et CI Linux/Windows. Format v20 et générations G1–G7 conservés.

# 1.41.0 — Territoires & exploration

- G7 pour les nouvelles campagnes ; G1–G6 et leurs ressources conservent leurs identités.
- D-17 variable par graine avec plusieurs kilomètres de terrain autour de ses quatre côtés ; réseau de rues irrégulières et courbes raccordées.
- Agglomérations composées selon leur taille : logements, alimentation, ateliers, soins, lieux civiques et écoles selon programme ; activités spécialisées choisies au biome réel de la parcelle.
- Neuf communautés écologiques : densités partagées, bosquets, clairières, pierriers, rosellières et rangs de verger ; 115 fiches biome/essence/minéral au guide.
- Plans G7 miroirs déterministes dans la géométrie commune ; budgets et identités de contenants conservés.
- Premier atlas cadré à la vraie emprise ; fond D-17 raccordé, labels bornés et inspection écologique.
- Tournées par biome depuis les lieux connus ; origine réelle à pied, accès et retours signalés ; noms de terrain conservés.
- Sols et parcelles naturelles enrichis, deux PNG individuels transparents intégrés ; arbres et roches locaux G7 dérivés de la même écologie régionale.
- Index privé de placement borné pour G7, sorties identiques aux résultats de référence.

# 1.40.0 — Parcours & ateliers

- Sorties locales avec ligne physique libre ; plus de descente à travers la fenêtre barricadée reproduite.
- Interventions, barricades, préparations personnelles, éclairage et fortification revalident l’occupation des mains.
- Bivouac et démontage d’une halte attendent les mains libres ; entretien privé de lanterne conservé.
- Ancien soin régional raccordé aux relevés et contacts sauvages.
- Dépôts personnels observés une fois pour compteur et premiers gestes ; ouvriers exclus.
- Focus du carnet/districts restauré ; devis d’annexes communs à UI et transaction.
- Deux PNG individuels transparents : fourgon et buggy, moteur arrière aligné.
- Règles, coûts, générations et sauvegardes conservés ; preuves et comparaisons sous reports/1.40.0.

# 1.39.0 — Mains & véhicules

- ACTION attend la fin du rechargement avant récolte, dépôt, chantier ou travail de sortie locale, y compris les anciens propriétaires encore utilisés.
- Poste manuel : arsenal, crosse, tir personnel, kits et transferts attendent la libération du mirador ; son tir propre reste actif.
- Région : embarquement, coffre, ravitaillement et SAC & RELAIS respectent recharge et intervention ; le débarquement reste disponible.
- Modules au sol : accès local bloqué par les bâtiments ; corps réanimés et hordes sauvages pris en compte pour la sécurité.
- Mort : intervention technique et barricade annulées immédiatement avant la relève, avec leurs règles de paiement conservées.
- Établi : focus vers une action disponible ou Fermer lorsqu’un contrôle se désactive ou disparaît.
- Visuel : deux sprites individuels pour bus et camion ; peintre partagé entre domaines, profondeur, visibilité et santé adaptées au profil.
- Géographie, identifiants, statistiques, coûts et schémas de sauvegarde conservés.

# 1.38.0 — Passages & survie

- Gros véhicules : seuils de sortie compatibles avec le rayon local sur les quatre côtés ; portières adaptées au gabarit régional.
- Épaves : conducteur libéré après destruction ; ancienne position coincée récupérable sans désactiver les autres obstacles.
- Annexes : rectangle orienté du véhicule contrôlé au déplacement et à la rotation.
- Combat : tir proche intercepté par la barricade ; recharge refusée pendant les travaux manuels, la conduite ou une pause.
- Logistique : transferts, soins, assemblage, devis de déplacement et boutons d’expédition respectent la recharge et les tâches concurrentes ; soins locaux arrêtés par les obstacles.
- Interventions : menace contrôlée avant ravitaillement ou démarrage ; arrêt du groupe toujours possible sous menace ; interruption immédiate devant une modale.
- Barricades : occupation locale fondée sur le vrai rayon du véhicule, convois compris ; début refusé pendant recharge ou placement.
- Interface : retour du focus vers un contrôle accessible après fermeture de tiroir ; focus extérieur conservé lors d’une interruption.
- Visuel : tôle et béton générés, intégrés aux types compatibles ; ombres régionales indépendantes de la rotation des objets.
- Géographie, IDs, stocks, règles d’équilibrage et formats de sauvegarde conservés.

# 1.37.0 — Accès & interactions

- Armurerie : Échap, nouvelle campagne, reprise, introduction et fin du placement cohérents ; opérations refusées atomiques.
- HUD : largeur des panneaux Situation/Carte alignée sur leur colonne entre 721 et 1100 px.
- Zoom tactile et molette raccordés au domaine régional visible, sans modifier la caméra de D-17.
- Escaliers : chemin d’approche et arrivée libres ; récupération ciblée des anciennes sauvegardes coincées sur un palier.
- Gros véhicules : gabarit du profil sélectionné vérifié avant achat et partagé avec placement, portières et chantiers.
- Combat : mains occupées respectées, dégâts multicibles attribués aux contacts sélectionnés.
- Générateur souterrain : bruit transmis au bon intérieur ; barricade interrompue avant une fouille concurrente.
- Présentation : poses basses du survivant vues du dessus, outils alignés et fenêtre visuelle de recul bornée.
- Géographie G1–G6, stocks et schémas de sauvegarde conservés.

# 1.36.0 — Réparations & matières

- HUD tactile sans cellules superposées, tiroirs exclusifs, focus restitué après les modales et annulation des outils avant la minimap.
- Entrée respecte les boutons du mini-jeu ; sélection d'une cible et remplacement des contrôles conservent le focus. Arme suivante parcourt les objets réellement portés, variantes et mêlée comprises.
- Reprise au volant : rayon du personnage à pied restauré après descente. Réquisition de relève raccordée à l'assemblage puis au retrait réel du râtelier.
- Crosse et poings applicables à toutes les familles de contacts régionaux, selon portée, orientation, obstacles et étage ; dégâts fondés sur l'équipement en main.
- Groupes détruits ou cannibalisés refusés avant ravitaillement/démarrage ; support revalidé à chaque étape des interventions.
- Reconnaissance des vraies villes G6, options renouvelées avec la graine, anciens dossiers G6 valides conservés et lectures de carte allégées.
- Étiquettes régionales à taille d'écran stable, noms longs abrégés et suppression des chevauchements, avec priorité aux lieux et interactions proches.
- Intersections de D-17 révision 3 peintes en passes communes ; cache routier de l'atlas sans déplacement de la géométrie sauvegardée.
- Vingt-sept images originales individuelles raccordées aux peintres et aux interfaces, couvrant notamment les neuf essences et les quatre familles minérales de G6 ; identité des outils conservée dans l'inventaire et dans les mains du personnage.
- Sauvegardes 1.35 G6 et générations historiques conservées ; aucune nouvelle campagne nécessaire pour cette mise à jour. Vérification détaillée dans le rapport 1.36.

# 1.35.0 — Terres vivantes

- Nouvelle génération G6 : D-17 variable, région sur quatre directions, routes irrégulières connectées et agglomérations contextuelles.
- Douze biomes, sols continus, neuf essences, quatre roches, huit microdécors, six compositions de contacts et 106 fiches de guide dérivées.
- HUD commun avec contexte, matériel, minimap et situation ; suppression des superpositions de panneaux indépendants.
- Seed aléatoire par défaut, aperçu à usage unique et graine explicite reproductible.
- Projections, tournées, missions, annexes et hordes raccordées au nouveau refuge.
- Roches épuisées retirées de la collision ; sauvegardes historiques conservées.

# 1.34.0 — Armement & ateliers

- Arsenal de 37 profils, possessions réelles, usure, réparation, stockage et succession.
- Crochetage, groupes et tableaux interactifs ; énergie et éclairage locaux persistants.
- Trois renforts sur portes, portails, fenêtres brisées et passages physiques.
- Perspective D-17, collisions orientées, visée et impacts corrigés.
- Audit des anciennes commandes, de l’électricité et des migrations.

# 1.33.0 — Routes & Relève (2026-09-30)

- Plan D-17 révision 3 dépendant de la graine, parcelles et accès variables, desserte contournant le dépôt ; anciennes révisions conservées.
- Ressources des nouvelles parties moins denses, 70 petits décors ; routes et accès privés dégagés de végétation, historique de prélèvement intact.
- Collision unique pour approches, déplacements et travail : nouveaux bâtiments, bancs et palissades respectés.
- Mort définitive du personnage avec sac/corps sauvegardés au bon domaine et étage, récupération partielle, réanimation persistée, choix de relève et armurerie financée.
- Deux planches de 64 poses reliées à huit actions réelles ; mains libres sans arme imaginaire.
- Codex routier : 51 profils et 204 formes avec contrats modulaires, variantes, sources et distinction entre conception et réseau joué.
- Tests de migration 1.32, emprises multi-graines, historique 1.15/1.16, conservation d’inventaire, modalité et chargement complet du document.

## Historique antérieur

# 1.27.0 — Opérations

- Cinq extensions : prospection locale, survie en bivouac, préparation des fortifications, équipe régionale et contrats de campagne ; cinq axes de contenu pour chacune.
- Commandement : hub commun, sous-navigation de cinq familles, conditions et coûts, progression des tâches au HUD, matériel regroupé et raccourcis historiques raccordés.
- Sauvegarde additive, migration vide, validation avant mutation, portage lourd exclusif et préparations coordonnées avec les systèmes existants.
- Corrections croisées : caissons autonomes même hors D-17, camps triés en profondeur, cible de bivouac conservée lorsque le regard tourne, chute détectée avant réanimation, compagnons tenus conservés à grande distance, portages et marqueurs de mission corrigés.
- Optimisation mesurée : conservation de la géométrie régionale lors d’une reprise compatible, sans conserver les acteurs ou dégâts de la mauvaise sauvegarde ; panneaux cachés sans reconstruction périodique.
- Huit sprites utilitaires transparents générés et intégrés aux nouveaux équipements ; ancrages mesurés, dessins de repli conservés.
- Guide de terrain augmenté à 64 modules, incluant les nouvelles opérations. Catalogue compagnon de 3 000 fiches conservé.
- Suites ciblées, audits croisés, endurance et captures moteur documentées dans reports/1.27.0. Les limites de validation navigateur restent explicites.

# 1.25.3 — Mobilité effective et fenêtres de terrain

- La posture et le sol modifient le déplacement réel avant collision ; le sprint accroupi est désactivé sans consommation de stamina. La conduite et le déplacement régional gardent leur modèle natif.
- Le raccourci M de reconnaissance cède la priorité à la carte D-17 ; M en région conserve l’atlas régional.
- Les fenêtres relâchent les commandes maintenues, rendent le focus à la fermeture et se ferment au retour menu/nouvelle partie.
- L’aperçu de carte au menu montre la génération moderne.
- Les hordes sauvages refusent explicitement la pause et les assauts ; sauvegarde de posture et minuterie couverte par test.
- Le module CommonJS charge son cœur de règles pour que les tests utilisent les mêmes règles que le navigateur.

# 1.25.2 — Runtime Integrity & Stations variées

- Correctif runtime critique : la protection de construction utilise désormais le vrai champ `BUILDINGS.size` et bloque réellement les footprints de stations, maisons, hameaux et accès, rotations comprises.
- Index spatial des solides/exclusions : collisions joueur/alliés/infectés et coût de navigation n'effectuent plus un balayage complet de tous les props à chaque requête.
- Les cellules du flow field touchées même partiellement par une palissade ou un obstacle 1.25 reçoivent désormais le coût d'évitement élevé.
- Quatre stations-service réellement différenciées : mini-market, garage-service, station rurale et aire-service, avec dimensions, portes, nombre de pompes et mobilier propres.
- Loot des stations recalé pour rester accessible dans les quatre archétypes ; parcours porte → ressource conservé.
- Surface/mobilité HUD recalculée depuis la position réelle du joueur, même après météo ou arrêt de déplacement.
- D-17 franchissable sur les quatre faces et sur toute leur longueur, avec coordonnées régionales persistantes pour les nouvelles campagnes Génération 4.
- Réseau routier 2/3/4 voies, collectrices, diagonales, carrefours orthogonaux et intersections en angle.
- Huit backyards rattachés à de vraies maisons, palissades avec ouvertures réelles, sheds et accessoires cohérents.
- Trois hameaux/lotissements, 21 bâtiments variés, rues locales raccordées au réseau principal et réserves de construction empêchant les recouvrements incohérents.
- Épaves et événements routiers groupés ; véhicules fouillés conservés avec coffre/hayon ouvert.
- Tri de profondeur, minimap enrichie, carte routière dépliante (M), sac spatial Jigsaw (I), postures C/X, surfaces et hordes sauvages progressives.
- Compatibilité : anciennes campagnes G3 préservées ; nouvelles campagnes G4 avec état Exploration sauvegardé.
- QA ciblé : 31 tests, fuzz 1 000 générations, 20 000 sacs, 3 600 parcours de loot, plus tests runtime placement/index spatial.

# Changelog

## 1.0.0 — édition PC et audit commercial du 31 août 2026

- Application Windows x64 hors ligne : protocole isolé, plein écran, profil persistant, fermeture avec sauvegarde vérifiée, archive portable et manifeste SHA-256.
- Sept nouveaux assets OpenAI : terrain, structures, fortifications articulées, props/épaves, huit cycles de personnages et effets animés. Tous embarqués dans PC, standalone et PWA.
- Correction des pertes de cargaison, gaspillage industriel, navigation alliée entre enceintes et file de horde non bornée.
- Crises avec décisions payantes ou de secours, délais et conséquences sauvegardés.
- Sauvegardes transactionnelles, backup protégé, réanimation/rechargement conservés, import/export avec confirmation.
- Paramètres persistants, audio résilient, contrôles tactiles de combat et de construction.
- Corrections recherche, reconnaissance, tutoriel électrique, coût de recrutement et destruction des pièges.
- Audits et limites dans docs/AUDIT_COMMERCIAL.md, docs/AUDIT_UX_RUNTIME.md et docs/DESKTOP.md.

## 1.0.0 — finition du 31 août 2026

- Illustration originale OpenAI et direction CSS de commandement unifiée.
- HUD, panneaux, menus, contraste et contrôle tactile adaptés à six formats d'écran.
- Focus clavier des modales, radios de difficulté, catalogue replié et perte de focus corrigés.
- Serveur local restreint aux fichiers publics ; isolation des caches hors ligne.
- Version autonome et PWA synchronisées avec les assets locaux.
- Contrôles et limites documentés dans docs/VISUAL_RELEASE.md.

## 1.0.0 — 29 août 2026

- Première version complète jouable.
- Action top-down, combat, sprint, mêlée, trois armes et portage.
- Monde procédural de 4096 × 4096 unités et 421 gisements lors du test de référence.
- Vingt-deux structures et trois générations de remparts.
- Ouvriers, fusiliers, point de ralliement et automatisation.
- Économie, stockage, nourriture, moral, énergie et signature.
- Hordes infinies, cinq profils d’infectés et quatre fronts possibles.
- Pathfinding par champ de flux pondéré.
- Pression des corps et franchissement de remparts.
- Cycle jour/nuit, pluie, éclairages et audio procédural.
- Sauvegarde automatique et reprise.
- Interface complète, minimap, objectifs et trois difficultés.
- Six tests automatiques couvrant données, simulation, rendu et persistance.

## 1.7.0-rc.1 — La Cité réunie — 22 septembre 2026

Assemblage effectif du moteur original et des six extensions. Livraison autonome avec les atlas d'origine. Temps de préparation cohérent dans le menu, recherche et filtres du catalogue, ordres secondaires repliables, six observations de préparation et erreurs de sauvegarde différenciées. Format de sauvegarde v8 conservé. Tests historiques adaptés et parcours Chromium du jeu complet, du service worker et du HTML sans serveur. Voir `docs/INTEGRATION_1.7.md` pour les résultats et limites.

## 1.8.0-rc.1 — Tenir les remparts — 22 septembre 2026

Pelle manuelle au calme et à la sécurisation, contrôle d’accès extérieur et de danger, armes rangées pendant le travail et rangement à l’alerte. Diagnostic de chemin ouvert entre les remparts, tri des points faibles et carte recadrable. Réparations choisies avec devis atomique à coûts individuels, sans extinction ni retrait des corps. Protection du nettoyage natif contre les pas non finis. Format v8 conservé ; les états transitoires d’interface ne sont pas sauvegardés. Le projet et le HTML autonome contiennent toujours toutes les extensions précédentes.

## 1.9.0-rc.1 — Les chemins du jour

Carte des lieux connus, parcours temporaire de quatre étapes, zoom et navigation clavier/tactile, routes respectant les murs/portes/pistes, dix-huit peintres distincts pour les découvertes existantes. Capture de pointeur annulée protégée. Format v8 conservé. Jeu complet et tests hors ligne inclus ; aucun déploiement.

## 1.10.0-rc.1 — Les équipes du jour — 22 septembre 2026

Récupération autonome après relevé par ouvriers existants, quatre places maximum et un aller-retour payé par affectation. Chargement et dépôt physiques, rappels et pertes, validation croisée et sauvegarde v9. Quatre modèles de chantiers supplémentaires, schémas des sept modèles, préparatifs et avertissement du crépuscule mis à jour. Jeu autonome et sources intégrés, sans publication distante.

## 1.11.0-rc.1 — Villes sans lune

Nuits noires prévisibles, masque opaque, torche, éclairages électriques orientables et occlusion. Acquisition automatique limitée aux infectés éclairés. Onze âges et 26 nouvelles constructions, catalogue futur masqué. Économie, dépôts, soins et incendies intégrés. Sauvegarde v10 migratoire et grâce pour les nuits anciennes en cours.

## 1.12.0-rc.1 — Le Courant de la cité

Trois batteries constructibles, charge sur surplus avec rendement 90 %, décharge bornée et circuits jour/nuit/coupés. Priorité lumineuse optionnelle, intégration du temps alimenté aux productions et HUD comptant l’appoint. Pas de micro-recharges sur déficit persistant. Sauvegarde v11 migratoire. Sources complètes et contrôles jour/nuit/hors ligne.

## 1.13.0-rc.1 — Les Routes du ravitaillement

Douze haltes dans D-17, renseignements par analyste détaché ou relevés, conduite manuelle du break, carburant consommé à la distance, coffre et livraison physique, troc diurne limité. Bureau et garage ajoutés, format v12 migratoire. Correctif HUD tactile voiture/torche. Aucun push ni déploiement.

## 1.14.0-rc.1 — Au contact de la cité

Emprises solides, placement déterministe des props, stations sur le bas-côté, services et convois par des accès extérieurs. HUD regroupé, journal papier et progression locale. Réimplantation payante, tir manuel, rechargement actif, transitions lumineuses interpolées. Sauvegarde v13 et migration de positions.

### Correctifs de reprise 1.14

Contournement hostile des angles de props, dégagement de positions hostiles initialement dans un prop, pilote QA indépendant du côté de stationnement, emplacement libre pour la fixture de piège. 998 tests Node, 43 nouveaux contrôles navigateur, 340 régressions et 8 contrôles de distribution.

## 1.15.0-rc.1 — Le monde avant la chute

Extension d’exploration régionale de 8,192 km de côté autour du domaine de construction historique. Vingt-deux plans pilotes visitables, niveaux, routes, parcelles, gabarits métriques, ressources contextuelles finies, cache limité et voyage avec le véhicule existant. Commandes de carte, coffre, carburant et escalier. Sauvegarde v14 migratoire. Codex de 500 conceptions livré en paquet compagnon externe, sans interface de debug ajoutée au jeu. Le chantier du refuge n’est pas agrandi à toute la région.

## 1.16.0-rc.1 — Carnets d’exploration

Douze nouveaux plans de lieux, cours de service récupérables, carnet filtrable et paginé, annotations persistantes et guidage routier indicatif. Région de génération 1 préservée lors des migrations ; nouvelle génération 2 pour le contenu étendu. Sauvegarde v15. Correction des accès au coffre et au carburant à travers les murs/étages, et de la trajectoire de sortie de voiture. Aucun nouveau système d’usine ou d’animaux implicite dans le mobilier. Codex documentaire 1.1 séparé.

## 1.17.0-rc.1 — Approches silencieuses

Huit lieux régionaux spécialisés et dix silhouettes de mobilier. Génération 3 avec générations 1/2 conservées. Marche prudente, sélection explicite des contenants, bruit de déplacement/fouille/tirs, recherche du point entendu et mémoire des rencontres. Navigation locale bornée sans traversée des cloisons. Sauvegarde v16. Codex externe 1.2 : 42 plans pilotes et 458 conceptions.

## 1.18.0-rc.1 — Relais de ravitaillement

Inventaires physiques : transferts unitaires ou partiels entre sac, coffre, dépôt et relais. Contenant vidé réutilisé, capacité globale 60, aucun nouveau prop superposé. Pansement et réparation de terrain avec coût porté, durée et interruption sans débit. Budget aller-retour, marge de détour et réserve. Sauvegarde v17, générations régionales 1–3 conservées. Aucun nouveau type de plan annoncé ; codex externe édition 1.3.

## 1.19.0-rc.1 — Atlas vivant

Projection de la cité réelle sur l’atlas, en région et dans la minicarte. Conversions communes et emprises métriques ; gestes, zoom ancré, mesures, calques, inspection, D-17 et cadrage joueur exact. Les jonctions obstruées ne donnent plus accès à un centre régional fictif. Même origine pour l’itinéraire et le budget. Sauvegarde v17 et générations 1–3 conservées ; aucun nouveau plan de lieu.

## 1.20.0-rc.1 — Les chemins du retour

Contrôle physique de jonction jusqu’au dépôt, distinct pour piéton et break. Cinq approches, recherche bornée sur quatre grilles décalées, chemins invalidés lors d’un changement géométrique. Retour régional contournant D-17 et budget séparant les deux débits existants. Interface dans l’atlas, guide local sans pilote automatique. Sauvegarde v17, générations et contenu conservés.

## 1.21.0-rc.1 — Horizons reconnus

Le bureau d’expédition peut consacrer son analyste à une zone régionale : cinq rations, quarante secondes de présence effective et jusqu’à trois indices non confirmés. Aucun gain générique simultané ni ressource créée. Carnet paginé, calque de présence réelle, tournées persistantes jusqu’à six étapes et boucle régionale indicative. Sauvegarde v18 et correction de la reprise des relais. Régions, quarante-deux plans et construction locale conservés.

## 1.22.0-rc.1 — Les services essentiels

Douze récupérations contextualisées dans des lieux existants, relevé puis dépose au contact, portage de modules et livraison unique. Quatre familles de kits payants au dépôt : lumière, relève de soins, étai et diversion sonore. Registre v19 avec migrations, pertes récupérables, durées persistantes et tâches transitoires. Torche fantôme locale retirée lorsque le commandant est en région. Aucune nouvelle génération de monde ni agrandissement fictif du chantier.
