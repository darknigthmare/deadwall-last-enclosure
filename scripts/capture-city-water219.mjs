// Captures de l'eau de la cité : puits, citernes et château d'eau, vus de dessus et en vue FPS (docs/WATER_219.md).
// Usage : PORT=8861 node scripts/server.mjs &  puis  node scripts/capture-city-water219.mjs <port> <dossier> [scènes…]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=createRequire('/')('playwright');
const { armTerrainCitadel217 } = require('../tests/helpers/terrain-fps217.cjs'),{ buildTerrainGame217 } = require('../tests/helpers/terrain-game217.cjs');
const [port='8861',out='reports/city-water219',...only]=process.argv.slice(2),S=out+'/';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1100,height:680}});page.on('pageerror',e=>console.log('ERR',e.message));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600));});
await page.goto('http://127.0.0.1:'+port+'/');await page.waitForFunction(()=>globalThis.DEADWALL?.waterSurface219&&DEADWALL.cityWater219);
const save=async(name,url)=>writeFileSync(S+name+'.png',Buffer.from(url.split(',')[1],'base64'));
// Une cité d'âge 10 : trois citernes, quatre puits (deux debout, un en chantier, un détruit), une ferme proche, une loin, un château d'eau.
await page.evaluate(([a,b])=>{
 globalThis.terrain=(0,eval)('('+a+')');globalThis.arm=(0,eval)('('+b+')');
 globalThis.town=(relief)=>{
  const g=DEADWALL,C=DeadwallCore,fresh=()=>{g.startNew('standard','17117');g.campaignIntro132?.skip?.();},ground=()=>{if(relief)terrain(g,DeadwallWorldLocal217.describe,17117,{});};fresh();ground();
  const core=g.core(),B=core.constructor,cx=C.grid(core.x),cy=C.grid(core.y);
  const free=(w,h,x0,y0)=>{for(let r=0;r<16;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){if(Math.max(Math.abs(x),Math.abs(y))!==r)continue;let ok=true;for(let j=0;j<h&&ok;j++)for(let i=0;i<w&&ok;i++)ok=g.world.placement(C.BUILDINGS.perimeterLight,cx+x0+x+i,cy+y0+y+j,0).valid;if(ok)return{gx:cx+x0+x,gy:cy+y0+y};}throw Error('place');};
  const put=(t,x,y)=>{const d=C.BUILDINGS[t],p=free(...d.size,x,y),b=new B(g.nextId++,t,p.gx,p.gy,0,1);b.health=b.def.health;b.powered=true;g.world.add(b);return b;};
  // Le monde de terrain ne se recharge pas : ses places sont lues d'abord, l'état posé par la sauvegarde ordinaire, puis le relief remis.
  const plan=[['up',5,4],['up',9,4],['dig',13,4],['down',13,-1]];
  if(relief){
   const sites=[],tower=free(3,3,-1,-9);for(const [stage,x,y]of plan){let p;for(let k=0;!p||sites.some(s=>Math.abs(s.gx-p.gx)<2&&Math.abs(s.gy-p.gy)<2);k+=2)p=free(2,2,x+k,y);sites.push({...p,stage,hits:0});}
   fresh();const d=g.serialize();d.urban.peakScore=1e5;d.urban.progression151={version:1,age:10};Object.assign(d.expansions127.modules.cityWater219,{wells:2,dig:50,sites});d.expansions127.modules.greatWorks219.works.waterTower={steps:3,left:0,wave:0};d.expansions127.modules.greatWorks219.sites.waterTower={...tower,scar:0};g.restoreSave(d);
   ground();const c=g.core(),B=c.constructor,cx=C.grid(c.x),cy=C.grid(c.y);for(const [x,y]of[[2,-3],[6,-3]]){const p=(()=>{for(let r=0;r<12;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(g.world.placement(C.BUILDINGS.fireCistern,cx+x+i,cy+y+j,0).valid)return[cx+x+i,cy+y+j];})();const b=new B(g.nextId++,'fireCistern',p[0],p[1],0,1,g.world.cityGeometry202);b.health=b.def.health;g.world.add(b);}
   g.siege.supplyCityWater219(150);g.loop=()=>{};g.settings.quality='high';g.units=[];g.zombies=[];return g;
  }
  put('fireCistern',6,-6);put('fireCistern',6,-1);put('fireCistern',10,-6);put('farm',1,7);g.siege.snapshot();
  const tower=free(3,3,-1,-9),d=g.serialize();d.urban.peakScore=1e5;d.urban.progression151={version:1,age:10};d.siege.tanks.forEach((t,i)=>{t.water=[112,60,14][i];});
  d.expansions127.modules.greatWorks219.works.waterTower={steps:3,left:0,wave:0};d.expansions127.modules.greatWorks219.sites.waterTower={...tower,scar:0};g.restoreSave(d);
  const sites=[];for(const [stage,x,y]of plan){const p=free(2,2,x,y);sites.push({...p,stage,hits:stage==='up'&&x===9?300:0});const e=g.serialize();Object.assign(e.expansions127.modules.cityWater219,{wells:sites.filter(s=>s.stage==='up').length,dig:sites.some(s=>s.stage==='dig')?50:0,sites});g.restoreSave(e);}
  g.loop=()=>{};g.settings.quality='high';g.units=[];g.zombies=[];return g;
 };
},[buildTerrainGame217.toString(),armTerrainCitadel217.toString()]);
const scenes={jour:[.5,0,300,1],pluie:[.5,.8,960.4,1],ete:[.5,0,300,2],gel:[.45,0,300,4],nuit:[.98,0,300,1],soir:[.73,0,300,1]};
const camera=await page.evaluate(()=>{const g=town(false),A=DeadwallCore.Seasons219Rules.assaults;globalThis.assaults=A;const c=g.core();return{x:c.x+250,y:c.y+60};});
await page.waitForTimeout(2500);
for(const [name,[clock,rain,elapsed,season]]of Object.entries(scenes)){if(only.length&&!only.includes(name))continue;
 const r=await page.evaluate(([clock,rain,elapsed,season,at])=>{const g=DEADWALL;g.dayClock=clock;const d=g.serialize();d.fieldcraft.opacity=Math.max(0,1-g.daylight())*.72;g.restoreSave(d);g.units=[];g.wave=assaults*(season-1)+1;g.dayClock=clock;g.weather=rain;g.elapsed=elapsed;Object.assign(g.camera,at,{zoom:1.35});g.render();
  // Coût d'une image : la même scène avec et sans les tracés de l'eau de la cité.
  const time=n=>{const t=performance.now();for(let i=0;i<n;i++){g.elapsed+=.05;g.render();}g.ctx.getImageData(0,0,1,1);return(performance.now()-t)/n;};
  const own=e=>e.kind!=='cityWater219',D=g.depthEntries;time(5);const all=[],bare=[];for(let k=0;k<6;k++){all.push(time(10));g.depthEntries=function(...a){return D.apply(this,a).filter(own);};bare.push(time(10));g.depthEntries=D;}g.elapsed=elapsed;g.render();
  const mid=a=>+a.sort((x,y)=>x-y)[a.length>>1].toFixed(2);return{avec:mid(all),sans:mid(bare),jour:g.daylight()};},[clock,rain,elapsed,season,camera]);
 console.log(name,JSON.stringify(r));await save('dessus-'+name,await page.evaluate(()=>DEADWALL.canvas.toDataURL()));}
// Pose d'un puits : portée du réseau et bâtiments servis ou trop loin.
if(!only.length||only.includes('pose')){await page.evaluate(at=>{const g=DEADWALL;g.wave=1;g.dayClock=.5;g.weather=0;Object.assign(g.camera,at,{zoom:.6});g.selectedBuild='cityWater219:dig';g.input.mouseWorldX=at.x+60;g.input.mouseWorldY=at.y+250;g.render();},camera);await save('dessus-pose',await page.evaluate(()=>{const u=DEADWALL.canvas.toDataURL();DEADWALL.cancelPlacement();return u;}));}
// Vue FPS sur le relief de cité.
if(!only.length||only.some(n=>n.startsWith('fps'))){
 console.log('fps',await page.evaluate(()=>{const g=town(true);const s=g.cityWater219.sites()[0];g.paused=true;arm(g,{x:s.gx-7,y:s.gy-1},{radius:60});g.loop=()=>{};const c=document.createElement('canvas');c.id='cv';Object.assign(c.style,{position:'fixed',left:0,top:0,width:'1100px',height:'620px',zIndex:99999});document.body.appendChild(c);
  globalThis.fps=DeadwallVertical175Render.createFPS(c,gl=>DeadwallLumenFPS219.create(gl,{quality:'high',strict:true}));// Œil libre, à quatre mètres du sol : la plate-forme de la citadelle cacherait le pied des ouvrages.
  const V=g.vertical175,T=DeadwallTerrainFPS217,q=V.moduleRef(V.presentation().controlled),ground=(x,y)=>T.elevation(g.world,x*32,y*32),lift=T.eye(g.world,{x:0,y:0,z:0},q.b).z;
  globalThis.look=(at,from)=>{const e={x:from.x,y:from.y,z:ground(from.x,from.y)+from.z-lift},a={x:at.x,y:at.y,z:ground(at.x,at.y)+at.z-lift},v=Object.create(g);Object.defineProperty(v,'vertical175',{value:{...V,muzzle:()=>e}});V.aim(Math.atan2(a.y-e.y,a.x-e.x),Math.atan2(a.z-e.z,Math.hypot(a.x-e.x,a.y-e.y)));return v;};
  const up=s,mid={x:up.gx+2.5,y:up.gy+1,z:1.2};globalThis.scene=()=>look(mid,{x:mid.x-1.5,y:mid.y+7.5,z:3.6});
  const t=[...g.world.buildings.values()].find(b=>b.type==='fireCistern');globalThis.tanks=()=>look({x:t.x/32,y:t.y/32,z:1.6},{x:t.x/32+4,y:t.y/32+8,z:3.6});
  return JSON.stringify({boxes:DeadwallCityWater219.fpsBoxes(g,DeadwallTerrainFPS217).length,sites:g.cityWater219.sites()});}));
 for(const [name,[clock,rain,elapsed,season]]of Object.entries({jour:scenes.jour,gel:scenes.gel,nuit:scenes.nuit})){
  if(only.length&&!only.includes('fps')&&!only.includes('fps-'+name))continue;
  console.log(name,await page.evaluate(([clock,rain,elapsed,season])=>{const g=DEADWALL;g.wave=assaults*(season-1)+1;g.dayClock=clock;g.weather=rain;g.elapsed=elapsed;const v=scene(),own=globalThis.DeadwallCityWater219,gl=document.getElementById('cv').getContext('webgl'),px=new Uint8Array(4),ok=fps.draw(v);
   const time=()=>{fps.draw(v);const t=performance.now();for(let i=0;i<6;i++){fps.draw(v);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);}return(performance.now()-t)/6;},mid=a=>+a.sort((x,y)=>x-y)[a.length>>1].toFixed(1),all=[],bare=[];
   for(let k=0;k<5;k++){all.push(time());globalThis.DeadwallCityWater219={};bare.push(time());globalThis.DeadwallCityWater219=own;}return JSON.stringify({ok,avec:mid(all),sans:mid(bare)});},[clock,rain,elapsed,season]));
  await save('fps-'+name,await page.evaluate(()=>{fps.draw(scene());return document.getElementById('cv').toDataURL();}));
  await save('fps-citernes-'+name,await page.evaluate(()=>{fps.draw(tanks());return document.getElementById('cv').toDataURL();}));}
}
await browser.close();
