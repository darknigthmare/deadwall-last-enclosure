'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js');globalThis.DeadwallCore=C;
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),R=C.Matter219Rules;
// Toile factice : assez réelle pour que le module calcule, avec un relevé des dessins.
const canvases=[];
class Canvas{constructor(w,h){this.width=w;this.height=h;canvases.push(this);}
 getContext(){return this.c??=context(this);}}
function context(canvas=null){
 const calls=[],c={canvas,calls,globalAlpha:1,m:{a:32,b:0,c:0,d:32,e:0,f:0},
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),
  getImageData(x,y,w,h){const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){const v=(i%w)<w/2?60:200;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255;}return{data:d,width:w,height:h};},
  putImageData(i){c.last=i;},createPattern:image=>({image,setTransform(){}}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
  getTransform:()=>c.m,setTransform(){},drawImage(...a){calls.push(['drawImage',c.globalAlpha,...a]);}};
 for(const k of ['save','restore','beginPath','closePath','moveTo','lineTo','arc','ellipse','rect','clip','fill','stroke','fillRect','clearRect','translate','scale','rotate'])c[k]=(...a)=>calls.push([k,...a]);
 return c;
}
class Matrix{translateSelf(){return this;}scaleSelf(){return this;}rotateSelf(){return this;}}
globalThis.OffscreenCanvas=Canvas;globalThis.DOMMatrix=Matrix;
const M=require('../src/matter219.js');
const run=gen=>{let r;do r=gen.next();while(!r.done);return r.value;};
const noon={isSun:true,blackout:false,light:[-.4,-.5,.77],cover:.2,ambient:[1,1,1],day:1},evening={...noon,light:[.86,-.3,.4]};
const source=(id='s')=>({id,node(x,y,o){o.fill(0);o[0]=.6;o[1]=.4+.3*Math.sin(x*.3);o[4]=90;o[5]=100;o[6]=60;o[7]=110;o[8]=90;o[9]=66;}});
const drain=(c,s,view,scale,a=noon,clock=.42)=>{for(let i=0;i<4000;i++){M.ground(c,s,view,scale);if(!M.pending()&&i)break;M.pump(a,clock,3000);}for(let i=0;i<R.ground.fade+1;i++)M.ground(c,s,view,scale);};

