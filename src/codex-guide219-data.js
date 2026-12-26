/* Textes du guide de D-17 (codex, familles « Bâtiments de D-17 » et « Zones et milieux »).
   Aucun nombre ici : coûts, emprises, débits et portées sont lus dans les règles par src/codex-guide219.js.
   Tous ces textes sont PROVISOIRES (`provisoire:true`) jusqu'à validation par l'utilisateur. */
(function(root,factory){'use strict';const api=factory();root.DeadwallCodexGuide219Data=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
 const deep=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(deep);Object.freeze(v);}return v;};

 // Bâtiment : [où le poser, où ne pas le poser].
 const BUILDINGS={
  core:['Il est déjà en place : bâtissez autour, en gardant des rues libres vers ses quatre côtés.','Ne l’enfermez pas derrière vos propres murs : les récoltes et les soins passent par lui.'],
  house:['À l’intérieur de l’enceinte, le long d’une rue qui mène au centre.','Contre un générateur ou une raffinerie : le feu passe d’un bâtiment à l’autre.'],
  warehouse:['Entre les gisements et le centre : les récolteurs vident leur sac au dépôt le plus proche.','Hors de l’enceinte ou contre un bâtiment explosif.'],
  barracks:['Près d’une porte, pour que les fusiliers rejoignent vite le rempart.','Au fond de la cité, derrière des rues étroites.'],
  clinic:['Juste derrière le rempart le plus attaqué : on n’est soigné que tout près, par un accès libre.','Derrière un mur fermé, ou loin de toute citerne quand l’eau devient un besoin.'],
  farm:['Côté calme, dans l’enceinte, à portée d’une citerne.','En première ligne : son emprise est large et elle ne se défend pas. L’hiver l’arrête.'],
  generator:['Seul, à distance des logements, avec une cloison coupe-feu si la place manque.','Collé à un entrepôt, à des munitions ou au rempart : il explose s’il est détruit.'],
  lumber:['Où vous voulez dans l’enceinte : elle ne dépend pas des arbres voisins, seulement du courant.','En bordure exposée : elle immobilise une défense pour la couvrir.'],
  scrapyard:['Près de l’atelier et du dépôt, à l’abri du deuxième rang.','Sur un axe de passage : gardez les rues droites pour les équipes.'],
  quarry:['Avant de lancer un rempart en béton, dans un quartier déjà alimenté.','Sur un réseau électrique saturé : sans courant, le débit s’effondre.'],
  refinery:['Isolée, avec une cloison coupe-feu et une citerne proche.','Contre les logements ou les réserves : sa destruction est explosive.'],
  workshop:['Au cœur de la cité : beaucoup de bâtiments en dépendent, sa perte bloque la suite.','Au contact du rempart extérieur.'],
  ammoFactory:['En retrait, avec une ferraille abondante et un accès au dépôt.','Près des murs ou des logements : elle explose.'],
  woodWall:['En anneau court autour du centre d’abord, puis plus large quand vous pouvez réparer.','Sans porte, ou au contact des foyers : le bois brûle.'],
  steelWall:['Sur les tronçons que la horde attaque le plus, en remplaçant la palissade sur place.','Partout à la fois : renforcez front par front.'],
  concreteWall:['En dernière enceinte autour du centre, puis sur le front principal.','Sur un tracé que vous comptez encore élargir.'],
  gate:['Là où une route sort de la cité, sous le tir d’au moins deux postes.','Dans un angle sans défenseur : les hordes visent les portes en premier.'],
  armoredGate:['En améliorant une porte de l’enceinte intérieure ou du front principal.','Elle ne se pose pas librement : il faut une porte achevée.'],
  spikes:['Devant le mur, sous le tir d’un poste, sur le chemin de la porte.','Derrière vos défenses ou sur la rue de vos équipes.'],
  watchtower:['Derrière la porte ou un angle, pour couvrir deux côtés.','Hors de l’enceinte ou groupée loin des munitions : elle tire sur la réserve commune.'],
  turret:['Au deuxième rang, sur un circuit électrique sûr.','Sur un réseau déjà en déficit : sans courant, elle se tait.'],
  heavyTurret:['Face au front principal, avec une manufacture de munitions qui suit.','En nombre avant la filière de munitions : elle vide la réserve.'],
  fieldKitchen:['Près de la ferme, dans un quartier alimenté en courant et en eau.','Quand la réserve de nourriture est déjà pleine : elle s’arrête.'],
  dressingWorkshop:['À côté de la clinique, avec courant et ferraille disponibles.','Tant que la nourriture manque : elle en consomme.'],
  recoveryBench:['Près de l’atelier militaire.','Quand le carburant est compté pour les générateurs.'],
  perimeterLight:['Sur le rempart, face au côté le plus sombre.','Au milieu de la cité : gardez-le pour le front.'],
  sectorPost:['Dans le cercle marqué d’un quartier de récupération, avec un chemin praticable jusqu’à D-17.','Ailleurs : loin d’un quartier, il ne sert à rien.'],
  logisticsGarage:['Près d’une porte et d’une route large.','Avant d’avoir un poste de secteur ravitaillé à desservir.'],
  fallbackRedoubt:['Entre les deux enceintes, sur le chemin du repli.','Collée au rempart extérieur : elle tomberait avec lui.'],
  fireCistern:['Au centre des soins et des cultures : ils ont besoin d’un point d’eau proche.','À l’écart de la cité. Prévoyez du carburant pour la pompe.'],
  fireStation:['Près d’une citerne et des bâtiments explosifs, avec des rues dégagées.','Derrière des cloisons sans passage : les équipes arrivent à pied.'],
  fireScreen:['Entre un générateur et ses voisins, ou au milieu d’une rangée de maisons.','En travers d’une rue : elle bloque aussi vos équipes.'],
  alarmTower:['N’importe où dans l’enceinte, sur un circuit sûr. Une seule suffit.','En double : le bonus d’alerte ne se cumule pas.'],
  planningOffice:['Tôt, dans un coin sans usage : il ouvre les ensembles et la voirie.','En première ligne.'],
  restShelter:['Près du centre, pour récupérer entre deux sorties de jour.','Près d’un front actif : le repos demande d’être hors de danger.'],
  dayGreenhouse:['Dans l’enceinte, à portée d’eau, en complément de la ferme.','Comme seule source de vivres : elle s’arrête la nuit et pendant l’alerte.'],
  prefabYard:['Au milieu de la zone que vous bâtissez : elle n’aide que les chantiers proches, de jour.','Dans un quartier déjà fini.'],
  receptionHall:['Près de la porte par laquelle rentrent les personnes escortées.','Hors de l’enceinte.'],
  radioRelay:['Du côté où vous sortez le plus : sa portée est limitée.','Sur un circuit saturé : éteint, il n’entend rien.'],
  roadDepot:['Au départ des routes que vous voulez tracer.','Avant d’avoir deux ouvriers à lui prêter.'],
  beacon:['Au pied d’une porte ou d’un angle sans lumière.','Pour couvrir une longue façade : sa lueur est courte.'],
  streetlight:['Le long des rues que vos équipes empruntent la nuit.','Sur un réseau en déficit.'],
  searchlight:['Au front, orienté vers l’axe d’attaque.','Derrière un mur : le faisceau est arrêté.'],
  districtSearchlight:['Sur les grands fronts d’une mégaville, un par axe.','Derrière d’autres bâtiments : les obstacles coupent la lumière.'],
  rowHomes:['Dans un quartier proche du dépôt, à l’intérieur de l’enceinte.','Avant d’avoir les rations pour ceux qui viendront.'],
  solarCourt:['Dans une cour dégagée, avec une armoire de secours pour la nuit.','Comme unique source de courant : rien pendant l’alerte ni la nuit.'],
  apartment:['À l’intérieur, sur un circuit stable.','Contre les ateliers à risque d’incendie.'],
  centralStore:['Au croisement des rues de récolte : c’est un vrai point de dépôt.','En bordure : une brèche menacerait tout le stock.'],
  hospital:['Au centre du dispositif de défense, avec un accès large et une citerne proche.','Derrière des murs fermés : les soins ne traversent pas.'],
  marketHall:['Près de la réserve de carburant et de l’eau.','Quand la nourriture plafonne déjà.'],
  logisticsCenter:['Sur l’axe principal entre portes et ateliers.','Dans un angle sans rue.'],
  powerPlant:['Isolée, entourée d’une bande vide ou de cloisons coupe-feu, avec une citerne.','Au milieu des logements ou sans réserve de carburant.'],
  recyclingPlant:['Dans le quartier d’ateliers, sur un circuit puissant.','Avant d’avoir du carburant d’avance.'],
  rationPlant:['Près des dépôts et de l’eau, loin du front.','Tant que la population reste modeste : la halle suffit.'],
  residentialTower:['À l’intérieur de la deuxième enceinte.','Près d’un bâtiment explosif : beaucoup de places se perdent d’un coup.'],
  cementWorks:['Avant les grandes enceintes, dans un quartier alimenté.','Quand la ferraille manque pour les munitions.'],
  cityArsenal:['En retrait, avec cloisons coupe-feu et accès au dépôt.','Près des logements, des réserves ou du rempart : il explose.'],
  logisticsHub:['Sur un large terrain au cœur de la cité, avec plusieurs accès.','En première ceinture : sa surface est difficile à couvrir.'],
  housingComplex:['Dans un quartier fermé, avec eau et rations assurées.','Hors de la deuxième enceinte.'],
  regionalHospital:['À mi-chemin des deux fronts les plus durs.','Dans un îlot sans issue libre.'],
  megaHousing:['Au centre d’une enceinte complète.','En guise de mur : ce n’est pas un rempart.'],
  fuelWorks:['Isolée, bois et ferraille en réserve, citerne et équipe de secours proches.','Contre quoi que ce soit de précieux : elle explose.'],
  megaTower:['Au plus profond de la cité.','Avant que le complexe nourricier ou une filière équivalente ne suive.'],
  agroComplex:['Dans une enceinte sûre, à portée d’eau.','Sur un réseau électrique sans marge.'],
  megaPower:['Isolée derrière sa propre enceinte, réserve de carburant pleine.','Près des tours : c’est la plus grosse explosion de la cité.'],
  megaReserve:['Au centre, reliée à toutes les rues de porteurs.','En la croyant pleine : elle est livrée vide.'],
  batteryCabinet:['Près des défenses électriques, sur un réseau qui a du surplus.','Sur un réseau en déficit : elle ne se charge jamais.'],
  batteryStation:['Entre la centrale et le front.','Comme source de courant : elle ne fait que rendre ce qu’elle a reçu.'],
  batteryComplex:['Sous protection, au centre du réseau.','Sans surplus durable pour la remplir.'],
  expeditionOffice:['Près du centre : un ouvrier y travaille au calme.','Loin du courant et des rations.'],
  expeditionGarage:['Près d’une porte assez large pour le véhicule.','Au fond d’une impasse.'],
  casemate150:['Dans l’angle du rempart, où les tirs se croisent.','Loin des murs : sa portée est courte.'],
  aidStation150:['Au pied du rempart, derrière les défenseurs.','Comme hôpital de cité : sa zone est petite.'],
  courtyardGarden150:['Dans une petite cour libre, à portée d’eau.','En première ligne : il est fragile. L’hiver l’arrête.'],
  gateStore150:['Juste derrière la porte la plus utilisée.','Dehors : elle garde de vraies réserves.'],
  garrisonQuarters150:['Derrière la caserne ou une porte gardée.','Pour servir de dépôt aux récolteurs : ils n’y déposent rien.'],
  sterilizationLab150:['Près des soins, avec nourriture et ferraille en avance.','En pensant y soigner : elle ne fait que produire.'],
  solarPark150:['Sur un grand terrain intérieur, avec des accumulateurs.','Sans relais pour la nuit et l’assaut.'],
  biofuelYard150:['Isolée, là où le bois abonde.','Près des logements : elle explose.'],
  electricCannery150:['Dans un quartier bien alimenté, à portée d’eau.','Quand le bois manque aux chantiers.'],
  electricGreenhouse150:['En remplaçant la conserverie, dans la même emprise.','Sur un réseau faible : elle demande beaucoup de courant.'],
  twinGun150:['Face au front le plus dense, réserve de munitions pleine.','Sans filière de munitions.'],
  reinforcedCasemate150:['En améliorant une casemate déjà bien placée.','En comptant sur la portée : elle reste contenue.'],
  triageStation150:['En améliorant le poste de rempart le plus sollicité.','Quand les médicaments manquent : elle soigne vite et consomme davantage.'],
  wallStore150:['En améliorant la soute d’une porte active.','Loin des rues de porteurs.'],
  dualRecovery150:['En remplaçant le banc de récupération.','Quand bois ou ferraille plafonne : tout s’arrête.'],
  concreteWatch150:['Dans un angle, avec la vue la plus longue possible.','Derrière des immeubles qui bouchent la vue.'],
  medicalComplex150:['En améliorant la station de stérilisation, si une autre filière fournit les médicaments.','Comme seule filière médicale : la production de la station disparaît.'],
  continuityArsenal150:['En retrait, avec pierre et ferraille en réserve.','Près des logements ou des dépôts : il explose.'],
  equippedShelter150:['Au cœur de la dernière enceinte.','En première ligne : c’est le dernier refuge.'],
  frontBattery150:['Derrière les défenses électriques les plus gourmandes.','Avant d’avoir un surplus de courant : il est livré vide.']
 };
 // Constructions verticales : le conseil dépend de leur rôle, lu dans src/vertical-citadel175.js et ses âges.
 const VERTICAL={
  wall:['Dans l’alignement de l’enceinte, face au front que vous tenez.','Sans dégagement du côté intérieur : l’accès se fait de là.'],
  gate:['Dans le rempart de même hauteur, au débouché d’une route.','Loin de vos postes de tir : une porte reste un point faible.'],
  corner:['À la rencontre de deux remparts, pour tirer sur les deux côtés.','Au milieu d’une façade droite, où un rempart suffit.'],
  deck:['Au cœur de la cité, pour bâtir en hauteur quand le sol manque.','Sur un sol que vous voudrez libérer : on bâtit dessus.']
 };

 // Lieux visitables (gabarits de la région) : [ce qui le distingue, danger, meilleur moment].
 const PLACES={
  house:['La maison la plus courante : séjour, cuisine, chambre, rangement.','Pièces étroites, peu de recul pour tirer.'],
  duplex:['Un étage de chambres au-dessus des pièces de vie.','Un seul escalier : la retraite se joue en bas des marches.'],
  cabin:['Deux pièces isolées sous les arbres.','Les bois cachent ce qui approche.'],
  apartments:['Trois niveaux de logements identiques, de quoi remplir un sac étage par étage.','Longue fouille, un seul escalier.'],
  mall:['La plus grande surface de boutiques de la région, sur deux niveaux.','Trop vaste pour être sécurisé seul.'],
  hardware:['Rayons d’outillage et de pièces : la ferraille d’abord.','Rayonnages qui coupent la vue.'],
  grocer:['Une petite réserve de vivres au coin de la rue.','Vitrine et arrière-boutique, deux entrées à surveiller.'],
  market:['Des vivres en quantité et un quai de déchargement.','Grande halle, bruit et longues allées.'],
  diner:['Une salle ouverte au bord de la route.','Tables et vitres : peu de couvert.'],
  hotel:['Trois niveaux de chambres en enfilade.','Couloirs longs, portes en vis-à-vis.'],
  clinic:['La source de médicaments la plus répandue.','Petites salles, visibilité courte.'],
  school:['Deux niveaux de classes et une bibliothèque : bois et ferraille.','Couloirs ouverts sur de grandes salles.'],
  townhall:['Archives et bureaux ; une étape des missions d’archives.','Deux niveaux, une cage d’escalier.'],
  bunker:['Un abri sous terre, avec ses réserves de secours.','Sous-sol sans lumière et une seule remontée.'],
  warehouse:['Des rayonnages entiers de caisses.','Allées aveugles : avancez rangée par rangée.'],
  garage:['Machines et pièces détachées, parfois du carburant.','Établis et carcasses gênent la fuite.'],
  fuel:['L’un des rares lieux où le carburant est attendu.','Au bord d’une route passante.'],
  sawmill:['Des grumes en pile : la meilleure halte pour le bois.','Tas hauts, angles morts.'],
  mine:['Des galeries et un front de roche : machines et pierre.','Sous-sol noir, une seule remontée.'],
  quarry:['De la pierre à ciel ouvert et des engins.','Terrain nu : on vous voit de loin.'],
  ruin:['Une façade tombée : bois et ferraille restent sous les débris.','Murs ouverts : on entre de partout, eux aussi.'],
  motel:['Des chambres alignées face au parking.','Beaucoup de portes sur une même façade.'],
  bakery:['Fournil et réserve : des vivres en petite quantité.','Pièces encombrées de fours.'],
  library:['Du bois en rayonnages et du calme sur deux niveaux.','Rayons serrés, ligne de vue courte.'],
  garden:['Bacs de culture et outils de jardin.','Serres et bacs : on contourne sans cesse.'],
  veterinary:['Des médicaments là où on ne pense pas à chercher.','Box et salles de soin étroits.'],
  laundry:['De la ferraille dans les machines, un peu de bois.','Une seule grande salle, vitrée.'],
  firestation:['Garages hauts et dortoirs : matériel et trousses de secours.','Deux niveaux, grands volumes sonores.'],
  selfstorage:['Des boxes fermés : bois et ferraille au hasard des affaires laissées.','Couloirs identiques, on s’y perd.'],
  marketgarden:['Des vivres en bacs, loin des villes.','Isolé : prévoyez le retour.'],
  postoffice:['Tri et guichets, plus de matériaux que de vivres.','Arrière-salle sans fenêtre.'],
  gym:['Un grand volume vide et des vestiaires.','Aucun couvert au centre.'],
  inn:['Salle commune et chambres à l’étage, souvent au cœur du village.','Un escalier, une salle ouverte.'],
  scrapyard:['Des carcasses entassées : la ferraille d’abord.','Allées tortueuses entre les épaves.'],
  basementHouse:['Une maison avec une cave de réserve.','Cave sans lumière, une seule remontée.'],
  pharmacy:['Des médicaments en rayon et en réserve.','Petite surface : on est vite acculé.'],
  centralKitchen:['Des chambres froides et des plans de travail : vivres et métal.','Équipements massifs, passages étroits.'],
  dental:['Quelques médicaments et du matériel.','Cabinets fermés les uns sur les autres.'],
  reuse:['Des lots triés par matière.','Bennes et rayonnages coupent la vue.'],
  freight:['Une halle ferroviaire et ses palettes.','Grand volume, accès multiples.'],
  joinery:['Du bois débité, prêt à charger.','Machines au milieu de la salle.'],
  generatorRoom:['Un local technique : ferraille et carburant.','Une pièce, une porte.'],
  cottageSmall:['La plus petite maison : vite vue, vite quittée.','Aucun recul à l’intérieur.'],
  rowhouse:['Une façade étroite, deux niveaux.','Escalier raide au fond.'],
  bungalow:['Tout de plain-pied, avec jardin.','Plusieurs fenêtres basses.'],
  familyHouse:['Plus de chambres, donc plus de mobilier à récupérer.','Deux niveaux, un escalier.'],
  farmhouse:['Logis et dépendances au milieu des champs.','Loin de tout abri.'],
  villa:['De grandes pièces, plus de recul d’une porte à l’autre.','Beaucoup d’ouvertures à surveiller.'],
  duplexWide:['Deux logements jumeaux sous un même toit.','Deux entrées, un doute permanent sur l’autre moitié.'],
  studioBlock:['Trois niveaux de petits logements.','Paliers étroits.'],
  longBlock:['Une barre entière de logements : longue, mais riche en bois.','Fouille longue, sorties éloignées.'],
  residence:['La plus grande résidence de la région.','Prévoyez plusieurs passages plutôt qu’une seule fouille.'],
  cornerShop:['Vivres et bricoles, à l’angle de deux rues.','On y est vu des deux côtés.'],
  superstore:['Des vivres sur une surface immense.','Halle ouverte, long trajet jusqu’à la sortie.'],
  cafe:['Des tables et des chaises : du bois, presque pas de vivres.','Terrasse et vitrine ouvertes sur la rue.'],
  bank:['Plus de métal que de vivres.','Sas et couloirs, deux niveaux.'],
  officeBlock:['Des plateaux de bureaux : bois et ferraille.','Cloisons basses, deux niveaux.'],
  medicalCentre:['Plusieurs cabinets sous un même toit : médicaments.','Longue circulation centrale.'],
  smallWorkshop:['Un établi, une réserve, un bureau : l’atelier de quartier.','Fond de cour sans issue évidente.'],
  logisticsHall:['Une plateforme entière de rayonnages.','Trop grande pour une fouille rapide.'],
  chapel:['Salle haute et salle commune ; peu de butin, un bon repère.','Tribune à l’étage, un escalier.'],
  waterStation:['Pompes et cuves ; l’eau n’y est pas prête à boire.','Machines et bassins gênent la fuite.']
 };

 // Autres lieux nommés de la région, rangés par famille de programme : [ce qui distingue, danger].
 const FAMILIES={
  'Habitat individuel':['Maisons, fermettes et pavillons aux plans variés.','Petites pièces et jardins clos.'],
  'Habitat collectif':['Immeubles, foyers et résidences sur plusieurs niveaux.','Peu d’escaliers pour beaucoup de portes.'],
  'Commerces non alimentaires':['Boutiques spécialisées, vêtements, outillage, mobilier.','Vitrines et réserves aveugles.'],
  'Alimentation et restauration':['Cuisines, étals et chambres froides.','Salles encombrées.'],
  'Services et petits ateliers':['Artisans et services de quartier.','Arrière-cours fermées.'],
  'Hôtellerie et hébergement':['Hôtels, auberges, gîtes.','Couloirs et chambres en série.'],
  'Santé':['Cabinets, laboratoires, centres de soins.','Salles fermées en enfilade.'],
  'Éducation et connaissance':['Écoles, ateliers et salles d’étude.','Grandes salles, longs couloirs.'],
  'Administration et communauté':['Bureaux publics, salles communes, archives.','Halls ouverts.'],
  'Secours et protection civile':['Casernes, postes et dépôts de secours.','Ils étaient nombreux à s’y réfugier.'],
  'Abris et souterrains':['Caves aménagées, abris et passages.','Pas de lumière, peu de sorties.'],
  'Entrepôts et réserves':['Dépôts et halles de stockage.','Allées sans vue.'],
  'Automobile et carburant':['Garages, stations et parcs de véhicules.','Au bord des routes passantes.'],
  'Routes et ouvrages':['Carrefours, viaducs, aires et passages.','Lieux de passage : on y croise du monde.'],
  'Ferroviaire et transports collectifs':['Gares, quais et ateliers de transport.','Quais découverts, wagons qui coupent la vue.'],
  'Industrie et production':['Usines et ateliers lourds.','Machines, passerelles et bruit.'],
  'Énergie et communication':['Centrales, postes électriques et relais.','Enceintes closes, peu d’accès.'],
  'Eau et réseaux':['Stations, bassins et ouvrages d’eau.','Bassins et galeries à contourner.'],
  'Agriculture':['Exploitations, silos et étables.','Isolement : le retour est long.'],
  'Forêts et filière bois':['Scieries, coupes et maisons forestières.','Couvert dense tout autour.'],
  'Mines et matériaux':['Carrières, galeries et centrales à béton.','Terrain nu dehors, noir dedans.'],
  'Ports et activités nautiques':['Quais, hangars et cales au bord de l’eau.','L’eau ferme un côté : ne vous y laissez pas acculer.'],
  'Loisirs et culture':['Salles, stades et parcs de loisirs.','Grands espaces sans couvert.'],
  'Quartiers et agglomérations':['Un morceau de quartier entier, avec ses rues.','Plusieurs bâtiments à surveiller à la fois.'],
  'Ruines et lieux dégradés visitables':['Bâtiments éventrés dont on peut encore tirer quelque chose.','Murs ouverts, sol encombré.']
 };
 // Familles de programmes de l'extension, ramenées aux mêmes fiches.
 const FAMILY_ALIASES={habitat:'Habitat individuel',commerce:'Commerces non alimentaires',industrie:'Industrie et production',public:'Administration et communauté',rural:'Agriculture',militaire:'Secours et protection civile',transport:'Ferroviaire et transports collectifs',ruines:'Ruines et lieux dégradés visitables'};

 // Milieux : [ce qui distingue, meilleur moment, danger]. Le reste se lit dans les définitions du terrain.
 const BIOMES={
  meadow:['On voit loin, et on est vu de loin.','De jour, pour profiter de la vue.','Peu de couvert : rejoindre le véhicule se fait à découvert.'],
  bocage:['Haies et chemins creux : on avance à couvert.','De jour ; les haies ferment vite la vue au crépuscule.','Les bosquets cachent les approches ; une haie n’arrête personne.'],
  deciduous:['La forêt la plus riche en bois ordinaire.','En plein jour ; le sous-bois s’assombrit tôt.','Les troncs coupent la vue : méfiez-vous des lisières.'],
  mixed:['Un couvert varié, entre bois et clairières.','De jour, en suivant les lisières.','La densité change d’un endroit à l’autre ; un véhicule n’y passe pas partout.'],
  conifer:['Un massif serré : on y voit peu, on y est peu vu.','En milieu de journée.','Longs détours et vue courte.'],
  riparian:['Des arbres au bord de l’eau et un sol gras.','En été, quand le sol porte mieux.','Un sol lent : on y perd l’avance qu’on croyait avoir.'],
  wetland:['Des roseaux et de la boue : on avance lentement.','En été ; la pluie y rend tout plus lent.','On avance lentement et les roseaux bouchent la vue.'],
  heath:['Un sol sec, peu d’arbres, peu de cachettes.','De jour.','Aucun abri en cas de poursuite.'],
  limestone:['Des collines claires où la pierre affleure.','De jour, sur les hauteurs dégagées.','Des rochers à contourner, un gravier qui s’entend de loin.'],
  rockyHighland:['Le pays de la pierre : granite, schiste et vent.','En été ; peu d’abris le reste du temps.','Le gravier trahit les pas, le bois manque pour réparer.'],
  orchard:['Des rangs de fruitiers et des cultures à l’abandon.','De jour, entre les rangs.','Les rangs d’arbres alignés laissent approcher sans être vu.'],
  brownfield:['La friche qui entoure les villes : ferraille et gravats.','De jour ; les villes voisines sont proches.','Ateliers et dépôts masquent les approches ; les plus coriaces y sont plus nombreux.'],
  alluvialTerrace:['Des terres plates au-dessus des rivières.','Hors des saisons de boue.','Des bosquets coupent la vue ; une rivière proche peut fermer la retraite.'],
  agriculturalPlateau:['De grands champs ouverts et des fermes éloignées.','De jour, en véhicule si vous en avez un.','Peu de couvert pour rejoindre un véhicule.'],
  sandyPine:['Des pins espacés sur un sol sec.','De jour.','Les pins espacés cachent mal, d’un côté comme de l’autre.'],
  peatland:['Un sol noir et mou sous des bois clairs.','En été, et jamais avec un véhicule chargé.','Boue et sous-bois à la fois : la fuite y est lente.']
 };
 // Eaux : [ce qui distingue, danger, meilleur moment].
 const WATERS={
  river:['Elle coupe la région : les ponts décident du trajet.','Une rive ferme la retraite. Repérez le pont avant de vous battre.','De jour, pont repéré.'],
  stream:['Un fil d’eau qui rejoint une rivière.','Il suffit à arrêter un véhicule et à rallonger un retour.','De jour.'],
  lake:['Une grande étendue qui se contourne longuement.','Aucune traversée : un lac allonge tout.','De jour ; prévoyez le détour.'],
  pond:['Un bassin isolé, facile à contourner.','Berges humides, vue dégagée.','À toute heure claire.'],
  pool:['Une mare dans un creux de terrain.','Peu de chose, sauf la nuit : on la voit tard.','De jour.'],
  sea:['Le bord du pays : une grève, puis plus rien à pied.','Le dos à la mer, il n’y a plus de repli.','De jour.'],
  ocean:['Le large, hors d’atteinte.','Aucune embarcation ne s’y utilise.','À regarder depuis la côte.']
 };
 const TOWNS={
  hameau:['Quelques maisons autour d’un croisement.','Peu d’occupants, peu de réserves.'],
  village:['Une rue, une place, des soins et une mairie.','On s’y retrouve vite entre deux façades.'],
  bourg:['Un centre, une école, des ateliers.','Plusieurs lieux occupés côte à côte.'],
  ville:['Des quartiers entiers et leurs services.','Le bruit attire d’une rue à l’autre.'],
  'grande-ville':['La plus forte concentration de lieux de la région.','La plus forte concentration d’infectés aussi.']
 };
 const QUARTERS={housing:'Des pavillons aux volets clos.',market:'Des arcades et des étals.',aid:'Des tentes et un mirador.',industry:'Des citernes et un hangar.',transit:'Une carcasse d’autocar et des quais.',checkpoint:'Une baraque, des guérites et des blocs.'};
 // Gisements de D-17 : [ce qu'on trouve, comment en vivre].
 const DEPOSITS={
  wood:['Arbres et bois mort autour du centre.','La Scierie prend le relais quand ils s’épuisent.'],
  scrap:['Carcasses et tôles, souvent au bord des routes.','Le Centre de recyclage prend le relais.'],
  stone:['Blocs et éboulis, plus rares que le bois.','Le Concasseur prend le relais.'],
  food:['Caisses et réserves abandonnées.','À relayer très tôt par une ferme.'],
  fuel:['Citernes et réservoirs oubliés.','Gardez-les pour les générateurs avant la raffinerie.'],
  medicine:['Quelques caisses de soins, rares.','Cherchez ensuite les cliniques et les pharmacies de la région.']
 };
 const OTHER={
  remarkable:{title:'Lieux remarquables',lead:'Un nid à vider, puis un lot annoncé d’avance.',danger:'Bien plus d’infectés qu’un lieu ordinaire. Un nid vidé peut se repeupler.',access:'Visible de loin par sa silhouette ; ce qu’il contient n’est connu qu’en s’en approchant.',moment:'De jour, avec des munitions et un sac vide.',distinct:'Un seul peut être l’objectif de la sortie.'},
  singular:{title:'Lieux singuliers',lead:'Un lieu avec une histoire et une décision à prendre.',danger:'Chacun a sa propre menace, annoncée par des traces avant le choix.',access:'Ils s’ouvrent au fil de la campagne, loin de D-17.',moment:'Quand la cité peut se passer de vous.',distinct:'La décision est définitive et compte pour la suite.'},
  routes:{title:'Routes de la région',lead:'Des épaves à dégager et le chemin le plus rapide vers les villes.',danger:'Le bruit d’un moteur porte loin. Une route sert aussi l’ennemi.',access:'À pied ou en véhicule ; les épaves barrent parfois le passage.',moment:'De jour, tronçons reconnus. Rentrez avant la nuit.',distinct:'Un tronçon dégagé ou gardé accélère le retour.'},
  camps:{title:'Camps abandonnés',lead:'Tentes, stocks et barrières laissés sur place.',danger:'Ceux qui l’habitaient y sont souvent encore, infectés.',access:'Une entrée principale et des passages de service.',moment:'De jour.',distinct:'Camps de survivants ou de pillards : plus personne ne les tient.'},
  shore:{title:'Rivages aménagés',lead:'Plages, bases de loisirs et installations au bord de l’eau.',danger:'Un côté est fermé par l’eau : gardez la route dans le dos.',access:'Par la route de service, jamais par l’eau.',moment:'De jour.',distinct:'Un lieu ouvert, où l’on repère de loin ce qui approche.'},
  sectors:{title:'Secteurs de la cité',lead:'Vos rues, vos réserves et ceux qui y vivent.',danger:'Une brèche fait perdre un secteur, pas toujours la cité.',access:'Portes et rues de l’enceinte.',moment:'À préparer pendant le calme.',distinct:'La cité se tient quartier par quartier ; un secteur perdu peut être repris.'},
  plateau:{title:'Plateaux et falaises',lead:'Une vue longue et une position qui vaut un rempart.',danger:'D’en haut on tire et on voit ; d’en bas, la falaise arrête la vue et les tirs.',access:'Aucun passage par la paroi : il faut trouver un col.',moment:'De jour, pour repérer les accès.',distinct:'Ni à pied ni en véhicule, on ne franchit une falaise.'},
  col:{title:'Cols et rampes',lead:'Une pente praticable entre deux paliers, et rien d’autre.',danger:'Tout le monde passe par là, la horde comprise.',access:'À pied et en véhicule, par la pente.',moment:'De jour.',distinct:'Les seuls passages d’un palier à l’autre : un col gardé ferme tout un plateau.'}
 };
 // Monde sans bord : bandes de distance (les chiffres viennent de la règle).
 const BANDS={near:['Le pays que vous apprenez en premier.','De jour, à pied ou en véhicule.'],middle:['Plus de réserves, déjà plus d’occupants.','Avec un véhicule et une route reconnue.'],far:['Les relais s’espacent, les hordes grossissent.','Avec un avant-poste en appui.'],remote:['Des réserves riches et peu de retours faciles.','En expédition préparée sur plusieurs jours.'],beyond:['Le bout de ce qu’on sait.','Seulement quand la cité tient sans vous.']};

 // Moment conseillé d'un lieu, choisi d'après son plan (sous-sol, grande surface, sinon ordinaire).
 const MOMENTS={under:'De jour pour la route ; en bas il fait noir à toute heure, prenez une lampe.',large:'Tôt le matin : la fouille est longue. Prévoyez le retour avant la nuit.',plain:'De jour, avec le temps de rentrer avant la nuit.'};
 // Fiches d'auteur « présentes en partie » → fiche de zone qui en rend compte au joueur (les notes d'auteur restent dans l'atelier).
 const AUTHOR={'bois-lisiere':'milieu-mixed',prairie:'milieu-meadow',marais:'milieu-wetland',clairiere:'milieu-deciduous',falaises:'plateaux','terre-aride':'famille-mines-et-materiaux',ferme:'lieu-farmhouse','ruines-vegetales':'famille-ruines-et-lieux-degrades-visitables',
  hameau:'ville-hameau',village:'ville-village',ville:'ville-ville',metropole:'ville-grande-ville','quartier-pavillonnaire':'famille-habitat-individuel','quartier-collectif':'famille-habitat-collectif','zone-commerciale':'famille-commerces-non-alimentaires','zone-loisirs':'famille-loisirs-et-culture',
  industrie:'famille-industrie-et-production',mine:'lieu-mine',carriere:'lieu-quarry',scierie:'lieu-sawmill',entrepot:'lieu-warehouse',atelier:'famille-services-et-petits-ateliers',energie:'famille-energie-et-communication','eau-services':'famille-eau-et-reseaux','gare-fret':'lieu-freight','hopital-soins':'famille-sante','ecole-civique':'famille-education-et-connaissance'};
 return deep({provisoire:true,AUTHOR,BUILDINGS,VERTICAL,PLACES,FAMILIES,FAMILY_ALIASES,BIOMES,WATERS,TOWNS,QUARTERS,DEPOSITS,OTHER,BANDS,MOMENTS});
});
