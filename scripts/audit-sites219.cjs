'use strict';
/* Audit des lieux régionaux réellement générés (K43). Lecture seule : aucun monde n'est modifié.
 *   node scripts/audit-sites219.cjs rapport.json [--detail 13|14] [--open] [--par-genre 2] graine…
 * Pour chaque genre de lieu, un échantillon fixe par graine ; pour chaque niveau : murs, passages, accès,
 * contenants, mobilier, pièces vides, cour, parking, clôtures, végétation. --open : monde sans bord (génération 12). */
const fs=require('node:fs');
require('../src/core.js');
const G=require('../src/frontier-geometry.js');
const Usage=require('../src/site-design219.js');
const CELL=.2,FOOT=.32,REACH=1.6,EPS=.02;
const cut=(a,b,pad=0)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>pad&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>pad;
const {doors,doorway}=Usage;
const carBox=(p,c)=>{const q=G.local(p,c.x,c.y),a=c.a-p.a,w=Math.abs(Math.cos(a))*c.w+Math.abs(Math.sin(a))*c.h,h=Math.abs(Math.sin(a))*c.w+Math.abs(Math.cos(a))*c.h;return{id:c.id,kind:'car',x:q.x-w/2,y:q.y-h/2,w,h};};
function scene(world,p,z){
 const pl=world.plan(p,z),d=world.detailAt(p,z),terrain=[...(pl.movement160||[]),...(pl.gates160||[]),...(pl.terrain160||[]).filter(o=>o.blocked&&!o.vehicleOnly)];
 const inner=d.interior.filter(o=>o.solid),outer=z===0?[...(p.outdoor||[]),...d.outdoor.filter(o=>o.solid),...(p.parking||[]).map(c=>carBox(p,c))]:[];
 return{pl,d,terrain,inner,outer,solids:[...pl.walls,...pl.objects,...inner,...outer,...terrain]};
}
/* Diffusion à pied depuis l'entrée (ou l'escalier) : cases atteintes. */
function flood(p,z,s){
 const x0=z===0?-13:0,y0=z===0?-19:0,x1=z===0?p.w+13:p.w,y1=z===0?p.h+27:p.h,nx=Math.ceil((x1-x0)/CELL),ny=Math.ceil((y1-y0)/CELL),bad=new Uint8Array(nx*ny),seen=new Uint8Array(nx*ny);
 for(const b of s.solids)for(let j=Math.max(0,Math.floor((b.y-FOOT-y0)/CELL));j<=Math.min(ny-1,Math.floor((b.y+b.h+FOOT-y0)/CELL));j++)for(let i=Math.max(0,Math.floor((b.x-FOOT-x0)/CELL));i<=Math.min(nx-1,Math.floor((b.x+b.w+FOOT-x0)/CELL));i++)if(!bad[j*nx+i]&&G.circleRect(x0+(i+.5)*CELL,y0+(j+.5)*CELL,FOOT,b))bad[j*nx+i]=1;
 const at=(x,y)=>Math.floor((y-y0)/CELL)*nx+Math.floor((x-x0)/CELL),q=[];
 const seed=(x,y,r)=>{for(let dy=-r;dy<=r;dy+=CELL)for(let dx=-r;dx<=r;dx+=CELL){if(x+dx<x0||y+dy<y0||x+dx>=x1||y+dy>=y1)continue;const k=at(x+dx,y+dy);if(!bad[k]&&!seen[k]){seen[k]=1;q.push(k);}}};
 if(z===0)seed(p.w/2,p.campaign205?-8:-3,.4);else for(const t of s.pl.stairs)seed(t.x+t.w/2,t.y+t.h/2,1.4);
 for(let h=0;h<q.length;h++){const k=q[h],i=k%nx;for(const n of [i>0?k-1:-1,i<nx-1?k+1:-1,k-nx,k+nx])if(n>=0&&n<nx*ny&&!seen[n]&&!bad[n]){seen[n]=1;q.push(n);}}
 return{near(b,r){for(let j=Math.max(0,Math.floor((b.y-r-y0)/CELL));j<=Math.min(ny-1,Math.floor((b.y+b.h+r-y0)/CELL));j++)for(let i=Math.max(0,Math.floor((b.x-r-x0)/CELL));i<=Math.min(nx-1,Math.floor((b.x+b.w+r-x0)/CELL));i++)if(seen[j*nx+i]){const x=x0+(i+.5)*CELL,y=y0+(j+.5)*CELL,e={x:Math.max(b.x,Math.min(b.x+b.w,x)),y:Math.max(b.y,Math.min(b.y+b.h,y))};if(Math.hypot(e.x-x,e.y-y)<=r&&!s.solids.some(o=>o!==b&&o.id!==b.id&&G.segmentRect({x,y},e,o)))return true;}return false;},
  touches(b){for(let j=Math.max(0,Math.ceil((b.y-y0)/CELL));j<Math.min(ny,Math.floor((b.y+b.h-y0)/CELL));j++)for(let i=Math.max(0,Math.ceil((b.x-x0)/CELL));i<Math.min(nx,Math.floor((b.x+b.w-x0)/CELL));i++)if(seen[j*nx+i])return true;return false;}};
}
/* Meubles qui se tiennent contre un mur, et leur distance au mur le plus proche. */
const WALL=new Set(['bed','wardrobe','fridge','sink','oven','medical','smallCabinet','cabinet','bookshelf','tv','toilet','shower','washer','locker','workbench','electricalRack','sterilizer','dishRack','singleBunk']);
function wallGap(o,r,walls){let best=Math.min(o.x-r.x,r.x+r.w-o.x-o.w,o.y-r.y,r.y+r.h-o.y-o.h)+.3;for(const b of walls){const dx=Math.max(b.x-o.x-o.w,o.x-b.x-b.w,0),dy=Math.max(b.y-o.y-o.h,o.y-b.y-b.h,0);if(dx&&dy)continue;best=Math.min(best,dx+dy);}return Math.max(0,best);}
/* Plus grand rectangle de plancher sans mur ni meuble d'une pièce (m², maille de 0,5 m). */
function bare(r,solids){
 const c=.5,nx=Math.floor(r.w/c),ny=Math.floor(r.h/c),near=solids.filter(o=>cut(o,r)),high=new Int32Array(nx);let best=0;
 for(let j=0;j<ny;j++){for(let i=0;i<nx;i++){const b={x:r.x+i*c,y:r.y+j*c,w:c,h:c};high[i]=near.some(o=>cut(o,b,.05))?0:high[i]+1;}
  for(let i=0;i<nx;i++){let h=high[i];for(let k=i;k<nx&&h;k++){h=Math.min(h,high[k]);best=Math.max(best,h*(k-i+1));}}}
 return best*c*c;
}
function auditSite(world,p,z,cross,floors){
 const out=[],add=(rule,what)=>out.push([rule,what]),s=scene(world,p,z),{pl,d}=s,rooms=pl.rooms||[];
 const all=[...pl.objects,...d.interior],solid=[...pl.objects,...s.inner];
 const roomOf=o=>rooms.find(r=>r.name===o.room&&cut(o,r))||rooms.find(r=>{const x=o.x+o.w/2,y=o.y+o.h/2;return x>=r.x-.4&&y>=r.y-.4&&x<=r.x+r.w+.4&&y<=r.y+r.h+.4;});
 for(const o of all)if(o.solid!==false&&pl.walls.some(b=>cut(o,b,EPS)))add('mobilier dans un mur',o.kind);
 for(let i=0;i<solid.length;i++)for(let j=i+1;j<solid.length;j++)if(cut(solid[i],solid[j],EPS))add('meubles superposés',solid[i].kind+'+'+solid[j].kind);
 for(const g of doors(pl.walls)){const w=doorway(g);for(const o of solid)if(cut(o,w,EPS))add('objet devant une porte',o.kind);}
 for(const t of pl.stairs)for(const o of solid)if(cut(o,{x:t.x-.35,y:t.y-.35,w:t.w+.7,h:t.h+.7},EPS))add('objet devant un escalier',o.kind);
 for(const o of solid)if(WALL.has(o.kind)&&!o.ensemble219){const r=roomOf(o);if(!r||r.open||Math.min(r.w,r.h)<2.5)continue;const g=wallGap(o,r,pl.walls);if(g>.55)add('meuble au milieu de la pièce',Usage.usageOf(r.name)+' : '+o.kind);}
 const f=flood(p,z,s),counts=new Map();
 for(const o of all){const r=roomOf(o),k=o.asset||o.item||o.kind;if(r)counts.set(r,(counts.get(r)||0)+1);if(cross&&o.solid!==false){const key=(r?Usage.usageOf(r.name):'hors pièce')+'|'+(o.amount?'$':'')+k;cross[key]=(cross[key]||0)+1;}
  if(r&&!Usage.fits(r.name,o))add('objet sans rapport avec la pièce',Usage.usageOf(r.name)+' : '+k);}
 for(const r of rooms){if(r.open)continue;const n=counts.get(r)||0;if(/circulation|couloir|palier/i.test(r.name)||['dehors','passage'].includes(Usage.usageOf(r.name)))continue;if(!n)add('pièce vide',r.name);else if(r.w*r.h>18&&all.filter(o=>o.solid!==false&&roomOf(o)===r).length<3)add('pièce pauvre',r.name);if(!f.touches(r))add('pièce inaccessible',r.name);}
 if(floors)rooms.forEach((r,i)=>{if(!r.open&&r.w*r.h>=40)floors.push([p.id+':'+z+':'+i,p.type,r.name,Math.round(r.w*r.h),bare(r,s.solids)]);});
 for(const o of pl.objects)if(!f.near(o,REACH))add('contenant inaccessible',o.kind);
 if(z===0){
  if(!(world.frontageFor?world.frontageFor(p)?.ok:p.surface))add('accès non raccordé à la route',p.type);
  for(const o of p.outdoor||[])if(!f.near(o,REACH))add('contenant inaccessible','cour : '+o.kind);
  const cars=s.outer.filter(o=>o.kind==='car'),out0=[...(p.outdoor||[]),...d.outdoor.filter(o=>o.solid)],drive=world.driveFor?.(p)||p.surface||p.drive;
  for(const c of cars){if(pl.walls.some(b=>cut(c,b,EPS)))add('véhicule dans un mur','car');if(out0.some(o=>cut(c,o,EPS)))add('véhicule dans un objet','car');if(cars.some(o=>o!==c&&cut(c,o,EPS)))add('véhicules superposés','car');}
  for(const o of out0)for(const b of pl.walls)if(cut(o,b,EPS)){add('objet de cour dans un mur',o.kind);break;}
  for(let i=0;i<out0.length;i++)for(let j=i+1;j<out0.length;j++)if(cut(out0[i],out0[j],EPS))add('objets de cour superposés',out0[i].kind+'+'+out0[j].kind);
  // L'allée : aucun solide sur l'axe de 3 m entre la route et l'entrée.
  const u=G.local(p,drive.a.x,drive.a.y),v=G.local(p,drive.b.x,drive.b.y);
  for(const o of [...out0,...cars])if(G.segmentRect(u,v,{x:o.x-.9,y:o.y-.9,w:o.w+1.8,h:o.h+1.8}))add('obstacle sur l’allée',o.kind);
  // Place de stationnement : dessinée le long de l'allée, à portée d'une surface roulante.
  for(const c of cars){const m={x:c.x+c.w/2,y:c.y+c.h/2};if(G.nearest(m,u,v).d>drive.width/2+Math.max(c.w,c.h)/2+.6&&!Usage.apron(p).some(a=>a.car===c.id&&G.segmentRect(u,v,a)))add('stationnement non raccordé','car');}
  const fence=d.outdoor.filter(o=>['fence','hedge'].includes(o.kind)&&/fence/.test(o.id));
  const side=fence.filter(o=>o.h>o.w),back=fence.filter(o=>o.w>o.h);for(const a of side)for(const b of back)if(Math.abs(a.x<0?a.x-b.x:a.x-b.x-b.w)<1&&b.y-a.y-a.h>.05)add('clôture ouverte à l’angle','fence');
  if(fence.length&&!f.touches({x:0,y:p.h+9,w:p.w,h:11}))add('clôture sans ouverture','fence');
  const body={x:p.x,y:p.y,w:p.w,h:p.h,a:p.a};
  for(const q of world.nearPOI(p.x,p.y,Math.max(p.w,p.h)/2+40))if(q!==p&&G.obb(body,{x:q.x,y:q.y,w:q.w,h:q.h,a:q.a}))add('bâtiments superposés',q.type);
  for(const c of world.around(p.x,p.y,Math.hypot(p.w,p.h)/2+30))for(const t of [...c.trees,...c.rocks]){const q=G.local(p,t.x,t.y);
   if(!p.programme160&&G.circleRect(q.x,q.y,t.canopy||t.r,{x:0,y:0,w:p.w,h:p.h}))add('végétation dans un bâtiment',t.kind);
   const n=G.nearest(q,u,v);if(n.d<drive.width/2+t.r)add('végétation sur un chemin',t.kind);
   if(out0.some(o=>G.circleRect(q.x,q.y,t.r,o)))add('végétation dans un objet',t.kind);}
  if(!d.outdoor.length&&!(p.outdoor||[]).length&&!p.programme160&&!p.campaign205)add('cour vide',p.type);
 }
 return out;
}
/* Coutures entre cantons du monde sans bord, sur un bloc de (2n+1)² cantons autour de D-17 : routes interrompues,
 * végétation d'un canton sur la route, la rivière ou l'allée de l'autre, lieux qui se touchent. */
