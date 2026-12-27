'use strict';
// 219 : foule, herbe et gerbes instanciées, peau (src/instanced-fps219.js, src/lumen-fps219.js). Présentation seule.
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../src/core.js'),I=require('../src/instanced-fps219.js'),L=require('../src/lumen-fps219.js'),M=require('../src/matter-fps219.js'),Render=require('../src/vertical-citadel175-render.js'),T=require('../src/terrain-fps217.js'),W=require('../src/water-surface219.js'),World=require('../src/world-local217.js');
const F=C.Atmosphere219Rules.fps,R=C.MatterFps219Rules.instanced;

// Carte graphique simulée : attributs distincts, diviseurs suivis, ressources comptées.
function fakeGL({instancing=true,refuse=null}={}){
 const live=new Set(),calls=[],divisor=new Map(),names=new Map();let id=0;const make=kind=>()=>{const o={kind,id:++id};live.add(o);return o;},drop=o=>{live.delete(o);};
 const x={vertexAttribDivisorANGLE:(i,n)=>{divisor.set(i,n);},drawArraysInstancedANGLE:(mode,first,count,instances)=>{assert.ok(Number.isInteger(instances)&&instances>0);assert.ok([...divisor.values()].some(v=>v===1),'au moins un attribut par exemplaire');calls.push(['instanced',count,instances]);}};
 const own={live,calls,divisor,TEXTURE0:1000,FRAMEBUFFER_COMPLETE:1,MAX_TEXTURE_IMAGE_UNITS:'units',
  getExtension:n=>n==='ANGLE_instanced_arrays'?(instancing===true?x:instancing):n==='OES_standard_derivatives'?{}:null,getParameter:n=>n==='units'?16:'GPU',getShaderPrecisionFormat:()=>({precision:23}),getShaderParameter:()=>true,
  shaderSource:(s,source)=>{s.source=source;},attachShader:(p,s)=>{(p.sources||=[]).push(s.source);},getProgramParameter:p=>!(refuse&&p.sources.some(s=>s.includes(refuse))),getShaderInfoLog:()=>'',getProgramInfoLog:()=>'',
  getAttribLocation:(p,n)=>{if(!p.sources[0].includes(n))return-1;if(!names.has(n))names.set(n,names.size);return names.get(n);},getUniformLocation:(_,n)=>({n}),checkFramebufferStatus:()=>1,isContextLost:()=>false,
  drawArrays:(...a)=>{assert.ok([...divisor.values()].every(v=>v===0),'aucun diviseur oublié avant un tracé ordinaire');calls.push(['drawArrays',...a]);}};
 for(const k of ['Texture','Framebuffer','Renderbuffer','Buffer','Program','Shader']){own['create'+k]=make(k);own['delete'+k]=drop;}
 return new Proxy(own,{get:(o,k)=>k in o?o[k]:typeof k==='string'&&/^[A-Z0-9_]+$/.test(k)?k:(...a)=>{calls.push([k,...a]);}});
}
const GROUND={box:{x:0,y:0,z:-.2,w:192,h:192,d:.2},tint:[.27,.31,.23]},HOUSE={box:{x:100,y:92,z:0,w:8,h:8,d:6},tint:[.5,.5,.5]};
const game=(o={})=>({elapsed:20,dayClock:.45,weather:0,paused:false,settings:{},world:{seed:17117},weather193:{active:()=>true},nightwatch:{isBlackout:()=>false,sources:()=>[]},...o});
const scene=(o={})=>{const mesh=new Render.VertexBuffer(),boxes=[GROUND,HOUSE];for(const b of boxes)Render.cube(mesh,b.box,b.tint);return{view:{x:96,y:96,z:8},yaw:0,pitch:-.2,width:800,height:450,statics:mesh,staticsChanged:true,boxes,dynamic:new Render.VertexBuffer(),flashes:[],smoke:null,floorAt:()=>0,...o};};

