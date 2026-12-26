'use strict';
// Cité dont l'invité doit tout voir (K45) : fossés, douve, remblai, talus, puits aux trois étapes, citernes, château d'eau, rupture,
// bâtiment trop loin de l'eau, garage occupé. Passe par la sauvegarde validée du jeu. Sans dépendance : la vérification en navigateur
// injecte le texte de cette fonction.
function land(g,C){
 const copy=v=>JSON.parse(JSON.stringify(v)),c=g.core(),B=c.constructor,T=C.TILE,out={};
 const free=(type,x0,y0,reach=14)=>{for(let r=0;r<=reach;r++)for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++){if(Math.max(Math.abs(x),Math.abs(y))!==r)continue;const gx=c.gx+x0+x,gy=c.gy+y0+y,d=g.world.definition(type);if(g.world.placement(d,gx,gy,0).valid)return{gx,gy};}throw Error('aucune place : '+type);};
 const add=(type,x,y)=>{const at=free(type,x,y),b=new B(g.nextId++,type,at.gx,at.gy,0,1);if(g.world.cityGeometry202===1&&'geometryVersion202' in b)b.geometryVersion202=1;g.world.add(b);b.progress=1;b.health=b.maxHealth;return b;};
 out.cistern=add('fireCistern',4,6);out.garage=add('expeditionGarage',-9,5);out.clinic=add('clinic',7,-7);
 const age=5,data=copy(g.serialize()),m=data.expansions127.modules;
 data.urban.peakScore=Math.max(data.urban.peakScore,C.CITY_TIERS[age].requiredScore);data.urban.progression151={version:1,age};
 // Terrassements : une ligne au nord du dépôt, un état par groupe de cases.
 const D=C.Earthworks217Rules,row=(dy,n)=>{const l=[];for(let x=-n;x<=n;x++){const gx=c.gx+x,gy=c.gy+dy;if(g.world.placement(C.BUILDINGS.woodWall,gx,gy,0).valid)l.push({x:gx,y:gy});}return l;};
 const moat=row(-3,8);m.earthworks217={version:2,active:true,earth:20,ditches:moat.map((q,i)=>({...q,dug:i<2?D.digSeconds*.4:D.digSeconds,fill:i<2?0:i<6?i-1.7:i===6?D.capacity:i<11?i-7:0,wet:i>6&&i<11,back:i>12?D.backfill.seconds*.5:null})),banks:row(-4,8).map((q,i)=>({...q,built:i<2?D.talus.buildSeconds*.5:D.talus.buildSeconds}))};
 out.ditches=m.earthworks217.ditches.length;out.banks=m.earthworks217.banks.length;
 const plot=(x,y)=>{for(let r=0;r<12;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const gx=c.gx+x+i,gy=c.gy+y+j;if([0,1].every(a=>[0,1].every(b=>g.world.placement(C.BUILDINGS.woodWall,gx+a,gy+b,0).valid))&&![...moat].some(q=>Math.abs(q.x-gx)<3&&Math.abs(q.y-gy)<3)&&!(m.cityWater219.sites||[]).some(s=>Math.abs(s.gx-gx)<3&&Math.abs(s.gy-gy)<3))return{gx,gy};}throw Error('puits');};
 m.cityWater219={version:1,active:true,wells:1,dig:C.CityWater219Rules.well.digSeconds*.4,supplied:0,network:true};
 m.cityWater219.sites=[{...plot(-3,5),stage:'up',hits:200}];m.cityWater219.sites.push({...plot(0,8),stage:'dig',hits:0});m.cityWater219.sites.push({...plot(8,1),stage:'down',hits:0});
 const w=plot(-8,-7);m.cityWater219.leaks=[{kind:'cistern',left:w.gx*T,top:w.gy*T,right:(w.gx+2)*T,bottom:(w.gy+2)*T,seconds:60}];
 const F=C.WorldEvolution.RULES.vehicles,car=(model,health,left,wear)=>({garage:out.garage.id,model,vehicle:{id:data.nextId++,health:F[model].health*health,fuel:0,angle:0,cargo:C.makeBag(),metric174:1},wear,tuning:0,left});
 m.garage219={version:1,active:true,bays:[car('break',.8,0,10),car('van',.5,8,0)]};
 if(g.restoreSave(data)!==true)throw Error('sauvegarde refusée');
 g.paused=false;g.activeOverlay=null;return out;
}
module.exports={land};
