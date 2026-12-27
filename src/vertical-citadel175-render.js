/* Procedural integration geometry. The FPS is WebGL with a depth buffer, not a zoomed 2D canvas. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.VerticalCitadel175;
 const S=root.DeadwallVertical175State||(typeof require==='function'?require('./vertical-citadel175-state.js'):null);
 const alive=b=>b&&!b.dead&&b.health>0;
 function install(g){if(!g.vertical175||g.vertical175Art)return;const V=g.vertical175;
  function structure(ctx,b){const state=V.presentation(),s=state.sites.find(s=>s.id===b.id),def=R.bases[b.type];if(!s||!b.completed)return false;
   const q=S.bounds(b),w=q.w*R.tile,h=q.h*R.tile,p=V.pose(),cut=p.site===b.id?p.level:s.decks.length-1;
   const top=Math.min(cut,s.decks.length-1),z=def.height+top*R.deckRise,H=z*R.projectedHeight,left=b.left,y=b.top-H;
   ctx.save();ctx.fillStyle='rgba(0,0,0,.32)';ctx.fillRect(left+18,b.top+12,w+H*.4,h);
   ctx.fillStyle=def.age177?def.color:'#414940';ctx.beginPath();ctx.moveTo(left,y+h);ctx.lineTo(left+w,y+h);ctx.lineTo(left+w,b.bottom);ctx.lineTo(left,b.bottom);ctx.closePath();ctx.fill();
   ctx.strokeStyle='#252d28';ctx.lineWidth=3;ctx.stroke();
   for(let k=0;k<Math.ceil(z/3);k++){const line=b.bottom-k*3*R.projectedHeight;ctx.strokeStyle=k%2?'#596053':'#353f36';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left,line);ctx.lineTo(left+w,line);ctx.stroke();}
   if(!def.wall){ctx.fillStyle='#2b352e';for(let k=0;k<4;k++)ctx.fillRect(left+18+k*(w-48)/3,b.top-H+14,12,H+h-14);}
   ctx.fillStyle=def.age177?def.roof:'#b2aa90';ctx.fillRect(left,y,w,h);ctx.fillStyle=def.age177?def.color:'#8d907e';ctx.fillRect(left+7,y+7,w-14,h-14);
   ctx.strokeStyle='#d2c7a0';ctx.lineWidth=5;for(const rail of V.network.railGeometry(b,top)){if(rail.type!=='edgeRail')continue;ctx.beginPath();ctx.moveTo(rail.x*R.tile,rail.y*R.tile-H);ctx.lineTo((rail.x+rail.w)*R.tile,(rail.y+rail.h)*R.tile-H);ctx.stroke();}
   ctx.strokeStyle='#535e51';ctx.lineWidth=1;for(let j=24;j<h;j+=32){ctx.beginPath();ctx.moveTo(left+8,y+j);ctx.lineTo(left+w-8,y+j);ctx.stroke();}
   const entry=V.entrance(b);ctx.fillStyle='#202a25';ctx.fillRect(b.x-16,b.y-H-20,32,40);ctx.strokeStyle='#dec475';ctx.lineWidth=2;ctx.strokeRect(b.x-16,b.y-H-20,32,40);
   for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(b.x-14,b.y-H-17+i*6);ctx.lineTo(b.x+14,b.y-H-17+i*6);ctx.stroke();}
   ctx.fillStyle='#c6b985';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText(z+' m · '+(top+1)+' palier'+(top?'s':''),b.x,y-10);
   if(p.site!==b.id&&Math.hypot(g.player.x-entry.x,g.player.y-entry.y)<180){ctx.fillStyle='#d8c17d';ctx.beginPath();ctx.arc(entry.x,entry.y,7,0,Math.PI*2);ctx.fill();ctx.fillText('ENTRÉE',entry.x,entry.y+20);}
   for(const m of s.decks[top].modules){const d=R.modules[m.kind],box=S.moduleBox(b,m,z),x=box.x*R.tile,yy=box.y*R.tile-H,mw=box.w*R.tile,mh=box.h*R.tile;
    ctx.globalAlpha=m.progress<1?.45:1;ctx.fillStyle=d.range?'#455449':!!d.production?.food?'#6b8e6b':!!d.light?'#d1bb73':'#626c59';ctx.fillRect(x,yy,mw,mh);ctx.strokeStyle='#303b32';ctx.lineWidth=3;ctx.strokeRect(x,yy,mw,mh);
    if(d.range){const sx=x+mw/2,sy=yy+mh/2;ctx.fillStyle='#2e3831';ctx.beginPath();ctx.arc(sx,sy,mw*.34,0,Math.PI*2);ctx.fill();ctx.strokeStyle=state.controlled===m.id?'#f0d38b':'#9da894';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+Math.cos(m.yaw)*mw*.85,sy+Math.sin(m.yaw)*mw*.85);ctx.stroke();ctx.fillStyle='#d0bf92';ctx.font='10px sans-serif';ctx.fillText(m.ammo+' · '+Math.round(m.heat)+'°',sx,yy+mh+13);}
    else{ctx.fillStyle='#d1c49d';ctx.font='10px sans-serif';ctx.fillText(d.name.split(' ')[0].toUpperCase(),x+mw/2,yy+mh/2);}
    if(m.progress<1){ctx.fillStyle='#e1bb63';ctx.fillRect(x,yy+mh+4,mw*m.progress,3);}ctx.globalAlpha=1;
   }
   if(def.gate){const gh=def.gateClearance*R.projectedHeight;ctx.fillStyle=b.gateMode==='open'?'#18231b':'#75796b';ctx.fillRect(left+7,b.bottom-gh,w-14,gh);ctx.strokeStyle='#c3af78';ctx.lineWidth=3;ctx.strokeRect(left+7,b.bottom-gh,w-14,gh);ctx.fillStyle='#ecd395';ctx.fillText(b.gateMode==='open'?'PASSAGE OUVERT':'PORTE '+(b.gateMode==='closed'?'VERROUILLÉE':'AUTOMATIQUE'),b.x,b.bottom+16);}
   const next=s.decks[top+1];if(next&&next.progress<1){ctx.strokeStyle='#d5b567';ctx.setLineDash([9,6]);ctx.lineWidth=3;ctx.strokeRect(left+9,y-R.deckRise*R.projectedHeight+9,w-18,h-18);ctx.setLineDash([]);ctx.fillStyle='#e2c779';ctx.fillText('DALLE EN CHANTIER '+Math.round(next.progress*100)+' %',b.x,y-R.deckRise*R.projectedHeight-7);}
   ctx.restore();return true;
  }
  const draw=g.drawBuilding.bind(g);g.drawBuilding=(ctx,b,...a)=>R.bases[b.type]&&structure(ctx,b)?undefined:draw(ctx,b,...a);
  function crate(ctx,x,y,z){ctx.save();ctx.translate(x,y-z*R.projectedHeight);ctx.fillStyle='#907147';ctx.fillRect(-11,-17,22,16);ctx.strokeStyle='#d3bd86';ctx.lineWidth=2;ctx.strokeRect(-11,-17,22,16);ctx.beginPath();ctx.moveTo(-10,-16);ctx.lineTo(10,-2);ctx.moveTo(10,-16);ctx.lineTo(-10,-2);ctx.stroke();ctx.restore();}
  function bridge(ctx,q){const x=q.x*R.tile,y=q.y*R.tile-q.z*R.projectedHeight,w=q.w*R.tile,h=q.h*R.tile,horizontal=q.ports[0].y===q.ports[1].y,done=q.link.progress===1;ctx.save();ctx.globalAlpha=done?1:.45;ctx.fillStyle=q.definition.tier<2?'#856941':'#667061';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#252e28';ctx.lineWidth=2;
   for(let i=0;i<(horizontal?w:h);i+=16){ctx.beginPath();if(horizontal){ctx.moveTo(x+i,y);ctx.lineTo(x+i,y+h);}else{ctx.moveTo(x,y+i);ctx.lineTo(x+w,y+i);}ctx.stroke();}
   ctx.strokeStyle='#c1b383';ctx.lineWidth=4;ctx.beginPath();if(horizontal){ctx.moveTo(x,y+3);ctx.lineTo(x+w,y+3);ctx.moveTo(x,y+h-3);ctx.lineTo(x+w,y+h-3);}else{ctx.moveTo(x+3,y);ctx.lineTo(x+3,y+h);ctx.moveTo(x+w-3,y);ctx.lineTo(x+w-3,y+h);}ctx.stroke();
   ctx.globalAlpha=1;ctx.fillStyle='#ece1bb';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText('LIAISON '+q.link.id+' · '+q.z+' m'+(done?'':' · '+Math.round(q.link.progress*100)+' %'),x+w/2,y-6);ctx.restore();}
  const player=g.drawPlayer.bind(g);g.drawPlayer=(ctx,...a)=>{const p=V.pose();if(p.z){ctx.save();ctx.translate(0,-p.z*R.projectedHeight);player(ctx,...a);ctx.restore();}else player(ctx,...a);if(V.network.carrying())crate(ctx,g.player.x+12,g.player.y-3,p.z);};
  const unit=g.drawUnit.bind(g);g.drawUnit=(ctx,u,...args)=>{const p=V.population.pose(u);ctx.save();ctx.translate(0,-p.z*(p.px||R.projectedHeight));unit(ctx,u,...args);ctx.restore();};
  const zombie=g.drawZombie.bind(g);g.drawZombie=(ctx,e,...args)=>{const p=V.enemyPose(e);ctx.save();ctx.translate(0,-p.z*R.projectedHeight);zombie(ctx,e,...args);ctx.restore();};
  function projectedVisible(entry,v){
   const e=entry.entity;if(!e||typeof entry.draw==='function')return true;
   // Other painters own their visibility and may use synthetic building records without sizes or coordinates.
   if(entry.kind===1&&g.world.buildings.get(e.id)!==e)return true;
   if(!Number.isFinite(e.x)||!Number.isFinite(e.y))return true;
   if(entry.kind===1&&R.bases[e.type]){
    const site=V.presentation().sites.find(s=>s.id===e.id),height=R.bases[e.type].height+Math.max(0,(site?.decks.length||1)-1)*R.deckRise,H=height*R.projectedHeight;
    return e.right+H*.4+20>=v.left&&e.left-20<=v.right&&e.bottom+30>=v.top&&e.top-H-30<=v.bottom;
   }
   if(entry.kind===1&&e.geometryVersion202===1){
    // The ordinary city painter owns these projected roofs. A tall roof may
    // remain on screen after its entire ground footprint has left the view.
    const q=root.DeadwallBuildingVariants157?.metricFrame202(e)?.bounds;
    if(q)return q.x+q.w>=v.left&&q.x<=v.right&&q.y+q.h>=v.top&&q.y<=v.bottom;
   }
   const pose=entry.kind===4?V.pose():entry.kind===3?V.enemyPose(e):entry.kind===2?V.population.pose(e):null;
   const vehicleBody=entry.kind===6&&e.metric174===1?g.expeditions?.vehicleBody175?.(e.x,e.y,e.angle):null;
   const radius=entry.kind===0?Math.max((e.radius||0)+20,(e.renderSize||0)/2+10):entry.kind===1?Math.max(e.w,e.h)*R.tile+40:entry.kind===5?38:entry.kind===6?(vehicleBody?Math.hypot(vehicleBody.w,vehicleBody.h)/2+10:40):28;
   return entry.kind>6||g.visible(e.x,e.y-(pose?.z||0)*(pose?.px||R.projectedHeight),radius,v);
  }
  // The queue's ground-space culling must include the displaced upper silhouette.
  // Filter it again in projected space so low objects do not inherit that wider view.
  const depth=g.depthEntries.bind(g);g.depthEntries=v=>{const entries=depth({...v,bottom:v.bottom+Math.max(R.maxHeight*R.projectedHeight,g.greatWorks219?.crest?.()||0)+40}).filter(e=>projectedVisible(e,v)),p=V.pose();if(p.site){const b=g.world.buildings.get(p.site),entry=entries.find(e=>e.entity===g.player);if(b&&entry)entry.depth=b.bottom+.1;}
   const playerEntry=entries.find(e=>e.entity===g.player),bridgeActors=new Map();
   for(const entry of entries)if(entry.entity&&(entry.kind===3||entry.kind===2)){const q=entry.kind===3?V.enemyPose(entry.entity):V.population.pose(entry.entity),b=q.site&&g.world.buildings.get(q.site);if(b&&q.z>0)entry.depth=(q.depth??b.bottom)+.05;if(q.bridge){if(!bridgeActors.has(q.bridge))bridgeActors.set(q.bridge,[]);bridgeActors.get(q.bridge).push(entry);}}
   for(const e of V.presentation().giants){const definition=R.siege.kinds[e.kind],height=definition.height*R.projectedHeight,radius=definition.radius*R.tile*1.3;if(!g.visible(e.x,e.y-height/2,Math.max(radius,height/2+radius),v))continue;entries.push({depth:e.y,id:e.id,kind:9,draw:ctx=>{const d=R.siege.kinds[e.kind],H=d.height*R.projectedHeight,w=d.radius*R.tile;ctx.save();ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(e.x,e.y,w*1.3,w*.45,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=e.windup?'#996b4b':'#665f4a';ctx.fillRect(e.x-w/2,e.y-H,w,H*.65);ctx.fillStyle='#918373';ctx.fillRect(e.x-w*.3,e.y-H-w*.4,w*.6,w*.5);ctx.fillStyle='#434b3c';ctx.fillRect(e.x-w/2,e.y-H*.4,w*.38,H*.4);ctx.fillRect(e.x+w*.12,e.y-H*.4,w*.38,H*.4);if(e.windup){ctx.strokeStyle='#e6b16b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,(d.reach+d.radius)*R.tile,0,Math.PI*2);ctx.stroke();}ctx.fillStyle='#dfc38b';ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillText(d.name,e.x,e.y-H-w*.6);ctx.restore();}});}
   const network=V.network.presentation();
   for(const {link,shape:q}of network.links){if(!q)continue;const a=g.world.buildings.get(link.a.site),b=g.world.buildings.get(link.b.site),d=Math.max(a.bottom,b.bottom)+.04;entries.push({depth:d,id:link.id,kind:8,draw:ctx=>bridge(ctx,q)});
    const entry=playerEntry;if(entry&&Math.abs(p.z-q.z)<.01&&g.player.x>=q.x*R.tile&&g.player.x<=(q.x+q.w)*R.tile&&g.player.y>=q.y*R.tile&&g.player.y<=(q.y+q.h)*R.tile)entry.depth=Math.max(entry.depth,d+.1);
    for(const e of bridgeActors.get(link.id)||[])e.depth=Math.max(e.depth,d+.06);
   }
   for(const c of network.crates){const b=g.world.buildings.get(c.site);entries.push({depth:b?b.bottom+.09:c.y,id:c.module.id,kind:8,draw:ctx=>crate(ctx,c.x,c.y,c.z)});}
   entries.sort((a,b)=>a.depth-b.depth||a.kind-b.kind||a.id-b.id);return entries;};
  const render=g.render.bind(g);g.render=(...a)=>{render(...a);const state=V.presentation();if(!state.traces.length||g.frontier?.active())return;const ctx=g.ctx;ctx.save();ctx.setTransform(g.dpr,0,0,g.dpr,0,0);ctx.translate(g.width/2,g.height/2);ctx.scale(g.camera.zoom,g.camera.zoom);ctx.translate(-g.camera.x,-g.camera.y);ctx.strokeStyle='#f1d09a';ctx.lineWidth=2;for(const t of state.traces){ctx.beginPath();ctx.moveTo(t.from.x*R.tile,t.from.y*R.tile-t.from.z*(t.from.px||R.projectedHeight));ctx.lineTo(t.to.x*R.tile,t.to.y*R.tile-t.to.z*R.projectedHeight);ctx.stroke();}ctx.restore();};
  g.vertical175Art={structure};
 }
 // Presentation-only buffers and gait history never write to actors or save owners.
 const FACES=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]];
 const CORNERS=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
 const TRIANGLES=[0,1,2,0,2,3],SHADES=[.5,1,.68,.83,.6,.75];
 class VertexBuffer {
  constructor(){this.data=new Float32Array(4096);this.length=0;}
  reset(){this.length=0;}
  reserve(count){
   if(this.length+count>this.data.length){let size=this.data.length;while(size<this.length+count)size*=2;const next=new Float32Array(size);next.set(this.data.subarray(0,this.length));this.data=next;}
  }
  push(...values){this.reserve(values.length);this.data.set(values,this.length);this.length+=values.length;}
  vertex(x,y,z,r,g,b){this.reserve(6);const i=this.length,d=this.data;d[i]=x;d[i+1]=y;d[i+2]=z;d[i+3]=r;d[i+4]=g;d[i+5]=b;this.length+=6;}
 }
 function cube(out,box,tint,pose=null){
  const {x,y,z,w,h,d}=box,cos=pose?Math.cos(pose.yaw):1,sin=pose?Math.sin(pose.yaw):0;
  for(let face=0;face<FACES.length;face++)for(const index of TRIANGLES){
   const corner=CORNERS[FACES[face][index]],px=x+corner[0]*w,py=y+corner[1]*h;
   const dx=pose?px-pose.x:px,dy=pose?py-pose.y:py,shade=SHADES[face];
   const tx=pose?pose.x+dx*cos-dy*sin:px,ty=pose?pose.y+dx*sin+dy*cos:py,tz=z+corner[2]*d;
   if(out.vertex)out.vertex(tx,ty,tz,tint[0]*shade,tint[1]*shade,tint[2]*shade);else out.push(tx,ty,tz,tint[0]*shade,tint[1]*shade,tint[2]*shade);
  }
 }
 function humanoid(out,x,y,H,r,yaw,stride=0,telegraph=false,floor=0){
  // Authored body faces local -Y; the simulation's zero yaw faces +X.
  const pose={x,y,yaw:yaw+Math.PI/2},skin=telegraph?[.56,.30,.20]:[.39,.42,.31],step=stride*r*.3;
  cube(out,{x:x-r*.65,y:y-r*.45,z:floor+H*.35,w:r*1.3,h:r*.9,d:H*.45},skin,pose);
  cube(out,{x:x-r*.42,y:y-r*.42,z:floor+H*.82,w:r*.84,h:r*.84,d:H*.18},[.60,.56,.43],pose);
  cube(out,{x:x-r*.6,y:y-r*.25+step,z:floor,w:r*.43,h:r*.5,d:H*.38},[.22,.27,.21],pose);
  cube(out,{x:x+r*.17,y:y-r*.25-step,z:floor,w:r*.43,h:r*.5,d:H*.38},[.22,.27,.21],pose);
  for(const side of [-1,1])cube(out,{x:x+side*r*.85-r*.16,y:y-r*.2,z:floor+(telegraph?H*.7:H*.38),w:r*.32,h:r*.4,d:H*.4},skin,pose);
 }
 // Au loin : deux volumes gardent la taille et la place exactes de l'infecté.
 function farActor(out,x,y,H,r,floor=0){cube(out,{x:x-r*.6,y:y-r*.6,z:floor,w:r*1.2,h:r*1.2,d:H*.82},[.33,.36,.28]);cube(out,{x:x-r*.42,y:y-r*.42,z:floor+H*.82,w:r*.84,h:r*.84,d:H*.18},[.60,.56,.43]);}
 // Point le plus avancé des sommets `from`…`to` (six nombres chacun), à moins de 35 cm de l'axe du regard ; nul sans sommet.
 function muzzleOf(d,from,to,view,yaw,pitch){
  const c=Math.cos(yaw),s=Math.sin(yaw),e=Math.cos(pitch),q=Math.sin(pitch),sum=[0,0,0];let best=0,n=0;
  const ahead=i=>{const x=d[i]-view.x,y=d[i+1]-view.y,z=d[i+2]-view.z,f=(x*c+y*s)*e+z*q;return Math.abs(y*c-x*s)<.35&&Math.abs(z*e-(x*c+y*s)*q)<.35?f:0;};
  for(let i=from;i<to;i+=6)best=Math.max(best,ahead(i));if(!(best>.2))return null;
  for(let i=from;i<to;i+=6)if(ahead(i)>best-.02){for(let j=0;j<3;j++)sum[j]+=d[i+j];n++;}
  return sum.map(v=>v/n);
 }
 // Arrivée d'un tir réel : lieu, sens, nature de ce qui est touché. `key` : le tir lui-même, pour ne peindre sa gerbe qu'une fois.
 function impact(g,t,a,b,up,floorAt,Inst,giants){const l=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)||1,floor=floorAt(b.x*R.tile,b.y*R.tile);return{key:t,x:b.x,y:b.y,z:b.z,dx:(b.x-a.x)/l,dy:(b.y-a.y)/l,floor:Math.min(floor,b.z),kind:Inst.struck(g,t.to,up,floorAt,giants)};}
 function createMotionSampler(){
  const history=new WeakMap();
  return function sample(actor,time,z=0,reducedMotion=false){
   const x=actor.x/R.tile,y=actor.y/R.tile,previous=history.get(actor);
   if(![x,y,z,time].every(Number.isFinite)){history.delete(actor);return 0;}
   if(previous&&time===previous.time&&x===previous.x&&y===previous.y&&z===previous.z)return reducedMotion?0:previous.value;
   const dt=previous?time-previous.time:0,distance=previous?Math.hypot(x-previous.x,y-previous.y,z-previous.z):0;
   // Re-entry after an unseen interval, teleport or restored clock starts idle.
   const continuous=previous&&dt>0&&dt<=.5&&distance<=Math.max(1,dt*60);
   const phase=continuous?(previous.phase+distance*Math.PI*2/1.2)%(Math.PI*2):0;
   const value=continuous&&distance>1e-6&&!reducedMotion?Math.sin(phase):0;
   history.set(actor,{x,y,z,time,phase,value});return value;
  };
 }
 function createStaticMesh(){
  const mesh=new VertexBuffer();let previous=[],joined=null;
  // `extra` : maillage déjà prêt (src/plan-fps219.js), joint à la suite des boîtes ; le même objet n'est pas recopié.
  return {mesh,update(boxes,extra=null){
   const values=[];for(const {box,tint,pose}of boxes){values.push(box.x,box.y,box.z,box.w,box.h,box.d,...tint);if(pose)values.push(pose.yaw);}
   if(extra===joined&&values.length===previous.length&&values.every((value,i)=>value===previous[i]))return false;
   previous=values;mesh.reset();for(const {box,tint,pose}of boxes)cube(mesh,box,tint,pose||null);
   if(extra){mesh.reserve(extra.length);mesh.data.set(extra.data,mesh.length);mesh.length+=extra.length;}joined=extra;return true;
  }};
 }
 // `advanced` (src/lumen-fps219.js) remplace l'éclairage et le ciel. Sans lui, ou s'il renonce, la séquence d'origine est tracée.
 function createFPS(canvas,advanced=null){
  let gl;try{gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false});}catch{return null;}
  if(!gl||gl.isContextLost())return null;
  const vs=`attribute vec3 position; attribute vec3 color; uniform vec3 eye; uniform vec2 angles; uniform float aspect; varying vec3 tint; varying float distance;
  void main(){float y=angles.x,p=angles.y;vec3 right=vec3(-sin(y),cos(y),0.);vec3 forward=vec3(cos(y)*cos(p),sin(y)*cos(p),sin(p));vec3 up=cross(right,forward)*-1.;vec3 v=position-eye;float z=dot(v,forward);gl_Position=vec4(dot(v,right)*1.3/aspect,dot(v,up)*1.3,z*1.000005-.200001,z);tint=color;distance=length(v);}`;
  const fs=`precision mediump float; varying vec3 tint; varying float distance; uniform float light; void main(){vec3 fog=mix(vec3(.065,.08,.067),vec3(.31,.36,.31),light);gl_FragColor=vec4(mix(tint*(.28+light*.72),fog,clamp(distance/190.,0.,.9)),1.);}`;
  // Fumée et poussière (src/siege-view219.js), version simple : programme et tampon créés au premier volume à peindre.
  const smokeFs=`#ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  varying vec3 middle,world,tint,right,up,forward;varying vec2 q;varying float radius;varying vec4 matter,received;uniform vec3 eye;uniform float light;
  void main(){float r2=dot(q,q);if(r2>=1.)discard;float s=matter.z*40.,cs=cos(s),sn=sin(s);vec2 t=vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs);float lobe=.5+.24*sin(t.x*4.3+s)*sin(t.y*3.9-s*1.3)+.16*sin(t.x*7.1-s)*sin(t.y*7.7+s*.6)+.1*sin(t.x*13.+t.y*9.),dist=length(world-eye),a=matter.x*smoothstep(.05,.95,(1.-r2)*1.3-lobe*.55)*smoothstep(0.,radius*.6,world.z-matter.w)*smoothstep(.6,3.5,dist);if(a<.004)discard;
  vec3 fog=mix(vec3(.065,.08,.067),vec3(.31,.36,.31),light);float top=.78+.34*q.y+.2*(lobe-.5);vec3 c=pow(tint,vec3(.7))*(.24+light*.76)*top+vec3(.95,.36,.08)*matter.y*matter.y*(.6-.35*q.y)*(.3+.7*lobe)*(1.-.45*light);gl_FragColor=vec4(mix(c,fog,clamp(dist/190.,0.,.9)),a);}`;
  let smoke=null;
  // Neige, version simple : même image, plus un sol blanchi, et une seule couche de flocons (src/lumen-fps219.js). Les deux programmes
  // naissent au premier hiver enneigé ; hors neige, aucun appel ne change. Sans dérivées, le sol reste nu.
  const snowVs=vs.replace('void main(){','varying vec3 world;void main(){world=position;');
  const snowFs='#extension GL_OES_standard_derivatives : enable\n'+fs.replace('uniform float light;','uniform float light,white;varying vec3 world;').replace('mix(tint*(.28','mix(cover()*(.28').replace('void main(){','vec3 cover(){vec3 n=cross(dFdx(world),dFdy(world));float k=.5+.2*sin(world.x*.41+sin(world.y*.23)*2.)+.2*sin(world.y*.53+sin(world.x*.31)*2.);return mix(tint,vec3(.80,.84,.88),step(.8,abs(n.z)/max(length(n),1e-6))*smoothstep(k-.15,k+.15,white*1.2)*.9);}\n void main(){');
  let snow=null;
  let program=null,buffer=null,staticBuffer=null,terrainBuffer=null,terrainUploaded=null,position,color,eye,angles,aspect,light,lost=false,disposed=false;
  const shaders=[];
  const remove=(method,object)=>{if(object)try{gl[method](object);}catch{/* Context teardown must not interrupt the classic fallback. */}};
  function free(){remove('deleteBuffer',buffer);remove('deleteBuffer',staticBuffer);remove('deleteBuffer',terrainBuffer);remove('deleteProgram',program);if(smoke){remove('deleteBuffer',smoke.buffer);remove('deleteProgram',smoke.program);smoke=null;}for(const p of [snow?.ground,snow?.flakes])remove('deleteProgram',p?.program);remove('deleteBuffer',snow?.quad);snow=null;buffer=staticBuffer=terrainBuffer=program=null;terrainUploaded=null;}
  function shader(type,source){
   const value=gl.createShader(type);if(!value)throw Error('Allocation shader refusée.');shaders.push(value);
   gl.shaderSource(value,source);gl.compileShader(value);
   if(!gl.getShaderParameter(value,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(value)||'Compilation shader refusée.');return value;
  }
  // GPU resources are acquired transactionally. A partial allocation must not
  // leave a live renderer or leak the successfully allocated half of its mesh.
  try{
   program=gl.createProgram();if(!program)throw Error('Allocation programme refusée.');
   gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Liaison shader refusée.');
   buffer=gl.createBuffer();if(!buffer)throw Error('Allocation géométrie refusée.');
   staticBuffer=gl.createBuffer();if(!staticBuffer)throw Error('Allocation décor refusée.');
   position=gl.getAttribLocation(program,'position');color=gl.getAttribLocation(program,'color');
   eye=gl.getUniformLocation(program,'eye');angles=gl.getUniformLocation(program,'angles');aspect=gl.getUniformLocation(program,'aspect');light=gl.getUniformLocation(program,'light');
   if(position<0||color<0||[eye,angles,aspect,light].some(value=>value===null)||gl.isContextLost())throw Error('Contrat shader indisponible.');
  }catch{free();return null;}finally{for(const value of shaders)remove('deleteShader',value);}
  // Rendu avancé seulement : matières, bâtiments habillés, corps et armes (src/matter-fps219.js).
  const Matter=advanced?root.DeadwallMatterFPS219||(typeof require==='function'?require('./matter-fps219.js'):null):null,kit=Matter?new Matter.Skin():null,Inst=advanced?root.DeadwallInstancedFPS219||(typeof require==='function'?require('./instanced-fps219.js'):null):null,crowd=Inst?new Inst.Crowd():null;
  const dynamic=new VertexBuffer(),staticMesh=createStaticMesh(),motion=createMotionSampler();let dynamicCapacity=0,staticCapacity=0,staticUploads=0,pipe=null;try{pipe=advanced?.(gl)||null;}catch{pipe=null;}
  const dropPipe=()=>{try{pipe?.dispose();}catch{/* contexte perdu */}pipe=null;staticCapacity=dynamicCapacity=0;};
  function smokeProgram(SV){
   if(smoke)return smoke;const made=[],p=gl.createProgram(),b=gl.createBuffer();smoke={program:p,buffer:b,at:{},ok:false};
   try{for(const [type,source]of [[gl.VERTEX_SHADER,SV.SMOKE_VS],[gl.FRAGMENT_SHADER,smokeFs]]){const s=gl.createShader(type);made.push(s);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(p,s);}gl.linkProgram(p);smoke.ok=Boolean(p&&b&&gl.getProgramParameter(p,gl.LINK_STATUS));if(smoke.ok)for(const n of ['eye','angles','aspect','light'])smoke.at[n]=gl.getUniformLocation(p,n);}finally{for(const s of made)remove('deleteShader',s);}
   return smoke;
  }
  function snowPrograms(L){
   if(snow)return snow;snow={ground:null,flakes:null,quad:null};
   const link=(vertex,fragment,names)=>{const made=[],p=gl.createProgram(),at={};let ok=false;
    try{for(const [type,source]of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const s=gl.createShader(type);made.push(s);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(p,s);}
     // Mêmes emplacements d'attributs que le programme d'origine : `paint` sert aux deux.
     if(vertex===snowVs){gl.bindAttribLocation(p,position,'position');gl.bindAttribLocation(p,color,'color');}
     gl.linkProgram(p);ok=Boolean(gl.getProgramParameter(p,gl.LINK_STATUS));if(ok)for(const n of names)at[n]=gl.getUniformLocation(p,n);}finally{for(const s of made)remove('deleteShader',s);}
    if(!ok){remove('deleteProgram',p);return null;}return{program:p,at};};
   if(gl.getExtension?.('OES_standard_derivatives'))snow.ground=link(snowVs,snowFs,['eye','angles','aspect','light','white']);
   if(L){snow.flakes=link(L.QUAD,L.FLAKES(C.Atmosphere219Rules.snow.fps.low),['angles','aspect','snow','time','drift','bright']);snow.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,snow.quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);}
   return snow;
  }
  const onLost=e=>{e.preventDefault();lost=true;};canvas.addEventListener('webglcontextlost',onLost);
  function resetState(){gl.bindFramebuffer(gl.FRAMEBUFFER,null);for(const k of ['BLEND','SCISSOR_TEST'])gl.disable(gl[k]);gl.depthMask(true);}
  function draw(g){if(disposed||lost)return false;if(gl.isContextLost()){lost=true;return false;}const V=g.vertical175,state=V.presentation(),q=V.moduleRef(state.controlled);if(!q)return false;
   const rect=canvas.getBoundingClientRect(),scale=pipe?Math.min(root.devicePixelRatio||1,1.5,pipe.scale):Math.min(root.devicePixelRatio||1,1.5),w=Math.max(1,Math.round(rect.width*scale)),h=Math.max(1,Math.round(rect.height*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   let day=g.nightwatch?.isBlackout?.()?0:(g.daylight?.()??.6);if(!pipe){gl.viewport(0,0,w,h);
   // Rase campagne sans ciel calculé : jour plus clair et fond de la couleur du voile, pour que le lointain s'y fonde.
   if(g.region219){day*=C.EarthRules219.view.plain;gl.clearColor(.065+.245*day,.08+.28*day,.067+.243*day,1);}else gl.clearColor(.16*day+.04,.20*day+.04,.18*day+.04,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program);}
   // O8b (G12, hors jeu) : relief du terrain de la cité. Sans terrain (G1–G11), aucune branche ci-dessous n'est prise :
   // mêmes boîtes, mêmes valeurs, même séquence d'appels. La simulation garde ses hauteurs relatives au sol local ; seule
   // la peinture ajoute le palier (œil, boîtes, infectés, équipe, caisses, gisements) et applique D-O1 à la vue.
   const T=g.world?.terrain217?root.DeadwallTerrainFPS217||null:null,W=g.world,links=T?T.linkFloors(W,V.network.presentation().links):null,lift=(box,dz)=>dz?{...box,z:box.z+dz}:box,add=(z,dz)=>dz?z+dz:z;
   const camera=V.muzzle(q),view=T?T.eye(W,camera,q.b):camera,out=dynamic,geometry=V.geometry(),staticBoxes=[],rich=pipe&&kit?Matter:null;out.reset();kit?.reset();crowd?.reset();const many=pipe?.instanced&&crowd||null;if(!pipe){gl.uniform3f(eye,view.x,view.y,view.z);gl.uniform2f(angles,q.m.yaw,q.m.pitch);gl.uniform1f(aspect,w/h);gl.uniform1f(light,day);}
   const fixed=(box,tint,pose)=>staticBoxes.push(pose?{box,tint,pose}:{box,tint}),shown=[];
   if(!T)fixed({x:0,y:0,z:-.2,w:(g.local||C.LOCAL_MAP217).size/R.tile,h:(g.local||C.LOCAL_MAP217).size/R.tile,d:.2},[.27,.31,.23]);
   // Chaussées, dessertes et placettes de la carte plate (src/exploration-125.js), aux mêmes places que la vue du dessus.
   if(!T)for(const d of root.DeadwallExploration125?.fpsRoads219?.(g)||[])fixed(d.box,d.tint);
   for(const b of geometry){if(b.module===q.m.id)continue;const def=R.bases[g.world.buildings.get(b.owner)?.type];let tint=b.type==='deck'?[.60,.59,.48]:b.type==='module'?[.35,.42,.34]:[.50,.52,.43];if(def?.age177&&b.type==='structure')tint=[1,3,5].map(i=>parseInt(def.color.slice(i,i+2),16)/255);const placed=T?lift(b,T.boxFloor(W,b,links)):b;
    if(rich){const module=b.type==='module'?V.moduleRef(b.module):null,owner=b.type==='structure'?W.buildings.get(b.owner):null,parts=owner&&Matter.dress(W,owner,placed,Math.hypot(b.x+b.w/2-view.x,b.y+b.h/2-view.y));
     if(parts){for(const p of parts)fixed(p.box,p.tint);continue;}
     if(module?.def?.range){fixed({...placed,d:placed.d*.16},Matter.mark([.42,.42,.38],Matter.M.concrete));shown.push([placed,module.m.yaw||0,module.def.size[0]>1.5]);continue;}
     tint=Matter.mark(b.type==='module'?tint:tint.map(v=>v*.70),b.type==='module'?Matter.M.steel:Matter.M.concrete);}
    fixed(placed,tint);}
   for(const s of state.sites){const b=g.world.buildings.get(s.id);if(!alive(b)||!b.completed)continue;const box=S.bounds(b);for(let i=0;i<s.decks.length;i++){if(s.decks[i].progress<1)continue;const z=R.bases[b.type].height+i*R.deckRise;
     for(const rail of V.network.railGeometry(b,i))fixed(T?lift(rail,T.siteFloor(W,b)):rail,rich?Matter.mark([.44,.45,.41],Matter.M.steel):[.68,.64,.47]);
    }}
   for(const pile of V.pressure()){if(pile.height<.3)continue;const b=g.world.buildings.get(pile.site);if(!alive(b))continue;const box=S.bounds(b),N=C.VerticalSiege176.pressureSteps,apron=C.VerticalSiege176.apron,floor=T?T.siteFloor(W,b):0;
    for(let i=0;i<N;i++){const size=apron*(N-i)/N,vertical=pile.height/N,z=i*vertical,side=pile.side;const shape=side===0?{x:box.x,y:box.y-size,w:box.w,h:size}:side===1?{x:box.x+box.w,y:box.y,w:size,h:box.h}:side===2?{x:box.x,y:box.y+box.h,w:box.w,h:size}:{x:box.x-size,y:box.y,w:size,h:box.h};cube(out,{...shape,z:add(z,floor),d:vertical},[.32,.29,.23]);}
   }
   if(rich){kit.fill(out,Matter.M.cloth);for(const [box,yaw,big]of shown)Matter.turret(out,kit,box,yaw,big);}
   const visible=V.sightQuery(camera,q.def.range,q.m.id,geometry);
   // D-O1 : depuis le palier du support, un infecté au-dessus d'une falaise montante n'est pas peint.
   const level=T?T.levelOf(W,q.b):undefined,clear=T?e=>T.sightClear(W,camera,e,level):()=>true,seen=T?e=>visible(e)&&clear(e):visible;
   // Franchissement et engouffrement (src/siege-view219.js) : hauteur et bascule ajoutées au dessin, jamais à la simulation.
   const SV=root.DeadwallSiegeView219;
   // Corps complets : les plus proches d'abord dans leur portée, sous un plafond ; au-delà, la silhouette simple.
   const nearBody=rich?pipe.bodies:0,FACE=rich?Matter.rules.face:{reach:0,max:0};let bodies=0,faces=0,siege=null,lead=0;
   // Abominations du siège (src/abominations217.js), lues dans leur vue de présentation : fardeau peint, corps et taille inchangés.
   if(rich){try{siege=g.abominationsSiege217?.mark?.()||null;lead=g.abominations217?.leader?.()?.id||0;}catch{siege=null;}}
   for(const e of g.zombies){
    const p=V.enemyPose(e),c=SV?.look?.(g,e),up=c?.z||0;if(!seen(e)&&!(up>0&&visible.raised?.(e,up,c.wall?.id??null)&&clear(e)))continue;
    const x=e.x/R.tile,y=e.y/R.tile,H=e.kind==='crawler'?.6:1.8,away=pipe?Math.hypot(x-view.x,y-view.y):0,z=(T?p.z+T.actorFloor(W,e,p,W.buildings,links):p.z)+up,start=out.length;
    const mark=!rich?'':e.id===lead&&lead?'lead':siege&&siege.x===e.x&&siege.y===e.y?siege.kind:'';
    if(rich&&(mark||away<=pipe.actorDetail))Matter.body(out,kit,{x,y,z,H:H===.6?1.55:H,r:e.radius/R.tile,yaw:e.facing||0,swing:motion(e,g.elapsed,p.z,!!g.settings?.reducedMotion),kind:e.kind,id:e.id,full:away<nearBody&&++bodies<=60,fine:away<Math.min(nearBody,FACE.reach)&&++faces<=FACE.max,mark});
    else if(many&&!c&&away>pipe.actorDetail){many.actor(x,y,H,e.radius/R.tile,z);continue;}
    else if(pipe&&away>pipe.actorDetail)farActor(out,x,y,H,e.radius/R.tile,z);
    else humanoid(out,x,y,H,e.radius/R.tile,e.facing||0,motion(e,g.elapsed,p.z,!!g.settings?.reducedMotion),false,z);
    if(rich)kit.fill(out,Matter.M.cloth,{x,y,z,yaw:e.facing||0});
    if(c)SV.tilt(out,start,x,y,z,c);
   }
   const titans=out.length/6;for(const e of state.giants){if(!seen(e))continue;const d=R.siege.kinds[e.kind];if(rich){Matter.body(out,kit,{x:e.x/R.tile,y:e.y/R.tile,z:T?T.elevation(W,e.x,e.y):0,H:d.height,r:d.radius,yaw:e.yaw,swing:motion(e,g.elapsed,0,!!g.settings?.reducedMotion),kind:e.kind,id:e.id,telegraph:e.windup>0,giant:true});continue;}humanoid(out,e.x/R.tile,e.y/R.tile,d.height,d.radius,e.yaw,motion(e,g.elapsed,0,!!g.settings?.reducedMotion),e.windup>0,T?T.elevation(W,e.x,e.y):0);}
   const giants={first:titans,count:out.length/6-titans};
   for(const c of V.network.presentation().crates)cube(out,{x:c.x/R.tile-.325,y:c.y/R.tile-.325,z:T?c.z+T.actorFloor(W,c,c,W.buildings,links):c.z,w:.65,h:.65,d:.65},[.56,.44,.28]);
   if(rich)kit.fill(out,Matter.M.wood);
   for(const u of g.units)if(alive(u)&&!u.regionAbsent&&!(rich&&Math.hypot(u.x/R.tile-view.x,u.y/R.tile-view.y)<.4)){ // un équipier sur l'œil n'est pas peint
    const p=V.population.pose(u);if(rich){Matter.body(out,kit,{x:u.x/R.tile,y:u.y/R.tile,z:T?p.z+T.actorFloor(W,u,p,W.buildings,links):p.z,H:1.8,r:.34,yaw:u.facing||0,swing:motion(u,g.elapsed,p.z,!!g.settings?.reducedMotion),kind:u.kind,id:u.id,full:Math.hypot(u.x/R.tile-view.x,u.y/R.tile-view.y)<nearBody*1.5,fine:Math.hypot(u.x/R.tile-view.x,u.y/R.tile-view.y)<Math.min(nearBody,FACE.reach),guard:true});continue;}humanoid(out,u.x/R.tile,u.y/R.tile,1.8,.28,u.facing||0,motion(u,g.elapsed,p.z,!!g.settings?.reducedMotion),false,T?p.z+T.actorFloor(W,u,p,W.buildings,links):p.z);}
   // Volumes du plan, gisements et arbres (src/plan-fps219.js), gardés d'une image à l'autre ; sans lui, un volume par gisement.
   const P=root.DeadwallPlanFPS219,decor=P?.decor(g,T,view)||null,car=P?.service(g,T,out);
   if(rich){if(car?.skin){const n=kit.count;kit.fill(out,0,{x:car.x/R.tile,y:car.y/R.tile,z:0,yaw:car.angle});kit.data.set(car.skin,n*4);}else kit.fill(out);}
   if(!decor)for(const n of g.world.nodes)if(!n.depleted&&n.amount>0){const x=n.x/R.tile,y=n.y/R.tile,z=T?T.elevation(W,n.x,n.y):0;if(pipe){for(const d of pipe.nodeBoxes(n,x,y,z,Math.hypot(x-view.x,y-view.y)))fixed(d.box,d.tint);continue;}if(n.type==='wood'){fixed({x:x-.12,y:y-.12,z,w:.24,h:.24,d:2.5},[.35,.27,.17]);fixed({x:x-.8,y:y-.8,z:add(1.8,z),w:1.6,h:1.6,d:2.2},[.18,.28,.16]);}else fixed({x:x-.5,y:y-.5,z,w:1,h:1,d:.7},[.40,.42,.34]);}
   // Décor des quartiers de la cité de terrain (src/quarter-decor218.js) : boîtes posées sur le relief ; jamais sans terrain.
   if(T)for(const d of root.DeadwallQuarterDecor218?.boxesFor?.(g,T)||[])fixed(d.box,d.tint);
   // Vrais bâtiments d'un lieu réel (src/earth-art219.js) : murs dans leur orientation et leur hauteur relevées.
   for(const d of root.DeadwallEarthArt219?.fpsBoxes(g,T)||[])fixed(d.box,d.tint,d.pose);
   // Travaux de terrain (src/groundworks219.js) : fossés, douves, talus et carrières ; aucune boîte sans travaux.
   for(const d of root.DeadwallGroundworks219?.fpsBoxes?.(g,T)||[])fixed(d.box,d.tint);
   // Grands ouvrages (src/great-works219.js) : silhouettes des emprises posées, étage par étage ; rien sans emprise.
   for(const d of root.DeadwallGreatWorks219?.fpsBoxes?.(g,T)||[])fixed(d.box,d.tint);
   // Puits, niveau des citernes et du château d'eau (src/city-water219.js).
   for(const d of root.DeadwallCityWater219?.fpsBoxes?.(g,T)||[])fixed(d.box,d.tint);
   // Fosse, bûcher et fosses refermées (src/corpse-chain217.js).
   for(const d of root.DeadwallCorpseChain217?.fpsBoxes?.(g,T)||[])fixed(d.box,d.tint);
   // Marée à l'horizon (src/horde-horizon217.js) : la masse des fronts attendus, au bord de la carte ; rien au calme.
   for(const d of root.DeadwallHordeHorizon217?.fpsBoxes?.(g,T)||[])if(many)many.add(d.box,d.tint);else cube(out,d.box,d.tint);
   // Amas, feux, brèches, fissures et dépouilles (src/siege-view219.js), sous un plafond de boîtes.
   for(const d of SV?.fpsBoxes?.(g,T,{x:view.x,y:view.y,z:view.z,yaw:q.m.yaw})||[])cube(out,d.box,d.tint,d.pose||null);
   // Bêtes, dépouilles et objets posés de la région réelle (src/region-view219.js).
   for(const d of g.region219?.movers||[])cube(out,d.box,d.tint,d.pose||null);
   const puffs=SV?.fpsSmoke?.(g,T,{x:view.x,y:view.y,z:view.z,yaw:q.m.yaw,pitch:q.m.pitch})||[];
   // Traits des tirs réels et arme de l'affût. Les traces sont celles de la simulation ; un tir parti d'ici fait reculer le canon.
   let flashes=[],impacts=[];
   if(rich){kit.fill(out);const up=view.z-camera.z,shots=[];let kick=0,tip=null;
    for(const t of state.traces||[]){const a={x:t.from.x,y:t.from.y,z:t.from.z+up},b={x:t.to.x,y:t.to.y,z:t.to.z+up},mine=Math.hypot(a.x-view.x,a.y-view.y,a.z-view.z)<.6;if(!(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>1))continue;if(many)impacts.push(impact(g,t,a,b,up,T?(x,y)=>T.elevation(W,x,y):()=>0,Inst,state.giants.map(e=>({x:e.x,y:e.y,...R.siege.kinds[e.kind]}))));if(mine)kick=.07;shots.push({a,b,mine,force:Number.isFinite(t.life)?Math.min(1,Math.max(0,t.life/R.traceLife)):1});}
    const from=out.length;if(!q.def?.unarmed)Matter.weapon(out,kit,view,q.m.yaw,q.m.pitch,q.m.kind&&!/hand|sentry/i.test(q.m.kind),kick);
    // Bouche du canon tel qu'il vient d'être peint, quelle que soit l'arme : son point le plus avancé près de l'axe du regard.
    if(kick)tip=muzzleOf(out.data,from,out.length,view,q.m.yaw,q.m.pitch);
    for(const {a,b,mine,force}of shots){const l=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),k=(mine?2.2:.9)/l,s=mine&&tip||[a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,a.z+(b.z-a.z)*k-(mine?.21:0)],end=[b.x-s[0],b.y-s[1],b.z-s[2]].map(v=>v*.98);
     flashes.push([...s,force*force,Math.abs(b.x*7.31+b.y*3.77+b.z*11.9)%1]);Matter.limb(out,kit,{x:s[0],y:s[1],z:s[2],c:1,s:0,seed:0,dim:.78},end.map(v=>v*Math.min(.5,(mine?1.6:.3)/l)),end,.008,.02,[1.9,1.25,.55],Matter.M.plain);}}
   const changed=staticMesh.update(staticBoxes,decor);
   if(pipe){
    try{if(changed)staticUploads++;pipe.render(g,{view,yaw:q.m.yaw,pitch:q.m.pitch,width:w,height:h,statics:staticMesh.mesh,staticsChanged:changed,boxes:staticBoxes,decor:decor?.field||null,skin:decor?.skin||null,kit:rich?kit:null,flashes,impacts,crowd:many,giants,dynamic:out,smoke:puffs,relief:T?T.mesh(W):null,terrain:T?W.terrain217:null,floorAt:(x,y)=>T?T.elevation(W,x,y):0,now:root.performance?.now?.()??null});return !gl.isContextLost();}
    // Un rendu avancé en échec est retiré une fois pour toutes ; l'image suivante est tracée par la séquence d'origine.
    catch(error){dropPipe();if(gl.isContextLost()){lost=true;return false;}resetState();root.console?.warn?.('Rendu avancé retiré : '+(error?.message||error));staticMesh.update([]);return draw(g);}
   }
   function upload(target,mesh,capacity){
    gl.bindBuffer(gl.ARRAY_BUFFER,target);
    if(mesh.data.byteLength>capacity){capacity=mesh.data.byteLength;gl.bufferData(gl.ARRAY_BUFFER,capacity,gl.DYNAMIC_DRAW);}
    if(mesh.length)gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.data.subarray(0,mesh.length));return capacity;
   }
   function paint(target,mesh){
    gl.bindBuffer(gl.ARRAY_BUFFER,target);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,mesh.length/6);
   }
   if(changed){staticCapacity=upload(staticBuffer,staticMesh.mesh,staticCapacity);staticUploads++;}
   const A=root.DeadwallAtmosphere219,air=A&&g.seasons219?.current?.()?.id===C.Atmosphere219Rules.snow.season?A.read(g):null,L=root.DeadwallLumenFPS219,cold=air&&(air.white>.01||air.snow>.02)?snowPrograms(L):null,ground=air?.white>.01?cold?.ground:null;
   if(ground){const s=ground.at;gl.useProgram(ground.program);gl.uniform3f(s.eye,view.x,view.y,view.z);gl.uniform2f(s.angles,q.m.yaw,q.m.pitch);gl.uniform1f(s.aspect,w/h);gl.uniform1f(s.light,day);gl.uniform1f(s.white,air.white);}
   // O8b : maillage du relief, statique, alloué au premier tableau d'un monde de terrain et envoyé une fois par terrain.
   const relief=T?T.mesh(W):null;if(relief&&!terrainBuffer)terrainBuffer=gl.createBuffer();
   if(relief&&terrainBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,terrainBuffer);if(terrainUploaded!==relief){gl.bufferData(gl.ARRAY_BUFFER,relief.data,gl.STATIC_DRAW??gl.DYNAMIC_DRAW);terrainUploaded=relief;}paint(terrainBuffer,relief);}
   dynamicCapacity=upload(buffer,out,dynamicCapacity);paint(staticBuffer,staticMesh.mesh);if(ground)gl.uniform1f(ground.at.white,0);paint(buffer,out);
   if(puffs.length){const s=smokeProgram(SV);if(s.ok){gl.useProgram(s.program);gl.uniform3f(s.at.eye,view.x,view.y,view.z);gl.uniform2f(s.at.angles,q.m.yaw,q.m.pitch);gl.uniform1f(s.at.aspect,w/h);gl.uniform1f(s.at.light,day);SV.drawSmoke(gl,s.program,s.buffer,SV.smokeMesh(puffs));}}
   if(cold?.flakes&&air.snow>.02){const s=cold.flakes,still=!!g.settings?.reducedMotion,v=L.fall(air,still?0:g.elapsed%600,still);gl.useProgram(s.program);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);gl.uniform2f(s.at.angles,q.m.yaw,q.m.pitch);gl.uniform1f(s.at.aspect,w/h);for(const k of Object.keys(v))gl.uniform1f(s.at[k],v[k]);
    const corner=gl.getAttribLocation(s.program,'corner');gl.bindBuffer(gl.ARRAY_BUFFER,cold.quad);gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);}
   return !gl.isContextLost();
  }
  return{draw,diagnostics:()=>({staticUploads,staticVertices:staticMesh.mesh.length/6,dynamicVertices:dynamic.length/6,staticCapacity,dynamicCapacity,...(terrainUploaded?{terrainVertices:terrainUploaded.vertices}:{}),...(pipe?{advanced:pipe.diagnostics()}:{})}),dispose(){if(disposed)return;disposed=true;canvas.removeEventListener('webglcontextlost',onLost);if(!lost&&!gl.isContextLost()){dropPipe();free();}},get lost(){return lost||gl.isContextLost();}};
 }
 const api={install,createFPS,VertexBuffer,cube,humanoid,createMotionSampler,createStaticMesh,muzzleOf};root.DeadwallVertical175Render=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root.DEADWALL&&root.document)install(root.DEADWALL);
})(globalThis);
