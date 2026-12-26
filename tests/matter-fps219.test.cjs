'use strict';
// 219 : matières, corps et passes de lumière de la vue FPS avancée (src/matter-fps219.js, src/post-fps219.js). Présentation seule.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),M=require('../src/matter-fps219.js'),Post=require('../src/post-fps219.js'),L=require('../src/lumen-fps219.js'),Render=require('../src/vertical-citadel175-render.js');
const Q=C.MatterFps219Rules,read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

// Contexte simulé avec tampons flottants : relève chaque ressource et toute lecture d'une texture en cours d'écriture.
function hdrGL({refuse=[]}={}){
 const live=new Set(),calls=[];let unit=0,bound={},target=null,feedback=0,screen=0;const make=kind=>()=>{const o={kind};live.add(o);return o;},drop=o=>{live.delete(o);};
 const own={live,calls,get feedback(){return feedback;},get screen(){return screen;},TEXTURE0:1000,FRAMEBUFFER_COMPLETE:1,MAX_TEXTURE_IMAGE_UNITS:'units',COLOR_ATTACHMENT0:'c0',DEPTH_ATTACHMENT:'d',
  getExtension:n=>refuse.includes(n)||n==='WEBGL_debug_renderer_info'?null:{HALF_FLOAT_OES:36193},getParameter:n=>n==='units'?16:'GPU',getShaderPrecisionFormat:()=>({precision:23}),getShaderParameter:()=>true,getProgramParameter:()=>true,getShaderInfoLog:()=>'',getProgramInfoLog:()=>'',
  getAttribLocation:(_,n)=>({position:0,color:1,skin:2,own:3})[n]??-1,getUniformLocation:(_,n)=>({n}),checkFramebufferStatus:()=>1,isContextLost:()=>false,activeTexture:u=>{unit=u-1000;},bindTexture:(_,t)=>{bound[unit]=t;},
  bindFramebuffer:(_,f)=>{target=f;},framebufferTexture2D:(_,at,__,t)=>{if(target)(target.maps||={})[at]=t;},useProgram:()=>{bound={};},
  drawArrays:(...a)=>{if(!target)screen++;for(const t of Object.values(target?.maps||{}))if(t&&Object.values(bound).includes(t))feedback++;calls.push(['drawArrays',...a]);}};
 for(const k of ['Texture','Framebuffer','Renderbuffer','Buffer','Program','Shader']){own['create'+k]=make(k);own['delete'+k]=drop;}
 return new Proxy(own,{get:(o,k)=>k in o?o[k]:typeof k==='string'&&/^[A-Z0-9_]+$/.test(k)?k:(...a)=>{calls.push([k,...a]);}});
}
const game=(o={})=>({elapsed:20,dayClock:.05,weather:.8,paused:false,settings:{},world:{seed:17117},weather193:{active:()=>true},nightwatch:{isBlackout:()=>false,sources:()=>[{id:1,x:3200,y:3200,r:900,angle:0,half:.3,z:7},{id:2,x:3100,y:3150,r:200,half:Math.PI}]},...o});
const scene=()=>{const mesh=new Render.VertexBuffer(),box={x:90,y:90,z:0,w:10,h:10,d:6},tint=[.5,.5,.5];Render.cube(mesh,box,tint);return{view:{x:96,y:96,z:8},yaw:.3,pitch:-.1,width:800,height:450,statics:mesh,staticsChanged:true,boxes:[{box,tint}],dynamic:mesh,flashes:[[97,96,8]],smoke:null,floorAt:()=>0};};