test('219 matières : règles gelées, bornes lisibles et module public',()=>{
 for(const v of [R,R.ground,R.light,R.relief,R.shade,R.tone,R.mist,R.mist.layers])assert.ok(Object.isFrozen(v));
 assert.equal(R.size&(R.size-1),0,'côté en puissance de deux : repli sans couture');assert.ok(R.ground.keep*R.size*R.size*4<=64*1048576);assert.ok(R.kept<=32*1048576);
 assert.match(read('index.html'),/src\/matter219\.js/);assert.match(read('sw.js'),/src\/matter219\.js/);
 // `pen.save()` : état du pinceau d'un calque, seule écriture admise ; la sauvegarde de partie reste interdite.
 const code=read('src/matter219.js').replace(/\/\/.*$/gm,'').replaceAll('pen.save()','');
 assert.ok(!/Math\.random|Date\.now|performance\.now|setInterval|setTimeout|requestAnimationFrame|localStorage|\.save\(/.test(code)&&!/DEADWALL[\w.?]*\s*=(?!=)/.test(code));
});
test('219 matières : cartes sans couture, déterministes et vraiment en relief',()=>{
 const N=R.size;for(const name of M.NAMES){const m=run(M.field(name)),h=m.h;assert.equal(run(M.field(name)),m,'gardée');
  let seam=0,inside=0,spread=0;for(let y=0;y<N;y++){seam+=Math.abs(h[y*N]-h[y*N+N-1]);inside+=Math.abs(h[y*N+200]-h[y*N+199])+Math.abs(h[y*N+301]-h[y*N+300]);}for(const v of h){assert.ok(Number.isFinite(v));spread=Math.max(spread,Math.abs(v));}
  if(name!=='concrete')assert.ok(seam/N<=inside/N/2*2.2+.05,name+' : couture '+seam/N+' / '+inside/N/2);assert.ok(spread>.3,name);}
});
test('219 matières : la lumière suit le vrai soleil et une surface plate reste neutre',()=>{
 const l=M.lightOf(noon,.42),e=M.lightOf(evening,.7),n=M.lightOf({...noon,isSun:false},.02);
 for(const v of [l,e,n])assert.ok(Math.abs(M.shadeOf(0,0,v)-1)<.12);
 assert.ok(M.shadeOf(.6,0,l)>M.shadeOf(-.6,0,l),'pente tournée vers l’ouest éclairée quand le soleil est à l’ouest');assert.ok(M.shadeOf(.6,0,e)<M.shadeOf(-.6,0,e),'et l’inverse le soir');
 assert.equal(n.key,'nuit');assert.equal(M.lightOf({...noon,blackout:true},.4).key,'nuit');assert.notEqual(l.key,e.key);
 const v=run(M.illuminate('gravel',l));let sum=0;for(const p of v.out)sum+=p;assert.ok(Math.abs(sum/v.out.length-110)<6,'moyenne neutre : '+sum/v.out.length);
});
test('219 sols : travail borné par image, fondu d’apparition, mémoire bornée, sol grossier sauté une fois couvert',()=>{
 M.reset();const c=context(),s=source(),view={l:0,r:40,t:0,b:22};
 assert.equal(M.ground(c,s,view,32),0,'rien de prêt : le peintre d’origine reste seul');assert.equal(M.covers(s,view,32),false);
 assert.ok(M.pump(noon,.42)<=R.rows);assert.ok(M.pump(noon,.42)<=R.rows);
 drain(c,s,view,32);assert.equal(M.pending(),0);assert.equal(M.covers(s,view,32),true);const alphas=c.calls.filter(k=>k[0]==='drawImage').map(k=>k[1]);assert.ok(Math.min(...alphas)<.2&&Math.max(...alphas)===1);
 for(let i=1;i<14;i++)drain(c,s,{l:i*60,r:i*60+40,t:0,b:22},32);assert.ok(M.diagnostics().tiles<=R.ground.keep);
 assert.equal(M.ground(c,s,view,3),false,'vue lointaine : carte d’origine');
});
test('219 sols : deux carrés voisins se prolongent et rien ne se répète à la période de la matière',()=>{
 M.reset();const c=context(),s=source('b'),before=canvases.length;drain(c,s,{l:.5,r:47,t:.5,b:15},32);
 const tiles=canvases.slice(before).filter(k=>k.c?.last?.width===R.size).map(k=>k.c.last.data);assert.ok(tiles.length>=3);const N=R.size,[a,b]=c.calls.filter(k=>k[0]==='drawImage').slice(-3).map(k=>k[2].c.last.data);
 let seam=0,step=0,same=0;for(let y=0;y<N;y++){const q=y*N*4;seam+=Math.abs(a[q+(N-1)*4]-b[q]);step+=Math.abs(a[q+(N-1)*4]-a[q+(N-2)*4]);}for(let i=0;i<N*N;i+=7)if(a[i*4]===b[i*4])same++;
 assert.ok(seam<step*2.2,'couture '+seam/N+' contre '+step/N);assert.ok(same/(N*N/7)<.5,'répétition '+same/(N*N/7));
});
test('219 relief des planches : nul sous la lumière déjà peinte, retourné le soir, une carte par image',()=>{
 const w=16,h=8,src=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){src[i*4]=src[i*4+1]=src[i*4+2]=(i%w)<8?80:180;src[i*4+3]=255;}
 const p=R.relief.painted,k=Math.hypot(...p),at=(out,x)=>{const q=(4*w+x)*4;return out[q]>100?out[q+3]:-out[q+3];},same=M.reliefPixels(src,w,h,p,.6),turned=M.reliefPixels(src,w,h,[.8,.1,.5],.6);
 assert.ok(k>.9);assert.ok(Math.abs(at(same,8))<30);assert.ok(at(turned,8)<at(same,8)-15,'pente montante vers l’est sombre quand la lumière vient de l’est');
 const c=context(),image={width:64,height:64};M.pump(noon,.42);const n=M.diagnostics().reliefs;for(let i=0;i<5;i++)M.relief(c,image,[i*8,0,8,8],0,0,4,4);assert.equal(M.diagnostics().reliefs,n+R.relief.perFrame);
 for(let i=0;i<R.relief.keep+30;i++){M.pump(noon,.42,1);M.relief(c,image,[i,1,9,9],0,0,4,4);}assert.ok(M.diagnostics().reliefs<=R.relief.keep);
});
test('219 ombres : pénombre plus large au bout qu’au pied, calque refait seulement quand la clé change',()=>{
 const body={x:0,y:0,w:4,h:4,a:0,z:4},cast=[1.5,0],edge=k=>{const p=M.caster(body,cast,k);return[Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[0]))];};
 const far=edge(3)[0]-edge(0)[0],near=Math.abs(edge(3)[1]-edge(0)[1]);assert.ok(far>.5&&near<.05,'bout '+far+' pied '+near);
 const tall=M.caster({...body,z:8},cast,3),low=M.caster({...body,z:2},cast,3);assert.ok(Math.max(...tall.map(q=>q[1]))>Math.max(...low.map(q=>q[1])));
 const c=context(),opts={stamp:'a',strength:.2,cast,bodies:()=>[body]},n=()=>M.diagnostics().shades||0;M.shade(c,'t',{l:0,r:20,t:0,b:10},32,opts);const first=n();M.shade(c,'t',{l:1,r:21,t:0,b:10},32,opts);assert.equal(n(),first);M.shade(c,'t',{l:1,r:21,t:0,b:10},32,{...opts,stamp:'b'});assert.equal(n(),first+1);M.shade(c,'t',{l:90,r:110,t:0,b:10},32,{...opts,stamp:'b'});assert.equal(n(),first+2);
});
test('219 courbe filmique : noir et blanc fixes, croissante, ombres profondes inchangées',()=>{
 const v=M.curve();assert.equal(v[0],0);assert.equal(v.at(-1),1);for(let i=1;i<v.length;i++)assert.ok(v[i]>v[i-1]);assert.ok(Math.abs(M.tone(.04)-.04)<.008);assert.ok(M.tone(.4)>.4&&M.tone(.4)<.52);
});
test('219 lisibilité : herbe adoucie sous les acteurs, assise peinte une seule fois',()=>{
 const l=M.lightOf(noon,.42),spread=n=>{const o=run(M.illuminate(n,l)).out;let s=0;for(const v of o)s+=(v-110)**2;return Math.sqrt(s/o.length);};
 assert.ok(spread('grass')<24,'contraste herbe '+spread('grass'));const c=context(),n=canvases.length;assert.equal(M.foot(c,55),true);M.foot(c,55);assert.ok(canvases.length-n<=1);assert.equal(c.calls.filter(k=>k[0]==='drawImage').length,2);
});
test('219 économie et DOM factice : aucun effet, le peintre d’origine reste seul',()=>{
 const c=context();globalThis.DEADWALL={settings:{quality:'low'}};
 try{assert.equal(M.enabled(),false);assert.equal(M.pump(noon,.42),0);assert.equal(M.ground(c,source(),{l:0,r:10,t:0,b:10},32),false);assert.equal(M.over(c,'asphalt'),null);assert.equal(M.facade(c,0,0,9,9),false);assert.equal(M.cached(c,'k',0,0,9,9,()=>{}),false);assert.equal(M.shade(c,'x',{l:0,r:1,t:0,b:1},32,{}),false);assert.equal(M.drop(c,4,2,0,1),false);assert.equal(M.foot(c,55),false);assert.equal(M.revision(),'');assert.equal(c.calls.length,0);}
 finally{delete globalThis.DEADWALL;}
});
test('219 palier automatique : une machine lente à la définition minimale revient au rendu d’origine, sans clignoter',()=>{
 const Q=require('../src/display-quality153.js'),q=Q.create(1),slow=n=>{for(let i=0;i<n;i++)q.observe(40);};globalThis.DEADWALL={settings:{quality:'auto'},displayQuality153:q};
 try{assert.equal(M.enabled(),true);slow(60);for(let i=0;i<90;i++)q.observe(16);slow(60);assert.equal(M.enabled(),true,'une lenteur brève ne compte pas');slow(120);assert.equal(M.enabled(),false);for(let i=0;i<2000;i++)q.observe(16);assert.equal(M.enabled(),false,'aucun aller-retour');globalThis.DEADWALL.settings.quality='high';assert.equal(M.enabled(),true);q.reset(1);globalThis.DEADWALL.settings.quality='auto';assert.equal(M.enabled(),true);}
 finally{delete globalThis.DEADWALL;}
});
test('219 neige : faces hautes blanchies, creux dégagés, rien sans neige',()=>{
 const w=24,h=24,src=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=(y*w+x)*4,pit=Math.hypot(x-12,y-12)<3;src[q]=src[q+1]=src[q+2]=pit?12:150;src[q+3]=255;}
 const at=(o,x,y)=>[...o.slice((y*w+x)*4,(y*w+x)*4+4)],l=[-.4,-.5,.77],bare=M.reliefPixels(src,w,h,l,.6),snowy=M.reliefPixels(src,w,h,l,.6,{snow:R.snow.roof}),flat=at(snowy,4,4);
 assert.deepEqual(M.reliefPixels(src,w,h,l,.6,{snow:0}),bare);assert.ok(flat[3]>140&&flat[2]>=flat[0]&&flat[0]>150,'toit plat blanc et froid : '+flat);
 const pit=at(snowy,12,12);assert.ok(pit[3]<flat[3]*.75||pit[0]<120,'creux dégagé : '+pit+' contre '+flat);
 for(let i=0;i<w*h;i++)src[i*4+3]=0;const none=M.reliefPixels(src,w,h,l,.6,{snow:1});for(let i=0;i<w*h;i++)assert.equal(none[i*4+3],0,'pas de neige hors du dessin');
});
test('219 planches : toit enneigé, intérieur nu ; deux tailles du même dessin ne se chassent pas',()=>{
 M.reset();const c=context(),image={width:128,height:128},rect=[0,0,128,128],snow={...noon,white:1},step=()=>M.pump(snow,.42,3000);for(let i=0;i<400&&(M.pending()||!i);i++)step();
 const draw=(w,kind)=>{const was=M.outside(kind);M.dress(c,image,rect,0,0,w,w);M.outside(was);};const frame=()=>{step();draw(4,'toit');draw(2,'toit');draw(4,null);};
 for(let i=0;i<8;i++)frame();step();assert.equal(M.diagnostics().late,0,'tout finit par être prêt');const n=M.diagnostics().reliefs;frame();assert.equal(M.diagnostics().reliefs,n);assert.ok(n>=3,'toit et intérieur ont chacun leur carte');
 assert.equal(M.outside('toit'),null);M.outside(null);
});
test('219 fond composé : recopié tel quel, bandes seules en marchant, dessin direct pendant un changement',()=>{
 M.reset();const c=context();for(let i=0;i<400&&(M.pending()||!i);i++)M.pump(noon,.42,3000);const boxes=[],o={name:'essai',clear:true,key:'a',scale:32,dpr:1,width:640,height:320,x:100,y:50,paint:(k,b)=>boxes.push(b)};
 for(let i=0;i<R.plate.calm;i++)assert.equal(M.plate(c,o),false);assert.equal(M.plate(c,o),true);assert.equal(boxes.length,1);M.plate(c,{...o,x:101});assert.equal(boxes.length,1,'dans la marge : rien à peindre');
 M.plate(c,{...o,x:100+(R.plate.margin+40)/32});assert.equal(boxes.length,2);const band=boxes[1],whole=boxes[0];assert.ok(band.r-band.l<(whole.r-whole.l)/2,'une bande, pas le calque');assert.ok(Math.abs(band.l-whole.r)<1e-6,'raccord exact');
 assert.equal(M.plate(c,{...o,key:'b'}),false);assert.ok(M.diagnostics().mebibytes<200);M.reset();
});
test('219 images gardées : au changement de lumière, une seule est repeinte par image',()=>{
 M.reset();const c=context();for(let i=0;i<400&&(M.pending()||!i);i++)M.pump(noon,.42,3000);let n=0;const all=()=>{for(let i=0;i<6;i++)M.cached(c,'mur'+i,i,0,2,2,()=>n++);};all();assert.equal(n,6);M.pump(noon,.42);all();assert.equal(n,6);
 M.pump({...noon,white:1},.42);n=0;all();assert.equal(n,1);for(let i=0;i<6;i++){M.pump({...noon,white:1},.42);all();}assert.equal(n,6);M.reset();
});
test('219 sans courant : voile léger et pastille, jamais un masque opaque',()=>{
 const g=read('src/game.js'),at=g.indexOf('drawUnpowered219(ctx,b,l,t,w,h){'),body=g.slice(at,g.indexOf('drawUnit(ctx,u)',at));assert.ok(at>0);assert.match(g,/d\.powerUse&&!b\.powered\)\{this\.drawUnpowered219/);
 const veil=Number(body.match(/rgba\(24,34,48,(\.\d+)\)/)[1]);assert.ok(veil<=.35);assert.match(body,/arc\(x,y,r/);
});
