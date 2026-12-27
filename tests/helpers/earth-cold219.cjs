'use strict';
// Vraie Terre, reprise à froid : `ecrire <fichier>` joue une sortie dont presque chaque registre cite un lieu ou un point du monde ;
// `lire <fichier>` relit cette sauvegarde dans un programme neuf, sans aucune carte, puis laisse les cartes revenir.
const fs=require('node:fs'),assert=require('node:assert/strict'),town=require('./earth-town219.cjs'),{bootDocument134}=require('../../scripts/qa-startup134.cjs');
let real;const maps=town.source();
Object.defineProperty(globalThis,'DeadwallEarthSource219',{configurable:true,get:()=>real,set:v=>{real={...v,create:()=>maps};}});
const{g}=bootDocument134(),R=n=>globalThis['Deadwall'+n],C=R('Core'),E=R('Earth219'),S=R('Save'),F=R('Factions217'),K=R('WorldCantons217'),G=R('FrontierGeometry'),copy=v=>JSON.parse(JSON.stringify(v)),[,,mode,file]=process.argv;
const steps=async(n,done=()=>false)=>{for(let k=0;k<n&&!done();k++){for(let i=0;i<11;i++)g.update(.05);await g.earth219.settled();}};
const near=()=>{const l=[];for(const[x,y]of E.ring(0,0,C.EarthRules219.region.ahead))l.push(E.record().packs.has(x+','+y));return l.every(Boolean)&&F.around(g.frontier.world());};
async function write(){
 const found=await E.inspect(maps,{lat:44.7236,lon:4.165,name:'Bourg d’essai'});await g.earth219.start(found,{difficulty:'standard'});g.campaignIntro132?.skip?.();await steps(60,near);
 const w=g.frontier.world(),places=F.around(w),d=g.serialize(),m=d.expansions127.modules,f=d.frontier,used=[];
 const pick=(name,test)=>{for(const p of places){if(used.includes(p))continue;const v=test(p);if(v){used.push(p);return v;}}assert.fail('décor sans '+name);};
 const inside=(p,z,x=p.w/2,y=p.h/2)=>({...G.global(p,x,y),z,inside:p.id}),objects=(p,kinds)=>p.levels.flatMap(z=>w.plan(p,z).objects.filter(o=>kinds.includes(o.kind)));
 // Armoire forcée, relais de sac dans un meuble vidé, barricade de porte, lieu détruit, matériel et corps laissés à l'étage ou au rez-de-chaussée.
 m.interventions134.unlocked=[pick('armoire',p=>objects(p,['medical','wardrobe','crate']).find(o=>!o.sealed131))?.id];
 const store=pick('réserve',p=>objects(p,C.FieldSupplies.RULES.cacheKinds).find(o=>o.amount>0&&!o.sealed131));f.taken[store.id]=store.amount;d.fieldSupplies.caches=[{id:store.id,stock:Object.fromEntries(['wood','scrap','stone','food','ammo','medicine','fuel'].map(k=>[k,k==='wood'?2:0]))}];
 const door=pick('porte',p=>R('Barricades134').regionTargets(w,p,0)[0]),type=Object.keys(C.BarricadeRules134.types)[0];m.barricades134.records=[{target:door.id,type,hp:C.BarricadeRules134.types[type].health}];
 d.worldEvolution.structures[pick('lieu à détruire',p=>p.id)]=0;
 const torch=C.NightGearRules.types.torch;d.nightGear={version:1,serial:2,devices:[{id:1,kind:'torch',location:'placed',left:torch.duration,on:false,used:false,domain:'region',...pick('salle',p=>inside(p,0)),angle:0}]};
 // Bêtes abattues, errants et cueillette : jamais des lieux, seulement des points du terrain.
 const L=R('OpenLife217'),N=R('OpenLife218'),all=(make,n)=>{const out=[];for(let cy=-2;cy<=2;cy++)for(let cx=-2;cx<=2;cx++)for(let i=0;i<n;i++){const q=make(cx,cy,i);if(q)out.push(q);}return out;};
 const beasts=all((x,y,i)=>L.candidate(w,K.entityId(x,y,L.RULES.kind,i)),200),strays=all((x,y,i)=>N.contact(w,x,y,i),200),picks=all((x,y,i)=>N.forage(w,x,y,i),200);assert.ok(beasts.length&&strays.length&&picks.length,[beasts.length,strays.length,picks.length].join());
 for(const q of beasts.slice(0,3)){const e=K.parseEntity(q.id);(m.openlife217.kills[e.canton]||={})[e.index]=[q.x,q.y,0];}
 if(m.openlife218.active){m.openlife218.enemies=Object.fromEntries(strays.slice(0,3).map(q=>[q.id,0]));m.openlife218.kills=Math.min(3,strays.length);}
 m.forage193.enabled=true;m.forage193.harvested=picks.slice(0,3).map(q=>q.id);
 f.seen=used.map(p=>p.id);f.cantons=[...new Set([...f.cantons,...[...f.seen,...beasts.slice(0,3).map(q=>q.id),...strays.slice(0,3).map(q=>q.id),...picks.slice(0,3).map(q=>q.id)].map(id=>id.split(':')[0])])];
 // Bureau et tournée : un signalement jamais visité et un lieu connu.
 const told=places.find(p=>!used.includes(p));d.fieldAtlas.reports=[{id:told.id,town:C.FieldAtlas.district(told,w).id,at:1}];d.fieldAtlas.tour={...d.fieldAtlas.tour,stops:[told.id,f.seen[0]]};
 m.earth219.sites=Object.fromEntries([...f.seen,told.id].map(id=>{const e=K.parseEntity(id);return[id,E.record().packs.get(e.cx+','+e.cy).sites[e.index]];}));
 assert.equal(g.restoreSave(copy(d)),true,'sauvegarde admise, cartes en main');const saved=g.serialize();assert.equal(Object.keys(saved.expansions127.modules.earth219.sites).length,used.length+1);fs.writeFileSync(file,JSON.stringify(saved));
}
async function read(){
 const raw=JSON.parse(fs.readFileSync(file,'utf8')),text=JSON.stringify(raw),same=(a,b,k)=>assert.deepEqual(a,b,k);
 assert.ok(S.validate(copy(raw)),'contrôle sans carte');assert.equal(g.restoreSave(copy(raw)),true,'reprise sans carte');assert.equal(E.record().packs.size,0);
 const cold=g.serialize(),kept=d=>{const m=d.expansions127.modules;return[m.interventions134.unlocked,m.barricades134.records,m.openlife217.kills,m.openlife218.enemies,m.forage193.harvested,m.earth219.sites,d.worldEvolution.structures,d.nightGear.devices,d.fieldSupplies.caches,d.fieldAtlas.reports,d.fieldAtlas.tour.stops,d.frontier.seen];};
 same(kept(cold),kept(raw),'rien de perdu sans carte');g.fieldAtlas.overview();g.fieldAtlas.planning();for(const id of raw.frontier.seen)assert.ok(g.frontier.world().site(id)?.name,id);
 // Les mêmes gardiens servent ensuite, cartes revenues, y compris pour un lieu découvert depuis.
 await steps(80,near);same(kept(g.serialize()),kept(raw),'rien de perdu au retour des cartes');assert.ok(S.validate(g.serialize()));
 const w=g.frontier.world(),fresh=F.around(w).filter(p=>!raw.frontier.seen.includes(p.id)).slice(-4);g.frontier.revealSites(fresh.map(p=>p.id));const now=g.serialize();for(const p of fresh)now.worldEvolution.structures[p.id]=0;assert.ok(S.validate(copy(now)),'lieu découvert après la reprise');
 // Les cartes éprouvent encore une sauvegarde : une bête, un lieu inventés sont refusés.
 const lie=edit=>{const d=copy(now);edit(d);assert.throws(()=>S.validate(d));};lie(d=>{d.expansions127.modules.forage193.harvested.push('K0_0:cueil:0');});lie(d=>{d.worldEvolution.structures['K0_0:site:299']=0;});
 lie(d=>{d.expansions127.modules.interventions134.unlocked.push(raw.frontier.seen[0]+':0:999');});
 assert.equal(JSON.stringify(raw),text);
}
({ecrire:write,lire:read})[mode]().then(()=>{console.log('ok');process.exit(0);},e=>{console.error(e);process.exit(1);});