test('219 matières : table gelée, numéros distincts et portés par un octet signé',()=>{
 const ids=Object.values(Q.matters).map(m=>m.id);assert.equal(new Set(ids).size,ids.length);assert.ok(ids.every(i=>i>0&&i*M.STEP<=127));
 const frozen=o=>Object.isFrozen(o)&&Object.values(o).every(v=>typeof v!=='object'||frozen(v));assert.ok(frozen(Q));
 for(const name of ['brick','plaster','wood','sheet','tile','concrete','asphalt','earth','grass','rock','leaf'])assert.match(M.GLSL,new RegExp('k=='+M.M[name]+'\\b'),name);
 for(const m of Object.values(Q.matters))assert.ok(m.rough>0&&m.rough<=1&&m.metal>=0&&m.metal<=1);
});
test('219 matières : relief sans couture, reproductible, sans tirage',()=>{
 const d=M.detail(),N=Q.detail.size;assert.equal(d.length,N*N*4);assert.equal(M.detail(),d);const at=(x,y)=>d[(((y+N)%N)*N+(x+N)%N)*4+2];
 let edge=0,inner=0;for(let i=0;i<N;i++){edge=Math.max(edge,Math.abs(at(0,i)-at(-1,i)),Math.abs(at(i,0)-at(i,-1)));for(let x=1;x<N;x+=7)inner=Math.max(inner,Math.abs(at(x,i)-at(x-1,i)));}
 assert.ok(edge<=inner*1.3,'bord '+edge+' / intérieur '+inner);
});
test('219 matières : quatre octets par sommet, dans l’ordre des boîtes',()=>{
 const boxes=[{box:{x:0,y:0,z:0,w:4,h:4,d:.2},tint:[.2,.3,.15]},{box:{x:0,y:0,z:0,w:4,h:4,d:6},tint:M.mark([.5,.5,.5],M.M.facade)}],mesh=new Render.VertexBuffer();for(const b of boxes)Render.cube(mesh,b.box,b.tint);
 const skin=M.staticSkin(null,boxes,new Int8Array(8));assert.equal(skin.vertices,mesh.length/6+2);assert.equal(skin.data[3]/M.STEP,M.M.grass);assert.equal(skin.data[36*4+3]/M.STEP,M.M.facade);
 for(let v=0;v<72;v+=3){const p=[0,1,2].map(k=>[0,1,2].map(a=>mesh.data[(v+k)*6+a])),u=p[1].map((x,i)=>x-p[0][i]),w=p[2].map((x,i)=>x-p[0][i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],s=[0,1,2].map(a=>skin.data[v*4+a]/127),l=Math.hypot(...n);assert.ok(Math.abs(n.reduce((t,x,i)=>t+x*s[i],0))/l>.99,'normale de la face '+v/6);}
});
test('219 bâtiments : chaque ouvrage habillé reste dans son emprise et sa hauteur, sans rien écrire',()=>{
 let seen=0;for(const [type,def]of Object.entries(C.BUILDINGS)){if(!def.size||!def.color)continue;const [w,h]=def.size,b={id:7,type,gx:10,gy:12,w,h,def},before=JSON.stringify(b),box={x:10,y:12,z:1,w,h,d:def.wall?3:7};
  for(const far of [10,500]){const list=M.dress({atCell:()=>null},{...b,id:b.id+far},box,far);assert.ok(list.length>0,type);seen++;let top=0;for(const {box:p,tint}of list){assert.ok(p.x>=box.x-1e-6&&p.y>=box.y-1e-6&&p.z>=box.z-1e-6&&p.x+p.w<=box.x+w+1e-6&&p.y+p.h<=box.y+h+1e-6&&p.z+p.d<=box.z+box.d+1e-6,type+' '+JSON.stringify(p));assert.ok(tint.m>0);top=Math.max(top,p.z+p.d);}assert.ok(Math.abs(top-box.z-box.d)<1e-6,type+' : hauteur');}
  assert.equal(JSON.stringify(b),before);}
 assert.ok(seen>40,String(seen));
});
test('219 corps : chaque infecté garde sa taille, un volume et ses octets ; aucun écart entre maillage et matière',()=>{
 const shapes=new Set();for(const kind of [...Object.keys(C.ENEMIES),'soldier','engineer','medic'])for(const full of [true,false]){const out=new Render.VertexBuffer(),kit=new M.Skin(),guard=['soldier','engineer','medic'].includes(kind);M.body(out,kit,{x:5,y:6,z:2,H:1.8,r:.34,yaw:.7,swing:.6,kind,id:3,full,guard});
  assert.equal(out.length/6,kit.count,kind);let top=0,low=9,wide=0;for(let i=0;i<out.length;i+=6){top=Math.max(top,out.data[i+2]-2);low=Math.min(low,out.data[i+2]-2);wide=Math.max(wide,Math.hypot(out.data[i]-5,out.data[i+1]-6));}
  assert.ok(low>-.08&&top<=1.95&&wide<1.7,kind+' '+[low,top,wide]);if(kind!=='crawler')assert.ok(top>1.6,kind);if(full)shapes.add(out.length+':'+top.toFixed(3)+':'+wide.toFixed(3));}
 assert.ok(shapes.size>=8,'silhouettes distinctes : '+shapes.size);
});
test('219 géants et abominations : silhouettes propres, à la hauteur que touche le tir, sans déborder plus que l’ancien corps',()=>{
 const V=C.VerticalCitadel175.siege.kinds,shapes=new Set();
 for(const [kind,d]of Object.entries(V))for(const telegraph of [false,true]){const out=new Render.VertexBuffer(),kit=new M.Skin();M.body(out,kit,{x:0,y:0,z:0,H:d.height,r:d.radius,yaw:.4,swing:1,kind,id:4,telegraph,giant:true});assert.equal(out.length/6,kit.count);
  let top=0,low=9,wide=0;for(let i=0;i<out.length;i+=6){top=Math.max(top,out.data[i+2]);low=Math.min(low,out.data[i+2]);wide=Math.max(wide,Math.hypot(out.data[i],out.data[i+1]));}assert.ok(top>d.height*.93&&top<=d.height*1.08&&low>-.25&&wide<=d.radius*2.55,kind+' '+[top,low,wide,d.radius]);if(!telegraph)shapes.add(out.length);}
 assert.equal(shapes.size,3);
 const plain=mark=>{const out=new Render.VertexBuffer();M.body(out,new M.Skin(),{x:0,y:0,z:0,H:1.8,r:.34,yaw:0,kind:'walker',id:3,mark});return out.length;};assert.equal(new Set(['','lead','fill','drag'].map(plain)).size,4);
});
test('219 visages : traits et mains stables par identité, variés d’un corps à l’autre, réservés aux corps proches',()=>{
 const draw=(id,full,o={})=>{const out=new Render.VertexBuffer();M.body(out,new M.Skin(),{x:0,y:0,z:0,H:1.8,r:.34,yaw:0,kind:'walker',id,full,...o});return[...out.data.subarray(0,out.length)].map(v=>v.toFixed(4)).join();};
 assert.equal(draw(12,true),draw(12,true));const seen=new Set();for(let id=1;id<=24;id++)seen.add(draw(id,true).length);assert.ok(seen.size>=10,'variété '+seen.size);
 assert.ok(draw(5,true).length>draw(5,false).length*1.6);for(let id=1;id<=40;id++)assert.ok(draw(id,true).split(',').length<=6*2900,'corps '+id);
});
test('219 saut d’horloge : la lumière accumulée est effacée ; ombre lointaine refaite pour un géant seulement',()=>{
 const gl=hdrGL(),p=L.create(gl,{quality:'high',strict:true}),s=scene(),clears=()=>{const n=gl.calls.filter(c=>c[0]==='clear').length;gl.calls.length=0;return n;};
 for(let i=0;i<9;i++)p.render(game({dayClock:.5,weather:0}),{...s,staticsChanged:i===0});clears();p.render(game({dayClock:.5,weather:0}),{...s,staticsChanged:false});const calm=clears();
 p.render(game({dayClock:.02,weather:0}),{...s,staticsChanged:false});const jump=clears();assert.ok(jump>=calm+2,jump+' / '+calm);
 for(let i=0;i<9;i++)p.render(game({dayClock:.02,weather:0}),{...s,staticsChanged:false});clears();
 const run=giants=>{for(let i=0;i<12;i++)p.render(game({dayClock:.02,weather:0}),{...s,staticsChanged:false,giants});return clears();},none=run({first:0,count:0});assert.equal(run({first:0,count:36}),none+2);p.dispose();
});
test('219 chaussée : le chant d’une dalle mince garde la normale du sol, sans liseré',()=>{
 const kit=M.staticSkin(null,[{box:{x:0,y:0,z:0,w:5,h:40,d:.06},tint:[.25,.29,.26]}],new Int8Array(0));for(let v=0;v<36;v++)assert.equal(kit.data[v*4+2],127);
});
test('219 passes : aucune sans source ; reflet plan seulement devant une nappe ou un sol mouillé',()=>{
 const run=(g,s={})=>{const p=L.create(hdrGL(),{quality:'high',strict:true});p.render(g,{...scene(),flashes:[],...s});const d=p.diagnostics();p.dispose();return d;},dark={nightwatch:{isBlackout:()=>false,sources:()=>[]}};
 assert.equal(run(game({...dark,weather:0})).passes,4,'nuit noire : ni halo ni reflet');assert.equal(run(game({weather:0})).passes,10,'lampes : halo');
 assert.equal(run(game()).mirrored,1);assert.equal(run(game(),{pitch:.6}).mirrored,0,'regard au ciel');assert.equal(run(game(),{view:{x:96,y:96,z:40}}).mirrored,0,'trop haut');
});
test('219 passes : tampon flottant, aucune boucle de lecture-écriture, tout est rendu ; pluie et reflet plan compris',()=>{
 const gl=hdrGL(),p=L.create(gl,{quality:'high',strict:true}),g=game(),s=scene(),before=JSON.stringify(g);assert.ok(p);
 for(let i=0;i<40;i++)assert.equal(p.render(g,{...s,staticsChanged:i===0}),true);const d=p.diagnostics();assert.equal(d.hdr,true);assert.equal(d.air,true);assert.equal(d.mirrored,1);assert.equal(gl.feedback,0);assert.equal(JSON.stringify(g),before);
 const n=gl.live.size;for(let i=0;i<60;i++)p.render(g,{...s,staticsChanged:false});assert.equal(gl.live.size,n,'aucune ressource créée en régime établi');gl.calls.length=0;p.dispose();assert.equal(gl.live.size,0);
 for(const i of [2,3])assert.ok(gl.calls.some(c=>c[0]==='disableVertexAttribArray'&&c[1]===i),'attribut '+i+' rendu : la vue d’origine peut reprendre la main');
});
test('219 passes : sans tampon flottant ou sans profondeur lisible, l’image reste tracée ; « Automatique » n’a pas de reflet plan',()=>{
 for(const [refuse,hdr,air]of [[['OES_texture_half_float'],false,false],[['EXT_color_buffer_half_float','EXT_color_buffer_float'],false,false],[['WEBGL_depth_texture'],true,false]]){const gl=hdrGL({refuse}),p=L.create(gl,{quality:'high',strict:true});p.render(game(),scene());const d=p.diagnostics();assert.equal(d.hdr,hdr,refuse[0]);assert.equal(d.air,air,refuse[0]);assert.ok(gl.screen>0);assert.equal(gl.feedback,0);p.dispose();assert.equal(gl.live.size,0);}
 const gl=hdrGL(),p=L.create(gl,{quality:'auto',strict:true});p.render(game(),scene());assert.equal(p.diagnostics().mirrored,0);assert.equal(p.diagnostics().hdr,true);p.dispose();
});
test('219 matières et passes : présentation seule, publiées',()=>{
 for(const file of ['src/matter-fps219.js','src/post-fps219.js']){const code=read(file).replace(/\/\/.*$/gm,'');assert.ok(!/Math\.random|Date\.now|performance\.now|setInterval|requestAnimationFrame|localStorage|g\.save|\.register\(|g\.random|spend\(/.test(code),file);assert.ok(!/\bg\.[\w$.]+\s*(=(?!=)|\+=|-=|\+\+|--)/.test(code),file);
  assert.ok(read('index.html').includes('<script src="'+file+'"></script>'));assert.ok(read('sw.js').includes('"'+file+'"'));}
 assert.match(Post.TONE,/\.59719/,'courbe ACES');
});

test('219 tir et roues : la flamme part de la bouche de l’arme peinte, quelle qu’elle soit ; les roues sont rondes et tournées vers l’extérieur',()=>{
 const Render=require('../src/vertical-citadel175-render.js'),Paint=require('../src/matter-fps219.js'),Arms=require('../src/arms-fps219.js'),Plan=require('../src/plan-fps219.js'),eye={x:20,y:30,z:1.7};
 for(const id of ['rifle','pistol','hunting','rampartRifle'])for(const [yaw,pitch]of [[0,0],[2.2,.35],[-1.1,-.4]]){
  const out=new Render.VertexBuffer(),skin=new Paint.Skin();assert.equal(Arms.held(out,skin,{eye:[eye.x,eye.y,eye.z],yaw,pitch,id}),true);
  const p=Render.muzzleOf(out.data,0,out.length,eye,yaw,pitch),d=[p[0]-eye.x,p[1]-eye.y,p[2]-eye.z],ahead=(d[0]*Math.cos(yaw)+d[1]*Math.sin(yaw))*Math.cos(pitch)+d[2]*Math.sin(pitch),reach=Arms.model('arm',id).info.muzzle;
  assert.ok(ahead>.45+reach*.9&&ahead<.75+reach,id+' '+ahead);assert.ok(Math.hypot(...d)-ahead<.12,id+' : près de l’axe');
 }
 assert.equal(Render.muzzleOf(new Float32Array(6),0,0,eye,0,0),null,'sans arme : aucune bouche');
 for(const lod of [0,1])for(const side of [-1,1]){const p=new Plan.Pen();p.lod=lod;p.wheel(0,0,.4,.27,side,[.1,.1,.1],[.4,.4,.4]);const d=p.data;let low=9,high=-9;
  for(let i=0;i<p.length;i+=18){const v=[0,6,12].map(j=>[d[i+j],d[i+j+1],d[i+j+2]-.4]),a=v[1].map((q,n)=>q-v[0][n]),b=v[2].map((q,n)=>q-v[0][n]),n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],flat=v.every(q=>Math.abs(q[1]-v[0][1])<1e-6),c=[0,1,2].map(j=>(v[0][j]+v[1][j]+v[2][j])/3);
   for(const q of v){low=Math.min(low,q[2]);high=Math.max(high,q[2]);assert.ok(Math.hypot(q[0],q[2])<.4001);}if(Math.hypot(...n)>1e-9)assert.ok(flat?n[1]*side>0:n[0]*c[0]+n[2]*c[2]>0,'face vers l’extérieur');}
  assert.ok(low<-.36&&high>.36);assert.ok(p.length/6<=132);}
});
