'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),A=require('../src/atmosphere219.js'),X=require('../src/weather193.js'),L=require('../src/lumen-fps219.js'),Sky=require('../src/sky-scene219.js'),Render=require('../src/vertical-citadel175-render.js');
require('../src/display-quality153.js');
const ROOT=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8'),R=C.Atmosphere219Rules,SEED=17117;
const at=o=>A.sample({seed:SEED,elapsed:20,dayClock:.5,rain:0,fronts:true,...o});

test('219 ciel : le même instant redonne le même ciel, avec des valeurs finies à toute heure',()=>{
 for(let i=0;i<400;i++){const input={elapsed:i*61.7,dayClock:i/400,rain:(i%11)/10,fronts:i%3>0},a=at(input),b=at(input);assert.deepEqual(a,b);
  for(const v of [...a.sun,...a.direct,...a.ambient,...a.drift,a.cover,a.wet,a.fog,a.golden,a.mist,a.stars,a.flash])assert.ok(Number.isFinite(v)&&(v>=0||a.sun.includes(v)||a.drift.includes(v)),'valeur '+v);
  assert.ok(Math.abs(Math.hypot(...a.light)-1)<1e-9);assert.ok(a.light[2]>=-1e-9,'la lumière vient toujours du ciel');assert.ok(a.cover<=1&&a.wet<=1&&a.day<=1);}
});
test('219 ciel : lever à l’est, midi au sud, coucher à l’ouest ; la lumière s’annule quand soleil et lune se relaient',()=>{
 assert.ok(at({dayClock:.3}).sun[0]>.8);assert.ok(at({dayClock:.7}).sun[0]<-.8);const noon=at({dayClock:.5});assert.ok(noon.sun[2]>.8&&noon.sun[1]>0&&Math.abs(noon.sun[0])<1e-9);
 for(const c of [.25,.75])for(const e of [-1e-4,1e-4])assert.ok(at({dayClock:c+e}).direct[0]<.02,'pas de saut à l’horizon');
 const low=at({dayClock:.28}).direct;assert.ok(low[0]>low[2]*1.5,'soleil bas : lumière chaude');
 // Même jour que la simulation : clair quand `daylight()` est haut, sombre quand il est au plancher.
 const daylight=c=>C.clamp(.5+Math.sin(c*Math.PI*2-Math.PI/2)*.62,.08,1);for(let i=0;i<50;i++){const c=i/50,d=daylight(c);if(d>.8)assert.equal(at({dayClock:c}).day,1);if(d<.2)assert.ok(at({dayClock:c}).day<.05);}
});
test('219 nuages : la part de carte couverte est la couverture annoncée, la carte est périodique et propre à la graine',()=>{
 const map=A.cloudMap(SEED);assert.equal(map.length,R.map.size**2);assert.equal(A.cloudMap(SEED),map,'une seule carte par graine');assert.notDeepEqual([...A.cloudMap(42).slice(0,64)],[...map.slice(0,64)]);
 for(const cover of [.25,.5,.8]){let sum=0,n=0;for(let y=0;y<R.map.metres;y+=16)for(let x=0;x<R.map.metres;x+=16){sum+=A.opacity(A.mapAt(map,x,y),cover);n++;}assert.ok(Math.abs(sum/n-cover)<.03,cover+' : '+sum/n);}
 for(const [x,y] of [[0,0],[13.7,900],[-55,2047]])assert.ok(Math.abs(A.mapAt(map,x,y)-A.mapAt(map,x+R.map.metres,y-R.map.metres))<1e-9);
});
test('219 météo : nuages, vent et sol mouillé suivent les fronts existants, sans saut ; jamais de pluie d’un ciel clair',()=>{
 const F=C.Weather193Rules.frontSeconds;let previous=null;
 for(let t=0;t<F*12;t+=1){const a=at({elapsed:t});if(previous){assert.ok(Math.abs(a.cover-previous.cover)<.03,'couverture continue à '+t);assert.ok(Math.hypot(a.drift[0]-previous.drift[0],a.drift[1]-previous.drift[1])<20,'dérive continue à '+t);}previous=a;assert.equal(a.front,X.sample(SEED,t).id);}
 for(const fronts of [true,false])for(let r=.05;r<=1;r+=.05)assert.ok(at({rain:r,fronts}).cover>=.5);
 assert.ok(at({rain:.95,fronts:false}).cover>.95);assert.equal(at({rain:0,elapsed:20}).wet,0);assert.equal(at({rain:.9}).wet,1);
 // Le sol sèche après un front pluvieux au lieu de redevenir sec d'un coup.
 let index=1;while(!(X.front(SEED,index-1).rain>.6&&X.front(SEED,index).rain<.1)&&index<4000)index++;assert.ok(index<4000);
 const wet=s=>at({elapsed:index*F+s}).wet;assert.ok(wet(5)>.5&&wet(5)>wet(60)&&wet(60)>wet(140));assert.equal(wet(R.wet.drySeconds),0);
});
test('219 éclairs : forte averse seulement, au plus un par fenêtre, jamais en animations réduites',()=>{
 const flashes=o=>{let starts=0,on=false,max=0;const per=new Map();for(let t=0;t<900;t+=.05){const f=at({elapsed:t,...o}).flash;max=Math.max(max,f);if(f>0&&!on){starts++;const w=Math.floor(t/R.lightning.window);per.set(w,(per.get(w)||0)+1);}on=f>0;}return{starts,max,most:Math.max(0,...per.values())};};
 const storm=flashes({rain:.95});assert.ok(storm.starts>10&&storm.starts<70);assert.equal(storm.most,1);assert.ok(storm.max<=R.lightning.strength);
 assert.equal(flashes({rain:.6}).starts,0);assert.equal(flashes({rain:.95,reducedMotion:true}).starts,0);
});
test('219 nuit noire : ni lune, ni étoiles, ni ombre portée',()=>{const a=at({dayClock:0,blackout:true});assert.deepEqual(a.direct,[0,0,0]);assert.equal(a.stars,0);assert.equal(Sky.castStrength(a),0);assert.ok(at({dayClock:0}).direct[2]>0);});

