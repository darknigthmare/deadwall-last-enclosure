// Captures de l'herbe, des gerbes et de la peau en vue FPS avancée (docs/ATMOSPHERE_219.md), œil posé où l'on veut.
// Usage : PORT=8751 node scripts/server.mjs &  puis  [GRAINE=11] node scripts/capture-instanced219.mjs <port> <dossier> [scènes…]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=createRequire('/')('playwright');
const { buildTerrainGame217 } = require('../tests/helpers/terrain-game217.cjs'),{ armTerrainCitadel217 } = require('../tests/helpers/terrain-fps217.cjs');
const [port='8751',out='reports/instanced219',...only]=process.argv.slice(2);mkdirSync(out,{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1000,height:560}});page.on('pageerror',e=>console.log('ERR',e.message));page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/ReadPixels/.test(m.text()))console.log(m.type(),m.text().slice(0,900))});
await page.goto('http://127.0.0.1:'+port+'/');await page.waitForFunction(()=>globalThis.DEADWALL?.startNew);
await page.evaluate(([a,b,seed])=>{const build=(0,eval)('('+a+')'),arm=(0,eval)('('+b+')'),g=DEADWALL;g.startNew('standard','17117');g.campaignIntro132?.skip?.();g.spawnZombie('walker');globalThis.Z=g.zombies.at(-1).constructor;g.zombies.pop();
 const d=g.serialize();d.urban.peakScore=2200;d.urban.progression151={version:1,age:10};d.resources={wood:3000,scrap:3000,stone:3000,food:3000,fuel:2000,ammo:3000,medicine:50};g.restoreSave(d);g.paused=true;build(g,DeadwallWorldLocal217.describe,seed,{});arm(g,{x:96,y:96},{radius:90});g.loop=()=>{};
 const V=g.vertical175,q=V.moduleRef(V.presentation().controlled);globalThis.home=V.muzzle(q);globalThis.shots=[];globalThis.at=null;globalThis.fire=null;
 // Peintre seul : œil déplacé et tirs fournis pour l'image, sans toucher à la partie.
 const real={muzzle:V.muzzle,presentation:V.presentation};g.vertical175=Object.create(V,Object.fromEntries(Object.entries({muzzle:m=>at||real.muzzle(m),presentation:()=>{const s=real.presentation();return shots.length?{...s,traces:shots}:s;},sightQuery:()=>Object.assign(()=>true,{raised:()=>true})}).map(([k,value])=>[k,{value}])));
 const T=g.world.terrain217,W=DeadwallWaterSurface219.cityTexture(T),n=T.tiles;globalThis.sea=null;for(let y=8;y<n-8;y++)for(let x=8;x<n-8;x++){const w=T.water[y*n+x],s=W.data[(y*n*2+n+x)*4+2]/255;if((w===1||w===2)&&s>.1&&!T.water[y*n+x+3]&&(!sea||s>sea.s))globalThis.sea={x,y,s};}
 const c=document.createElement('canvas');c.id='cv';Object.assign(c.style,{position:'fixed',left:0,top:0,width:'1000px',height:'560px',zIndex:99999});document.body.appendChild(c);globalThis.fps=DeadwallVertical175Render.createFPS(c,gl=>DeadwallLumenFPS219.create(gl,{quality:'high',strict:true}));
},[buildTerrainGame217.toString(),armTerrainCitadel217.toString(),Number(process.env.GRAINE)||17117]);
console.log('rivage',JSON.stringify(await page.evaluate(()=>[sea,DEADWALL.world.terrain217.tiles])));
// dx, dy depuis l'affût ; haut : au-dessus du sol ; puis heure, pluie, vague, regard, et ce que la scène ajoute.
const S={herbe:{d:[-16,-9],up:1.7,clock:.36,yaw:-.5,pitch:-.12},contrejour:{d:[-16,-9],up:1.1,clock:.72,yaw:2.9,pitch:-.05},herbeNeige:{d:[-16,-9],up:1.7,clock:.45,yaw:-.5,pitch:-.12,wave:20},
 peau:{d:[-16,-9],up:1.65,clock:.33,yaw:-.5,pitch:-.03,bodies:[[2.1,.0],[3.2,-.35],[4.6,.3]]},horde:{d:[-16,-9],up:4,clock:.4,yaw:-.5,pitch:-.05,crowd:220},
 tirs:{d:[-16,-9],up:1.65,clock:.4,yaw:-.5,pitch:-.06,bodies:[[5,.12]],shots:[[5,.12,1.2],[4.2,-.18,0],[6.5,-.3,0],[7,.35,0]]},pluie:{d:[-16,-9],up:1.7,clock:.45,rain:.95,yaw:-.5,pitch:-.25},braises:{fire:true,up:1.7,clock:.95,yaw:0,pitch:.12},embruns:{sea:true,up:1.9,clock:.4,yaw:2.2,pitch:-.05,wind:1}};