function auditSeams(world,n=2){
 const K=require('../src/world-cantons217.js'),home=K.at(world.home.x,world.home.y),out=[],count={};let borders=0,trees=0;const add=(rule,what)=>out.push([rule,what]);
 const near=(q,pts,w)=>{for(let i=1;i<pts.length;i++)if(G.nearest(q,pts[i-1],pts[i]).d<w)return true;return false;};
 for(let cy=home.cy-n;cy<=home.cy+n;cy++)for(let cx=home.cx-n;cx<=home.cx+n;cx++){
  const c=world.canton(cx,cy),b=c.bounds,x1=b.x+K.SIZE,y1=b.y+K.SIZE;
  for(const[dx,dy]of[[1,0],[0,1]]){const d=world.canton(cx+dx,cy+dy);borders++;
   const at=(k)=>k.roads.flatMap(r=>[r.points[0],r.points.at(-1)].filter(q=>dx?Math.abs(q.x-x1)<.01:Math.abs(q.y-y1)<.01).map(q=>({q,w:r.width}))),A=at(c),B=at(d);
   for(const e of A)if(!B.some(f=>Math.hypot(e.q.x-f.q.x,e.q.y-f.q.y)<.05))add('route interrompue à la couture',c.id+'>'+d.id);
   for(const e of B)if(!A.some(f=>Math.hypot(e.q.x-f.q.x,e.q.y-f.q.y)<.05))add('route interrompue à la couture',d.id+'>'+c.id);
   for(const e of A){const f=B.find(f=>Math.hypot(e.q.x-f.q.x,e.q.y-f.q.y)<.05);if(f&&Math.abs(f.w-e.w)>.01)add('largeur de route différente à la couture',e.w+'/'+f.w);}
   const P=world.placesOf(cx,cy),Q=world.placesOf(cx+dx,cy+dy);for(const p of P)for(const q of Q)if(G.overlap(p.reserve,q.reserve))add('lots superposés à la couture',p.type+'+'+q.type);
   for(const p of P)for(const r of d.roads)for(let i=1;i<r.points.length;i++)if(G.segmentRect(r.points[i-1],r.points[i],{x:p.reserve.l-r.width/2,y:p.reserve.t-r.width/2,w:p.reserve.r-p.reserve.l+r.width,h:p.reserve.b-p.reserve.t+r.width})){add('route voisine dans un lot',p.type);break;}
   const s=K.SIZE/256;for(let i=0;i<s;i++)for(const[k,o]of[[dx?[cx*s+s-1,cy*s+i]:[cx*s+i,cy*s+s-1],d],[dx?[(cx+1)*s,cy*s+i]:[cx*s+i,(cy+1)*s],c]]){const m=world.chunk(...k);for(const t of[...m.trees,...m.rocks]){trees++;
    if(o.roads.some(r=>near(t,r.points,r.width/2+t.r)))add('végétation sur la route voisine',t.kind);
    if(o.rivers.some(r=>near(t,r.points,r.width/2+t.r)))add('végétation dans la rivière voisine',t.kind);
    if(t.canopy&&o.roads.some(r=>near(t,r.points,r.width/2+t.canopy*.5)))add('feuillage sur la route voisine',t.kind);}}}
 }
 return{borders,trees,out};
}
/* Tous les lieux du monde fini, sans leur mobilier : raccord à la route, emprises, végétation. */
function auditParcels(world){
 const out=[];let sites=0;for(const p of world.pois){sites++;if(!world.frontageFor(p)?.ok)out.push(['accès non raccordé à la route',(world.frontageFor(p)?.reason||'?')+' '+genre(p),p.id]);}
 return{sites,out};
}
/* Végétation sur les routes, sur l'ensemble du monde fini : par morceaux tirés autour des lieux de l'échantillon. */
function roadside(world,p){const out=[];for(const c of world.around(p.x,p.y,60))for(const t of [...c.trees,...c.rocks]){const n=world.nearestRoad(t);if(n&&n.d<n.road.width/2+t.r)out.push(['végétation sur une route',t.kind]);}return out;}
function genre(p){return p.campaign205?'parc résidentiel (c205)':p.programme160?'territoire : '+(p.context160?.mode||'autre')+' / '+(p.context160?.family||''):p.programme3000?'codex : '+(p.family||require('../src/codex3000-runtime.js').get(p.programme3000)?.family):'type : '+p.type;}
module.exports={auditSite,bare,auditSeams,auditParcels,roadside,genre,doors,doorway,scene,flood,cut};
if(require.main===module){
 const args=process.argv.slice(2),file=args.shift(),flag=(n,d)=>{const i=args.indexOf(n);if(i<0)return d;const v=args[i+1];args.splice(i,2);return Number(v);};
 const detail=flag('--detail',13),per=flag('--par-genre',2),open=args.includes('--open');if(open)args.splice(args.indexOf('--open'),1);
 const seeds=args.map(Number),report={detail,generation:open?12:11,seeds,levels:0,sites:0,rules:{},floors:{},genres:{},cross:{},examples:{}};
 for(const seed of seeds){
  const world=open?require('../src/openworld217.js').region(seed):require('../src/frontier-world.js').create(seed,11,{detailVersion:detail,ecologyVersion:1,hydrologyVersion:1,landscape189:'balanced'});
  const tally=(found,where)=>{for(const[rule,what,id]of found){report.rules[rule]=(report.rules[rule]||0)+1;const ex=report.examples[rule]||(report.examples[rule]={}),e=ex[what]||(ex[what]={n:0,ou:[]});e.n++;if(e.ou.length<4)e.ou.push(seed+' '+(id||where));}};
  if(open){const s=auditSeams(world);report.borders=(report.borders||0)+s.borders;report.seamPlants=(report.seamPlants||0)+s.trees;tally(s.out,'couture');}
  else{const s=auditParcels(world);report.parcels=(report.parcels||0)+s.sites;tally(s.out);}
  const groups=new Map(),list=open?world.sitesNear(world.home.x,world.home.y,2048):world.pois;
  for(const p of list){const k=genre(p);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p);}
  for(const[k,ps]of groups){ps.sort((a,b)=>G.hash('k43',a.id)-G.hash('k43',b.id));const row=report.genres[k]||(report.genres[k]={sites:0,levels:0,rules:{}});
   for(const p of ps.slice(0,per)){report.sites++;row.sites++;const found=roadside(world,p);
    for(const z of p.levels){report.levels++;row.levels++;let list;try{list=auditSite(world,p,z,report.cross,report.floors[seed]??=[]);}catch(e){list=[['erreur',e.message]];}found.push(...list.map(q=>[...q,z]));}
    for(const[rule,what,z]of found){report.rules[rule]=(report.rules[rule]||0)+1;row.rules[rule]=(row.rules[rule]||0)+1;const ex=report.examples[rule]||(report.examples[rule]={});const e=ex[what]||(ex[what]={n:0,ou:[]});e.n++;if(e.ou.length<4)e.ou.push(seed+' '+p.id+' '+p.type+' z'+(z??0));}}}
  fs.writeFileSync(file,JSON.stringify(report,null,1));console.log('graine',seed,'lieux',report.sites,'niveaux',report.levels);
 }
 console.table(report.rules);
}
