// État du ciel partagé par toutes les vues (docs/ATMOSPHERE_219.md). Présentation seule : position du soleil et de la lune,
// couverture nuageuse, dérive des nuages, brume, sol mouillé, neige et éclairs sont DÉRIVÉS de ce que la partie possède déjà
// (graine, heure, temps actif, front météo, intensité de pluie). Aucune écriture, aucun tirage du jeu, aucune horloge :
// le même instant d'une même partie redonne le même ciel, en pause comme après un chargement.
// Repère : x vers l'est, y vers le sud, z vers le haut, en mètres (32 unités de la carte = 1 m).
(function(root,factory){
 const api=factory(root);
 root.DeadwallAtmosphere219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(root){
 'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.Atmosphere219Rules,W=C.Weather193Rules,UNIT=32;
 const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 // Hachage entier pur : jamais un flux de tirage de la partie.
 function hash(a,b,c){let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2246822519);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}

 // --- Carte des nuages -------------------------------------------------------------------------------
 // Bruit de valeur périodique, puis égalisation : la valeur d'un point est son rang. Une couverture de 40 % couvre donc
 // exactement 40 % de la carte. Octets, pour être envoyée telle quelle à la carte graphique.
 const maps=new Map();
 function cloudMap(seed){
  const key=seed>>>0;if(maps.has(key))return maps.get(key);
  const N=R.map.size,raw=new Float32Array(N*N);
  // Du banc de nuages au lambeau : la grande échelle groupe et espace, les petites donnent des tailles très inégales.
  // Une torsion de la grille défait les contours ronds.
  const weights=[.95,.62,.50,.42,.24,.13],bend=(u,v,s)=>.045*Math.sin(6.2832*(2*v+u)+s)+.022*Math.sin(6.2832*(5*u-3*v)+s*2.3)+.012*Math.sin(6.2832*(9*v+7*u)+s*1.7),turn=hash(7,5,key)*6.2832;
  for(let octave=0,cells=2;octave<6;octave++,cells*=2){
   const amplitude=weights[octave],lattice=new Float32Array(cells*cells);for(let i=0;i<lattice.length;i++)lattice[i]=hash(i%cells,Math.floor(i/cells),key^(octave*7919+219));
   for(let y=0;y<N;y++)
    for(let x=0;x<N;x++){const fx=(x/N+bend(x/N,y/N,turn)+2)%1*cells,fy=(y/N+bend(y/N,x/N,turn+2)+2)%1*cells,xi=Math.floor(fx),yi=Math.floor(fy),x0=xi%cells,u=fx-xi,su=u*u*(3-2*u),x1=(xi+1)%cells,v=fy-yi,sv=v*v*(3-2*v),r0=yi%cells*cells,r1=(yi+1)%cells*cells;
     raw[y*N+x]+=amplitude*mix(mix(lattice[r0+x0],lattice[r0+x1],su),mix(lattice[r1+x0],lattice[r1+x1],su),sv);}
  }
  const order=Float32Array.from(raw).sort(),bytes=new Uint8Array(N*N),steps=new Float32Array(257);
  for(let i=0;i<=256;i++)steps[i]=order[Math.min(order.length-1,Math.floor(i*order.length/256))];
  for(let i=0;i<raw.length;i++){let lo=0,hi=256;while(hi-lo>1){const mid=(lo+hi)>>1;if(steps[mid]<=raw[i])lo=mid;else hi=mid;}bytes[i]=lo;}
  if(maps.size>=2)maps.delete(maps.keys().next().value);
  maps.set(key,bytes);return bytes;
 }
 // Lecture lissée (bilinéaire à poids adoucis), répétée sans couture.
 function mapAt(bytes,x,y){
  const N=R.map.size,k=N/R.map.metres,fx=x*k-.5,fy=y*k-.5,x0=Math.floor(fx),y0=Math.floor(fy),u=fx-x0,v=fy-y0,su=u*u*(3-2*u),sv=v*v*(3-2*v),m=N-1;
  const at=(a,b)=>bytes[(b&m)*N+(a&m)];
  return mix(mix(at(x0,y0),at(x0+1,y0),su),mix(at(x0,y0+1),at(x0+1,y0+1),su),sv)/255;
 }
 // Opacité du nuage au-dessus d'un point de la carte des nuages.
 const opacity=(value,cover)=>smooth(1-cover-R.map.soft/2,1-cover+R.map.soft/2,value);

 // --- Fronts : couverture, vent intégré, humidité ----------------------------------------------------
 const Weather=()=>root.DeadwallWeather193||(typeof require==='function'?require('./weather193.js'):null);
 const frontCover=f=>clamp((R.cover[f.id]??R.historicCover)+(hash(f.index,31,219)-.5)*2*R.spread*(f.id==='downpour'?.2:1),0,1);
 // Distance parcourue par le vent depuis le début d'une fenêtre fixe de fronts (256 fronts, 17 h de jeu) : sans mémoire
 // à sauvegarder ; les nuages ne se replacent qu'au passage d'une fenêtre à la suivante.
 let windMemo={seed:null,from:0,sums:[0]};
 function windTravel(seed,index,seconds){
  const from=Math.floor(index/R.windWindow)*R.windWindow,X=Weather();
  if(windMemo.seed!==seed||windMemo.from!==from)windMemo={seed,from,sums:[0]};
  const sums=windMemo.sums;while(sums.length<=index-from){const i=sums.length-1;sums.push(sums[i]+X.front(seed,from+i).wind*W.frontSeconds);}
  return sums[index-from]+X.front(seed,index).wind*seconds;
 }
 // Soleil de midi sur un lieu réel : [vers le sud, hauteur]. `turn` : rang de la saison dans l'année locale (0 printemps, 1 été, 2 automne, 3 hiver).
 // Les heures de lever et de coucher restent celles de la partie : elles suivent les phases, pas la latitude.
 function noon(lat,turn){
  const D=Math.PI/180,decline=(lat<0?-1:1)*R.sun.tilt*([0,1,0,-1][turn]||0),height=Math.max(R.sun.lowest,90-Math.abs(lat-decline))*D;
  return[(lat>=decline?1:-1)*Math.cos(height),Math.sin(height)];
 }
 function sample(input){
  const {seed=0,elapsed=0,dayClock=.5,rain=0,fronts=false,blackout=false,reducedMotion=false,season=null,clear=1,noon:top=null}=input,s=seed>>>0,time=clamp(Number(elapsed)||0,0,1e12),wetNow=clamp(Number(rain)||0,0,1);
  const winter=season===R.snow.season,pack=rain=>smooth(R.snow.from,R.snow.full,rain);
  let cover=R.historicCover+(hash(Math.floor(time/600),17,s)-.5)*.2,wind=W.fronts.dry.wind,travel=time*wind,recent=0,front=null,white=winter?pack(wetNow):0;
  if(fronts&&Weather()){
   const X=Weather(),index=Math.floor(time/W.frontSeconds),into=time-index*W.frontSeconds,now=X.front(s,index),before=index>0?X.front(s,index-1):now;
   const t=smooth(0,R.blendSeconds,into);front=now.id;cover=mix(frontCover(before),frontCover(now),t);wind=mix(before.wind,now.wind,t);travel=windTravel(s,index,into);
   // Le sol sèche après la pluie : trace du front précédent, sans état.
   recent=before.rain*clamp(1-into/R.wet.drySeconds,0,1);
   // Neige tombée par les fronts précédents et pas encore fondue, relue de même.
   if(winter)for(let i=1;i<=index&&(i-1)*W.frontSeconds+into<R.snow.meltSeconds;i++)white=Math.max(white,pack(X.front(s,index-i).rain)*(1-((i-1)*W.frontSeconds+into)/R.snow.meltSeconds));
  }
  // Il ne pleut jamais d'un ciel clair, quelle que soit l'origine de la pluie.
  if(wetNow>.02)cover=Math.max(cover,mix(.5,.97,smooth(.02,.8,wetNow)));
  const a=(dayClock-.25)*Math.PI*2,norm=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l];};
  const sun=norm(Math.cos(a),Math.sin(a)*(top?top[0]:R.sun.south),Math.sin(a)*(top?top[1]:R.sun.rise)),moon=[-sun[0],-sun[1],-sun[2]],day=smooth(-.12,.22,sun[2]);
  const isSun=sun[2]>=0,light=isSun?sun:moon,rise=smooth(0,R.sun.fade,light[2]);
  // Rougissement du soleil bas : même extinction que le nuanceur du ciel.
  const air=1/(Math.max(light[2],0)+.055),tint=[.0464,.108,.265].map(b=>Math.exp(-(b+.022)*air*.95));
  const power=isSun?R.sun.intensity*rise:(blackout?0:R.moon.intensity*rise);
  const direct=isSun?tint.map(v=>v*power):[.52,.68,1].map(v=>v*power);
  const ambientDay=[.62,.84,1.18].map((v,i)=>mix(v,[.8,.86,.92][i],smooth(.4,.95,cover))*mix(3.1,2.1,smooth(.6,1,cover))*day);
  const night=blackout?.035:.12,ambient=ambientDay.map((v,i)=>v+[.6,.82,1.25][i]*night);
  const dawn=smooth(R.fog.mistStart,.26,dayClock)*(1-smooth(.29,R.fog.mistEnd,dayClock));
  const wet=winter?0:clamp(Math.max(smooth(R.wet.from,R.wet.full,wetNow),recent*.9),0,1);
  let flash=0;
  if(!reducedMotion&&!winter&&wetNow>=R.lightning.rain){const slot=Math.floor(time/R.lightning.window),into=time-slot*R.lightning.window,start=1+hash(slot,5,s)*(R.lightning.window-2);
   if(hash(slot,3,s)<R.lightning.chance&&into>=start&&into<start+R.lightning.seconds)flash=R.lightning.strength*(1-(into-start)/R.lightning.seconds)**2;}
  const hue=R.seasons[season]||[1,1,1],tinted=rgb=>rgb.map((v,i)=>v*hue[i]);
  const drift=[travel*R.driftScale,travel*R.driftScale*.28];
  return{seed:s,front,sun,moon,light,isSun,day,direct:tinted(direct),ambient:tinted(ambient),cover,wind,drift,rain:winter?0:wetNow,snow:winter?wetNow:0,white,wet,flash,blackout:!!blackout,
   golden:isSun?smooth(0,.1,sun[2])*(1-smooth(.16,.5,sun[2]))*(1-smooth(.6,.95,cover)):0,mist:dawn*(1-smooth(.2,.7,wetNow))*(.55+.45*smooth(.3,.7,cover)),
   fog:R.fog.clear*clear+R.fog.rain*wetNow+R.fog.mist*dawn,stars:blackout?0:(1-day)};
 }
 function read(g){
  const place=g.earth219?.place?.()||null;
  let blackout=false;try{blackout=!!g.nightwatch?.isBlackout?.();}catch{blackout=false;}
  return sample({seed:g.world?.seed,elapsed:g.elapsed,dayClock:g.dayClock,rain:g.weather,fronts:!!g.weather193?.active?.(),blackout,reducedMotion:!!g.settings?.reducedMotion,season:g.seasons219?.current?.()?.id,clear:g.region219?.air??1,noon:place?noon(place.lat,g.seasons219?.turn?.()??0):null});
 }
 // Point de la carte des nuages qui fait ombre sur un point du sol (mètres) : le long du rayon de lumière.
 function shadowPoint(a,x,y){const reach=R.layer.base/Math.max(.22,a.light[2]);return[x-a.drift[0]+a.light[0]*reach,y-a.drift[1]+a.light[1]*reach];}
 function shadowAt(a,x,y){const p=shadowPoint(a,x,y);return opacity(mapAt(cloudMap(a.seed),p[0],p[1]),a.cover);}
 return Object.freeze({UNIT,hash,cloudMap,mapAt,opacity,sample,noon,read,shadowPoint,shadowAt,windTravel,rules:R});
});
