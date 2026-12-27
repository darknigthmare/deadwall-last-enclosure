// Son de la horde (docs/GAME_BIBLE.md §10) : la rumeur suit l'effectif réel, un motif grave marque les grands moments.
// Présentation seulement : ce module lit la phase, le plan de vague, la file d'entrée et les infectés debout. Il ne crée ni
// infecté, ni dégât, ni tirage, ni horloge (le temps lu est celui du contexte audio), et ne modifie aucune sauvegarde.
// Tout est synthétisé, sans fichier, et passe par le volume général du jeu (`g.audio.master`).
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DeadwallHordeAudio219=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{try{if(root.DEADWALL)api.install(root.DEADWALL,root.document);}catch(error){/* un son facultatif ne bloque jamais le jeu */}},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 // Réglages d'oreille, sans effet sur l'équilibrage. `full` : effectif d'une marée à plein niveau.
 const MIX=Object.freeze({full:800,rumble:.2,tread:.14,music:.55,swell:.7,release:3,step:.1,tide:120});
 // Motifs : [hauteur en Hz, début, durée, niveau]. Neuf secondes au plus, registre grave.
 const MOTIFS=Object.freeze({
  tide:{name:'Marée à l’horizon',notes:[[55,0,4.5,.3],[58.3,2.2,4.2,.22],[82.4,3,3.6,.12],[51.9,4.6,4.2,.3],[77.8,5.4,3.2,.12]]},
  rupture:{name:'Rupture',notes:[[41.2,0,3.4,.42],[43.7,.12,3,.32],[61.7,.5,2.6,.16],[36.7,2.4,3.4,.36]]},
  reconquest:{name:'Reconquête',notes:[[65.4,0,3.2,.24],[98,1.4,3.2,.18],[110,3,3,.18],[130.8,4.6,3.8,.2],[65.4,4.6,4,.24]]},
  lastStand:{name:'Dernier carré',notes:[[49,0,8.6,.26],[73.4,1.2,3,.16],[77.8,3.4,3,.16],[73.4,5.6,3.2,.18]]}
 });
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const lengthOf=motif=>Math.max(...motif.notes.map(n=>n[1]+n[2]));
 const away=g=>Boolean(g.frontier?.active?.()||g.player?.regionAbsent);
 // `afar` : le dernier carré ne survient que pendant une sortie ; son motif est le seul à s'entendre de loin.
 const heard=(g,doc,afar=false)=>g.state==='playing'&&!g.gameOver&&!g.paused&&!g.activeOverlay&&(afar||!away(g))&&!doc?.hidden;
 // Effectifs qui sonnent : ce qui marche sur la carte, et ce qui approche (annoncé à mesure du préavis, puis file d'entrée).
 function counts(g){
  let near=0;for(const z of g.zombies||[])if(!z.dead)near++;
  let coming=0;
  if(g.phase==='warning')coming=(Number(g.wavePlan?.total)||0)*clamp(1-(Number(g.phaseTime)||0)/Math.max(10,Number(g.tide219?.warningSpan?.())||0),.12,1);
  else if(g.phase==='assault'){const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null);coming=(g.spawnQueue?.length||0)+C.spawnCount(g.pendingSpawns||{});}
  return{near,coming};
 }
 const loudness=n=>Math.sqrt(clamp(n/MIX.full,0,1));
 function levels(g,doc){
  if(!heard(g,doc))return{rumble:0,tread:0};
  const c=counts(g);return{rumble:loudness(c.near+c.coming)*MIX.rumble,tread:loudness(c.near)*MIX.tread};
 }
 // Bruit en boucle : suite entière fixe, sans tirage.
 function noise(ctx){
  const size=Math.floor(ctx.sampleRate*2),buffer=ctx.createBuffer(1,size,ctx.sampleRate),data=buffer.getChannelData(0);let h=219219;
  for(let i=0;i<size;i++){h=Math.imul(h,1664525)+1013904223|0;data[i]=h/2147483648;}
  return buffer;
 }
 function install(g,doc){
  if(!g||g.hordeAudio219)return false;
  let bed=null,music=null,until=-Infinity,quiet=null,last=-Infinity,lastMotif='',seen=null,sacrificed=false,stood=false,phase=null,buffer=null;
  const audio=()=>{const a=g.audio;return a?.ctx&&a.master&&a.enabled!==false&&!a.muted&&a.volume>0&&a.ctx.state==='running'?a:null;};
  function drop(set){if(!set)return;for(const s of set.sources)try{s.stop();}catch(error){/* déjà arrêté */}for(const n of set.nodes)try{n.disconnect();}catch(error){/* déjà détaché */}}
  const gain=(ctx,value,to)=>{const n=ctx.createGain();n.gain.value=value;n.connect(to);return n;};
  // Nappe : bruit très grave et basse à 46 Hz pour la rumeur ; le même bruit, battu lentement, pour le piétinement.
  function open(a){
   const ctx=a.ctx,rumble=gain(ctx,0,a.master),tread=gain(ctx,0,a.master),source=ctx.createBufferSource(),low=ctx.createBiquadFilter(),mid=ctx.createBiquadFilter(),bass=ctx.createOscillator(),pulse=ctx.createOscillator();
   source.buffer=buffer||(buffer=noise(ctx));source.loop=true;low.type='lowpass';low.frequency.value=150;mid.type='bandpass';mid.frequency.value=310;
   bass.type='triangle';bass.frequency.value=46;pulse.type='sine';pulse.frequency.value=1.7;
   const beat=gain(ctx,.55,tread),depth=gain(ctx,.45,beat.gain),body=gain(ctx,.5,rumble);
   source.connect(low);low.connect(rumble);source.connect(mid);mid.connect(beat);bass.connect(body);pulse.connect(depth);
   const sources=[source,bass,pulse];for(const s of sources)s.start();
   return{ctx,rumble,tread,sources,nodes:[...sources,low,mid,beat,depth,body,rumble,tread]};
  }
  function play(id){
   const motif=Object.hasOwn(MOTIFS,id)?MOTIFS[id]:null,a=audio();
   if(!motif||!a||!heard(g,doc,id==='lastStand')||a.ctx.currentTime<until)return false;
   const ctx=a.ctx,now=ctx.currentTime,set={sources:[],nodes:[],bus:null};
   try{
    set.bus=gain(ctx,MIX.music,a.master);set.nodes.push(set.bus);
    for(const [hz,at,seconds,level]of motif.notes){
     const o=ctx.createOscillator(),env=gain(ctx,0,set.bus),t=now+at;set.sources.push(o);set.nodes.push(o,env);
     o.type='triangle';o.frequency.value=hz;o.connect(env);
     env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(level,t+seconds*.3);env.gain.linearRampToValueAtTime(.0001,t+seconds);
     o.start(t);o.stop(t+seconds);
    }
   }catch(error){drop(set);return false;}
   drop(music);music=set;until=now+lengthOf(motif);lastMotif=id;if(id==='lastStand')stood=true;return true;
  }
  // Grands moments, lus sur des faits établis ; une campagne ouverte ou reprise ne rejoue rien.
  function moments(){
   const lost=Boolean(g.cityRadio217?.sacrificed?.()),stand=Boolean(g.lastStand219?.stand?.());
   if(!stand)stood=false;else if(seen!==g.world)stood=true;
   if(seen===g.world){
    // Une fois par dernier carré : dès que la radio porte et qu'aucun autre motif ne sonne.
    if(stand&&!stood&&(!away(g)||g.outposts217?.radioInRange?.()!==false))play('lastStand');
    if(phase==='calm'&&g.phase==='warning'&&(g.wavePlan?.total||0)>=MIX.tide)play('tide');
    if(sacrificed&&!lost)play('reconquest');
   }
   seen=g.world;phase=g.phase;sacrificed=lost;
  }
  function tick(){
   moments();
   const a=audio();
   if(!a){if(bed||music){drop(bed);drop(music);bed=music=null;until=-Infinity;}return;}
   const ctx=a.ctx,now=ctx.currentTime;if(now>=last&&now-last<MIX.step)return;last=now;
   if(bed&&bed.ctx!==ctx){drop(bed);bed=null;}
   const want=levels(g,doc),loud=want.rumble>0||want.tread>0;
   if(music){
    if(now>=until){drop(music);music=null;}else music.bus.gain.setTargetAtTime(heard(g,doc,lastMotif==='lastStand')?MIX.music:0,now,.2);
   }
   if(loud){quiet=null;bed=bed||open(a);}
   if(!bed)return;
   const pace=heard(g,doc)?MIX.swell:.12;
   bed.rumble.gain.setTargetAtTime(want.rumble,now,pace);bed.tread.gain.setTargetAtTime(want.tread,now,pace);
   if(loud)return;
   if(quiet===null)quiet=now;else if(now-quiet>=MIX.release){drop(bed);bed=null;quiet=null;}
  }
  const safe=()=>{try{tick();}catch(error){drop(bed);bed=null;}};
  // L'image est peinte même en pause : c'est là que le son se tait. Onglet caché, plus d'image : l'événement s'en charge.
  const render=g.render;if(typeof render==='function')g.render=function(...args){const result=render.apply(this,args);safe();return result;};
  doc?.addEventListener?.('visibilitychange',()=>{last=-Infinity;safe();});
  // Rupture d'un pan : le premier ouvrage tombé porte la marque du module des pans menacés.
  const destroy=g.destroyBuilding;
  if(typeof destroy==='function')g.destroyBuilding=function(b,...rest){const result=destroy.call(this,b,...rest);if(b&&(g.breach217?.ruptureOf?.(b.id)??null)!==null)play('rupture');return result;};
  g.hordeAudio219=Object.freeze({play,tick,levels:()=>levels(g,doc),state:()=>Object.freeze({open:Boolean(bed),motif:music?lastMotif:null,last:lastMotif||null,nodes:(bed?.nodes.length||0)+(music?.nodes.length||0)})});
  return true;
 }
 return Object.freeze({install,counts,levels,lengthOf,MOTIFS,MIX});
});
