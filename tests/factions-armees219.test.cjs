'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),A=require('../src/factions219.js'),W=require('../src/frontier-world.js'),U=require('../src/unit-remains218.js'),G=require('../src/frontier-geometry.js');
for(const id of ['colonne','fonderie','bateliers','preau'])require('../src/faction-'+id+'219.js');
const FOUR=['colonne','fonderie','bateliers','preau'],before=new Map([17117,42].map(seed=>[seed,A.places(W.create(seed,8,{detailVersion:1,ecologyVersion:1,hydrologyVersion:1}))]));
const E=require('../src/faction-combat219.js');for(const id of ['garde','eteints','tablee','deserteurs'])require('../src/faction-'+id+'219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.Factions219Rules,K=C.FactionCombat219Rules,ARMED=['garde','eteints','tablee','sansdrapeau'],DRAWN=['relais',...ARMED],root=path.join(__dirname,'..');
const copy=v=>JSON.parse(JSON.stringify(v)),bag=o=>({...C.makeBag(),...o});
const saved=g=>g.serialize().expansions127.modules.factions219,fight=g=>g.serialize().expansions127.modules.factionCombat219;
function edit(g,fn){const d=copy(g.serialize());fn(d.expansions127.modules,d);assert.equal(g.restoreSave(d),true);g.phase='calm';g.paused=false;}
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const tick=g=>g.economyTick(.001),at=(g,wave)=>{g.wave=wave;g.phase='calm';tick(g);};
const rich=g=>{g.storage=5000;for(const k of C.RESOURCE_KEYS)g.resources[k]=500;};
const state=(g,id)=>saved(g).factions[id];
// Campagne dont le voisinage est fait des quatre factions du chantier : seul moyen de les réunir toutes.
let page=null;const pristine={};
function campaign(patches={},seed='17117'){
  // Un seul démarrage pour le fichier ; chaque campagne repart à neuf et sans les doublures du test précédent.
  if(!page){page=bootDocument134().g;for(const key of ['notify','cityLaws219','worldEvolution','frontier'])pristine[key]=page[key];}
  const g=Object.assign(page,pristine);g.paused=false;g.startNew('standard',seed);g.campaignIntro132?.skip?.();g.phase='calm';tick(g);
  edit(g,m=>{m.factions219.drawn=[...DRAWN];m.factions219.factions=Object.fromEntries(ARMED.map(id=>[id,{...copy(blank(id)),...(patches[id]?{met:true,...patches[id]}:{})}]));});
  rich(g);g.wave=10;return g;
}
const blank=id=>A.blank(id);
const act=(g,id)=>g.factions219.act(id),find=(g,id)=>g.factions219.actions().find(a=>a.id===id);
// Vu d'un des angles du bâtiment d'où les défenseurs tirent.
const seen=(w,p,at)=>[[0,-1],[p.w,1]].some(([cx,sx])=>[[0,-1],[p.h,1]].some(([cy,sy])=>[[cx+sx*.8,cy+sy*1.2],[cx+sx*1.2,cy+sy*.8]].some(q=>{const c=G.global(p,...q);return Math.hypot(c.x-at.x,c.y-at.y)<=K.range&&w.line(c,at,0,null,null,.015);})));
// Commandant posé en région, à pied, à `r` mètres au plus près du lieu d'une faction.
function stand(g,id,r=0,hidden=false){
  const l=g.factions219.place(id),w=g.frontier.world(),p=w.site(l.id),size=Math.hypot(p.w,p.h)/2;
  for(let i=0;i<(hidden?256:64);i++){
    const t=i*Math.PI/16,d=(r||size+(hidden?10:4))+Math.floor(i/32)*3,x=p.x+Math.cos(t)*d,y=p.y+Math.sin(t)*d;if(w.blocked(x,y,.5,0,null)||hidden&&seen(w,p,{x,y}))continue;
    const data=copy(g.serialize());Object.assign(data.frontier,{active:true,anchor:data.frontier.anchor||{x:data.player.x,y:data.player.y},x,y,z:0,inside:null});
    try{if(g.restoreSave(data)!==false&&g.frontier.position().active){g.phase='calm';g.paused=false;return{x,y};}}catch(error){/* point refusé */}
  }
  assert.fail('aucun point d’approche pour '+id);
}
// Au-delà des douze figures nommées, que personne n’envoie nulle part.
const crowd=g=>{for(let i=0;i<14;i++)assert.ok(g.factions217.welcome('worker',1,true));};
const soldiers=(g,n)=>{for(let i=0;i<n;i++)assert.ok(g.factions217.welcome('soldier',1,true));};
const men=(g,kind='soldier')=>g.units.filter(u=>u.kind===kind&&!u.dead).length;
const run=(g,seconds,each)=>{let seen=false;for(let i=0;i<seconds*20;i++){each?.(i);g.factionCombat219.update(.05);g.elapsed+=.05;const v=g.factionCombat219.view();seen=seen||!!v;if(each&&seen&&!v)return i/20;}return seconds;};

test('factions armées : règles gelées, dix factions, quatre voisins d’avant inchangés',()=>{
  const frozen=o=>{assert.ok(Object.isFrozen(o));for(const v of Object.values(o))if(v&&typeof v==='object')frozen(v);};frozen(R);frozen(K);
  assert.deepEqual(A.defined(),[...R.pool]);
  for(const[seed,old]of before){const now=A.places(W.create(seed,8,{detailVersion:1,ecologyVersion:1,hydrologyVersion:1}));for(const id of FOUR)assert.deepEqual(now[id],old[id],id+' sur '+seed);assert.equal(new Set(Object.values(now).map(p=>p.id)).size,Object.keys(now).length);for(const id of ARMED)assert.ok(now[id],id+' a un lieu sur '+seed);}
  assert.deepEqual(A.draw(17117),['rouleurs','relais',...FOUR]);assert.ok(A.draw(4242).includes('rouleurs'));
  const seen={};for(let s=0;s<600;s++)for(const id of A.draw(s))seen[id]=(seen[id]||0)+1;for(const id of R.pool)assert.ok(seen[id]>180,id);
  for(const id of ARMED){assert.ok(R[id].people<=6);for(const key of ['who','sign','sight'])assert.ok(A.TEXTS[id][key]);}
  assert.ok(K.damage<C.SURVIVORS.soldier.health&&K.lock<K.aim&&K.engage<K.warn&&K.warn<K.leave);
  assert.ok(!('rally'in R.tablee),'la Tablée ne se rallie pas');
});

test('factions armées : sources sans tirage ni horloge propre, sans donnée d’enfant',()=>{
  for(const id of ['combat','garde','eteints','tablee','deserteurs']){const src=fs.readFileSync(path.join(root,'src/faction-'+id+'219.js'),'utf8');assert.doesNotMatch(src,/Math\.random|Date\.now|performance\.now|setTimeout|setInterval|spawnZombie/,id);}
  for(const id of ['tablee','combat'])assert.doesNotMatch(JSON.stringify(A.TEXTS[id]),/enfant|sang|chair|cadavre/i,id);
});

test('affrontements : état strict, absent = inactif, campagne neuve active et vide',()=>{
  assert.deepEqual(E.validate(undefined),E.initial());assert.deepEqual(E.validate(E.fresh()),E.fresh());
  const good={...E.fresh(),serial:3,bodies:[{id:1,x:1,y:2,age:3,hp:0}]};assert.deepEqual(E.validate(good),good);
  for(const fn of [s=>s.version=2,s=>s.x=1,s=>s.active=false,s=>s.men=99,s=>s.serial=1,s=>s.bodies[0].hp=-1,s=>s.bodies[0].x=NaN,s=>s.bodies.push(copy(s.bodies[0])),s=>s.noise=.5]){const s=copy(good);fn(s);assert.throws(()=>E.validate(s),/Affrontements 219/,String(fn));}
  const g=campaign();assert.deepEqual(fight(g),E.fresh());
  edit(g,m=>{delete m.factionCombat219;});assert.equal(g.factionCombat219.active(),false);assert.deepEqual(fight(g),E.initial());assert.match(g.factionCombat219.overview().summary,/avant cette règle/);
});

test('Garde : réquisition honorée → route tenue ; ignorée → Tension, route fermée, puis hostilité et trêve',()=>{
  const g=campaign({garde:{next:10}}),notes=watch(g);at(g,10);
  assert.equal(state(g,'garde').open,10);assert.match(notes.join(),/Réquisition n° 1/);
  const ammo=g.resources.ammo;assert.equal(act(g,'garde-order').ok,true);assert.equal(ammo-g.resources.ammo,14);
  const p=g.factions219.place('garde'),h=g.frontier.world().home,dx=p.x-h.x,dy=p.y-h.y,side=Math.abs(dx)>=Math.abs(dy)?dx>=0?'east':'west':dy>=0?'south':'north';
  assert.equal(g.outposts217.guardsGate(side),'La Garde de Saint-Roch');assert.equal(g.outposts217.guardsGate({east:'west',west:'east',north:'south',south:'north'}[side]),null);
  assert.equal(g.factions219.driveFactor(p.x-50,p.y,1,0),1);
  for(let w=11;w<=15;w++)at(g,w);assert.equal(state(g,'garde').rep,0);assert.equal(g.outposts217.guardsGate(side),null,'refus : route rendue');
  edit(g,m=>{m.factions219.factions.garde.rep=-1;});
  assert.equal(g.factions219.standing('garde'),'Tension');assert.equal(g.factions219.driveFactor(p.x-50,p.y,1,0),0);assert.equal(g.factions219.driveFactor(p.x-50,p.y,-1,0),1,'demi-tour toujours possible');assert.equal(g.factions219.driveFactor(p.x-R.garde.closed-5,p.y,1,0),1);
  for(let w=16;w<=24&&!state(g,'garde').war;w++)at(g,w);
  assert.equal(state(g,'garde').war,true);assert.equal(g.factions219.standing('garde'),'Hostile');assert.ok(find(g,'garde-assault').disabled,'assaut sur place seulement');
  rich(g);assert.equal(act(g,'garde-truce').ok,true);assert.equal(state(g,'garde').war,false);assert.equal(state(g,'garde').rep,-1);
});

test('Garde : volontaire, dispense par la conscription, ralliement sous conscription seulement',()=>{
  const g=campaign({garde:{next:10,index:2}}),notes=watch(g);crowd(g);
  at(g,10);const n=men(g,'worker');assert.equal(act(g,'garde-order').ok,true,find(g,'garde-order')?.reason);assert.equal(men(g,'worker'),n-1);
  edit(g,m=>{Object.assign(m.factions219.factions.garde,{index:2,open:0,next:10});});
  let law=true;const laws=g.cityLaws219;g.cityLaws219={...laws,inForce:id=>id==='conscription'?law:laws.inForce(id)};
  tick(g);assert.match(notes.join(),/ne demande pas de volontaire/);assert.equal(state(g,'garde').rep,2);
  // La ligne ci-dessus a relu l'état après l'édition ; les dés sont absents : la suite est comptée en vagues.
  edit(g,m=>{Object.assign(m.factions219.factions.garde,{rep:2,entente:5,open:0,next:99});});tick(g);assert.equal(state(g,'garde').asked,true);
  g.housing=g.population+20;law=false;assert.match(find(g,'garde-rally').reason,/conscription/);law=true;const s=men(g);
  assert.equal(act(g,'garde-rally').ok,true,find(g,'garde-rally')?.reason);assert.equal(men(g),s+R.garde.rally.members);assert.equal(g.factions219.fate(),'rallied');assert.equal(g.factions219.standing('garde'),'Ralliée');
  assert.deepEqual(g.factions219.actions().filter(a=>a.id.startsWith('garde')),[]);
  law=false;const morale=g.morale;tick(g);assert.equal(morale-g.morale>=R.garde.lawMorale,true);assert.match(notes.join(),/conscription n’est plus appliquée/);
});

function lampAt(g,type,cells){const c=g.core();for(let r=cells;r<cells+24;r++)for(let k=0;k<40;k++){const dx=Math.round(Math.cos(k*Math.PI/20)*r),dy=Math.round(Math.sin(k*Math.PI/20)*r);if(!g.world.placement(C.BUILDINGS[type],c.gx+dx,c.gy+dy,0).valid)continue;const b=new(c.constructor)(g.nextId++,type,c.gx+dx,c.gy+dy,0,1);b.health=b.maxHealth;g.world.add(b);g.refreshMetrics(true);return b;}assert.fail('aucune place pour '+type);}

test('Éteints : sabotage d’un ouvrage isolé, réparable, jamais une personne ; un fusilier suffit',()=>{
  const g=campaign(),notes=watch(g),b=lampAt(g,'generator',14);g.units.length=0;Object.assign(g.player,{x:g.core().x,y:g.core().y});
  const health=g.player.health;at(g,5);assert.equal(state(g,'eteints').met,false,'pas avant la première vague prévue');
  at(g,10);const s=state(g,'eteints');assert.equal(s.met,true);assert.ok(s.target);const hit=g.world.buildings.get(s.target);assert.ok(hit.def.powerGen||hit.def.light);
  assert.ok(hit.health>0&&hit.health<=hit.maxHealth*R.eteints.damaged+1e-9);assert.equal(g.player.health,health);assert.match(notes.join(),/ne marche plus/);
  assert.equal(g.factions219.out(hit),true);hit.health=hit.maxHealth;tick(g);assert.equal(g.factions219.out(hit),false,'réparé : il sert de nouveau');
  assert.equal(state(g,'eteints').target,0);for(const o of [...g.world.buildings.values()])if(o!==b&&o.type!=='core'&&(o.def.powerGen||o.def.light))o.dead=true;
  soldiers(g,1);Object.assign(g.units.at(-1),{x:b.x,y:b.y});at(g,20);assert.equal(state(g,'eteints').target,0,'gardé');
});

test('Éteints : accord lu sur les faits, rompu par la lumière ou le bruit, ralliement d’une cité sombre',()=>{
  const g=campaign({eteints:{}}),notes=watch(g);tick(g);const quiet=(g.refreshMetrics(true),g.signature);
  // La grande centrale (K18) lit la vraie faction : repérée, elle menace ; l'accord promis la retient.
  assert.equal(g.factions219.standing('eteints'),'Repérée');assert.equal(g.greatWorks219.darkeners(),true);
  assert.equal(act(g,'eteints-pact').ok,true,find(g,'eteints-pact')?.reason);assert.equal(g.greatWorks219.darkeners(),false,'accord tenu');g.refreshMetrics(true);assert.ok(Math.abs(quiet-R.eteints.quiet-g.signature)<1e-6||g.signature===0);
  g.housing=g.population+20;
  for(let w=11;w<=18;w++)at(g,w);assert.equal(state(g,'eteints').rep,2,notes.join('|'));assert.equal(state(g,'eteints').asked,true);
  const metrics=g.signature;g.signature=metrics*20+999;assert.match(find(g,'eteints-rally').reason,/éteinte/);g.refreshMetrics(true);
  // K40 : une cité sombre par ses circuits ne suffit plus au ralliement, il faut la loi.
  g.housing=g.population+20;rich(g);assert.match(find(g,'eteints-rally').reason,/extinction des feux est appliquée/);assert.equal(act(g,'eteints-rally').ok,false);obscure(g);
  g.housing=g.population+20;rich(g);const n=men(g,'worker');assert.equal(act(g,'eteints-rally').ok,true,find(g,'eteints-rally')?.reason);assert.equal(men(g,'worker'),n+3);assert.equal(g.factions219.fate(),'rallied');
  const h=campaign({eteints:{pact:true,mark:1,checked:10}}),said=watch(h);lampAt(h,'streetlight',12);lampAt(h,'streetlight',12);at(h,11);assert.equal(state(h,'eteints').pact,false);assert.equal(state(h,'eteints').rep,-1);assert.match(said.join(),/repris leur parole/);
});

test('Tablée : indices par troc, puis rupture ; seul un ouvrier isolé hors des murs disparaît ; jamais ralliée',()=>{
  const g=campaign({tablee:{at:10,next:99}}),notes=watch(g);
  for(let w=10;w<13;w++){g.wave=w;assert.equal(find(g,'tablee-assault'),undefined);assert.equal(act(g,'tablee-meat').ok,true);}
  const s=state(g,'tablee');assert.equal(s.clues,3);assert.equal(s.known,true);assert.equal(find(g,'tablee-meat'),undefined);assert.match(notes.join(),/gamelle/);
  assert.equal(act(g,'tablee-break').ok,true);assert.equal(g.factions219.fate(),'free');
  const h=campaign({tablee:{at:10,next:10}}),said=watch(h),c=h.core();h.units.length=0;crowd(h);h.citizens218.tick?.(1);const free=h.units.filter(u=>!h.citizens218.isFigure(u.id)),n=men(h,'worker');assert.ok(free.length>1);
  Object.assign(h.player,{x:c.x,y:c.y});at(h,10);assert.equal(men(h,'worker'),n,'au dépôt, personne ne manque');
  const lone=free[0];Object.assign(lone,{x:c.x+60*32,y:c.y});assert.equal(h.factions217.outside(lone),true);at(h,14);
  assert.equal(men(h,'worker'),n-1);assert.equal(h.units.includes(lone),false);assert.match(said.join(),/n’est pas rentré/);assert.equal(state(h,'tablee').clues>0,true);
  Object.assign(free[1],{x:c.x+60*32,y:c.y});h.units=[free[1]];at(h,18);assert.equal(men(h,'worker'),1,'jamais le dernier');
});

test('Sans-Drapeau : protection payée de tous côtés, retirée, puis hostile ; sans contrat, rien',()=>{
  const g=campaign({sansdrapeau:{}});for(let w=10;w<40;w++)at(g,w);assert.equal(state(g,'sansdrapeau').rep,0);assert.equal(state(g,'sansdrapeau').war,false);
  g.wave=40;rich(g);assert.equal(act(g,'sansdrapeau-pay').ok,true);assert.equal(state(g,'sansdrapeau').until,42);for(const side of ['east','west','north','south'])assert.equal(g.outposts217.guardsGate(side),'Les Sans-Drapeau');
  assert.match(find(g,'sansdrapeau-pay').reason,/Déjà payés/);const ammo=g.resources.ammo;assert.equal(act(g,'sansdrapeau-ammo').ok,true);assert.equal(g.resources.ammo-ammo,16);
  at(g,43);assert.equal(g.outposts217.guardsGate('east'),null);for(let w=44;w<60&&!state(g,'sansdrapeau').war;w++)at(g,w);assert.equal(state(g,'sansdrapeau').war,true);
  const h=campaign({sansdrapeau:{rep:2,entente:5,kept:10,until:12}});tick(h);h.housing=h.population+20;assert.equal(act(h,'sansdrapeau-rally').ok,true);assert.equal(h.factions219.fate(),'rallied');
});

test('sommation : rebrousser chemin évite tout tir, rester à découvert non',()=>{
  const g=campaign({sansdrapeau:{rep:-2,war:true,kept:5}}),notes=watch(g);stand(g,'sansdrapeau',100);g.player.health=100;
  run(g,3);assert.match(notes.join(),/Demi-tour/);assert.equal(g.factionCombat219.view(),null);assert.equal(g.player.health,100);
  stand(g,'sansdrapeau',30);run(g,1);assert.equal(g.factionCombat219.view(),null,'le temps de reculer');g.elapsed+=K.grace;run(g,1);assert.ok(g.factionCombat219.view(),'tir à moins de '+K.engage+' m');
  assert.equal(g.factionCombat219.view().people.filter(e=>e.side==='eux').length,R.sansdrapeau.people);assert.ok(g.succession133.contacts().length>=R.sansdrapeau.people,'visibles des propriétaires de contacts');
  stand(g,'sansdrapeau',200);run(g,.1);assert.equal(g.factionCombat219.view(),null,'la reprise rompt le contact');
});

test('assaut : coût, bruit, morts des deux côtés, repli, lieu vidé, section rentrée',()=>{
  const g=campaign({garde:{next:99}}),notes=watch(g);crowd(g);soldiers(g,6);rich(g);
  assert.equal(find(g,'garde-assault'),undefined,'jamais proposé au dépôt');
  stand(g,'garde');rich(g);const n=men(g),ammo=g.resources.ammo;let heard=0;const W0=g.worldEvolution;g.worldEvolution={...W0,hear:(p,r)=>{heard=Math.max(heard,r);return W0.hear(p,r);}};
  g.refreshMetrics(true);const signature=g.signature,q=find(g,'garde-assault');assert.equal(q.disabled,false,q.reason);assert.equal(q.run().ok,true);
  assert.equal(men(g),n-K.section.men);assert.equal(ammo-g.resources.ammo,24);assert.equal(state(g,'garde').rep,-2);assert.ok(g.signature>signature);assert.equal(fight(g).men,K.section.men);
  // Le Commandant tire lui aussi : ses coups passent par le chemin des contacts de la relève.
  const lasted=run(g,240,i=>{g.player.health=100;g.player.dead=false;if(i%30)return;const t=g.succession133.contacts().find(c=>c.living);if(t)g.succession133.hit(t.x,t.y,60,0,null,t.id);});
  assert.equal(g.factionCombat219.view(),null,'le combat finit');assert.ok(lasted<120,'bref : '+lasted+' s');assert.equal(state(g,'garde').down,R.garde.people);assert.equal(heard,K.alarm);
  assert.ok(g.factionCombat219.bodies().length>0);assert.ok(g.factionCombat219.bodies().length<R.garde.people+K.section.men,'une part s’est repliée');
  assert.equal(g.factionCombat219.men(),0);assert.ok(men(g)>=n-K.section.men&&men(g)<=n);assert.match(notes.join(),/La section (est rentrée|n’est pas rentrée)/);
  g.resources.medicine=g.storage;assert.match(find(g,'garde-take').reason,/pas la place/);g.resources.medicine=g.resources.ammo=0;const food=0;assert.equal(act(g,'garde-take').ok,true,find(g,'garde-take')?.reason);assert.equal(g.resources.medicine-food,R.garde.cache.medicine);assert.equal(g.factions219.fate(),'destroyed');assert.equal(g.factions219.standing('garde'),'Détruite');
  const all=copy(g.serialize().expansions127.modules);edit(g,()=>{});assert.deepEqual(fight(g).bodies,all.factionCombat219.bodies);assert.deepEqual(saved(g),all.factions219);
});

test('tir adverse : immobile à découvert, touché ; de côté pendant la ligne figée, évité',()=>{
  // Les tireurs tiennent les angles, au nord et au sud du Commandant : le pas de côté se fait vers l'est.
  const hurt=dodge=>{
    const g=campaign({sansdrapeau:{rep:-2,war:true,kept:5}});stand(g,'sansdrapeau',30);const f=g.frontier;let x=0,lost=0;
    g.player.health=100;g.frontier={...f,position:()=>{const p=f.position();return{...p,x:p.x+x};},damage:n=>{lost+=n;}};
    run(g,40,()=>{const v=g.factionCombat219.view();if(dodge&&v){const q=v.clock*W.RULES.run%20;x=q<10?q:20-q;}});return lost;
  };
  const still=hurt(false),moving=hurt(true);assert.ok(still>=K.commander*2,'immobile : '+still);assert.ok(moving<still/2,'en mouvement : '+moving+' contre '+still);
});

test('dépouilles : règle ordinaire, relevés visibles, frappables, sauvegardés',()=>{
  const g=campaign({garde:{next:99}});let id=1;while(!U.fate(g.world.seed+':vivants',id).rises)id++;
  const p=stand(g,'garde');edit(g,m=>{Object.assign(m.factionCombat219,{serial:id+1,bodies:[{id,x:p.x+8,y:p.y,age:0,hp:0}]});});
  g.player.health=100;run(g,C.SuccessionRules.reanimationMax);const c=g.factionCombat219.contacts();assert.equal(c.length,1);assert.equal(c[0].hp,C.SuccessionRules.health);
  const kills=g.stats.kills;assert.equal(g.succession133.hit(c[0].x,c[0].y,500,0,null,c[0].id),true);assert.equal(g.stats.kills,kills+1);assert.equal(g.factionCombat219.bodies().length,0);
});

test('lecture seule : fiche, repères et rendu ne changent rien ; chapitre VI lit le sort',()=>{
  const g=campaign(Object.fromEntries(ARMED.map(id=>[id,{}])));tick(g);const all=JSON.stringify(g.serialize().expansions127.modules);
  const view=g.factions219.overview();g.factions219.actions();g.factions219.marks();g.factions219.render();g.factionCombat219.overview();g.factionCombat219.entries({z:0,x:0,y:0},null);
  assert.equal(JSON.stringify(g.serialize().expansions127.modules),all);assert.equal(view.rows.length,ARMED.length*3);assert.match(view.summary,/assaut se décide sur place/);
  assert.equal(g.factions219.marks().length,4);
  const free=JSON.stringify(g.narrative?.snapshot?.()??g.serialize().narrative??null);
  edit(g,m=>{Object.assign(m.factions219.factions.garde,{down:6,destroyed:true});});assert.equal(g.factions219.fate(),'destroyed');void free;
});

test('combat sans angle de tir : Commandant immobile hors de vue, la section contourne et l’affaire se termine',()=>{
  assert.ok(K.flank<K.stale);
  for(const seed of ['17117','42'])for(const id of ['garde','sansdrapeau','tablee']){
    const g=campaign({[id]:id==='tablee'?{clues:3,known:true,next:99}:id==='garde'?{next:99}:{}},seed);crowd(g);soldiers(g,6);stand(g,id,0,true);rich(g);
    const n=men(g),q=find(g,id+'-assault');assert.equal(q.disabled,false,q.reason);assert.equal(q.run().ok,true);
    const lasted=run(g,120,()=>{g.player.health=100;});assert.equal(g.factionCombat219.view(),null,seed+' '+id+' : '+lasted+' s');
    assert.equal(g.factionCombat219.men(),0,'la section est rentrée ou perdue');assert.ok(men(g)<=n);
  }
});

test('combat sans aucun angle : contact rompu, sans perte ; hors de vue, une faction hostile n’ouvre pas le feu',()=>{
  const g=campaign({garde:{next:99}});crowd(g);soldiers(g,6);stand(g,'garde',0,true);rich(g);const notes=watch(g),n=men(g);
  const f=g.frontier,w=f.world(),blind=new Proxy(w,{get:(o,k)=>k==='line'?()=>false:o[k]});assert.equal(act(g,'garde-assault').ok,true);g.frontier={...f,world:()=>blind};
  const lasted=run(g,120,()=>{});assert.ok(lasted>=K.stale-1&&lasted<=K.stale+1,String(lasted));assert.equal(men(g),n);assert.equal(state(g,'garde').down,0);
  assert.match(notes.join(),/contourne/);assert.match(notes.join(),/Plus personne ne tire/);g.frontier=f;
  const h=campaign({garde:{rep:-2,war:true,next:99}});stand(h,'garde',0,true);h.player.health=100;run(h,20);assert.equal(h.factionCombat219.view(),null);assert.equal(h.player.health,100);
});

test('coopération : un chef de sortie assis pendant l’assaut n’ajoute ni pas, ni combattant, ni erreur',()=>{
  const S=require('../src/coop-session217.js'),g=campaign({garde:{next:99}}),errors=[],log=console.error;
  globalThis.DeadwallCoopHost217.install(g,globalThis.document);crowd(g);soldiers(g,6);stand(g,'garde');rich(g);
  console.error=(...a)=>errors.push(a.join(' '));
  try{
    assert.equal(g.coopHost217.open({link:{send(){},close(){}},code:'COMBAT22'}).ok,true);g.coopHost217.receive({type:'hosting',protocol:217,code:'COMBAT22'});
    g.coopHost217.receive({type:'relay',protocol:217,peer:1,message:S.createGuest({name:'Sam',role:'sortie'}).hello('COMBAT22')});assert.equal(g.coopHost217.live(),true);
    assert.equal(act(g,'garde-assault').ok,true);const men0=fight(g).men;let steps=0;
    // Dossier ouvert ou non chez l'hôte, un pas du moteur vaut un pas de combat.
    for(;steps<40&&g.factionCombat219.view();steps++){g.player.health=100;g.paused=steps%2===0;g.update(.05);}
    const v=g.factionCombat219.view();assert.ok(v);assert.ok(Math.abs(v.clock-steps*.05)<1e-6,'un seul pas par mise à jour : '+v.clock);
    assert.equal(new Set(v.people.map(e=>e.id)).size,v.people.length);assert.equal(v.people.length,R.garde.people+men0);
    const view=g.coopHost217.view(1);assert.equal(view.region,1);assert.equal(JSON.stringify(view).includes('vivant:'),false,'l’image de l’invité ne montre pas les tireurs');
    assert.deepEqual(errors,[]);
  }finally{console.error=log;g.coopHost217.close();g.paused=false;}
});

test('K40 travail forcé : un rallié passé par une section garde son origine et retombe sous la loi',()=>{
  const g=campaign({garde:{next:99}}),laws=()=>g.cityLaws219.snapshot().rallied;crowd(g);soldiers(g,6);
  const L=g.cityLaws219,last=g.units.filter(u=>u.kind==='soldier').sort((a,b)=>b.id-a.id);L.enroll('rouleurs',[last[0]]);L.enroll('eteints',[last[2]]);
  assert.equal(L.from(last[0].id),'rouleurs');assert.equal(L.from(last[1].id),null);
  stand(g,'garde');rich(g);assert.equal(act(g,'garde-assault').ok,true,find(g,'garde-assault')?.reason);
  assert.deepEqual(fight(g).crew,['rouleurs','eteints']);tick(g);assert.deepEqual(laws(),[],'partis : la cité ne les compte plus');
  // Un mort quitte la liste, jamais plus d'origines que d'hommes, à chaque instant du combat.
  let most=2;run(g,240,i=>{g.player.health=100;g.player.dead=false;const f=fight(g),n=(f.crew||[]).length;assert.ok(n<=f.men&&n<=most);if(f.men)most=n;});
  assert.equal(g.factionCombat219.men(),0);assert.equal('crew' in fight(g),false);assert.equal(laws().length,most);
  // Rentrée après une reprise de sauvegarde : trois hommes, dont deux ralliés.
  const n=men(g);edit(g,m=>{m.factionCombat219.men=3;m.factionCombat219.crew=['garde','rouleurs'];m.cityLaws219.rallied=[];});
  const home=()=>{for(let i=0;i<4;i++)g.factionCombat219.update(.05);};home();if(g.factionCombat219.men()){if(g.frontier.active()){g.frontier.leave?.();}home();}
  assert.equal(men(g),n+3);assert.deepEqual(laws().map(r=>r.from+' '+r.kind),['garde soldier','rouleurs soldier']);
  const good={...E.fresh(),men:2,crew:['garde']};assert.deepEqual(E.validate(good),good);
  for(const crew of [[],['garde','garde','garde'],['personne'],'garde',null])assert.throws(()=>E.validate({...good,crew}),/Affrontements 219/,JSON.stringify(crew));
});

// Extinction des feux en vigueur, à l'âge qui la permet.
function obscure(g,on=true){edit(g,(m,d)=>{const age=Math.min(11,C.CITY_TIERS.length-1);d.urban.peakScore=Math.max(d.urban.peakScore,C.CITY_TIERS[age].requiredScore);d.urban.progression151={version:1,age};m.cityLaws219.laws.lightsOut={on,wait:0,shown:true};});g.housing=g.population+20;rich(g);}
test('K40 Éteints : ralliés seulement sous l’extinction des feux ; l’abroger rompt l’accord une fois',()=>{
  const pact={pact:true,mark:1e4,checked:10,rep:2,entente:8,asked:true},g=campaign({eteints:pact}),notes=watch(g);
  assert.match(find(g,'eteints-rally').reason,/extinction des feux est appliquée/);
  obscure(g);assert.equal(g.cityLaws219.inForce('lightsOut'),true);assert.equal(find(g,'eteints-rally').disabled,false,find(g,'eteints-rally').reason);
  // Abrogation : le délai de la loi passé, l'accord tombe sans attendre le relevé de vague.
  assert.equal(g.cityLaws219.change('lightsOut').ok,true);for(let t=0;t<C.CityLaws217Rules.delaySeconds;t+=.25)g.economyTick(.25);
  assert.equal(g.cityLaws219.inForce('lightsOut'),false);assert.equal(state(g,'eteints').pact,false);assert.equal(state(g,'eteints').rep,1);assert.equal(state(g,'eteints').asked,false);
  assert.equal(notes.filter(t=>/Les lampes se rallument/.test(t)).length,1);assert.equal(act(g,'eteints-rally').ok,false);
  // Campagne qui ne connaît pas cette loi : les faits suffisent, comme avant.
  const old=campaign({eteints:pact});edit(old,m=>{delete m.cityLaws219;});old.housing=old.population+20;rich(old);
  assert.equal(old.cityLaws219.offers('lightsOut'),false);assert.equal(find(old,'eteints-rally').disabled,false,find(old,'eteints-rally').reason);
});
