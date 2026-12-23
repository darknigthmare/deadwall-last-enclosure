/* Finition des lieux régionaux (K43) : dernière étape de la composition, active à partir de la révision de détail 14
 * (C.SiteDesign219Rules.detailVersion), donc dans les seules campagnes neuves. Fonction pure de la graine et du lieu :
 *   - `arrange` : les meubles fouillables d'un plan sont poussés contre le mur le plus proche et dégagent les portes ;
 *   - `refine` : objets sans rapport avec la pièce remplacés, meubles libres rangés au mur, pièces nues complétées, clôture fermée aux angles.
 * Aucun contenant, contenu, identifiant ni tirage de génération ne change ; chaque pièce modifiée est annulée si un passage se ferme.
 * `usageOf` et `apron` servent aussi à la présentation de toutes les campagnes (sols par pièce, places reliées à l'allée). */
(function(root,factory){'use strict';const api=factory(root);root.DeadwallSiteDesign219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){'use strict';
 const RULES=(root.DeadwallCore||(typeof require==='function'?require('./core.js'):null)).SiteDesign219Rules;
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const G=need('DeadwallFrontierGeometry','./frontier-geometry.js'),freeze=Object.freeze;
 const plain=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/’/g,"'");
 /* Usage d'une pièce, lu sur son nom ; la première règle qui convient l'emporte. */
 const USAGES=Object.freeze([
  ['rangement',/^(reserve|stock|depot|rangement|armoire|casier|rayonnage|cellier|cave|cellule)|arriere-boutique|bagagerie/],
  ['bureau',/^(bureau|archives|dossiers|classement|guichet|comptoir|accueil|reception|bibliotheque)|bureau|secretariat|administration|etat civil/],
  ['vestiaire',/vestiaire|vestibule|cabines?$|loges/],
  ['eau',/salle d'eau|sanitaire|douche|bains?\b|lavage|laverie|buanderie|plonge|lingerie|nettoyage|repassage|lave-linge/],
  ['chambre',/chambre(?!s? (froide|a air|tech|de taille))|couchage|dortoir|coin nuit|studio|sieste|repos/],
  ['cuisine',/cuisin|fournil|boulangerie|cuisson|petriss/],
  ['repas',/repas|refectoire|cantine|restaura|\bbar\b|degustation|collation|salle commune|petit-dejeuner/],
  ['sejour',/sejour|salon|piece de vie|pieces? commune|maison|appartement|logement|lofts?\b|habitation|foyer/],
  ['soins',/soins?\b|consultation|infirm|pharmacie|officine|medical|triage|urgence|steril|imagerie|bloc|dechocage|kine|examen/],
  ['classe',/classe|etude|pedagog|lecture|amphi|formation|devoirs/],
  ['atelier',/atelier|garage|maintenance|etabli|banc d|reparation|usinage|soudure|montage|decoupe|production|machine|technique|generateur|chaufferie|transform|electri|ventilation|outil/],
  ['vente',/vente|boutique|rayons?\b|commerce|showroom|vitrine|allees|caisse|magasin/],
  ['stock',/stock|reserve|entrepot|hangar|quai|palette|racks|livraison|expedition|tri\b|hall/],
  ['dehors',/debris|facade|cour|jardin|parking|piste|route|chemin|rue|champ|serre|verger|terrasse|parvis|clairiere|bassin|berge|voie|pont|parc|grumes|approche|place|allee|enclos|cloture|perimetre/]
 ]);
 function usageOf(name){const n=plain(name);for(const[id,re]of USAGES)if(re.test(n))return id;return'autre';}
 /* Ce qui n'a rien à faire dans une pièce, et ce qui la meuble. Une pièce sans ligne accepte tout. */
 const ROOMS=freeze({
  rangement:[/^(tv|oven|toilet|shower|sofa)$/,['crateStack','smallCabinet','bookshelf','crate']],
  bureau:[/^(laundryBasket|sink|pallet|worktable|crateStack|oven|washer|toilet|shower|bed|fallenStock|display|scrapHeap|tire|barrel)$/,['smallCabinet','bookshelf','officeDesk','chair']],
  vestiaire:[/^(oven|worktable|workbench|crateStack|pallet|display|shelfEnd|scrapHeap|tire|barrel|tv|fallenStock)$/,['wardrobe','bench','smallCabinet']],
  eau:[/^(oven|desk|officeDesk|workbench|tv|display|shelfEnd|scrapHeap|tire|fallenStock|bed|sofa)$/,['sink','smallCabinet','laundryBasket','bench']],
  chambre:[/^(workbench|worktable|pallet|crateStack|oven|washer|scrapHeap|barrel|tire|machine|display|shelfEnd|fallenStock|trash|toolbox)$/,['smallCabinet','wardrobe','chair','bookshelf']],
  cuisine:[/^(workbench|laundryBasket|display|shelfEnd|tv|scrapHeap|tire|barrel|bed|wardrobe|toolbox|machine)$/,['countertop','sink','smallCabinet','chair']],
  repas:[/^(workbench|pallet|scrapHeap|tire|laundryBasket|bed|washer|toolbox|barrel|toilet|shower)$/,['chair','bench','countertop','smallCabinet']],
  sejour:[/^(shelfEnd|display|fallenStock|pallet|crateStack|worktable|oven|washer|toilet|shower|scrapHeap|barrel|tire|laundryBasket)$/,['bookshelf','smallCabinet','chair','bench']],
  soins:[/^(pallet|crateStack|worktable|scrapHeap|tire|barrel|oven|fallenStock|display|shelfEnd|toolbox)$/,['smallCabinet','sink','screen','chair']],
  classe:[/^(pallet|crateStack|laundryBasket|oven|scrapHeap|fallenStock|display|tire|barrel|bed)$/,['officeDesk','chair','bookshelf','smallCabinet']],
  atelier:[/^(tv|laundryBasket|display|bed|fallenStock|sofa|rug)$/,['worktable','smallCabinet','toolbox','pallet']],
  vente:[/^(bed|toilet|shower|laundryBasket|scrapHeap)$/,['display','shelfEnd','smallCabinet']],
  stock:[/^(tv|laundryBasket|toilet|shower|sofa|rug)$/,['pallet','crateStack','smallCabinet']],
  dehors:[/^(tv|display|laundryBasket|bookshelf|smallCabinet|officeDesk|wardrobe|bed|oven|shelfEnd|sofa|rug)$/,['bench','pallet','trash','crateStack']],
  autre:[null,['smallCabinet','bench','chair']]
 });
 /* Un meuble demandé par la fiche du lieu, ou qui porte du butin, est toujours à sa place. */
 const authored=o=>o.amount!==undefined||o.origin160==='authored'||!!(o.source168||o.source169||o.source170||o.source173||o.quantity164||o.ensemble165||o.fixture164);
 function fits(name,o){const ban=ROOMS[usageOf(name)][0];return!ban||authored(o)||!ban.test(o.kind)||/linge|textile|buanderie|laver/.test(plain(name))&&o.kind==='laundryBasket';}

 const hit=(a,b,m=0)=>a.x<b.x+b.w+m&&a.x+a.w>b.x-m&&a.y<b.y+b.h+m&&a.y+a.h>b.y-m;
 const owns=(r,o)=>{const x=o.x+o.w/2,y=o.y+o.h/2;return x>=r.x-.4&&y>=r.y-.4&&x<=r.x+r.w+.4&&y<=r.y+r.h+.4;};
 /* Ouvertures d'un plan : vide entre deux murs alignés, sans mur en travers ; et le pas de porte à laisser libre. */
 function doors(walls){
  const out=[];
  for(const axis of['x','y']){const along=axis==='x'?'w':'h',across=axis==='x'?'h':'w',other=axis==='x'?'y':'x',rows=new Map();
   for(const b of walls)if(b[across]<=.6&&b[along]>b[across]*.9){const k=b[other].toFixed(2);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(b);}
   for(const row of rows.values()){row.sort((a,b)=>a[axis]-b[axis]);
    for(let i=1;i<row.length;i++){const a=row[i-1],s=a[axis]+a[along],n=row[i][axis]-s;if(n<.8||n>3.3)continue;
     const gap=axis==='x'?{x:s,y:a.y,w:n,h:a.h}:{x:a.x,y:s,w:a.w,h:n};if(!walls.some(o=>hit(o,gap,-.02)))out.push({...gap,axis});}}}
  return out;
 }
 const doorway=d=>d.axis==='x'?{x:d.x+d.w/2-.45,y:d.y-.6,w:.9,h:d.h+1.2}:{x:d.x-.6,y:d.y+d.h/2-.45,w:d.w+1.2,h:.9};
 /* Ouverture entière : aucune pose nouvelle n'y empiète, même hors du pas de porte. */
 const opening=d=>d.axis==='x'?{x:d.x,y:d.y-.6,w:d.w,h:d.h+1.2}:{x:d.x-.6,y:d.y,w:d.w+1.2,h:d.h};

 /* Meubles qui s'adossent. */
 const BACKED=new Set(['bed','sofa','wardrobe','fridge','sink','oven','medical','smallCabinet','bookshelf','tv','washer','shower','workbench','desk','officeDesk','electricalRack','sterilizer','dishRack','countertop','display','shelfEnd','worktable','bench']);
 /* Pose adossée la plus proche de la place actuelle : `o` glisse vers chaque mur de la pièce, puis le long de ce mur.
  * `turn` : le meuble libre tourne le dos au mur ; un meuble fouillable garde son sens (son image n'a pas d'angle). */
 function settle(o,room,walls,solids,ways,turn){
  const [sw,sh]=turn?[o.spriteWidth160||o.w,o.spriteHeight160||o.h]:[o.w,o.h],cx=o.x+o.w/2,cy=o.y+o.h/2,poses=[];
  for(const[side,dx,dy]of[['north',0,-1],['west',-1,0],['east',1,0],['south',0,1]]){
   const flip=turn&&dx!==0,w=flip?sh:sw,h=flip?sw:sh;
   for(const step of[0,.6,-.6,1.2,-1.2,2,-2,3,-3,4.5,-4.5]){
    let x=cx-w/2+(dy?step:0),y=cy-h/2+(dx?step:0),edge=null;
    for(const b of walls){
     if(dx?b.y>=y+h-.02||b.y+b.h<=y+.02:b.x>=x+w-.02||b.x+b.w<=x+.02)continue;
     const at=dx<0?b.x+b.w:dx>0?b.x:dy<0?b.y+b.h:b.y,mid=dx?cx:cy;
     if((dx+dy)*(at-mid)<-.3)continue;if(edge===null||(dx+dy)*(at-edge)<0)edge=at;
    }
    if(edge===null)continue;
    if(dx<0)x=edge+.05;else if(dx>0)x=edge-w-.05;else if(dy<0)y=edge+.05;else y=edge-h-.05;
    const f=RULES.front,front=dx<0?{x:x+w,y,w:f,h}:dx>0?{x:x-f,y,w:f,h}:dy<0?{x,y:y+h,w,h:f}:{x,y:y-f,w,h:f};
    poses.push({x,y,w,h,side,front,sw,sh,cost:(x+w/2-cx)**2+(y+h/2-cy)**2});
   }
  }
  poses.sort((a,b)=>a.cost-b.cost);
  for(const q of poses){
   if(q.x<room.x-.65||q.y<room.y-.65||q.x+q.w>room.x+room.w+.65||q.y+q.h>room.y+room.h+.65)continue;
   if(walls.some(b=>hit(q,b,.01)||hit(q.front,b,-.05))||ways.some(b=>hit(q,b))||solids.some(b=>b!==o&&b.id!==o.id&&(hit(q,b,.08)||hit(q.front,b,-.05)||b.front160&&hit(q,b.front160,-.05))))continue;
   return q;
  }
  return null;
 }
 const away=(o,walls)=>{let best=Infinity;for(const b of walls){const dx=Math.max(b.x-o.x-o.w,o.x-b.x-b.w,0),dy=Math.max(b.y-o.y-o.h,o.y-b.y-b.h,0);if(dx&&dy)continue;best=Math.min(best,dx+dy);}return best;};
 const stairBox=t=>({x:t.x-.4,y:t.y-.4,w:t.w+.8,h:t.h+.8});
 /* Même grille de passage que la composition du codex ; un lieu trop grand pour elle garde son plan. */
 const recipes=()=>need('DeadwallCodexRecipes159','./codex3000-recipes159.js');
 function reach(p,z,plan,detail){const Q=recipes(),grid=Q.accessGrid(p,z,plan,detail);if(!grid?.baseline)return null;return{grid:{...grid,solids:[...plan.walls,...plan.objects,...detail.interior.filter(o=>o.solid)]}};}
 /* Un point atteint à côté de l'objet, sans mur ni meuble entre les deux. */
 const around=(grid,o)=>{const free=(x,y)=>{const e={x:Math.max(o.x,Math.min(o.x+o.w,x)),y:Math.max(o.y,Math.min(o.y+o.h,y))};return!grid.solids.some(b=>b.id!==o.id&&G.segmentRect({x,y},e,b));};const b={x:o.x-.7,y:o.y-.7,w:o.w+1.4,h:o.h+1.4};for(let t=0;t<=1.001;t+=.125)for(const[x,y]of[[b.x+b.w*t,b.y],[b.x+b.w*t,b.y+b.h],[b.x,b.y+b.h*t],[b.x+b.w,b.y+b.h*t]]){const k=grid.at(x,y);if(k>=0&&grid.reachable[k]&&free(x,y))return true;}return false;};
 const roomKeys=(rooms,grid)=>rooms.map(r=>{for(let y=r.y+.5;y<r.y+r.h;y+=.5)for(let x=r.x+.5;x<r.x+r.w;x+=.5){const k=grid.at(x,y);if(k>=0&&grid.reachable[k])return true;}return false;});

 /* Pièces d'un plan, plus la grande salle (vente, halle, restaurant) que les plans d'origine ne déclarent pas. */
 function spaces(p,plan){
  const rooms=plan.rooms,top=Math.min(...rooms.map(r=>r.y)),far=plan.objects.find(o=>/^(Vente|Halle|Salle)$/.test(o.room)&&!rooms.some(r=>owns(r,o)));
  return far&&top>p.h*.4?[...rooms,{name:far.room==='Salle'?'Salle de restauration':far.room,x:.35,y:.35,w:p.w-.7,h:top-.85,hall:true}]:rooms;
 }

 /* Plan : contenants contre les murs. Identifiant, ressource et quantité restent ceux du plan d'origine. */
 function arrange(p,z,plan){
  if(!plan?.rooms?.length||p.programme160||p.campaign205||!plan.objects.length)return plan;
  const empty={interior:[],outdoor:[]},before=reach(p,z,plan,empty);if(!before)return plan;
  const ways=[...doors(plan.walls).map(doorway),...plan.stairs.map(stairBox)],clear=[...doors(plan.walls).map(opening),...plan.stairs.map(stairBox)],open=roomKeys(plan.rooms,before.grid),shut=new Set(plan.objects.filter(o=>!around(before.grid,o)).map(o=>o.id));let objects=[...plan.objects],moved=0;
  const valid=list=>{const g=reach(p,z,{...plan,objects:list},empty)?.grid;return!!g&&list.every(o=>around(g,o)||shut.has(o.id))&&roomKeys(plan.rooms,g).every((v,i)=>v||!open[i]);};
  // Toutes les pièces d'un coup ; pièce par pièce seulement si un passage s'est fermé.
  const pass=check=>{objects=[...plan.objects];moved=0;for(const room of plan.rooms){
   let next=objects,n=0;
   for(const o of objects){if(!owns(room,o))continue;const blocks=ways.some(w=>hit(o,w));if(!blocks&&(!BACKED.has(o.kind)||away(o,plan.walls)<=RULES.gap))continue;
    const q=settle(o,room,plan.walls,next,clear,false);if(!q)continue;next=next.map(v=>v===o?freeze({...o,x:q.x,y:q.y}):v);n++;}
   if(n&&(!check||valid(next))){objects=next;moved+=n;}
  }};
  pass(false);if(moved&&!valid(objects))pass(true);
  return moved?{...plan,objects,siteDesign219:moved}:plan;
 }

 function shapeOf(kind){const D=need('DeadwallSeedDetail157','./seed-detail157.js');return D.objects[kind]||recipes().EXTRA_SHAPES[kind]||G.SHAPES[kind]||null;}
 const loose=o=>o.solid&&!authored(o)&&!o.dressing160&&!o.placementOnly162&&!o.anchored160&&!o.infill169&&!o.station170&&!o.packing173&&!o.fill168&&!o.density163;
 function placed(p,z,room,id,kind,q){return freeze({id,kind,label:kind,x:q.x,y:q.y,w:q.w,h:q.h,solid:true,surface:false,z,decor157:true,room:room.name,siteDesign219:true,anchored160:true,
  angle160:{north:0,east:Math.PI/2,south:Math.PI,west:Math.PI*1.5}[q.side],spriteWidth160:q.sw,spriteHeight160:q.sh,front160:freeze(q.front)});}
 function refine({seed,p,z=0,plan,detail}){
  if(p.programme160||p.campaign205||!detail?.interior)return detail;
  let interior=detail.interior,changed=0;const before=plan.rooms?.length?reach(p,z,plan,detail):null;
  if(before){
   const ways=[...doors(plan.walls).map(doorway),...plan.stairs.map(stairBox)],clear=[...doors(plan.walls).map(opening),...plan.stairs.map(stairBox)],open=roomKeys(plan.rooms,before.grid);
   const services=o=>[o.access165,...(o.fronts169||[]),...(Array.isArray(o.service170)?o.service170:[])].filter(Boolean);
   const crossings=[[p.w/2,1],[p.w/2,p.h-1],...plan.stairs.map(t=>[t.x+t.w/2,t.y+t.h/2])];
   const holds=new Set(interior.map(o=>o.supportId).filter(Boolean));
   const outside=z===0?[...(p.outdoor||[]),...detail.outdoor.filter(o=>o.solid)]:[];
   const valid=list=>{const g=reach(p,z,plan,{...detail,interior:list})?.grid;return!!g&&plan.objects.every(o=>around(g,o)||!around(before.grid,o))&&crossings.every(([x,y])=>{const k=g.at(x,y);return k<0||g.reachable[k]||!before.grid.reachable[k];})&&roomKeys(plan.rooms,g).every((v,i)=>v||!open[i]);};
   const pass=check=>{interior=detail.interior;changed=0;spaces(p,plan).forEach((room,ri)=>{
    if(room.open||room.w*room.h<3)return;const usage=usageOf(room.name),[,stock]=ROOMS[usage];let next=interior,n=0;
    const solids=list=>[...plan.objects,...list.filter(o=>o.solid),...outside,...list.flatMap(services).map(b=>({...b,id:'acces'}))];
    const seat=(o,kind,id)=>{const shape=shapeOf(kind);if(!shape)return null;const[w,h]=shape,turned={id,x:o.x+o.w/2-w/2,y:o.y+o.h/2-h/2,w,h},q=settle(turned,room,plan.walls,solids(next.filter(v=>v.id!==id)),clear,true);return q&&placed(p,z,room,id,kind,q);};
    for(const o of interior){
     if(o.dressing160||!owns(room,o))continue;
     const wrong=!fits(room.name,o);
     if(!wrong&&holds.has(o.id)){ // Un support glisse avec ce qui est posé dessus, sans tourner ni changer de nature.
      if(!loose(o)||!BACKED.has(o.kind)||away(o,plan.walls)<=RULES.gap)continue;const q=settle(o,room,plan.walls,solids(next),clear,false);if(!q)continue;const dx=q.x-o.x,dy=q.y-o.y;
      next=next.map(v=>v===o?freeze({...v,x:q.x,y:q.y}):v.supportId===o.id?freeze({...v,x:v.x+dx,y:v.y+dy,...(v.supportBounds?{supportBounds:freeze({...v.supportBounds,x:v.supportBounds.x+dx,y:v.supportBounds.y+dy})}:{})}):v);n++;continue;}
     if(!wrong&&!(loose(o)&&(ways.some(w=>hit(o,w))||BACKED.has(o.kind)&&away(o,plan.walls)>RULES.gap)))continue;
     let r=null;if(!wrong)r=seat(o,o.kind,o.id);else if(o.solid)for(let k=0;k<stock.length&&!r;k++)r=seat(o,stock[(G.hash('site219',seed,o.id)+k)%stock.length],o.id);
     if(!r&&!wrong)continue;next=next.flatMap(v=>v===o?r?[r]:[]:v.supportId===o.id?[]:[v]);n++;
    }
    // Pièce nue : quelques meubles d'usage, sans contenu, le long des murs.
    const most=room.hall?RULES.maxPerHall:RULES.maxPerRoom,count=room.hall?1:[...plan.objects,...next].filter(o=>o.solid!==false&&owns(room,o)).length,area=room.w*room.h,target=/circulation|couloir|palier|degagement/.test(plain(room.name))?0:Math.min(most,1+Math.floor(area/RULES.areaPerItem));
    for(let i=0,have=count;i<most*2&&have<target;i++){const h=G.hash('nu219',seed,p.id,z,ri,i),kind=stock[(h+i)%stock.length],at={x:room.x+room.w*(.12+.76*(h%997)/997),y:room.y+room.h*(.12+.76*((h>>>10)%991)/991),w:0,h:0};
     const r=seat(at,kind,p.id+':site219:'+z+':'+ri+':'+i);if(r){next=[...next,r];have++;n++;}}
    if(n&&(!check||valid(next))){interior=next;changed+=n;}
   });};
   pass(false);if(changed&&!valid(interior))pass(true);
  }
  // Clôture de jardin : les côtés rejoignent le fond.
  let outdoor=detail.outdoor;
  if(z===0){const back=outdoor.filter(o=>/:fence:0:[23]$/.test(o.id));
   outdoor=outdoor.map(o=>{const m=/:fence:0:([01])$/.exec(o.id);if(!m)return o;const end=back.find(b=>b.id.endsWith(m[1]==='0'?'2':'3'));if(!end)return o;const next={...o,h:end.y-o.y};
    return outdoor.some(b=>b!==o&&b.solid&&hit(next,b,-.001))||(p.outdoor||[]).some(b=>hit(next,b))?o:(changed++,freeze(next));});}
  return changed?freeze({...detail,interior:freeze(interior),outdoor:freeze(outdoor),siteDesign219:changed}):detail;
 }

 /* Sol roulé entre l'allée et chaque place de stationnement, en repère du lieu. */
 function apron(p){
  const out=[];for(const c of p.parking||[]){const q=G.local(p,c.x,c.y),a=(c.a||0)-(p.a||0),w=Math.abs(Math.cos(a))*c.w+Math.abs(Math.sin(a))*c.h,h=Math.abs(Math.sin(a))*c.w+Math.abs(Math.cos(a))*c.h,mid=p.w/2,pad=.4;
   if(q.y+h/2>0||Math.abs(q.x-mid)>RULES.apronReach)continue;const l=Math.min(q.x-w/2-pad,mid-1),r=Math.max(q.x+w/2+pad,mid+1);out.push({x:l,y:q.y-h/2-pad,w:r-l,h:h+pad*2,car:c.id});}
  return out;
 }
 return freeze({RULES,usageOf,fits,doors,doorway,arrange,refine,apron});
});
