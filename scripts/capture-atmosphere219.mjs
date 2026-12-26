// Captures de la vue FPS avancée sur le relief de cité, à plusieurs heures, météos et saisons (docs/ATMOSPHERE_219.md).
// Usage : PORT=8751 node scripts/server.mjs &  puis  node scripts/capture-atmosphere219.mjs <port> <dossier> [scènes…]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=createRequire('/')('playwright');
const { buildTerrainGame217 } = require('../tests/helpers/terrain-game217.cjs'),{ armTerrainCitadel217 } = require('../tests/helpers/terrain-fps217.cjs');
const [port='8751',out='reports/atmosphere219',...only]=process.argv.slice(2),S=out+'/';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1100,height:620}});page.on('pageerror',e=>console.log('ERR',e.message));page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,900))});
await page.goto('http://127.0.0.1:'+port+'/');await page.waitForFunction(()=>globalThis.DEADWALL?.startNew);
await page.evaluate(([a,b])=>{globalThis.build=(0,eval)('('+a+')');globalThis.arm=(0,eval)('('+b+')');const g=DEADWALL;g.startNew('standard','17117');g.campaignIntro132?.skip?.();g.spawnZombie('walker');globalThis.Z=g.zombies.at(-1).constructor;g.zombies.pop();
 const d=g.serialize();d.urban.peakScore=2200;d.urban.progression151={version:1,age:10};d.resources={wood:3000,scrap:3000,stone:3000,food:3000,fuel:2000,ammo:3000,medicine:50};g.restoreSave(d);g.paused=true;
 build(g,DeadwallWorldLocal217.describe,17117,{});arm(g,{x:96,y:96},{radius:60});
 const V=g.vertical175,q=V.moduleRef(V.presentation().controlled),e=V.muzzle(q);for(const [r,t] of [[14,0],[17,.2],[22,-.2],[30,.1],[40,.3],[55,-.1]]){const z=new Z(g.nextId++,'walker',(e.x+Math.cos(t-.5)*r)*32,(e.y+Math.sin(t-.5)*r)*32,g.difficulty,g.wave,g.local);g.zombies.push(z);}
 g.loop=()=>{};
 const c=document.createElement('canvas');c.id='cv';Object.assign(c.style,{position:'fixed',left:0,top:0,width:'1100px',height:'620px',zIndex:99999});document.body.appendChild(c);
 globalThis.fps=DeadwallVertical175Render.createFPS(c,gl=>DeadwallLumenFPS219.create(gl,{quality:'high',strict:true}));
 // Vue « Économie » : peintre d'origine, sur sa propre toile.
 const e2=c.cloneNode();e2.id='cvLow';document.body.appendChild(e2);globalThis.fpsLow=DeadwallVertical175Render.createFPS(e2);
},[buildTerrainGame217.toString(),armTerrainCitadel217.toString()]);
const scenes={midi:[.5,0,300,-.5,.05],matin:[.29,0,20,-.5,.05],soir:[.735,0,20,2.9,.03],averse:[.5,.95,960,1.2,-.05],nuit:[.02,0,20,-.5,.05],couvert:[.42,.4,960,-.5,0],plongee:[.4,0,20,-.5,-.28],
 // Vague 20 : deuxième assaut de l'hiver. Dernière valeur : vue « Économie ».
 neige:[.45,.7,960,-.5,-.05,20],neigePlongee:[.45,.4,960,-.5,-.28,20],neigeNuit:[.02,.7,960,-.5,-.05,20],neigeBasse:[.45,.7,960,-.5,-.05,20,true],pluieBasse:[.45,.7,960,-.5,-.05,1,true]};
for(const [name,[clock,rain,elapsed,yaw,pitch,wave=1,low=false]]of Object.entries(scenes)){if(only.length&&!only.includes(name))continue;
 const r=await page.evaluate(([c,r,e,yaw,pitch,wave,low])=>{const g=DEADWALL,V=g.vertical175,fps=low?fpsLow:globalThis.fps;g.wave=wave;g.dayClock=c;g.weather=r;g.elapsed=e;V.aim(yaw,pitch);const t=performance.now();let ok;for(let i=0;i<9;i++)ok=fps.draw(g);const gl=document.getElementById(low?'cvLow':'cv').getContext('webgl');const px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return{ok,ms:(performance.now()-t)/9,err:gl.getError(),a:DeadwallAtmosphere219.read(g).cover,white:DeadwallAtmosphere219.read(g).white,...fps.diagnostics()}},[clock,rain,elapsed,yaw,pitch,wave,low]);
 console.log(name,JSON.stringify(r));
 const url=await page.evaluate(low=>{(low?fpsLow:fps).draw(DEADWALL);return document.getElementById(low?'cvLow':'cv').toDataURL('image/png')},low);writeFileSync(S+'fps-'+name+'.png',Buffer.from(url.split(',')[1],'base64'));}
await browser.close();