test('219 champ de hauteur : boîtes et relief relevés au bon mètre, petits rebords ignorés',()=>{
 const boxes=[{box:{x:0,y:0,z:-.2,w:200,h:200,d:.2},tint:[.27,.31,.23]},{box:{x:70,y:80,z:0,w:6,h:4,d:9},tint:[1,0,0]},{box:{x:90,y:90,z:0,w:.2,h:8,d:30},tint:[0,0,1]}];
 const f=L.buildField(boxes,null,[36,36]),N=C.Atmosphere219Rules.fps.window,cell=(x,y)=>{const i=((y-36)*N+(x-36))*4;return{h:f.data[i+3]/255*f.span+f.min,r:f.data[i]};};
 assert.ok(Math.abs(cell(72,82).h-9)<.1);assert.equal(cell(72,82).r,255);assert.ok(Math.abs(cell(60,60).h)<.1);assert.ok(Math.abs(cell(90,92).h)<.1);assert.ok(Math.abs(cell(76,82).h)<.1,'bord droit exclu');
});
// Relief synthétique : un quadrilatère par case, comme le maillage de `terrain-fps217.js`.
function relief(size){const out=[];for(let y=0;y<size;y+=4)for(let x=0;x<size;x+=4){const z=x>=size/2?4:0;for(const [a,b] of [[0,0],[4,0],[4,4],[0,0],[4,4],[0,4]])out.push(x+a,y+b,z,.3,.3,.2);}const data=Float32Array.from(out);return{data,length:data.length,vertices:data.length/6};}
test('219 diffusion du relief : carrés du plus proche au plus lointain, aucun triangle perdu ni changé',()=>{
 const r=relief(192),eye={x:100,y:90,z:12},c=L.chunkRelief(r,eye);assert.equal(c.vertices,r.vertices);assert.equal(c.chunks.reduce((n,k)=>n+k.count,0),r.vertices);
 let last=-1,first=0;for(const k of c.chunks){const d=Math.hypot(k.x-eye.x,k.y-eye.y);assert.ok(d>=last);last=d;assert.equal(k.first,first);first+=k.count;}
 const quads=d=>{const s=[];for(let i=0;i<d.length;i+=36)s.push(d.slice(i,i+36).join());return s.sort();};assert.deepEqual(quads(c.data),quads(r.data));
 // Champ de vision : un carré qui contient un point visible n'est jamais écarté.
 let culled=0;for(let k=0;k<16;k++){const yaw=k*Math.PI/8,pitch=-.2,aspect=16/9;for(const q of c.chunks){const keep=L.inView(q,eye,yaw,pitch,aspect);if(!keep)culled++;
   for(let i=q.first*6;i<(q.first+q.count)*6;i+=6){const dx=c.data[i]-eye.x,dy=c.data[i+1]-eye.y,dz=c.data[i+2]-eye.z,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),z=dx*cy*cp+dy*sy*cp+dz*sp,x=(-dx*sy+dy*cy)*1.3/aspect,u=(-(dx*cy+dy*sy)*sp+dz*cp)*1.3;if(z>0&&Math.abs(x)<z&&Math.abs(u)<z)assert.ok(keep);}}}
 assert.ok(culled>c.chunks.length*4,'des carrés hors champ sont écartés');
});
test('219 niveaux de détail : moins de boîtes avec la distance, modèle fixe par gisement',()=>{
 const D=R.fps.detail;for(const type of ['wood','stone']){const n={id:471,type},count=d=>L.nodeBoxes(n,10,20,3,d).length;assert.ok(count(5)>count(D.far-1)||type==='stone');assert.ok(count(D.far-1)>=count(D.far+1));assert.equal(count(D.far+1),1);
  assert.deepEqual(L.nodeBoxes(n,10,20,3,5),L.nodeBoxes(n,10,20,3,5));for(const {box}of L.nodeBoxes(n,10,20,3,5)){assert.ok(box.z>=3&&box.w>0&&box.h>0&&box.d>0);assert.ok(Math.abs(box.x+box.w/2-10)<1.5&&Math.abs(box.y+box.h/2-20)<1.5);}}
});

