'use strict';
// Vraie Terre à la première personne (docs/REAL_EARTH_219.md) : volumes exacts, hauteurs sans couture, horizon, eau relevée,
// meubles à leur place, marche selon le regard, et une vue qui ne change rien à la partie.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const town=require('./helpers/earth-town219.cjs'),{bootDocument134}=require('../scripts/qa-startup134.cjs');
const maps=town.source();let real;
Object.defineProperty(globalThis,'DeadwallEarthSource219',{configurable:true,get:()=>real,set:v=>{real={...v,create:()=>maps};}});
const{g}=bootDocument134();
const C=globalThis.DeadwallCore,V=C.EarthRules219.view,F=globalThis.DeadwallRegionFPS219,View=globalThis.DeadwallRegionView219,Region=globalThis.DeadwallEarthRegion219,G=globalThis.DeadwallFrontierGeometry;
const copy=v=>JSON.parse(JSON.stringify(v)),area=p=>{let s=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)s+=p[j]*p[i+1]-p[i]*p[j+1];return Math.abs(s)/2;};
let w;
test('surfaces : un contour troué se découpe en trapèzes de même aire, un carré coupe net',()=>{
 const outer=[0,0,20,3,17,18,4,14],hole=[6,6,6,9,11,9,11,6];let sum=0;F.trapezoids([outer,hole],(a,b,c,d,y0,y1)=>{sum+=((b-a)+(c-d))/2*(y1-y0);});
 assert.ok(Math.abs(sum-(area(outer)-15))<1e-6,String(sum));
 assert.ok(Math.abs(area(F.clip([0,0,10,0,10,10,0,10],2,3,30,30))-56)<1e-9);assert.equal(F.clip([0,0,1,0,1,1,0,1],5,5,9,9),null);
});
test('départ sur la ville d’essai',async()=>{
 const found=await g.earth219.inspect({lat:44.7236,lon:4.165,name:'Bourg d’essai'});assert.equal(await g.earth219.start(found,{difficulty:'standard'}),true);g.campaignIntro132?.skip?.();w=g.frontier.world();assert.ok(w);
});
test('fenêtre : maillage complet, reproductible, recentré seulement quand le joueur s’éloigne',()=>{
 const a=F.open(w,700,512),b=F.open(w,700,512),m=a.mesh;assert.equal(a.missing,0);assert.equal(m.data.length,m.kind.length*36);assert.equal(m.own.length,m.kind.length*18);
 assert.ok(m.data.every(Number.isFinite));assert.deepEqual(m.data,b.mesh.data);const M=C.MatterFps219Rules.matters;for(const k of ['asphalt','facade','grass'])assert.ok(m.kind.includes(M[k].id),k);
 assert.equal(F.near(a,700,512),true);assert.equal(F.near(a,700+V.hold/2+V.chunk,512),false);assert.equal(a.x%V.chunk,0);
 // Un vrai bâtiment plein monte exactement à sa hauteur.
 const c=w.canton?.(0,0)||w.cantonsIn(512,512,513,513)[0],s=c.fabric.buildings.find(q=>q.own&&!q.site&&q.parts[0][0]>a.x+70&&q.parts[0][0]<a.x+440&&q.parts[0][1]>a.y+70&&q.parts[0][1]<a.y+440);assert.ok(s);
 const p=s.parts[0],x=(Math.min(...p.filter((_,i)=>!(i%2)))+Math.max(...p.filter((_,i)=>!(i%2))))/2-a.x,y=(Math.min(...p.filter((_,i)=>i%2))+Math.max(...p.filter((_,i)=>i%2)))/2-a.y;let top=-1e9;
 for(let i=0;i<m.data.length;i+=6)if(Math.hypot(m.data[i]-x,m.data[i+1]-y)<Math.hypot(p[0]+c.bounds.x-a.x-x,p[1]+c.bounds.y-a.y-y)+1)top=Math.max(top,m.data[i+2]);assert.ok(Math.abs(top-a.height(x,y)-s.h)<1.2,top+' / '+(a.height(x,y)+s.h));
});
test('sol : même hauteur de part et d’autre d’un carreau et d’un canton, de niveau sous un lieu à fouiller',()=>{
 const a=F.open(w,1024,512);for(let y=20;y<500;y+=13)for(const x of [V.chunk,V.chunk*3,1024-a.x])assert.ok(Math.abs(a.height(x-.01,y)-a.height(x+.01,y))<.3,x+','+y);
 const p=w.nearPOI(512,512,500)[0];assert.ok(p);const z=F.open(w,p.x,p.y),h=z.height(p.x-z.x,p.y-z.y);for(const[u,v]of [[.5,.5],[p.w-.5,.5],[.5,p.h-.5],[p.w-.5,p.h-.5]]){const q=G.global(p,u,v);assert.equal(z.height(q.x-z.x,q.y-z.y),h);}
});
test('horizon : relief au bon endroit, eau, ville et neige, sans trou jusqu’à plus de vingt kilomètres',()=>{
 const R=C.EarthRules219.horizon,box=Region.boxOf(0,0),alt=(x,y)=>300+x/10+Math.max(0,y)/5,sq=(x,y,s)=>[Float64Array.of(x,y,x+s,y,x+s,y+s,x,y+s,x,y)];
 const h=Region.horizon({altitude:alt,layers:{water:[{type:3,tags:{class:'lake'},parts:sq(5000,0,3000)}],landuse:[{type:3,tags:{class:'residential'},parts:sq(-9000,0,3000)}],landcover:[{type:3,tags:{class:'ice'},parts:sq(0,-15000,3000)}]}},0,0,45);
 const at=(x,y)=>[Math.round((x-h.x0)/h.step),Math.round((y-h.y0)/h.step)],[i,j]=at(512+2560,512);assert.ok(Math.abs(h.heights[j*(h.n+1)+i]-alt(h.x0+i*h.step+box.x,h.y0+j*h.step+box.y))<=.5);assert.ok(Math.abs(h.heights[j*(h.n+1)+i]-556)<=36);
 const soil=(x,y)=>{const[a,b]=at(x+512,y+512);return h.soil[b*h.n+a];};assert.equal(soil(6500,1500),Region.FAR.water);assert.equal(soil(-7500,1500),Region.FAR.town);assert.equal(soil(1500,-13500),Region.FAR.ice);assert.ok(h.snow>2500&&h.snow<3200);
 const a=F.open(w,700,512,h),half=V.window/2+V.rings.reduce((n,r)=>n+r[1],0);let reach=0;for(let k=0;k<a.mesh.data.length;k+=6)reach=Math.max(reach,Math.abs(a.mesh.data[k]-V.window/2));assert.equal(reach,half);assert.ok(half>20000);assert.ok(half<=R.reach-R.hold/2+512);
 let hole=V.window;for(const[k,[s,grow]]of V.rings.entries()){assert.equal(hole%s,0,'trou de la couronne '+k);assert.equal(grow%s,0);hole+=2*grow;}
});
test('façades : manière de bâtir du lieu, bornes sûres, volumes superposés sans façade disputée',()=>{
 const City=globalThis.DeadwallEarthCity219,Art=globalThis.DeadwallEarthArt219,R=C.EarthRules219.manners,BAY=C.MatterFps219Rules.bay,id=(lat,lon)=>City.manner(lat,lon).id;
 assert.deepEqual([id(48.85,2.34),id(40.74,-73.99),id(51.51,-.13),id(31.63,-7.99),id(35.69,139.7),id(-34.6,-58.4),id(55.75,37.6),id(-33.9,151.2)],[1,2,2,3,5,1,0,0]);
 for(let lat=-85;lat<=85;lat+=5)for(let lon=-180;lon<=180;lon+=5)assert.ok(City.manner(lat,lon));
 // Repère des baies : la largeur reste lisible sous la manière de bâtir.
 const a=F.open(w,700,512).mesh,M=C.MatterFps219Rules.matters.facade.id,seen=new Set();for(let i=0;i<a.kind.length;i++)if(a.kind[i]===M){const z=a.own[i*18+2],way=Math.floor(z/BAY)-1,wide=z-(way+1)*BAY;seen.add(way);assert.ok(wide>0&&wide<BAY);}
 assert.deepEqual([...seen],[id(44.7236,4.165)]);assert.equal(Art.mannerOf(1),null,'autre graine : manière inconnue');
 const box=(x,y,s,h,key)=>Art.solid([[x,y,x+s,y,x+s,y+s,x,y+s]],h,key,R.list[0]),low=box(2,2,10,6,1),tall=box(0,0,20,30,2),part=box(0,0,8,60,3),alone=box(100,0,10,9,4),list=F.nested([low,tall,part,alone]);
 assert.deepEqual(list.map(s=>s.key),[2,3,4],'le volume caché disparaît');assert.ok(part.proud>(tall.proud||0));assert.equal(alone.proud,undefined);
 const trio=[box(5,0,10,30,9),box(0,0,10,10,7),box(2,-3,10,20,8)];F.nested(trio);assert.equal(new Set(trio.map(s=>s.proud||0)).size,3,'trois volumes, trois plans');
 const twin=F.nested([box(0,0,10,9,5),box(0,0,10,9,6)]);assert.equal(twin.length,1,'un doublon exact ne se dessine qu’une fois');
});
test('lumière d’une rue en biais : le champ suit la vraie forme des murs, l’herbe reste au sol, l’œil s’adapte à l’ombre',()=>{
 const L=globalThis.DeadwallLumenFPS219,M=C.MatterFps219Rules.matters,data=[],kind=[],quad=(a,b,c,d,t,m)=>{for(const p of [a,b,c,a,c,d])data.push(...p,...t);kind.push(m);},green=[.25,.3,.16];
 quad([0,0,0],[128,0,0],[128,128,0],[0,128,0],green,M.grass.id);
 // Deux immeubles de 20 m le long d'une rue à 45° : le mur traverse la diagonale, le toit reste d'un côté.
 quad([20,0,0],[128,108,0],[128,108,20],[20,0,20],[.5,.5,.5],M.facade.id);quad([20,0,20],[128,108,20],[128,0,20],[20,0,20],green,M.slate.id);
 quad([0,20,0],[108,128,0],[108,128,20],[0,20,20],[.5,.5,.5],M.facade.id);quad([0,20,20],[108,128,20],[0,128,20],[0,20,20],green,M.slate.id);
 const relief={data:Float32Array.from(data),kind:Uint8Array.from(kind),length:data.length},f=L.buildField([],relief,[0,0]),at=(x,y)=>f.top[y*128+x];
 for(const k of [30,64,100])assert.equal(at(k,k),0,'la rue reste ouverte');assert.equal(at(100,20),20);assert.equal(at(20,100),20);
 assert.equal(f.soil[64*128+64],f.soil[70*128+70]);assert.notEqual(f.soil[64*128+64],f.soil[20*128+100],'pas d’herbe sur un toit vert');
 const street=L.openAt(f,64,64,1.7),plain=L.openAt(L.buildField([],{data:relief.data.slice(0,36),kind:relief.kind.slice(0,1),length:36},[0,0]),64,64,1.7);assert.equal(plain,1);assert.ok(street<.6&&street>.1,String(street));
 const A=C.Atmosphere219Rules.fps.adapt;assert.equal(L.adaptOf(plain,1),1);assert.ok(L.adaptOf(street,1)>1&&L.adaptOf(0,1)===A.gain);assert.equal(L.adaptOf(0,0),1,'la nuit ne change pas');
});
test('sommets : nommés avec leur vraie altitude, au plus haut de chaque massif, jamais à travers un relief ou une façade',()=>{
 const R=C.EarthRules219.horizon,box=Region.boxOf(0,0),peak=(x,y,name,ele,cls='peak')=>({type:1,tags:{class:cls,name,...(ele?{ele}:{})},parts:[Float64Array.of(x+box.x,y+box.y)]});
 // Plateau de 1 500 m au nord, un autre de 900 m à l’est, plaine ailleurs ; les sommets sont au bord.
 const alt=(x,y)=>y<box.y-4000&&y>box.y-7000?1500:y<=box.y-9000?1600:x>box.x+6000?900:60;
 const at=list=>Region.horizon({altitude:alt,layers:{mountain_peak:list}},0,0,45);
 const h=at([peak(6250,512,'mont de l’Est',900),peak(6500,512,'voisin',850),peak(512,-12000,'caché',1600),peak(512,-4250,'crête',1500,'volcano'),peak(8000,3000,'col',700,'saddle'),peak(8000,-2000,'sans altitude'),peak(90000,0,'hors carte',5000)]);
 assert.deepEqual(h.peaks.map(p=>[p[2],p[3]]),[['Caché',1600],['Crête',1500],['Mont de l’Est',900]]);assert.equal(at([]).peaks.length,0);
 const blank={cantonsIn:()=>[]},eye={x:512,y:512,z:62},seen=F.summits(blank,h,eye);assert.deepEqual(seen.map(p=>p.name),['Crête','Mont de l’Est'],'le plus dressé d’abord, le second rang caché');assert.ok(Math.abs(seen[0].d-4762)<1);assert.deepEqual(F.summits(blank,null,eye),[]);
 // Contre une façade, tout ce qui est derrière disparaît ; en hauteur, non.
 const c=w.cantonsIn(512,512,513,513)[0],b=c.fabric.buildings.find(q=>q.own&&!q.site),q=b.parts[0],X=Math.min(...q.filter((_,i)=>!(i%2)))+c.bounds.x,Y=(Math.min(...q.filter((_,i)=>i%2))+Math.max(...q.filter((_,i)=>i%2)))/2+c.bounds.y,ground=F.heightAt(w,X-3,Y),names=z=>F.summits(w,h,{x:X-3,y:Y,z}).map(p=>p.name);
 assert.ok(!names(ground+1.7).includes('Mont de l’Est'));assert.ok(names(ground+80).includes('Mont de l’Est'));
});
test('noms relevés : lieux-dits, eaux et sommets du seul canton, français d’abord, sans doublon',()=>{
 const pt=(cls,tags,x,y)=>({type:1,tags:{class:cls,...tags},parts:[Float64Array.of(x-512,y-512)]}),line=(tags,...p)=>({type:2,tags,parts:[Float64Array.from(p,v=>v-512)]});
 const names=Region.survey({altitude:()=>100,layers:{place:[pt('hamlet',{name:'les Prés'},100,100),pt('city',{name:'Genf','name:fr':'Genève'},300,300),pt('state',{name:'Région'},310,310),pt('hamlet',{name:'Dehors'},1100,10)],water_name:[pt('lake',{name:'Lac Noir'},500,500)],waterway:[line({class:'river',name:'L’Arve'},0,700,400,700,900,700),line({class:'river',name:'L’Arve'},0,710,400,710),line({class:'river',name:'Souterraine',brunnel:'tunnel'},0,720,400,720)],mountain_peak:[pt('peak',{name:'mont Test',ele:1234},600,600),pt('cliff',{name:'Paroi'},610,610)]}},0,0).marks;
 assert.deepEqual(names,[[2,6000,6000,'Mont Test',1234],[0,3000,3000,'Genève'],[0,1000,1000,'Les Prés'],[1,5000,5000,'Lac Noir'],[1,4000,7000,'L’Arve']]);
 // Un relevé gardé d'avant les noms reste lisible.
 const p=Region.survey({altitude:()=>100,layers:{}},0,0),old={...p};delete old.marks;assert.deepEqual([...Region.canton(old,5).fabric.marks],[]);assert.equal(Region.canton(old,5).digest,Region.canton(p,5).digest);
});
test('eau relevée : elle arrête, se mesure depuis la berge et porte son nom ; un lac est plan',()=>{
 const S=1024,W=Region.WET,wet=new Set();let c=null;for(let y=-1;y<=1&&!c;y++)for(let x=-1;x<=1&&!c;x++){const q=w.cantonsIn(x*S+500,y*S+500,x*S+501,y*S+501)[0];if(q?.fabric.raster.some(v=>v&W))c=q;}assert.ok(c,'la ville d’essai a une rivière');
 const f=c.fabric,i=f.raster.findIndex(v=>v&W),x=c.bounds.x+(i%f.size+.5)*f.cell,y=c.bounds.y+(Math.floor(i/f.size)+.5)*f.cell,q=Region.waterAt(c,x,y);assert.equal(q.water,true);assert.equal(q.distance,0);assert.ok(q.shore>0);assert.ok(['river','lake','sea'].includes(q.kind));assert.equal(w.waterBlocked(x,y,0),true);
 const live=globalThis.DeadwallOpenLife217.water(w,x,y);assert.equal(live.water,true);assert.equal(live.kind,q.kind);
 let dry=0;for(let k=0;k<f.raster.length;k+=997)if(!(f.raster[k]&W)){const u=c.bounds.x+(k%f.size+.5)*f.cell,v=c.bounds.y+(Math.floor(k/f.size)+.5)*f.cell,r=Region.waterAt(c,u,v);assert.equal(r.water,false);assert.ok(r.distance>0);dry++;}assert.ok(dry>10);wet.add(q.kind);
});
// Rivière de 160 m à cheval sur deux cantons (x = 512), quais à 60 et 66 m, pont relevé en trois tronçons et un doublon de bord de tuile.
const line=(tags,...p)=>({type:2,tags,parts:[Float64Array.from(p)]}),spanned=box=>({edition:'essai',box,altitude:(x,y)=>x<420?60:x>580?66:55,pixel:2,layers:{water:[{type:3,tags:{class:'river'},parts:[Float64Array.of(420,-600,580,-600,580,600,420,600,420,-600)]}],
 transportation:[line({class:'primary'},200,100,390,100),line({class:'primary',brunnel:'bridge'},390,100,470,100),line({class:'secondary',brunnel:'bridge'},530.3,100,610,100),line({class:'primary',brunnel:'bridge'},470,100,530,100),line({class:'primary',brunnel:'bridge'},500,100,520,100),line({class:'primary'},610,100,800,100),
  line({class:'rail',brunnel:'bridge'},390,300,610,300),line({class:'minor'},300,-100,300,200),line({class:'primary',brunnel:'bridge'},250,0,350,0)]}});
