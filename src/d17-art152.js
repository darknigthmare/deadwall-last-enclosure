/* Original utility silhouettes; historical controllers retain every paid support. */
(function(root,factory){
 'use strict';const api=factory(root);root.DeadwallD17Art152=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const V157=root.DeadwallD17ExtendedVariants157||(typeof require==='function'?require('./d17-extended-variants157.js'):null);
 const Geometry202=root.DeadwallBuildingVariants157||(typeof require==='function'?require('./building-variants157.js'):null);
 const ASSETS=Object.freeze({
  d17Services152:Object.freeze({url:'assets/art152/services-atlas.png',width:1536,height:1024,matte:'none'}),
  d17Logistics152:Object.freeze({url:'assets/art152/logistics-atlas.png',width:1536,height:1024,matte:'none'}),
  d17Energy152:Object.freeze({url:'assets/art152/energy-atlas.png',width:1536,height:1024,matte:'none'}),
  d17Lighting152:Object.freeze({url:'assets/art152/lighting-atlas.png',width:1536,height:1024,matte:'none'})
 });
 // Empty alpha gutters delimit complete silhouettes, including aerials and feet.
 const groups={
  d17Services152:{fieldKitchen:[32,127,351,327],dressingWorkshop:[420,107,351,347],recoveryBench:[791,134,347,321],fireStation:[1160,96,352,361],receptionHall:[33,565,578,362],restShelter:[641,577,353,351],planningOffice:[1026,626,465,301]},
  d17Logistics152:{sectorPost:[36,79,291,384],logisticsGarage:[339,120,412,343],fallbackRedoubt:[767,126,323,340],prefabYard:[1109,118,401,346],roadDepot:[41,559,348,353],expeditionOffice:[430,528,435,386],expeditionGarage:[899,560,388,354]},
  d17Energy152:{fireCistern:[35,171,247,312],dayGreenhouse:[330,143,440,348],solarCourt:[800,153,452,330],radioRelay:[1279,18,232,473],batteryCabinet:[31,705,254,225],batteryStation:[322,613,492,328],batteryComplex:[844,559,666,385]},
  d17Lighting152:{beacon:[92,207,163,260],streetlight:[382,49,196,418],searchlight:[724,152,371,316],perimeterLight:[1244,114,226,354],districtSearchlight:[54,571,490,387],alarmTower:[622,478,444,480],fireScreen:[1147,680,332,279]}
 };
 const SPRITES=Object.freeze(Object.fromEntries(Object.entries(groups).flatMap(([atlas,sprites])=>Object.entries(sprites).map(([id,rect])=>[id,Object.freeze({atlas,rect:Object.freeze(rect)})]))));
 const RISE=Object.freeze({sectorPost:28,radioRelay:48,alarmTower:48,beacon:18,streetlight:36,searchlight:18,perimeterLight:28,districtSearchlight:18});
 const LIGHTS=Object.freeze(['beacon','streetlight','searchlight','perimeterLight','districtSearchlight']);
 function spriteFor(value){const id=typeof value==='string'?value:value?.type||value?.id;return Object.hasOwn(SPRITES,id)?SPRITES[id]:null;}
 function riseFor(b){return RISE[b?.type]??18;}
 function measure(b,{seed=0,art}={}){
  const historical=spriteFor(b);if(!historical)return null;
  const sprite=V157?.choose(b,historical,{seed,art})||historical;if(![b.x,b.y,b.w,b.h].every(Number.isFinite)||b.w<=0||b.h<=0)return null;
  if(b.geometryVersion202===1)return Geometry202?.metricFrame202(b,{seed,sprite})||null;
  const inset=3,rise=riseFor(b),scale=Math.min(Math.max(1,b.w*32-inset*2)/sprite.rect[2],Math.max(1,b.h*32+rise-inset*2)/sprite.rect[3]);
  const w=sprite.rect[2]*scale,h=sprite.rect[3]*scale;
  return{atlas:sprite.atlas,source:sprite.rect,destination:[b.x-w/2,b.y+b.h*16-inset-h,w,h],rise,sprite};
 }
 function operational(b){return !!(b&&!b.dead&&b.completed===true&&!(b.health<=0));}
 function offline(b){return !!(!b.powered||b.siegeOffline||b.territoryOffline||b.gridOffline||b.dayOffline);}
 function drawCharge(c,b,charge){
  const capacity=b.def?.battery?.capacity;if(!(capacity>0))return;
  const ratio=Number.isFinite(charge)?Math.max(0,Math.min(1,charge/capacity)):0,w=b.w*32;
  c.fillStyle='#141f19';c.fillRect(b.left+5,b.bottom+2,w-10,5);
  c.fillStyle='#c5b778';c.fillRect(b.left+5,b.bottom+2,(w-10)*ratio,5);
 }
 function drawLightState(c,b,frame){
  if(!LIGHTS.includes(b.type))return;
  const active=!offline(b);c.fillStyle=active?'#dfcd94':'#555f53';c.fillRect(b.x-3,b.bottom-6,6,2);
  if(!b.def?.beamHalfAngle)return;
  // The physical light service owns its cone. This small rotating head marker
  // retains the selected heading even in daylight, when the cone is invisible.
  const pivot=frame?.sprite?.directionPivot;
  c.save();c.translate(pivot?frame.destination[0]+frame.destination[2]*pivot[0]:b.x,pivot?frame.destination[1]+frame.destination[3]*pivot[1]:b.y-17);c.rotate((b.rotation||0)*Math.PI/2);
  c.fillStyle=active?'#dfcd94':'#68746b';c.beginPath();c.moveTo(7,-3);c.lineTo(13,0);c.lineTo(7,3);c.closePath();c.fill();c.restore();
 }
 function drawTerritoryState(c,b,sectorState,frame){
  if(b.type==='sectorPost'){
   c.fillStyle=['held','contested'].includes(sectorState)?'#a6bb92':'#bc9a7b';c.fillRect(b.x-24,b.y+13,45,7);
  }else if(b.type==='fallbackRedoubt'){
   const angle=Number.isFinite(b.turretAngle)?b.turretAngle:0,m=frame||measure(b);if(!m)return;
   // The measured roof pivot is 163,94 inside this 323x340 source cut.
   const pivot=m.sprite?.turretPivot||[163/323,94/340],x=m.destination[0]+m.destination[2]*pivot[0],y=m.destination[1]+m.destination[3]*pivot[1];
   c.strokeStyle='#363e37';c.lineWidth=5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(angle)*35,y+Math.sin(angle)*35);c.stroke();
  }
 }
 // `look` : ciel et gel du moment (src/water-surface219.js) ; sans lui, jauge d'origine.
 function drawWater(c,b,waterRatio,frame,look=null){
  if(b.type!=='fireCistern')return;
  const ratio=Number.isFinite(waterRatio)?Math.max(0,Math.min(1,waterRatio)):0;
  const gauge=frame?.sprite?.waterGauge,Water=look&&root.DeadwallWaterSurface219;
  if(Water){const d=frame?.destination;Water.gauge(c,...(gauge?[d[0]+d[2]*gauge[0],d[1]+d[3]*gauge[1],d[2]*gauge[2],d[3]*gauge[3]]:[b.x+22,b.y-22,10,44]),ratio,look);return;}
  if(gauge){const[dX,dY,dW,dH]=frame.destination,x=dX+dW*gauge[0],y=dY+dH*gauge[1],w=dW*gauge[2],h=dH*gauge[3],inset=Math.min(1,w/4,h/4);
   c.fillStyle='#799fb0';c.fillRect(x,y,w,h);c.fillStyle='#c5e2d9';c.fillRect(x+inset,y+h-inset-ratio*(h-2*inset),w-2*inset,ratio*(h-2*inset));return;}
  c.fillStyle='#799fb0';c.fillRect(b.x+22,b.y-22,10,44);
  c.fillStyle='#c5e2d9';c.fillRect(b.x+23,b.y+21-ratio*42,8,ratio*42);
 }
 function drawBuilding(c,art,b,{charge=0,sectorState=null,waterRatio=0,seed=0,look=null}={}){
  if(!operational(b))return false;const frame=measure(b,{seed,art});
  if(!frame||!c?.drawImage||(b.geometryVersion202!==1&&!art?.images?.[frame.atlas]))return false;
  c.save();
  if(b.def?.powerUse&&offline(b)&&'filter' in c)c.filter='brightness(.50) saturate(.55)';
  const painted=b.geometryVersion202===1?Geometry202.drawMetricBuilding202(c,art,b,{seed,frame}):art.blit?art.blit(c,frame.atlas,frame.source,...frame.destination):(c.drawImage(art.images[frame.atlas],...frame.source,...frame.destination),true);
  c.restore();if(!painted)return false;
  c.save();drawCharge(c,b,charge);drawLightState(c,b,frame);drawTerritoryState(c,b,sectorState,frame);drawWater(c,b,waterRatio,frame,look);c.restore();return true;
 }
 function install(g){
  if(!g?.art||g.d17Art152)return g?.d17Art152||null;
  const previous=g.art.drawBuilding.bind(g.art);
  g.art.drawBuilding=(c,b,...args)=>{
   // Charge is read once from its owner; no snapshot, inventory or RNG during paint.
   const seed=g.world?.seed??0,frame=measure(b,{seed,art:g.art}),ready=frame&&operational(b)&&(b.geometryVersion202===1||g.art.images?.[frame.atlas]);
   const charge=ready&&b.def?.battery?g.powerGrid?.charge?.(b.id)||0:0;
   const sectorState=ready&&b.type==='sectorPost'?g.territories?.presentationStatus?.(b)||null:null;
   const waterRatio=ready&&b.type==='fireCistern'?g.siege?.presentationWaterRatio?.(b)||0:0;
   const look=ready&&b.type==='fireCistern'?g.cityWater219?.sky?.()||null:null;
   return drawBuilding(c,g.art,b,{charge,sectorState,waterRatio,seed,look})||previous(c,b,...args);
  };
  g.d17Art152=Object.freeze({spriteFor,measure});return g.d17Art152;
 }
 return Object.freeze({ASSETS,SPRITES,LIGHTS,spriteFor,riseFor,measure,operational,drawCharge,drawLightState,drawTerritoryState,drawWater,drawBuilding,install});
});
