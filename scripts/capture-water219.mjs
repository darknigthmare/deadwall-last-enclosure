// Captures de l'eau régionale vue de dessus : rivière, ruisseau, mer, lac, étang, mare, pont, averse, nuit, soir (docs/WATER_219.md).
// Usage : npm run build && PORT=8751 node scripts/server.mjs &  puis  node scripts/capture-water219.mjs <port> <dossier> [scènes…]
import { createRequire } from 'node:module';import {mkdirSync,writeFileSync} from 'node:fs';
const {chromium}=createRequire('/')('playwright'),[port='8751',out='reports/water219',...only]=process.argv.slice(2),S=out+'/';mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:800,height:480}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:'+port+'/');await p.waitForFunction(()=>globalThis.DEADWALL?.waterSurface219);
await p.evaluate(()=>{const g=DEADWALL;g.startNew('standard','17117');g.campaignIntro132?.skip?.();g.loop=()=>{};g.settings.quality='high';
 globalThis.shot=(x,y,scale,clock,rain,elapsed,old)=>{g.dayClock=clock;g.weather=rain;g.elapsed=elapsed;g.settings.quality=old?'low':'high';const w=g.frontier.world(),c=g.ctx,W=g.canvas.width,H=g.canvas.height,view={l:x-W/scale/2,r:x+W/scale/2,t:y-H/scale/2,b:y+H/scale/2};
  c.setTransform(1,0,0,1,0,0);const t=[];for(let i=0;i<30;i++){const s=performance.now();c.save();c.translate(W/2,H/2);c.scale(scale,scale);c.translate(-x,-y);DeadwallGround135.draw(c,w,view,{scale,time:g.elapsed});DeadwallWaterArt165.drawCrossings(c,w,view,{scale});c.restore();c.getImageData(0,0,1,1);t.push(performance.now()-s);if(i>0&&!g.waterSurface219.diagnostics().pending)break;}
  return{max:Math.max(...t).toFixed(0),last:t.at(-1).toFixed(1),...g.waterSurface219.diagnostics()};};});
const scenes=await p.evaluate(()=>{const w=DEADWALL.frontier.world(),h=w.hydrology,F=k=>h.features.find(f=>f.kind===k),mid=f=>f.points[Math.floor(f.points.length/2)],box=f=>({x:f.bounds.x+f.bounds.w/2,y:f.bounds.y+f.bounds.h/2}),sea=h.coast.toWorld(h.coast.inlandAt(9000)-6,9000),br=h.crossings.find(c=>c.length>10)||h.crossings[0],pool=box(F('pool')),pond=box(F('pond')),lake=F('lake').points[4];
 return{riviere:[mid(F('river')).x,mid(F('river')).y,26,.45,0,333],ruisseau:[mid(F('stream')).x,mid(F('stream')).y,40,.45,0,333],mer:[sea.x,sea.y,22,.45,0,340],large:[sea.x-120,sea.y,3,.45,0,340],lac:[lake.x,lake.y,16,.45,0,20],etang:[pond.x,pond.y,20,.7,0,20],mare:[pool.x,pool.y,40,.5,0,20],pont:[br.x,br.y,24,.45,0,20],averse:[mid(F('river')).x,mid(F('river')).y,30,.5,.9,960],nuit:[sea.x,sea.y,22,.02,0,340],soir:[lake.x,lake.y,16,.72,0,20]}});
for(const [n,a]of Object.entries(scenes)){if(only.length&&!only.includes(n))continue;console.log(n,JSON.stringify(await p.evaluate(a=>shot(...a),a)));
 writeFileSync(S+n+'.png',Buffer.from((await p.evaluate(()=>DEADWALL.canvas.toDataURL())).split(',')[1],'base64'));}
await b.close();
