'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),A=require('../src/atmosphere219.js'),H=require('../src/hydrology165.js'),Geo=require('../src/geography135.js'),L=require('../src/world-local217.js'),W=require('../src/water-surface219.js'),Fps=require('../src/lumen-fps219.js'),Art=require('../src/water-art165.js');
const R=C.WaterSurface219Rules,read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const hydrology=H.create({seed:17117,size:C.GeographyRules135.size,home:Geo.home(17117,9)});
const middle=f=>f.shape==='polygon'?{x:f.points[0].x,y:f.points[0].y}:f.points[Math.floor(f.points.length/2)];

test('eau219 : le contour peint est celui du jeu pour les sept familles, à un demi-texel près',()=>{
 for(const kind of Object.keys(R.kinds)){
  const at=middle(hydrology.features.find(f=>f.kind===kind)),step=.25,n=65,x0=at.x-8,y0=at.y-8,o=W.vectorField(hydrology,x0,y0,step,n);let wet=0,dry=0;
  for(let r=0;r<n;r+=3)for(let c=0;c<n;c+=3){const x=x0+c*step,y=y0+r*step,d=o.sd[r*n+c];if(x<0||y<0||x>hydrology.size||y>hydrology.size||Math.abs(d)<step/2)continue;const water=hydrology.sample(x,y).water;assert.equal(d>0,water,`${kind} en ${x},${y} : ${d}`);water?wet++:dry++;}
  assert.ok(wet>0,kind);if(kind!=='ocean')assert.ok(dry>0,kind+' : une rive est dans la fenêtre');
 }
});
test('eau219 : profondeur bornée par la géométrie, nulle au sec, continue de la plage au grand fond',()=>{
 const c=hydrology.coast,v=9000,u=c.inlandAt(v);let last=0;
 for(let out=2;out<=600&&out<u;out+=4){const p=c.toWorld(u-out,v),o=W.vectorField(hydrology,p.x,p.y,.25,2);assert.ok(o.depth[0]>=last-1e-3&&o.depth[0]-last<1.2,`marche à ${out} m : ${last} -> ${o.depth[0]}`);last=o.depth[0];}
 assert.ok(last>12&&last<=R.maxDepth);const p=c.toWorld(u+20,v),dry=W.vectorField(hydrology,p.x,p.y,.25,2);assert.equal(dry.depth[0],0);assert.ok(dry.sd[0]<0);
 // La limite entre mer et océan n'est pas un rivage.
 const q=c.toWorld(u-c.shelf,v);assert.ok(W.vectorField(hydrology,q.x,q.y,.25,2).sd[0]>20);
});
test('eau219 : au sec, chaque point garde la famille de l’eau voisine (aucun trou de famille sur la grève)',()=>{
 const c=hydrology.coast,p=c.toWorld(c.inlandAt(9000)+1,9000),o=W.vectorField(hydrology,p.x,p.y,.25,64);for(const s of o.swell)assert.ok(Math.abs(s-R.kinds.sea.swell)<1e-6);
});
test('eau219 : le courant descend la rivière et tourne sans rupture au raccord des tronçons',()=>{
 const f=hydrology.features.find(q=>q.kind==='river'),i=Math.floor(f.points.length/2),p=f.points[i],a=f.points[i-1],b=f.points[i+1],n=65,o=W.vectorField(hydrology,p.x-8,p.y-8,.25,n),dir=k=>[o.fx[k]/o.fw[k],o.fy[k]/o.fw[k]];
 const m=dir(32*n+32);assert.ok(m[0]*(b.x-a.x)+m[1]*(b.y-a.y)>0,'vers l’aval');assert.ok(Math.hypot(...m)<=R.kinds.river.speed+1e-6);
 for(let c=8;c<n-8;c++){const l=dir(32*n+c),r=dir(32*n+c+1);assert.ok(Math.hypot(l[0]-r[0],l[1]-r[1])<.08);}
});
test('eau219 : la grille de la cité donne le même contour que ses cases, ponts découverts',()=>{
 const raw=L.describe(84329),t={...raw,tiles:raw.frame},N=t.tiles,grid=W.gridPrepare(t.water,N,N),o=W.gridField(grid,1,0,0,.5,.5,1,N);let wet=0;
 for(let i=0;i<N*N;i++){assert.equal(o.sd[i]>0,t.water[i]>0,'case '+i);wet+=t.water[i]>0?1:0;}assert.ok(wet>300);
 const flow=W.gridFlow(t.water,t.levels,N);let moving=0;for(let i=0;i<N*N;i++){const v=Math.hypot(flow.fx[i],flow.fy[i]);if(!t.water[i])assert.equal(v,0);else if(v>.1)moving++;}assert.ok(moving>wet*.9);
 const e=W.cityTexture(t);assert.equal(e.data.length,N*N*8);assert.equal(e.width,N*2);assert.equal(e.wet,true);
});
test('eau219 : spectre et grain périodiques, centrés, identiques à chaque calcul, sans Math.random',()=>{
 const keep=Math.random;Math.random=()=>assert.fail('aucun tirage du jeu');
 try{const w=W.waves(),N=R.spectrum.size;assert.equal(w.length,N*N*4);assert.equal(W.waves(),w);
  for(let k=0;k<4;k++){let sum=0,seam=0,inner=0;for(let y=0;y<N;y++){seam+=Math.abs(w[(y*N)*4+k]-w[(y*N+N-1)*4+k]);inner+=Math.abs(w[(y*N+100)*4+k]-w[(y*N+101)*4+k]);for(let x=0;x<N;x++)sum+=w[(y*N+x)*4+k];}assert.ok(Math.abs(sum/N/N-127.5)<3,'moyenne '+k);assert.ok(seam<inner*1.8+N,'couture '+k);}
  W.vectorField(hydrology,1000,1000,.25,16);W.gridFlow(new Uint8Array(16),new Uint8Array(16),4);
 }finally{Math.random=keep;}
 for(const n of R.repeats)assert.ok(Number.isInteger(n),'répétitions entières : aucun raccord au repli');
});
test('eau219 : immobile en animations réduites, prise en glace seulement si la saison le dit',()=>{
 const a=A.sample({seed:5,elapsed:40,rain:.8}),s=W.motion(a,0,{reducedMotion:true});assert.deepEqual(W.motion(a,999,{reducedMotion:true}),s);assert.equal(s.rain,0);assert.notDeepEqual(W.motion(a,3).scroll,W.motion(a,4).scroll);
 assert.equal(W.frozenNow({}),false);assert.equal(W.frozenNow({seasons219:{riverFrozen:()=>true}}),true);assert.equal(W.frozenNow({seasons219:{riverFrozen(){throw Error('x');}}}),false);assert.equal(W.motion(a,3,{frozen:true}).ice,1);
 for(const v of W.motion(a,1e7).scroll.flat())assert.ok(v>=0&&v<1,'décalages repliés');
});
test('eau219 : le nombre de tuiles à l’écran reste borné à tous les zooms',()=>{
 for(const scale of [.5,1,2,4,8,16,26,40,80,160]){const step=W.stepFor(scale),span=(R.tile.texels-1)*step*scale;assert.ok(step>=R.tile.finest&&step<=R.tile.coarsest);assert.ok(Math.ceil(1920/span+1)*Math.ceil(1080/span+1)<=R.tile.keep,'échelle '+scale);}
});
function stage(options={}){
 const gl=new Proxy({draws:0,deleted:0},{get(t,k){if(k in t)return t[k];if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;if(k==='getExtension')return n=>n==='WEBGL_debug_renderer_info'?{UNMASKED_RENDERER_WEBGL:1}:null;if(k==='getParameter')return()=>options.renderer||'GPU';if(k==='getShaderPrecisionFormat')return()=>({precision:23});if(k==='isContextLost')return()=>false;if(k==='drawArrays')return()=>{t.draws++;};if(k==='deleteTexture')return()=>{t.deleted++;};if(/^[A-Z_0-9]+$/.test(String(k)))return 1;return()=>({});}});
 const doc={createElement:()=>({getContext:()=>options.none?null:gl,addEventListener(){}})},world={hydrology,hydrologyVersion:1,seed:17117},g={state:'playing',elapsed:40,dayClock:.45,weather:0,world:{seed:17117},settings:{quality:options.quality||'auto',reducedMotion:false},paused:false};
 const log=[],c={canvas:{width:800,height:480},getTransform:()=>({a:20,b:0,c:0,d:20,e:400-20*options.x,f:240-20*options.y}),save(){},restore(){},setTransform(){},drawImage(){log.push('eau');}};
 assert.equal(W.install(g,doc),true);assert.equal(W.install(g,doc),false);const view={l:options.x-20,r:options.x+20,t:options.y-12,b:options.y+12};
 return{g,gl,log,paint:o=>g.waterSurface219.region(c,world,view,{time:g.elapsed,...o})};
}
const river=middle(hydrology.features.find(f=>f.kind==='river'));
test('eau219 : une tuile au plus par image, l’ancien peintre tient la vue tant qu’il en manque, puis s’efface',()=>{
 const s=stage(river);let built=0,frames=0;while(!s.paint({whole:true})&&++frames<30){const d=s.g.waterSurface219.diagnostics();assert.ok(d.built-built<=1);built=d.built;s.paint();}
 assert.ok(frames>0&&frames<30);assert.equal(s.paint({whole:true}),true);assert.ok(s.gl.draws>0&&s.log.length>0);assert.ok(s.g.waterSurface219.diagnostics().cached<=R.tile.keep);
});
test('eau219 : qualité basse, rendu logiciel ou absence de WebGL laissent la vue d’origine',()=>{
 for(const o of [{quality:'low'},{renderer:'Google SwiftShader'},{none:true}]){const s=stage({...river,...o});assert.equal(s.paint({whole:true}),false);assert.equal(s.paint(),false);assert.equal(s.log.length,0);}
 const s=stage({...river,quality:'high',renderer:'Google SwiftShader'});for(let i=0;i<30&&!s.paint();i++);assert.ok(s.log.length>0,'demande explicite');
});
test('eau219 : le peintre 165 n’est remplacé que si la surface couvre toute la vue',()=>{
 const keep=globalThis.DEADWALL,calls=[],c=new Proxy({},{get:(_,k)=>k==='globalAlpha'?1:(...a)=>{calls.push(k);},set:()=>true}),w={hydrologyVersion:1,hydrology},view={l:river.x-10,r:river.x+10,t:river.y-10,b:river.y+10};
 try{globalThis.DEADWALL={waterSurface219:{region:()=>true}};assert.equal(Art.draw(c,w,view),true);assert.equal(calls.length,0);
  globalThis.DEADWALL={waterSurface219:{region:(x,y,z,o)=>!o.whole}};assert.equal(Art.draw(c,w,view),true);assert.ok(calls.includes('fill')||calls.includes('stroke'));
  calls.length=0;globalThis.DEADWALL={waterSurface219:{region:()=>assert.fail('les cartes gardent leurs aplats')}};Art.draw(c,w,view,{map:true});assert.ok(calls.length>0);
 }finally{globalThis.DEADWALL=keep;}
});
test('eau219 : lecture seule — ni écriture dans la partie, ni sauvegarde, ni tirage, ni horloge de jeu',()=>{
 const code=read('src/water-surface219.js').replace(/\/\/.*$/gm,'');for(const banned of [/Math\.random/,/Date\.now/,/setInterval/,/requestAnimationFrame/,/localStorage/,/expansions\.register/,/\bg\.(elapsed|dayClock|weather|resources|world|zombies|units|player)\s*[-+*]?=[^=]/])assert.doesNotMatch(code,banned);
 const before=JSON.stringify(hydrology.features[0]);W.vectorField(hydrology,river.x,river.y,.5,32);assert.equal(JSON.stringify(hydrology.features[0]),before);
});
test('eau219 : la vue FPS repère les carrés d’eau du relief et eux seuls',()=>{
 const tones=require('../src/terrain-fps217.js').WATER_RGB,quad=(x,c)=>[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]].flatMap(p=>[x+p[0],p[1],0,...c]),data=new Float32Array([...quad(0,tones[4]),...quad(80,[.3,.3,.2])]),r=Fps.chunkRelief({data,length:data.length},{x:0,y:0});
 assert.deepEqual(r.chunks.map(c=>c.water),[true,false]);
});
test('eau219 : module public, servi hors ligne, chargé avant la vue FPS',()=>{
 const html=read('index.html'),at=n=>html.indexOf('src/'+n+'.js"');assert.ok(at('atmosphere219')>0&&at('atmosphere219')<at('water-surface219')&&at('water-surface219')<at('lumen-fps219'));assert.ok(at('terrain-fps217')<at('lumen-fps219'));assert.ok(read('sw.js').includes('"src/water-surface219.js"'));
});