test('219 foule : un exemplaire garde la place et la taille exactes de la silhouette lointaine',()=>{
 const crowd=new I.Crowd();crowd.actor(12,30,1.8,.34,2);assert.equal(crowd.count,2);const d=crowd.data;
 assert.deepEqual([...d.subarray(0,6)].map(v=>+v.toFixed(4)),[11.796,29.796,2,.408,.408,1.476]);assert.ok(Math.abs(d[11]-(2+1.8*.82))<1e-5&&Math.abs(d[11]+d[14]-3.8)<1e-5,'tête au sommet : 1,8 m en tout');
 for(let i=0;i<400;i++)crowd.actor(i,0,1.8,.3);assert.equal(crowd.count,802);assert.equal(crowd.data[801*I.BOX+3]>0,true,'le tampon grandit sans perdre un volume');crowd.reset();assert.equal(crowd.count,0);
});
test('219 rendu : foule, herbe et gerbes tracées par exemplaires, état rendu, aucune fuite, partie intacte',()=>{
 const gl=fakeGL(),p=L.create(gl,{quality:'high',strict:true}),crowd=new I.Crowd();assert.equal(p.instanced,true);for(let i=0;i<50;i++)crowd.actor(150+i%7,96+i,1.8,.3);
 const g=game({weather:.9}),before=JSON.stringify(g),shot={from:{},to:{}},impacts=[{key:shot,x:110,y:98,z:0,dx:1,dy:0,floor:0,kind:'earth'}],s=scene({crowd,impacts});
 assert.equal(p.render(g,s),true);const d=p.diagnostics();assert.equal(d.crowd,100);assert.ok(d.tufts>500,'touffes : '+d.tufts);assert.ok(d.grains>R.spray.earth.count/2,'gerbes : '+d.grains);
 const drawn=gl.calls.filter(c=>c[0]==='instanced');assert.ok(drawn.some(c=>c[1]===36&&c[2]===100),'la foule en un seul appel');assert.ok(drawn.some(c=>c[1]===6),'gerbes');assert.ok(drawn.some(c=>c[1]===R.grass.blades*9),'herbe');
 for(let i=0;i<5;i++)p.render(g,{...s,staticsChanged:false});const n=gl.live.size;for(let i=0;i<40;i++)p.render(g,{...s,staticsChanged:false});assert.equal(gl.live.size,n,'aucune ressource créée en régime établi');assert.equal(JSON.stringify(g),before,'la partie n’est pas modifiée');
 p.dispose();assert.equal(gl.live.size,0);
});
test('219 repli : sans extension, ou nuanceur refusé, l’image reste entière',()=>{
 for(const instancing of [null,{}]){const gl=fakeGL({instancing}),p=L.create(gl,{quality:'high',strict:true});assert.equal(p.instanced,false,'le peintre garde alors le maillage ordinaire');assert.equal(p.render(game({weather:.9}),scene()),true);const d=p.diagnostics();assert.deepEqual([d.tufts,d.grains,d.crowd],[0,0,0]);assert.ok(!gl.calls.some(c=>c[0]==='instanced'));}
 for(const refuse of ['varying float rise','varying float kind']){const gl=fakeGL({refuse}),p=L.create(gl,{quality:'high'}),g=game({weather:.9});for(let i=0;i<3;i++)assert.equal(p.render(g,{...scene(),staticsChanged:i===0}),true);const d=p.diagnostics();assert.equal(d[/rise/.test(refuse)?'tufts':'grains'],0);assert.ok(d[/rise/.test(refuse)?'grains':'tufts']>0,'l’autre ajout reste');}
});
test('219 herbe : sur le seul sol herbeux, au même endroit à chaque retour, bornée par la portée du palier',()=>{
 const info=L.buildField([GROUND,HOUSE,{box:{x:60,y:80,z:0,w:60,h:4,d:.06},tint:[.30,.29,.27]}],null,[32,32]),view={x:96,y:96},a=I.meadow(info,view,20,3),b=I.meadow(info,view,20,3);assert.deepEqual(a.data,b.data);assert.ok(a.count>800);
 for(let i=0;i<a.count;i++){const [x,y,z,h]=a.data.subarray(i*I.SOD,i*I.SOD+4);assert.ok(!(x>=100&&x<108&&y>=92&&y<100),'jamais dans un bâtiment');assert.ok(!(y>=80&&y<84&&x<120),'jamais sur la chaussée');assert.ok(Math.abs(z)<.1&&h>=R.grass.height[0]-1e-6&&h<=R.grass.height[1]+1e-6);assert.ok(Math.hypot(x-96,y-96)<20+6);}
 assert.equal(a.plots.reduce((n,p)=>n+p.count,0),a.count);assert.ok(R.grass.height[1]<.6,'un rampant (0,6 m) dépasse toujours de l’herbe');
 const far=I.meadow(L.buildField([GROUND],null,[40,32]),{x:104,y:96},20,3),key=d=>{const s=new Set();for(let i=0;i<d.count;i++)s.add(d.data[i*I.SOD].toFixed(3)+','+d.data[i*I.SOD+1].toFixed(3));return s;},A=key(a),shared=[...key(far)].filter(k=>A.has(k)).length;assert.ok(shared>200,'mêmes touffes après un déplacement : '+shared);
 assert.equal(I.unmoved(info,{...info}),true);const top=info.top.slice();top[5]++;assert.equal(I.unmoved(info,{...info,top}),false);
});
test('219 herbe d’une région sans bord : la fenêtre se recentre, chaque touffe reste à sa place',()=>{
 const a=I.meadow(L.buildField([GROUND],null,[32,32]),{x:96,y:96},20,3,[0,0]),b=I.meadow(L.buildField([{...GROUND,box:{...GROUND.box,x:-64}}],null,[-32,32]),{x:32,y:96},20,3,[64,0]);
 assert.equal(a.count,b.count);for(let i=0;i<a.data.length;i++)assert.ok(Math.abs(a.data[i]-b.data[i]-(i%I.SOD?0:64))<1e-4,String(i));
});
test('219 gerbes : une par tir réel, au rythme de la partie ; rien en pause, rien après un chargement',()=>{
 const b=new I.Bursts(),out=new I.Grains(),view={x:0,y:0,z:2},shot={},p={key:shot,x:5,y:0,z:1,dx:1,dy:0,floor:0,kind:'wall'},paint=t=>{out.reset(500);b.paint(out,t,view);return[...out.data.subarray(0,out.count*I.GRAIN)];};
 b.see([p],10);b.see([p],10.05);assert.equal(b.list.length,1,'le même tir n’éclate qu’une fois');const a=paint(10.1);assert.ok(a.length>0);assert.deepEqual(paint(10.1),a,'pause : image identique');assert.notDeepEqual(paint(10.2),a);
 const bright=a.filter((v,i)=>i%I.GRAIN===7&&v===I.KIND.light).length;assert.ok(bright>0&&bright<=R.spray.wall.sparks,'étincelles sur un ouvrage');for(let i=0;i<a.length;i+=I.GRAIN)assert.ok(a[i+2]>=0,'jamais sous le sol');
 b.see([],10.01+R.spray.longest);assert.equal(b.list.length,0);b.see([{...p,key:{}}],50);b.see([],3);assert.equal(b.list.length,0,'temps qui recule : liste vidée');for(let i=0;i<200;i++)b.see([{...p,key:{}}],60);assert.equal(b.list.length,R.spray.bursts);
 const g={zombies:[{x:5*C.TILE,y:0,radius:11,kind:'walker'}]};assert.equal(I.struck(g,{x:5.1,y:0,z:1.2}),'flesh');assert.equal(I.struck(g,{x:9,y:0,z:0}),'earth');assert.equal(I.struck(g,{x:9,y:0,z:3}),'wall');
 assert.equal(I.struck(g,{x:20,y:0,z:4},0,()=>0,[{x:20.5*C.TILE,y:0,radius:1,height:6}]),'flesh','un géant saigne, il ne fait pas d’étincelles');
});
test('219 embruns et pluie : le bord d’un lac par grand vent seulement, jamais une mare ni un temps calme',()=>{
 const d=World.describe(11),t={...d,tiles:192},relief=T.mesh({terrain217:t}),info=L.buildField([],relief,[64,-24]),edges=I.shoreline(info,t,W.cityTexture(t).data,{x:130,y:40});assert.ok(edges.length>20&&edges.length<=R.spray.surf.cells);
 for(const e of edges)assert.ok(t.water[Math.floor(e.y)*192+Math.floor(e.x)],'sur l’eau');const most=wind=>{let m=0;for(let k=0;k<30;k++){const o=new I.Grains();o.reset(2000);I.surf(o,edges,{wind},k*.31,1);m=Math.max(m,o.count);}return m;};assert.equal(most(0),0);assert.ok(most(60)<most(110));
 assert.deepEqual(I.shoreline(info,t,new Uint8Array(192*192*8),{x:130,y:40}),[],'eau sans houle : aucun embrun');
 const flat=L.buildField([GROUND],null,[32,32]),drops=rain=>{const o=new I.Grains();o.reset(5000);I.rain(o,flat,{x:96,y:96,z:8},{rain},3.21,1,0);return o;};assert.equal(drops(0).count,0);assert.ok(drops(1).count>drops(.3).count);const o=drops(1);for(let i=0;i<o.count;i++)assert.ok(o.data[i*I.GRAIN]>96,'devant l’œil seulement');
});
test('219 mouvement réduit et paliers : ni gerbe ni vent ; le palier 0 et l’allégé n’ont pas d’herbe',()=>{
 const gl=fakeGL(),p=L.create(gl,{quality:'high',strict:true});p.render(game({weather:.9,settings:{reducedMotion:true}}),scene({impacts:[{key:{},x:110,y:98,z:0,dx:1,dy:0,floor:0,kind:'earth'}]}));assert.equal(p.diagnostics().grains,0);assert.ok(p.diagnostics().tufts>0);
 assert.deepEqual([F.tiers[0].grass,F.tiers[0].grains,F.lean.grass],[0,0,0]);assert.ok(F.tiers[1].grass<F.tiers[2].grass&&F.tiers[1].grains<F.tiers[2].grains);
});
test('219 peau : la lumière s’étale par couleur, le rouge le plus loin ; aucune autre matière n’est touchée',()=>{
 const U=C.MatterFps219Rules.under;for(const k of ['wrap','smooth'])assert.ok(U[k][0]>U[k][1]&&U[k][1]>U[k][2]);const gl=fakeGL(),seen=[],source=gl.shaderSource;gl.shaderSource;const spy=new Proxy(gl,{get:(o,k)=>k==='shaderSource'?(s,t)=>{seen.push(t);source(s,t);}:o[k]});L.create(spy,{quality:'high',strict:true});
 const main=seen.find(s=>s.includes('vec3 lay='));assert.ok(main.includes('if(k=='+M.M.skin+'&&direct.g>.01)'));assert.ok(main.includes('gloom>.2'),'lampe vue à travers une feuille, de nuit');
});