// Carte graphique simulée : enregistre les appels, vérifie qu'aucune texture n'est lue pendant qu'elle est écrite.
function fakeGL({derivatives=true,renderer='GPU',fail=null}={}){
 const calls=[],live=new Set();let id=0,unit=0,bound={},target=null,feedback=0;const make=kind=>()=>{const o={kind,id:++id};live.add(o);return o;},drop=o=>{live.delete(o);};
 const own={calls,live,get feedback(){return feedback;},createTexture:make('t'),createFramebuffer:make('f'),createRenderbuffer:make('r'),createBuffer:make('b'),createProgram:make('p'),createShader:make('s'),
  deleteTexture:drop,deleteFramebuffer:drop,deleteRenderbuffer:drop,deleteBuffer:drop,deleteProgram:drop,deleteShader:drop,TEXTURE0:1000,TEXTURE_2D:'tex',FRAMEBUFFER:'fb',FRAMEBUFFER_COMPLETE:1,MAX_TEXTURE_IMAGE_UNITS:'units',RENDERER:'renderer',
  getExtension:n=>n==='OES_standard_derivatives'?(derivatives?{}:null):null,getParameter:n=>n==='units'?16:renderer,getShaderPrecisionFormat:()=>({precision:23}),getShaderParameter:()=>true,getProgramParameter:()=>fail!=='link',getShaderInfoLog:()=>'',getProgramInfoLog:()=>'',
  getAttribLocation:(_,n)=>n==='color'?1:0,getUniformLocation:(_,n)=>({n}),checkFramebufferStatus:()=>1,isContextLost:()=>false,activeTexture:u=>{unit=u-1000;},bindTexture:(_,t)=>{bound[unit]=t;},bindFramebuffer:(_,f)=>{target=f;},framebufferTexture2D:(_,__,___,t)=>{if(target)target.texture=t;},
  useProgram:()=>{bound={};},drawArrays:(...a)=>{if(target?.texture&&Object.values(bound).includes(target.texture))feedback++;calls.push(['drawArrays',...a]);if(fail==='draw')throw Error('tracé refusé');}};
 return new Proxy(own,{get:(o,k)=>k in o?o[k]:typeof k==='string'&&/^[A-Z0-9_]+$/.test(k)?k:(...a)=>{calls.push([k,...a]);}});
}
const game=()=>({elapsed:20,dayClock:.45,weather:.5,paused:false,settings:{},world:{seed:SEED},weather193:{active:()=>true},nightwatch:{isBlackout:()=>false,sources:()=>[{id:1,x:3200,y:3200,r:200,angle:0,half:Math.PI},{id:'ambient-player',x:0,y:0,r:145}]}});
const scene=(o={})=>{const mesh=new Render.VertexBuffer();Render.cube(mesh,{x:90,y:90,z:0,w:10,h:10,d:6},[.5,.5,.5]);return{view:{x:96,y:96,z:8},yaw:.3,pitch:-.1,width:800,height:450,statics:mesh,staticsChanged:true,boxes:[{box:{x:90,y:90,z:0,w:10,h:10,d:6},tint:[.5,.5,.5]}],dynamic:mesh,relief:relief(192),floorAt:()=>0,now:null,...o};};
test('219 rendu avancé : passes complètes, aucune boucle de lecture-écriture, ressources rendues',()=>{
 const gl=fakeGL(),p=L.create(gl,{quality:'high'}),g=game(),s=scene(),before=JSON.stringify(g);assert.ok(p);
 for(let i=0;i<80;i++){g.elapsed+=1/60;p.render(g,{...s,staticsChanged:i===0});}
 g.elapsed=20;assert.equal(JSON.stringify(g),before,'la partie n’est pas modifiée');assert.equal(gl.feedback,0);const d=p.diagnostics();assert.equal(d.terrainUploaded,d.terrainVertices);assert.ok(d.drawnChunks>0&&d.drawnChunks<d.terrainChunks);
 const n=gl.live.size;for(let i=0;i<200;i++)p.render(g,{...s,staticsChanged:false});assert.equal(gl.live.size,n,'aucune ressource créée en régime établi');p.dispose();assert.equal(gl.live.size,0);
});
test('219 rendu avancé : refus propre sans extension, sur rendu logiciel ou si un nuanceur échoue',()=>{
 assert.equal(L.create({}),null);assert.equal(L.create(fakeGL({derivatives:false})),null);assert.equal(L.create(fakeGL({renderer:'Google SwiftShader'}),{quality:'auto'}),null);assert.ok(L.create(fakeGL({renderer:'Google SwiftShader'}),{quality:'high'}));
 const gl=fakeGL({fail:'link'});assert.equal(L.create(gl,{quality:'high'}),null);assert.equal(gl.live.size,0,'rien ne reste alloué');
});
test('219 rendu avancé : qualité automatique, un appareil trop lent descend les paliers puis rend la main',()=>{
 const p=L.create(fakeGL(),{quality:'auto'}),g=game(),s=scene();let now=0;assert.equal(p.diagnostics().tier,1);
 const steps=[];assert.throws(()=>{for(let i=0;i<2000;i++){now+=120;p.render(g,{...s,staticsChanged:i===0,now});const d=p.diagnostics(),k=d.tier+(d.lean?' allégé':'');if(steps.at(-1)!==k)steps.push(k);}},/trop lente/);assert.equal(p.diagnostics().tier,0);
 assert.deepEqual(steps,['1','1 allégé','0 allégé'],'les passes de lumière partent les premières');
 const q=L.create(fakeGL(),{quality:'auto'});now=0;for(let i=0;i<600;i++){now+=16;q.render(g,{...s,staticsChanged:i===0,now});}assert.equal(q.diagnostics().tier,1,'cadence tenue : palier gardé');
});

