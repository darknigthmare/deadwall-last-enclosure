const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../src/earth-data219.js'),S=require('../src/earth-source219.js');
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m} : ${a} au lieu de ${b}`);
// Petit encodeur de tuile vectorielle, pour des données d'essai lisibles.
const vi=n=>{const o=[];do{const b=n%128;n=Math.floor(n/128);o.push(n?b+128:b);}while(n);return o;},z=n=>n<0?-2*n-1:2*n;
const len=(f,b)=>[...vi(f*8+2),...vi(b.length),...b],int=(f,n)=>[...vi(f*8),...vi(n)],str=s=>[...Buffer.from(s)];
function tile(name,features){const keys=[],values=[],fs=[];
 for(const f of features){const tags=[];for(const[k,v]of Object.entries(f.tags||{})){if(!keys.includes(k))keys.push(k);const e=JSON.stringify(v);if(!values.includes(e))values.push(e);tags.push(keys.indexOf(k),values.indexOf(e));}
  const g=[];let x=0,y=0;for(const p of f.parts){g.push(9,z(p[0]-x),z(p[1]-y));x=p[0];y=p[1];g.push((p.length/2-1)*8+2);for(let i=2;i<p.length;i+=2){g.push(z(p[i]-x),z(p[i+1]-y));x=p[i];y=p[i+1];}if(f.type===3)g.push(15);}
  fs.push(...len(2,[...int(3,f.type),...len(2,tags.flatMap(vi)),...len(4,g.flatMap(vi))]));}
 return new Uint8Array(len(3,[...len(1,str(name)),...fs,...keys.flatMap(k=>len(3,str(k))),...values.flatMap(v=>{v=JSON.parse(v);return len(4,typeof v==='string'?len(1,str(v)):int(4,v));}),...int(5,4096),...int(15,2)]));}

test('un mètre du jeu vaut un mètre réel au refuge',()=>{
 for(const[lat,lon]of [[48.8584,2.2945],[-33.8568,151.2153],[64.1466,-21.9426],[0,0]]){
  const F=D.frame(lat,lon),step=1000/(D.RADIUS*Math.PI/180),n=F.toMetres(lat+step,lon),e=F.toMetres(lat,lon+step/Math.cos(lat*Math.PI/180));
  near(n.y,-1000,.2,'1 km au nord');near(n.x,0,1e-6,'cap au nord');near(e.x,1000,.01,'1 km à l’est');near(F.stretch(0),1,1e-12,'échelle au refuge');
  const p=F.toPlace(12345,-6789),b=F.toMetres(p.lat,p.lon);near(b.x,12345,1e-5,'aller-retour x');near(b.y,-6789,1e-5,'aller-retour y');}
 assert.throws(()=>D.frame(89,0));assert.throws(()=>D.frame(NaN,0));
});
test('la Terre se boucle à l’antiméridien',()=>{
 const F=D.frame(-17,179.99),p=F.toMetres(-17,-179.99);assert.ok(p.x>0&&p.x<3000);const t=F.tileAt(p.x,0,14);assert.equal(t.x,16384);assert.equal(D.wrap(14,t.x),0);assert.equal(D.wrap(14,-1),16383);
});
test('une tuile vectorielle rend tracés, trous et étiquettes',()=>{
 const bytes=tile('building',[{type:3,tags:{render_height:12,class:'été'},parts:[[0,0,100,0,100,100,0,100],[40,40,40,60,60,60,60,40]]}]),l=D.vector(bytes);
 assert.deepEqual(l.building.features[0].tags,{render_height:12,class:'été'});assert.equal(l.building.features[0].parts.length,2);
 const m=D.metres(l,{x:-10,y:5,size:4096}).building[0];assert.deepEqual([...m.parts[0]],[-10,5,90,5,90,105,-10,105,-10,5]);
 const hit=new Uint8Array(200*200);D.fill({x:-10,y:5,n:200},m.parts,i=>hit[i]=1);assert.equal(hit.reduce((a,b)=>a+b),100*100-20*20,'le trou reste vide');
 assert.deepEqual(D.vector(bytes,['water']),{});for(const cut of [5,20,bytes.length-3])assert.throws(()=>D.vector(bytes.subarray(0,cut)),/abîmée/);
});
test('des maisons groupées dans un même tracé redeviennent des maisons, chacune avec sa cour',()=>{
 const sq=(x,n)=>[x,0,x+n,0,x+n,n,x,n],hole=[12,2,12,4,14,4,14,2],m=D.metres(D.vector(tile('building',[{type:3,parts:[sq(0,8),sq(10,8),hole,sq(20,8)]}])),{x:0,y:0,size:4096}).building;
 assert.deepEqual(m.flatMap(D.split).map(f=>f.parts.length),[1,2,1]);
});
test('un tracé large couvre sa largeur réelle',()=>{
 const hit=new Uint8Array(100*100);D.stroke({x:0,y:0,n:100},[Float64Array.of(-20,50,120,50)],8,i=>hit[i]=1);let n=0;for(let y=0;y<100;y++)n+=hit[y*100+50];assert.equal(n,8);
});
test('altitude Terrarium',()=>{const h=D.heights(Uint8ClampedArray.of(128,0,0,255,146,200,128,255,127,246,0,255));assert.deepEqual([...h],[0,4808.5,-10]);});

function source(over={}){const calls=[];let live=0,peak=0;
 const map=tile('water',[{type:3,tags:{class:'lake'},parts:[[0,0,4096,0,4096,4096,0,4096]]}]);
 const api=S.create({wait:async()=>{},pixels:async()=>({size:2,data:Uint8ClampedArray.of(128,10,0,255,128,10,0,255,128,10,0,255,128,10,0,255)}),
  fetcher:async(url,o)=>{calls.push([url,o]);live++;peak=Math.max(peak,live);await new Promise(r=>setImmediate(r));live--;const r=over.reply?.(url,calls);if(r)return r;
   if(url.endsWith('/planet'))return{ok:true,status:200,json:async()=>({tiles:['https://tiles.openfreemap.org/planet/20260101_x/{z}/{x}/{y}.pbf']})};
   if(url.includes('nominatim'))return{ok:true,status:200,json:async()=>[{display_name:'Lyon',lat:'45.75',lon:'4.83'},{display_name:'faux',lat:'x',lon:'1'}]};
   return{ok:true,status:200,arrayBuffer:async()=>map.buffer.slice(0)};}});
 return{api,calls,peak:()=>peak};}
test('une zone réunit cartes et relief, quatre demandes au plus à la fois, sans jamais redemander',async()=>{
 const{api,calls,peak}=source(),F=D.frame(45,5),box={x:-2000,y:-2000,size:4000},a=await api.area(F,box);
 assert.equal(a.edition,'20260101_x');assert.ok(a.layers.water.length>=4);near(a.altitude(0,0),10,1e-6,'altitude');assert.ok(peak()<=4,'demandes simultanées '+peak());
 const n=calls.length;await api.area(F,box);assert.equal(calls.length,n);
 for(const[,o]of calls){assert.equal(o.credentials,'omit');assert.equal(o.referrerPolicy,'strict-origin');}
});
test('un service en panne est dit clairement, et un second essai repart',async()=>{
 let down=true;const{api}=source({reply:()=>down?{ok:false,status:503}:null}),F=D.frame(45,5),box={x:0,y:0,size:10};
 await assert.rejects(api.area(F,box),/injoignables \(réponse 503\)/);down=false;assert.ok((await api.area(F,box)).layers.water);
});
test('la recherche écarte les réponses sans coordonnées et ne répète pas une demande',async()=>{
 const{api,calls}=source();assert.deepEqual(await api.search(' Lyon '),[{name:'Lyon',lat:45.75,lon:4.83}]);await api.search('lyon');assert.equal(calls.length,1);assert.deepEqual(await api.search('  '),[]);
});