for(const [name,s]of Object.entries(S)){if(only.length&&!only.includes(name))continue;
 const r=await page.evaluate(s=>{const g=DEADWALL,V=g.vertical175,near=s.fire?[...g.world.buildings.values()].filter(b=>!b.dead&&b.w>=2).sort((a,b)=>Math.hypot(a.x/32-home.x,a.y/32-home.y)-Math.hypot(b.x/32-home.x,b.y/32-home.y)).find(b=>Math.hypot(b.x/32-home.x,b.y/32-home.y)>8):null,T=DeadwallTerrainFPS217,q=V.moduleRef(V.presentation().controlled),x=near?near.x/32-near.w/2-6:s.sea?sea.x+5:home.x+s.d[0],y=near?near.y/32:s.sea?sea.y:home.y+s.d[1],ground=T.elevation(g.world,x*32,y*32),up=T.eye(g.world,home,q.b).z-home.z;
  if(near){const real=g.siege.snapshot.bind(g.siege);g.siege=Object.create(g.siege,{snapshot:{value:()=>({...real(),fires:[{id:near.id,heat:4}]})}});console.warn('feu',near.type,near.w,near.h);}
  at={...home,x,y,z:ground+s.up-up};g.wave=s.wave||1;g.dayClock=s.clock;g.weather=s.rain||(s.wind?.7:0);g.elapsed=960;V.aim(s.yaw,s.pitch);g.zombies.length=0;shots=[];const kinds=['walker','runner','armored'];
  const put=(r,t,k)=>{const X=(x+Math.cos(s.yaw+t)*r)*32,Y=(y+Math.sin(s.yaw+t)*r)*32,z=new Z(g.nextId++,k,X,Y,g.difficulty,g.wave,g.local);z.facing=s.yaw+t+Math.PI;g.zombies.push(z);};
  (s.bodies||[]).forEach(([r,t],i)=>put(r,t,kinds[i%3]));for(let i=0;i<(s.crowd||0);i++)put(18+(i%37)*1.5,-.6+((i*7)%60)/50,kinds[i%3]);
  const draw=n=>{let ok;for(let i=0;i<n;i++)ok=fps.draw(g);return ok;};draw(8);if(s.shots){shots=s.shots.map(([r,t,h])=>{const X=x+Math.cos(s.yaw+t)*r,Y=y+Math.sin(s.yaw+t)*r;return{from:{...at},to:{x:X,y:Y,z:T.elevation(g.world,X*32,Y*32)-up+h},life:.1};});draw(1);shots=[];g.elapsed+=.13;}
  // Rivage : l'instant du front le plus venté des deux heures qui viennent, vague en plein éclat.
  if(s.sea){let best=0,when=960;for(let t=960;t<8160;t+=20){g.elapsed=t;const v=Math.abs(DeadwallAtmosphere219.read(g).wind);if(v>best){best=v;when=t;}}g.elapsed=when;console.warn('vent',best|0);draw(6);let most=0,at0=when;for(let k=0;k<10;k++){g.elapsed=when+k*.3;draw(1);const n=fps.diagnostics().advanced.grains-0;if(n>most){most=n;at0=g.elapsed;}}g.elapsed=at0;}const gl=document.getElementById('cv').getContext('webgl'),px=new Uint8Array(4),t=performance.now(),ok=draw(3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const d=fps.diagnostics();return{ok,ms:Math.round((performance.now()-t)/3),err:gl.getError(),sommets:d.dynamicVertices,foule:d.advanced?.crowd,touffes:d.advanced?.tufts,grains:d.advanced?.grains};},s);
 console.log(name,JSON.stringify(r));const url=await page.evaluate(()=>{fps.draw(DEADWALL);return document.getElementById('cv').toDataURL('image/png')});writeFileSync(out+'/'+name+'.png',Buffer.from(url.split(',')[1],'base64'));}
await browser.close();