test('219 vue de dessus : ombre balayée convexe, opposée au soleil, longue le soir et courte à midi',()=>{
 for(const [dx,dy] of [[5,3],[-5,3],[5,-3],[-5,-3],[0,4]]){const p=Sky.sweep(0,0,10,8,dx,dy);let sign=0;for(let i=0;i<6;i++){const k=j=>[p[(j%6)*2],p[(j%6)*2+1]],[a,b,c]=[k(i),k(i+1),k(i+2)],z=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(z)>1e-9){assert.ok(sign===0||Math.sign(z)===sign);sign=Math.sign(z);}}
  for(const [x,y] of [[0,0],[10,8]])assert.ok(p.some((_,i)=>i%2===0&&(Math.abs(p[i]-x)<1e-9||Math.abs(p[i]-x-dx)<1e-9)&&(Math.abs(p[i+1]-y)<1e-9||Math.abs(p[i+1]-y-dy)<1e-9)));}
 const [mx]=Sky.castVector(at({dayClock:.3}));assert.ok(mx<0,'matin : ombre vers l’ouest');const len=c=>Math.hypot(...Sky.castVector(at({dayClock:c})));assert.ok(len(.3)>len(.5)*1.8);assert.equal(Sky.heightOf({type:'spikes',def:{}}),0);assert.ok(Sky.heightOf({type:'gate',def:{gate:true}})>Sky.heightOf({type:'woodWall',def:{wall:true}}));
});
test('219 vue de dessus : les peintres d’origine sont toujours appelés, et une panne de décor n’arrête pas l’image',()=>{
 const seen=[],g={...game(),state:'playing',width:100,height:60,camera:{x:0,y:0,zoom:1},drawGround:()=>seen.push('sol'),drawRain:()=>seen.push('pluie'),drawNight:()=>seen.push('nuit')};
 assert.equal(Sky.install(g,{createElement(){throw Error('DOM absent');}}),true);const ctx=new Proxy({},{get(){throw Error('contexte perdu');}});g.drawGround(ctx,{});g.drawRain(ctx);g.drawNight(ctx);assert.deepEqual(seen,['sol','pluie','nuit']);
 assert.equal(Sky.install(g,{}),false,'installé une fois');assert.equal(Sky.install({},{}),false);
});
test('219 neige : en hiver la pluie devient neige et blanchit le sol, puis fond ; hors hiver rien ne change',()=>{
 for(const season of [undefined,'spring','summer','autumn'])for(const rain of [0,.4,.9]){const a=at({rain,season});assert.equal(a.snow,0);assert.equal(a.white,0);assert.equal(a.rain,rain);}
 const a=at({rain:.9,season:'winter'});assert.equal(a.snow,.9);assert.equal(a.rain,0);assert.equal(a.white,1);assert.equal(a.wet,0);assert.equal(at({rain:0,season:'winter',fronts:false}).white,0,'pas de neige au sol sans chute');
 assert.ok(at({rain:.1,season:'winter'}).white<at({rain:.25,season:'winter'}).white);
 for(let i=0;i<200;i++)assert.equal(at({elapsed:i*9,rain:.95,season:'winter'}).flash,0);
 // Fonte continue après un front neigeux, jamais de saut vers le bas quand un front se termine.
 const F=C.Weather193Rules.frontSeconds,snowy=t=>{const f=X.front(SEED,Math.floor(t/F));return at({elapsed:t,rain:f.rain,season:'winter'}).white;};let melted=false;
 for(let t=F;t<F*30;t++){const drop=snowy(t-1)-snowy(t);assert.ok(drop<.06,'fonte brusque à '+t+' : '+drop);if(drop>0)melted=true;}assert.ok(melted);
});
test('219 neige : une passe de flocons en vue avancée, sans toucher la partie ; refusée, l’image continue',()=>{
 const frames=(season,quality='high',gl=fakeGL())=>{const p=L.create(gl,{quality}),g={...game(),seasons219:{current:()=>({id:season})}},s=scene();for(let i=0;i<4;i++)assert.equal(p.render(g,{...s,staticsChanged:i===0}),true);const n=gl.calls.filter(c=>c[0]==='drawArrays').length,flakes=gl.calls.some(c=>c[0]==='uniform1f'&&c[1]?.n==='snow');p.dispose();assert.equal(gl.live.size,0);return{n,flakes};};
 assert.equal(frames('spring').flakes,false);assert.equal(frames('winter').flakes,true);assert.equal(frames('winter','auto').n,frames('spring','auto').n,'les flocons remplacent les filets de pluie');
 const wet=frames('spring').n-frames('winter').n;assert.ok(wet>0&&wet%4===0,'au palier élevé, le sol mouillé ajoute la seule passe de reflet plan');
 for(const code of [L.FLAKES(1),L.FLAKES(3,true)])assert.match(code,/gl_FragColor=vec4\(clamp\(sum,0\.,\.9\)[^;]*,0\.\);/,'un flocon ajoute sa lumière, il ne peut assombrir');
 for(const n of [R.snow.fps.low,...R.snow.fps.tiers])assert.match(L.FLAKES(n),new RegExp('i<'+n+';'));
});
test('219 neige : vue de dessus blanchie sous les acteurs, flocons à la place de la pluie, rien d’écrit',()=>{
 const run=(season,settings={})=>{const seen=[],calls=[],g={...game(),settings,seasons219:{current:()=>({id:season})},state:'playing',width:100,height:60,camera:{x:0,y:0,zoom:1},drawGround:()=>seen.push('sol'),drawRain:()=>seen.push('pluie'),drawNight:()=>{}};
  const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{calls.push([k,...a]);return{addColorStop(){}};},set:(t,k,v)=>{t[k]=v;return true;}}),before=JSON.stringify(g);
  Sky.install(g,{createElement:()=>({getContext:()=>null})});g.drawGround(ctx,{left:0,top:0,right:100,bottom:60});const ground=calls.length;g.drawRain(ctx);assert.equal(JSON.stringify({...g,skyScene219:undefined}),before);return{seen,ground,arcs:calls.filter(c=>c[0]==='arc').map(c=>c.join())};};
 const winter=run('winter',{quality:'low'}),spring=run('spring',{quality:'low'});assert.deepEqual(spring.seen,['sol','pluie']);assert.deepEqual(winter.seen,['sol']);assert.ok(winter.ground>spring.ground);assert.ok(winter.arcs.length>0&&winter.arcs.length<=R.snow.flakesLow);
 assert.ok(run('winter').arcs.length>winter.arcs.length,'moins de flocons en qualité basse');assert.deepEqual(run('winter',{quality:'low'}).arcs,winter.arcs,'même instant, mêmes flocons');
});
test('219 : modules de présentation seule, publiés et hors registre des opérations',()=>{
 for(const file of ['src/atmosphere219.js','src/lumen-fps219.js','src/sky-scene219.js']){const code=read(file).replace(/\/\/.*$/gm,'');
  assert.ok(!/Math\.random|Date\.now|performance\.now|setInterval|requestAnimationFrame|localStorage|g\.save|\.register\(|g\.random|spend\(/.test(code),file);
  assert.ok(!/\bg\.(?!skyScene219\b|drawGround\b|drawRain\b|drawNight\b)[\w$.]+\s*(=(?!=)|\+=|-=|\+\+|--)/.test(code),file+' : écriture dans la partie');
  assert.match(read('index.html'),new RegExp('<script src="'+file.replace(/\./g,'\\.')+'"></script>'));assert.ok(read('sw.js').includes('"'+file+'"'));assert.ok(!read('src/expansion-kit.js').includes(path.basename(file,'.js')));}
 const freeze=o=>Object.isFrozen(o)&&Object.values(o).every(v=>typeof v!=='object'||freeze(v));assert.ok(freeze(R));
});