const bridged=(climate='temperate')=>{const wide=spanned({x:-1024,y:-1024,size:3072}),cs=[0,1].map(cx=>Region.canton(Region.survey(spanned(Region.boxOf(cx,0)),cx,0,climate,wide),7));return{cs,world:{seed:7,home:{x:512,y:512},cantonsIn:(x0,y0,x1,y1)=>cs.filter(c=>x1>c.bounds.x&&y1>c.bounds.y&&x0<c.bounds.x+c.bounds.w&&y0<c.bounds.y+c.bounds.h)}};};
test('ponts : un ouvrage de rive à rive, raccordé à la couture des cantons, l’eau dessous',()=>{
 const all=Region.chains(spanned({x:0,y:0,size:1}).layers.transportation);assert.equal(all.length,3,'trois tronçons et leur doublon ne font qu’un pont');assert.ok(Math.abs(Math.max(...all.filter(c=>c.kind===1).map(c=>c.l))-220)<1);
 const{cs,world}=bridged(),[a,b]=cs,X=a.bounds.x,Y=a.bounds.y,at=(x,y)=>F.deckAt(world,X+512+x,Y+512+y);assert.equal(a.fabric.decks.length,3);assert.equal(b.fabric.decks.length,2);
 assert.ok(Math.abs(at(392,100)-60)<1.5&&Math.abs(at(608,100)-66)<1.5,'le tablier part de chaque quai');for(let x=392;x<610;x+=4)assert.ok(at(x,100)>=59.5,'jamais dans le creux : '+x);
 assert.ok(Math.abs(at(511.9,100)-at(512.1,100))<.15,'même hauteur de part et d’autre');assert.ok(Math.abs(at(511.9,300)-at(512.1,300))<.15,'voie ferrée comprise');assert.equal(at(450,140),null);
 const cell=(c,x,y)=>c.fabric.raster[Math.floor((Y+512+y-c.bounds.y)/2)*c.fabric.size+Math.floor((X+512+x-c.bounds.x)/2)];
 assert.equal(cell(a,450,100)&Region.UNDER,Region.UNDER);assert.equal(cell(a,450,100)&Region.WALK,0,'on passe le pont');assert.equal(cell(a,450,140)&Region.WALK,Region.WET,'l’eau arrête à côté');
 // Le lit et la nappe passent sous l'ouvrage, sans digue.
 assert.ok(at(450,100)-F.heightAt(world,X+512+450,Y+512+100)>3);
});
test('ponts : on passe dessus par la rive, dessous sans y être porté ; piles et garde-corps, aucune face suspendue dans le champ de lumière',()=>{
 const{cs,world}=bridged(),X=cs[0].bounds.x+512,Y=cs[0].bounds.y+512,win=F.open(world,X+440,Y+100),h=(x,y)=>win.height(X+x-win.x,Y+y-win.y)+win.base,walk=(x,y)=>win.stand(X+x-win.x,Y+y-win.y);
 for(let x=380;x<=450;x+=2)walk(x,100);assert.ok(Math.abs(h(450,100)-F.deckAt(world,X+450,Y+100))<.05,'sur le tablier');
 // Pont au-dessus d'une rue sur terre ferme : de la rue on reste au sol, du pont on reste dessus.
 const land=()=>{const p=spanned({x:-1024,y:-1024,size:3072});p.altitude=(x,y)=>Math.abs(x-300)<40?50:60;const c=Region.canton(Region.survey(p,0,0,'temperate'),7);return{seed:7,home:{x:512,y:512},cantonsIn:(x0,y0)=>x0>=c.bounds.x&&x0<c.bounds.x+1024&&y0>=c.bounds.y&&y0<c.bounds.y+1024?[c]:[]};},w2=land(),v=F.open(w2,X+300,Y),go=(x,y)=>v.stand(X+x-v.x,Y+y-v.y),z=(x,y)=>v.height(X+x-v.x,Y+y-v.y)+v.base;
 for(let y=-40;y<=0;y+=2)go(300,y);assert.ok(z(300,0)<52,'dessous');for(let y=0;y<=40;y+=2)go(300,y);for(let x=235;x<=300;x+=2)go(x,0);assert.ok(z(300,0)>59,'dessus');
 const m=win.mesh,M=C.MatterFps219Rules.matters;assert.equal(m.hung.length,m.kind.length);let hung=0,low=Infinity,rail=-Infinity;const deck=F.deckAt(world,X+450,Y+100);
 for(let i=0;i<m.kind.length;i++){if(!m.hung[i])continue;hung++;for(let k=0;k<6;k++){const x=m.data[i*36+k*6]+win.x-X,y=m.data[i*36+k*6+1]+win.y-Y,z0=m.data[i*36+k*6+2]+win.base;if(m.kind[i]===M.concrete.id&&Math.abs(x-450)<20&&Math.abs(y-100)<8){low=Math.min(low,z0);rail=Math.max(rail,z0);}}}
 assert.ok(hung>50);assert.ok(low<56,'les piles touchent le lit : '+low);assert.ok(rail>deck+.7,'garde-corps');
 const ox=Math.round(X+440-win.x)-60,oy=Math.round(Y+100-win.y)-60,field=hung=>globalThis.DeadwallLumenFPS219.buildField([],{data:m.data,kind:m.kind,hung,length:m.data.length},[ox,oy]),flat=field(m.hung),bare=field(null);const N=Math.sqrt(flat.top.length),i=Math.round(Y+100-win.y-oy)*N+Math.round(X+440-win.x-ox);assert.ok(bare.top[i]-flat.top[i]>3,'le champ garde l’eau sous le tablier');
});
test('berge : le sol rejoint l’eau au vrai bord de la carte, sans marche ni fausse rive en pleine eau',()=>{
 const a=spanned({x:-512,y:-512,size:1024});a.layers.waterway=[line({class:'river'},500,-600,500,600)];const c=Region.canton(Region.survey(a,0,0,'temperate'),7),v={seed:7,home:{x:512,y:512},cantonsIn:(x,y)=>x>=c.bounds.x&&x<c.bounds.x+1024&&y>=c.bounds.y&&y<c.bounds.y+1024?[c]:[]},win=F.open(v,932,300),h=x=>win.height(x-win.x,300-win.y),far=h(926)-h(931.9);
 assert.ok(far>0,'la rive descend');let last=Infinity;for(let x=928;x<=932;x+=.5){assert.ok(h(x)<=last+1e-6);assert.ok(last===Infinity||last-h(x)<1.2,'sans marche');last=h(x);}
 const m=win.mesh,M=C.MatterFps219Rules.matters;let water=-Infinity,bed=-Infinity;for(let i=0;i<m.kind.length;i++){if(m.hung[i])continue;for(let k=0;k<6;k++){const x=m.data[i*36+k*6]+win.x,y=m.data[i*36+k*6+1]+win.y,z=m.data[i*36+k*6+2];if(x<950||x>1010||y<200||y>420)continue;if(m.kind[i]===M.plain.id)water=Math.max(water,z);else bed=Math.max(bed,z);}}
 assert.ok(water>-Infinity&&bed<water,'rien n’affleure au milieu : '+bed+' / '+water);
});
test('ponts : campagne sans climat inchangée, relevé reproductible',()=>{
 const wide=spanned({x:-1024,y:-1024,size:3072}),old=Region.survey(spanned(Region.boxOf(0,0)),0,0,null,wide);assert.equal('decks'in old,false);const c=Region.canton(old,7);assert.equal(c.fabric.raster.some(v=>v&Region.UNDER),false);assert.equal(c.fabric.decks.length,0);
 assert.deepEqual(Region.survey(wide,0,0,'temperate',wide),Region.survey(wide,0,0,'temperate',wide));assert.equal(Region.spans(wide,0,0),true);assert.equal(Region.spans(wide,-1,0),false);
});
test('meubles : même emprise que l’obstacle de la partie, jamais plus haut que l’étage',()=>{
 for(const kind of ['desk','shelf','bed','sofa','crate','fridge','machine','inconnu'])for(const[W,H]of [[2,1],[1,2]]){let n=0;View.furniture({id:'a',kind,x:3,y:4,w:W,h:H,left:5},(x,y,z,a,b,d)=>{n++;assert.ok(x>=3-1e-9&&y>=4-1e-9&&x+a<=3+W+1e-9&&y+b<=4+H+1e-9,kind);assert.ok(z>=0&&z+d<=V.wall,kind);assert.ok(a>0&&b>0&&d>0);});assert.ok(n>0);}
});
test('vue : lecture seule, marche selon le regard, et retour propre sans WebGL',()=>{
 const V3=g.regionView219;assert.ok(V3);assert.equal(V3.active(),false);assert.equal(V3.steer(0,-1),null,'vue du dessus : touches inchangées');assert.equal(V3.set(true),false,'refusée depuis la cité');
 const spot=(()=>{for(let r=130;r<400;r+=5)for(let k=0;k<6.28;k+=.2){const x=w.home.x+Math.cos(k)*r,y=w.home.y+Math.sin(k)*r;if(!w.blocked(x,y,.6,0))return{x,y};}})();
 const d=copy(g.serialize());Object.assign(d.frontier,{active:true,x:spot.x,y:spot.y,anchor:{x:g.player.x,y:g.player.y}});assert.notEqual(g.restoreSave(d),false);assert.equal(g.frontier.active(),true);
 const state=()=>JSON.stringify({...g.serialize(),timestamp:0}),before=state(),s=V3.scene.read({yaw:.4,pitch:0});assert.ok(state()===before,'peindre ne change pas la partie');
 const f=s.facade;assert.ok(f.region219.boxes.length>0);assert.ok(f.world.nodes.every(n=>Number.isInteger(n.id)&&n.species219!==undefined));assert.equal(f.world.terrain217.tiles,V.window);assert.ok(Math.abs(s.eye.z-s.win.height(s.eye.x,s.eye.y)-V.eye.stand)<.7);
 assert.equal(V3.set(true),false,'sans WebGL, la vue du dessus reste');assert.equal(V3.active(),false);
 for(const file of ['region-fps219.js','region-view219.js'])assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'../src',file),'utf8'),/Math\.random|\.random\b|setTimeout|setInterval|Date\.now|localStorage/);
});
