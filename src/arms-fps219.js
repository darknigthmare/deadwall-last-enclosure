/* K49 — vue FPS : armes de l'arsenal, affûts, tenues et livrées en volume.
   Présentation seule. Ce module lit l'arme en main, les apparences choisies, les postes déployés et les tirs déjà faits ;
   il ne tire rien, ne compte aucune munition et n'écrit rien dans la partie.

   Ce que la vue FPS permet (src/vertical-citadel175.js, src/coop-views218.js) :
   - chez l'hôte, elle n'existe qu'aux commandes d'un affût : c'est l'affût qui tire, avec ses propres munitions. L'affût a donc
     sa forme à lui, et l'arme de l'arsenal est accrochée à son flanc, sans jamais tirer d'ici ;
   - chez l'invité, l'avatar est à pied avec le fusil fixé par les règles coopératives : ce fusil est tenu à deux mains ;
   - le Commandant vu par un invité porte l'arme qu'il a réellement en main.

   Entrées : `mount` et `actor`, appelés par src/matter-fps219.js ; `frame`, appelé par src/coop-views218.js. Le véhicule et les
   postes passent par le service de src/plan-fps219.js, enveloppé ici. La vue « Économie » ne reçoit que livrées et postes. */
(function(root,factory){'use strict';const api=factory(root);root.DeadwallArmsFPS219=api;if(typeof module==='object'&&module.exports)module.exports=api;})(globalThis,function(root){
'use strict';
const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
const C=need('DeadwallCore','./core.js'),L=need('DeadwallLooksArt219','./looks-art219.js'),R=C.ArmsFps219Rules,D=C.Arsenal134Rules.catalog,TILE=C.TILE;
const Matter=()=>need('DeadwallMatterFPS219','./matter-fps219.js'),M=Object.fromEntries(Object.entries(C.MatterFps219Rules.matters).map(([k,v])=>[k,v.id])),STEP=5;
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255),mix=(a,b,m)=>a.map((v,i)=>v+(b[i]-v)*m),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
const noise=(x,y,z,s=0)=>{const at=(a,b,c)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,2147483647-19)^Math.imul(s+7,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296;},f=v=>v*v*(3-2*v),X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=f(x-X),v=f(y-Y),w=f(z-Z),m=(a,b,t)=>a+(b-a)*t;
 return m(m(m(at(X,Y,Z),at(X+1,Y,Z),u),m(at(X,Y+1,Z),at(X+1,Y+1,Z),u),v),m(m(at(X,Y,Z+1),at(X+1,Y,Z+1),u),m(at(X,Y+1,Z+1),at(X+1,Y+1,Z+1),u),v),w);};

// ——— Matières : teinte, matière du nuanceur, zone lue par les apparences ———
const STUFF=Object.freeze({
 dark:['#474c4d','steel','metal'],steel:['#6d7273','steel','metal'],bright:['#a3a8a6','steel','metal'],rust:['#7a5a46','steel','metal'],wood:['#7d5434','wood','wood'],pale:['#a07a4c','wood','wood'],black:['#2c2e2d','rubber','cloth'],
 olive:['#565b47','rubber','metal'],cloth:['#6f6248','cloth','cloth'],red:['#9c3b2c','steel','paint'],yellow:['#b08a2e','steel','paint'],brass:['#a5803c','steel','paint'],cord:['#c9bf9f','cloth','cord'],glass:['#26343a','glass','glass'],skin:['#9a745a','skin','skin'],
 door:['#5f6b5c','steel','metal']
});

// ——— Construction d'un modèle : triangles en mètres. x vers la bouche, y vers la droite, z vers le haut ; origine à la poignée ———
const RING=n=>Array.from({length:n+1},(_,i)=>[Math.cos(i*Math.PI*2/n),Math.sin(i*Math.PI*2/n)]),RINGS={6:RING(6),8:RING(8),12:RING(12)};
class Builder{
 constructor(){this.faces=[];this.group=0;}
 // Groupes animés : 1 chargeur, 2 culasse ou trait, 3 bascule des canons.
 on(group,make){const old=this.group;this.group=group;make();this.group=old;return this;}
 // Matière négative : le nuanceur lit alors le repère propre de l'objet, qui ne glisse pas quand le regard tourne.
 face(stuff,points,normals){const s=STUFF[stuff];this.faces.push({p:points,n:normals,t:rgb(s[0]),m:-M[s[1]],z:s[2],g:this.group});}
 axes(a,b){const u=unit(sub(b,a));let s=Math.abs(u[1])>.95?[1,0,0]:[0,1,0];const k=s[0]*u[0]+s[1]*u[1]+s[2]*u[2];s=unit([s[0]-u[0]*k,s[1]-u[1]*k,s[2]-u[2]*k]);return[u,s,cross(u,s)];}
 // Tube à section elliptique ; `flat` étire la hauteur.
 tube(stuff,a,b,ra,rb=ra,flat=1,sides=8,caps=true){
  const [u,s,t]=this.axes(a,b),ring=RINGS[sides],at=(c,r,[q,w])=>[0,1,2].map(i=>c[i]+s[i]*r*w+t[i]*r*q*flat),nn=([q,w])=>unit([0,1,2].map(i=>s[i]*w+t[i]*q/flat));
  for(let i=0;i<sides;i++){const p=ring[i],q=ring[i+1];this.face(stuff,[at(a,ra,p),at(a,ra,q),at(b,rb,q),at(b,rb,p)],[nn(p),nn(q),nn(q),nn(p)]);}
  if(caps){this.face(stuff,Array.from({length:sides},(_,i)=>at(a,ra,ring[i])),[u.map(v=>-v)]);this.face(stuff,Array.from({length:sides},(_,i)=>at(b,rb,ring[i])),[u]);}
  return this;
 }
 // Bloc entre deux bouts, chacun de largeur et de hauteur propres.
 slab(stuff,a,b,wa,ha,wb=wa,hb=ha){
  const [,s,t]=this.axes(a,b),q=(c,w,h,i,j)=>[0,1,2].map(k=>c[k]+s[k]*w/2*i+t[k]*h/2*j),S=[[-1,-1],[1,-1],[1,1],[-1,1]],A=S.map(([i,j])=>q(a,wa,ha,i,j)),B=S.map(([i,j])=>q(b,wb,hb,i,j)),mid=[0,1,2].map(i=>(a[i]+b[i])/2);
  for(const f of [[A[3],A[2],A[1],A[0]],B,...[0,1,2,3].map(i=>[A[i],A[(i+1)%4],B[(i+1)%4],B[i]])]){let n=unit(cross(sub(f[1],f[0]),sub(f[2],f[0])));const o=sub(f[0],mid);if(n[0]*o[0]+n[1]*o[1]+n[2]*o[2]<0)n=n.map(v=>-v);this.face(stuff,f,[n]);}
  return this;
 }
 box(stuff,x0,x1,y0,y1,z0,z1){return this.slab(stuff,[x0,(y0+y1)/2,(z0+z1)/2],[x1,(y0+y1)/2,(z0+z1)/2],y1-y0,z1-z0);}
 wraps(stuff,a,b,r,n){for(let i=0;i<n;i++){const k=(i+.08)/n,e=(i+.86)/n,at=v=>[0,1,2].map(j=>a[j]+(b[j]-a[j])*v);this.tube(i%2?stuff:'cord',at(k),at(e),r,r,1,8,false);}return this;}
}

// ——— Familles ———
const grip=(b,s='black',x=0)=>b.slab(s,[x-.005,0,-.005],[x-.045,0,-.105],.030,.046,.032,.050);
const guard=(b,x=.03)=>{b.slab('dark',[x,0,-.052],[x+.055,0,-.052],.010,.005);b.slab('dark',[x+.055,0,-.052],[x+.062,0,-.012],.010,.005);b.slab('dark',[x+.026,0,-.012],[x+.020,0,-.036],.007,.007);};
const sights=(b,x0,x1,z)=>{b.box('dark',x0,x0+.012,-.010,.010,z,z+.014);b.box('dark',x1-.008,x1,-.003,.003,z,z+.020);};
const scope=(b,x0,x1,z,r=.017)=>{b.tube('dark',[x0+.05,0,z],[x1-.06,0,z],r*.72,r*.72,1,12);b.tube('dark',[x0,0,z],[x0+.05,0,z],r,r*.8,1,12);b.tube('dark',[x1-.06,0,z],[x1,0,z],r*.8,r*1.25,1,12);b.tube('glass',[x1,0,z],[x1+.002,0,z],r*1.1,r*1.1,1,12);b.tube('dark',[(x0+x1)/2,0,z],[(x0+x1)/2,0,z+r*1.5],r*.5,r*.5);for(const x of [x0+.07,x1-.08])b.box('steel',x,x+.018,-.012,.012,z-r*2.2,z);};
const bipod=(b,x,z,down=.20)=>{for(const s of [-1,1])b.tube('steel',[x,0,z],[x+.03,s*.09,z-down],.006,.006,1,6);};
// Arme d'épaule. `barrel` : bouche ; `stock` : crosse ; `mag` : alimentation ; `body` : hauteur de carcasse.
function long(o){return b=>{
 const {muzzle=.60,rec=.20,h=.052,w=.034,stock='wood',mag='box',fore='wood',r=.0085,z=.022,action='slide'}=o,recF=rec,steel=o.steel||'dark',tall=h/2;
 b.box(steel,-.09,recF,-w/2,w/2,z-tall,z+tall);b.box('steel',.02,recF-.03,w/2,w/2+.002,z-.002,z+.014);
 if(stock==='wood'||stock==='black'){const s=stock;b.slab(s,[-.09,0,z-.004],[-.17,0,z-.030],.032,.046,.032,.052);b.slab(s,[-.17,0,z-.030],[-.36,0,z-.052],.032,.052,.036,.112);b.slab('black',[-.36,0,z-.052],[-.372,0,z-.053],.036,.112);if(!o.pistolGrip)b.slab(s,[.0,0,-.004],[-.055,0,-.070],.030,.044,.028,.040);}
 if(stock==='tube'){b.tube('dark',[-.09,0,z+.005],[-.30,0,z],.013);b.slab('black',[-.20,0,z-.005],[-.34,0,z-.028],.034,.050,.034,.108);}
 if(stock==='wire'){b.tube('steel',[-.09,.012,z+.012],[-.33,.012,z-.002],.0045,.0045,1,6);b.tube('steel',[-.09,-.012,z-.014],[-.31,-.012,z-.080],.0045,.0045,1,6);b.tube('steel',[-.33,0,z+.004],[-.31,0,z-.085],.006,.006,1,6);}
 if(stock==='sawn'){b.slab('wood',[-.09,0,z-.004],[-.16,0,z-.055],.032,.046,.034,.050);b.wraps('cloth',[-.08,0,z-.012],[-.15,0,z-.050],.029,5);}
 if(o.pistolGrip)grip(b,o.gripStuff||'black');guard(b);
 if(o.double){b.on(3,()=>{for(const s of [-1,1])b.tube('dark',[recF-.01,s*r*1.15,z+.006],[muzzle,s*r*1.15,z+.006],r*1.15,r*1.05,1,12);b.box('steel',recF,muzzle-.01,-.003,.003,z+.012,z+.018);b.slab(fore==='none'?'wood':fore,[recF+.02,0,z-.018],[recF+Math.min(.20,muzzle*.36),0,z-.014],.044,.030,.036,.022);});}
 else{
  b.tube(steel,[recF-.01,0,z+.004],[muzzle,0,z+.004],r*1.25,r,1,12);b.tube('black',[muzzle,0,z+.004],[muzzle+.001,0,z+.004],r*.6);
  if(fore==='wood'||fore==='pale')b.slab(fore,[recF-.01,0,z-.012],[o.foreEnd||recF+.20,0,z-.006],.040,.042,.030,.030);
  if(fore==='black'){const e=o.foreEnd||recF+.19;b.slab('black',[recF-.005,0,z+.002],[e,0,z+.004],.044,.046,.038,.040);for(let i=0;i<4;i++)b.box('dark',recF+.02+i*.042,recF+.04+i*.042,-.0232,.0232,z-.006,z+.012);}
  if(fore==='jacket'){const e=o.foreEnd||recF+.18;b.tube('steel',[recF-.005,0,z+.004],[e,0,z+.004],.019,.018,1,12);for(let i=0;i<5;i++)b.tube('black',[recF+.02+i*.03,0,z+.004],[recF+.032+i*.03,0,z+.004],.0194,.0194,1,12,false);}
  if(o.brake)b.tube('steel',[muzzle-.045,0,z+.004],[muzzle+.01,0,z+.004],r*1.9,r*1.9,1,12);
 }
 b.on(1,()=>{
  if(mag==='box'){const l=o.magLen||.13,q=o.curve||.025,x=o.magX??.085;b.slab('dark',[x,0,z-tall],[x+q*.35,0,z-tall-l*.5],.026,.054,.025,.052);b.slab('dark',[x+q*.35,0,z-tall-l*.5],[x+q*1.5,0,z-tall-l],.025,.052,.024,.050);b.box('steel',x+q*1.5-.026,x+q*1.5+.026,-.014,.014,z-tall-l-.006,z-tall-l);}
  if(mag==='belt'){b.box('olive',.05,.17,-.075,.030,z-tall-.13,z-tall-.005);for(let i=0;i<6;i++)b.tube('brass',[.10,-.02-i*.004,z-.02-i*.014],[.15,-.02-i*.004,z-.02-i*.014],.005,.005,1,6);}
  if(mag==='tray')b.slab('dark',[.07,0,z-tall],[.08,0,z-tall-.045],.024,.062,.022,.056);
 });
 if(mag==='tube'){b.tube(steel,[recF-.01,0,z-.020],[o.tubeEnd||muzzle-.05,0,z-.020],.0105,.0105,1,12);b.tube('steel',[(o.tubeEnd||muzzle-.05)-.01,0,z-.020],[(o.tubeEnd||muzzle-.05)+.012,0,z-.020],.012,.011,1,12);}
 if(o.pump)b.on(2,()=>{b.tube(o.pump,[recF+.08,0,z-.020],[recF+.23,0,z-.020],.021,.020,1.05,12);for(let i=0;i<5;i++)b.tube('black',[recF+.10+i*.024,0,z-.020],[recF+.106+i*.024,0,z-.020],.0216,.0216,1.05,12,false);});
 if(action==='bolt')b.on(2,()=>{b.tube('bright',[-.05,0,z+.018],[.09,0,z+.018],.009,.009,1,12);b.tube('bright',[-.01,.010,z+.016],[-.02,.050,z-.010],.005,.004,1,6);b.tube('bright',[-.02,.050,z-.012],[-.022,.062,z-.022],.010,.009);});
 if(action==='slide')b.on(2,()=>b.tube('bright',[.06,w/2,z+.010],[.06,w/2+.022,z+.012],.005,.005,1,6));
 if(action==='lever'){b.on(2,()=>{b.slab('steel',[.05,0,-.030],[-.03,0,-.100],.010,.006);b.slab('steel',[-.03,0,-.100],[-.09,0,-.060],.010,.006);});b.box('steel',-.10,-.085,-.006,.006,z+.02,z+.045);}
 if(o.scope)scope(b,-.07,.17+(o.scope===2?.06:0),z+tall+.034,o.scope===2?.021:.016);else sights(b,-.05,o.double?muzzle-.01:muzzle-.012,z+(o.double?.018:.026)-.012);
 if(o.carry){b.box('dark',.02,.14,-.008,.008,z+tall+.028,z+tall+.038);b.box('dark',.02,.03,-.006,.006,z+tall,z+tall+.03);b.box('dark',.13,.14,-.006,.006,z+tall,z+tall+.03);}
 if(o.bipod)bipod(b,muzzle-.10,z);if(o.wrap)b.wraps('cloth',[recF+.03,0,z-.004],[recF+.13,0,z-.004],.026,6);
 if(o.sling)b.tube('cloth',[-.30,.020,z-.09],[recF+.12,.020,z-.075],.006,.006,1,6);
 return{butt:stock==='wood'||stock==='black'?-.372:stock==='sawn'?-.16:-.34,muzzle,fore:[o.hand||recF+(o.pump?.15:.09),z-.030]};
};}
// Pistolets : carcasse, culasse mobile ou barillet.
function short(o){return b=>{
 const {l=.19,h=.030,w=.028,wood=null,mag=0,steel='dark'}=o,z=.022,back=-.055;
 b.slab(wood||'black',[-.012,0,.004],[-.046,0,-.098],w+.003,.046,w+.004,.050);b.box('dark',back+.01,l*.62,-w*.42,w*.42,-.002,.016);guard(b,.018);
 if(o.cylinder){b.on(2,()=>b.tube(steel,[.018,0,z],[.060,0,z],.0215,.0215,1,12));for(let i=0;i<6;i++){const a=i*Math.PI/3;b.tube('black',[.022,Math.cos(a)*.0205,z+Math.sin(a)*.0205],[.050,Math.cos(a)*.0205,z+Math.sin(a)*.0205],.004,.004,1,6,false);}b.box(steel,-.04,.02,-w*.42,w*.42,.005,z+.022);b.tube(steel,[.060,0,z+.010],[l,0,z+.010],.0095,.009,1,12);b.box(steel,.06,l*.92,-.004,.004,z+.016,z+.024);b.slab(steel,[-.045,0,z+.012],[-.062,0,z+.034],.008,.014,.008,.010);}
 else{b.on(2,()=>{b.slab(steel,[back,0,z+.004],[l,0,z+.004],w,h,w*.94,h*.94);for(let i=0;i<5;i++)b.box('black',back+.008+i*.007,back+.011+i*.007,-w/2-.0006,w/2+.0006,z-.006,z+.016);});b.tube('steel',[l-.01,0,z+.006],[l+(o.long||.004),0,z+.006],.0075,.0075,1,12);b.tube('black',[l+(o.long||.004),0,z+.006],[l+(o.long||.004)+.001,0,z+.006],.005);b.slab(steel,[back,0,z+.004],[back-.010,0,z+.016],.008,.012);}
 b.on(1,()=>{const d=.012+mag;b.slab('steel',[-.045,0,-.095],[-.046-mag*.3,0,-.098-d],w-.004,.040,w-.004,.040);});
 sights(b,back+.012,l,z+h/2+.002);if(o.stock)b.tube('steel',[back,0,z],[back-.16,0,z-.02],.004,.004,1,6);if(o.fore)b.slab('black',[l*.62,0,.0],[l*.60,0,-.065],.022,.026,.022,.024);
 return{butt:-.07,muzzle:l,fore:[.012,-.060],small:true};
};}
// Manches et têtes. `at` : longueur au-delà de la main ; `back` : longueur derrière la main.
function haft(o){return b=>{const {at=.5,back=.12,r=.014,stuff='wood',end=r}=o;b.tube(stuff,[-back,0,0],[at,0,0],r,end,o.flat||1);if(o.wrap!==false)b.wraps(o.tape||'cloth',[-back+.01,0,0],[.07,0,0],r*1.14,o.turns||6);o.head(b,at);return{butt:-back,muzzle:at+(o.reach||.06),fore:[o.hand??null,0],melee:true,two:o.hand!==undefined,raise:o.raise??.9};};}
const spike=(b,x,l,w)=>{b.slab('bright',[x,0,0],[x+l*.45,0,0],.007,w*.7,.009,w);b.slab('bright',[x+l*.45,0,0],[x+l,0,0],.009,w,.002,.003);};
const blade=(b,x0,x1,h0,h1,t=.005)=>{b.slab('bright',[x0,0,h0*.12],[x0+(x1-x0)*.8,0,h1*.18],t,h0,t,h1);b.slab('bright',[x0+(x1-x0)*.8,0,h1*.18],[x1,0,h1*.36],t,h1,t*.5,h1*.18);};

const ARMS=Object.freeze({
 // Armes de poing
 pistol:short({wood:'wood'}),pocket:short({l:.115,h:.026,w:.024}),revolver:short({l:.17,cylinder:true,wood:'wood'}),target:short({l:.25,long:.030,wood:'pale',steel:'steel'}),machinePistol:short({l:.21,long:.035,mag:.075,fore:true}),
 // Armes d'épaule
 rifle:long({muzzle:.58,rec:.20,mag:'box',curve:.045,magLen:.17,pistolGrip:true,gripStuff:'wood',fore:'wood',foreEnd:.36,brake:true}),carbine:long({muzzle:.50,rec:.17,magLen:.09,fore:'wood',foreEnd:.36,r:.0075}),hunting:long({muzzle:.74,rec:.17,mag:'tray',action:'bolt',scope:1,foreEnd:.42,sling:true}),
 lever:long({muzzle:.60,rec:.15,mag:'tube',action:'lever',fore:'wood',foreEnd:.36,tubeEnd:.52,steel:'steel'}),smg:long({muzzle:.36,rec:.18,stock:'wire',fore:'jacket',foreEnd:.31,magLen:.20,curve:.01,magX:.10,pistolGrip:true}),burst:long({muzzle:.60,rec:.17,stock:'tube',fore:'black',foreEnd:.39,magLen:.14,curve:.03,pistolGrip:true,carry:true,brake:true}),
 marksman:long({muzzle:.76,rec:.22,stock:'black',pistolGrip:true,fore:'black',foreEnd:.46,magLen:.10,scope:2,bipod:true}),support:long({muzzle:.74,rec:.26,h:.066,w:.044,stock:'black',pistolGrip:true,mag:'belt',fore:'jacket',foreEnd:.46,r:.011,bipod:true,carry:true}),singleShot:long({muzzle:.62,rec:.11,mag:'none',action:'none',fore:'pale',foreEnd:.29,steel:'rust',wrap:true}),
 shotgun:long({muzzle:.62,rec:.18,mag:'tube',pump:'wood',fore:'none',r:.0115}),shortShotgun:long({muzzle:.40,rec:.18,mag:'tube',tubeEnd:.37,pump:'black',fore:'none',stock:'sawn',r:.0115}),slug:long({muzzle:.68,rec:.18,mag:'tube',tubeEnd:.42,pump:'black',fore:'none',stock:'black',scope:1,r:.0125}),semiShotgun:long({muzzle:.66,rec:.21,mag:'tube',tubeEnd:.50,fore:'black',foreEnd:.42,stock:'black',r:.0115}),
 doubleBarrel:long({muzzle:.66,rec:.08,mag:'none',action:'none',double:true,r:.0115,hand:.20}),sawnOff:long({muzzle:.27,rec:.08,mag:'none',action:'none',double:true,r:.0125,stock:'sawn',hand:.15}),
 rimfire:long({muzzle:.60,rec:.16,mag:'box',magLen:.045,curve:0,action:'bolt',foreEnd:.36,r:.0065,wrap:true}),
 shopSmg:b=>{b.tube('steel',[-.10,0,.022],[.20,0,.022],.022,.022,1,12);b.tube('rust',[.20,0,.022],[.32,0,.022],.017,.017,1,12);b.tube('black',[.32,0,.022],[.321,0,.022],.008);for(const x of [-.09,.02,.13])b.tube('dark',[x,0,.022],[x+.014,0,.022],.024,.024,1,12);grip(b,'pale');guard(b);b.on(1,()=>b.slab('dark',[.10,0,0],[.10,0,-.21],.024,.036));b.on(2,()=>b.tube('bright',[.04,.018,.030],[.04,.046,.032],.005,.005,1,6));b.tube('steel',[-.10,.012,.030],[-.33,.012,.012],.005,.005,1,6);b.tube('steel',[-.10,-.012,.012],[-.31,-.012,-.060],.005,.005,1,6);b.tube('steel',[-.33,0,.018],[-.31,0,-.068],.006,.006,1,6);b.wraps('cloth',[.17,0,.022],[.24,0,.022],.0225,5);sights(b,-.05,.31,.043);return{butt:-.34,muzzle:.32,fore:[.20,-.004]};},
 nailGun:b=>{b.slab('yellow',[-.10,0,.036],[.10,0,.036],.072,.078,.066,.070);b.tube('steel',[.10,0,.030],[.22,0,.030],.024,.020,1,12);b.box('dark',.20,.235,-.014,.014,.018,.042);b.slab('black',[-.02,0,0],[-.05,0,-.115],.034,.048);guard(b);b.on(1,()=>{b.slab('steel',[.13,0,.012],[.05,0,-.120],.026,.040);for(let i=0;i<5;i++)b.tube('bright',[.125-i*.014,-.014,.004-i*.022],[.125-i*.014,.014,.004-i*.022],.0028,.0028,1,6);});b.tube('black',[-.05,0,-.115],[-.16,0,-.20],.008,.008,1,6);b.tube('dark',[-.10,0,.040],[-.135,0,.040],.026,.020,1,12);return{butt:-.14,muzzle:.235,fore:[.12,-.020]};},
 rampartRifle:b=>{const e=long({muzzle:.98,rec:.24,h:.064,w:.044,mag:'none',action:'bolt',scope:2,fore:'wood',foreEnd:.50,r:.0135,bipod:true,hand:.36,steel:'steel'})(b);b.tube('dark',[.90,0,.026],[1.0,0,.026],.027,.027,1,12);for(const x of [.92,.945,.97])b.tube('black',[x,0,.026],[x+.010,0,.026],.0275,.0275,1,12,false);b.wraps('cloth',[-.30,0,-.028],[-.20,0,-.014],.042,5);e.muzzle=1;return e;},
 // Sans poudre
 bow:b=>{b.on(0,()=>{b.wraps('cloth',[0,0,-.055],[0,0,.055],.017,6);for(const s of [-1,1]){const P=[[0,0,.05],[.035,0,.22],[.005,0,.42],[-.075,0,.60]].map(p=>[p[0],0,p[2]*s]);for(let i=0;i<3;i++)b.slab('wood',P[i],P[i+1],.026-i*.004,.022-i*.004,.022-i*.004,.018-i*.004);b.tube('cord',[-.075,0,.595*s],[-.20,0,0],.0018,.0018,1,6,false);}});b.on(2,()=>{b.tube('pale',[-.20,0,0],[.40,0,0],.0036,.0036,1,6);b.tube('bright',[.40,0,0],[.45,0,0],.007,.0008,1,6);for(const a of [0,1,2]){const q=a*2.1;b.slab('cord',[-.18,Math.cos(q)*.010,Math.sin(q)*.010],[-.11,Math.cos(q)*.010,Math.sin(q)*.010],.003,.018);}});return{butt:-.20,muzzle:.45,fore:[0,0],bow:true};},
 crossbow:b=>{b.slab('wood',[-.09,0,.012],[-.36,0,-.045],.036,.050,.040,.115);b.slab('wood',[-.09,0,.012],[.40,0,.014],.040,.052,.034,.036);b.box('steel',-.02,.05,-.024,.024,.018,.046);grip(b,'wood');guard(b);for(const s of [-1,1]){b.slab('steel',[.385,0,.018],[.34,s*.17,.022],.012,.034,.010,.028);b.slab('steel',[.34,s*.17,.022],[.24,s*.29,.026],.010,.028,.008,.018);b.tube('cord',[.24,s*.288,.028],[.02,0,.046],.002,.002,1,6,false);}b.tube('steel',[.40,-.03,-.03],[.40,.03,-.03],.006,.006,1,6);for(const s of [-1,1])b.tube('steel',[.40,s*.03,.01],[.40,s*.03,-.03],.006,.006,1,6);b.on(2,()=>{b.tube('pale',[.02,0,.046],[.40,0,.046],.0045,.0045,1,6);b.tube('bright',[.40,0,.046],[.45,0,.046],.009,.001,1,6);});b.wraps('cloth',[.12,0,.010],[.22,0,.010],.030,6);sights(b,-.01,.05,.048);return{butt:-.36,muzzle:.45,fore:[.20,-.022]};},
 slingshot:b=>{b.wraps('cloth',[0,0,-.075],[0,0,.03],.018,7);for(const s of [-1,1]){b.slab('wood',[0,0,.03],[0,s*.055,.080],.024,.026,.020,.022);b.slab('wood',[0,s*.055,.080],[0,s*.062,.135],.020,.022,.018,.020);b.slab('black',[0,s*.062,.125],[-.17,s*.010,.105],.003,.010);}b.on(2,()=>{b.slab('cloth',[-.185,0,.090],[-.185,0,.122],.034,.006);b.tube('steel',[-.180,0,.105],[-.158,0,.105],.012,.012);});return{butt:-.19,muzzle:.05,fore:[-.18,.105],small:true,bow:true};},
 flareGun:b=>{b.on(3,()=>{b.tube('red',[.0,0,.030],[.17,0,.030],.024,.023,1,12);b.tube('steel',[.155,0,.030],[.185,0,.030],.027,.027,1,12);b.tube('black',[.185,0,.030],[.186,0,.030],.019);b.tube('steel',[.0,0,.030],[.018,0,.030],.026,.026,1,12);});b.box('steel',-.055,.03,-.015,.015,.004,.042);b.slab('wood',[-.018,0,.004],[-.052,0,-.095],.030,.044,.034,.052);guard(b,.012);b.slab('steel',[-.05,0,.038],[-.070,0,.060],.008,.012);return{butt:-.07,muzzle:.186,fore:[.012,-.060],small:true};},
 // Contact
 plank:b=>{b.slab('pale',[-.16,0,0],[.62,0,0],.022,.085,.024,.095);b.wraps('cloth',[-.13,0,0],[.04,0,0],.045,6);for(let i=0;i<5;i++)b.tube('steel',[.40+i*.045,-.034,(i%2?.02:-.02)],[.40+i*.045,.034,(i%2?.02:-.02)],.0028,.0018,1,6);return{butt:-.16,muzzle:.62,fore:[-.10,0],melee:true,two:true,raise:.8};},
 pipe:haft({at:.62,r:.017,stuff:'steel',hand:-.10,back:.16,raise:.8,reach:.02,head:(b,x)=>{b.tube('dark',[x-.05,0,0],[x+.02,0,0],.024,.024);b.tube('dark',[x-.10,0,0],[x-.085,0,0],.021,.021);}}),
 bottleClub:haft({at:.16,r:.014,back:.09,raise:1,reach:.18,head:(b,x)=>{b.tube('glass',[x,0,0],[x+.05,0,0],.016,.036,1,12);b.tube('glass',[x+.05,0,0],[x+.17,0,0],.036,.034,1,12);b.wraps('cloth',[x-.01,0,0],[x+.03,0,0],.024,3);b.tube('steel',[x+.07,0,0],[x+.085,0,0],.037,.037,1,12,false);}}),
 spear:haft({at:1.15,back:.55,r:.014,hand:.55,raise:.12,reach:.2,head:(b,x)=>{spike(b,x-.02,.20,.050);b.wraps('cloth',[x-.10,0,0],[x,0,0],.018,6);}}),longSpear:haft({at:1.60,back:.62,r:.015,hand:.62,raise:.10,reach:.28,head:(b,x)=>{spike(b,x,.28,.052);b.tube('steel',[x-.10,0,0],[x+.02,0,0],.019,.017);for(const s of [-1,1])b.slab('steel',[x,0,0],[x+.05,s*.055,0],.008,.014,.004,.006);}}),
 rampartPike:haft({at:2.05,back:.60,r:.017,hand:.65,raise:.08,reach:.24,stuff:'pale',head:(b,x)=>{b.tube('steel',[x-.16,0,0],[x+.02,0,0],.021,.019);spike(b,x,.24,.056);b.slab('steel',[x-.02,0,0],[x-.02,0,.075],.012,.028,.010,.020);b.slab('steel',[x-.02,0,.075],[x-.075,0,.095],.010,.020,.006,.010);for(const k of [.35,.75,1.2])b.wraps('cloth',[k,0,0],[k+.07,0,0],.020,4);}}),
 knife:b=>{b.slab('wood',[-.075,0,0],[.045,0,0],.022,.030,.022,.028);b.box('steel',.045,.052,-.014,.014,-.024,.022);blade(b,.052,.215,.030,.028,.004);return{butt:-.075,muzzle:.215,fore:[null,0],melee:true,raise:.55};},
 machete:b=>{b.slab('black',[-.08,0,0],[.055,0,0],.024,.034,.024,.030);blade(b,.055,.50,.040,.062,.004);return{butt:-.08,muzzle:.50,fore:[null,0],melee:true,raise:.9};},
 bat:b=>{b.tube('pale',[-.16,0,0],[.12,0,0],.014,.016);b.tube('pale',[.12,0,0],[.38,0,0],.016,.031);b.tube('pale',[.38,0,0],[.62,0,0],.031,.032);b.tube('pale',[-.175,0,0],[-.16,0,0],.021,.021);b.wraps('cloth',[-.15,0,0],[.06,0,0],.0165,8);for(const x of [.40,.47,.54])b.tube('steel',[x,0,0],[x+.014,0,0],.0325,.0325,1,12,false);return{butt:-.175,muzzle:.62,fore:[-.10,0],melee:true,two:true,raise:.95};},
 maul:haft({at:.66,back:.18,r:.017,hand:.28,raise:.75,reach:.06,head:(b,x)=>{b.slab('steel',[x,0,-.095],[x,0,.095],.070,.075);for(const s of [-1,1])b.slab('bright',[x,0,s*.095],[x,0,s*.103],.066,.070);}}),
 riotBaton:b=>{b.tube('black',[-.11,0,0],[.48,0,0],.016,.016,1,12);b.tube('black',[.05,0,0],[.05,0,-.10],.014,.015,1,12);b.tube('black',[.05,0,-.10],[.05,0,-.112],.019,.019,1,12);return{butt:-.11,muzzle:.48,fore:[null,0],melee:true,raise:.7};},
 hatchet:haft({at:.30,back:.09,r:.014,flat:1.4,raise:.95,head:(b,x)=>{b.slab('steel',[x-.01,0,.020],[x-.01,0,-.04],.024,.050,.018,.056);b.slab('bright',[x-.01,0,-.04],[x-.012,0,-.105],.018,.056,.003,.110);}}),
 fireAxe:haft({at:.62,back:.18,r:.016,flat:1.4,stuff:'pale',hand:.24,raise:.78,head:(b,x)=>{b.slab('red',[x,0,.030],[x,0,-.05],.030,.062,.024,.070);b.slab('bright',[x,0,-.05],[x,0,-.145],.022,.072,.003,.150);b.slab('red',[x,0,.030],[x,0,.075],.026,.050,.018,.030);b.slab('bright',[x,0,.075],[x-.012,0,.150],.018,.030,.003,.004);}}),
 crowbar:haft({at:.50,back:.12,r:.012,stuff:'dark',hand:-.08,raise:.85,turns:4,head:(b,x)=>{b.tube('dark',[x,0,0],[x+.055,0,-.025],.012,.011);b.tube('dark',[x+.055,0,-.025],[x+.050,0,-.085],.011,.009);b.slab('steel',[x+.050,0,-.085],[x+.030,0,-.118],.022,.010,.028,.003);}}),
 wreckingBar:haft({at:.72,back:.20,r:.014,stuff:'steel',hand:.26,raise:.72,turns:4,head:(b,x)=>{b.tube('steel',[x,0,0],[x+.07,0,-.02],.014,.014);b.tube('steel',[x+.07,0,-.02],[x+.075,0,-.095],.014,.011);for(const s of [-1,1])b.slab('bright',[x+.075,s*.010,-.095],[x+.050,s*.015,-.140],.014,.012,.012,.003);}}),
 hammer:haft({at:.24,back:.08,r:.013,flat:1.2,raise:.95,head:(b,x)=>{b.tube('steel',[x,0,-.052],[x,0,.020],.018,.015);b.tube('bright',[x,0,-.062],[x,0,-.052],.020,.020);b.slab('steel',[x,0,.020],[x-.012,0,.060],.026,.022,.030,.004);}}),
 assemblyHammer:haft({at:.36,back:.10,r:.015,flat:1.2,raise:.88,stuff:'pale',head:(b,x)=>{b.slab('steel',[x,0,-.060],[x,0,.060],.050,.052);b.slab('black',[x,0,-.085],[x,0,-.060],.050,.050);b.slab('bright',[x,0,.060],[x,0,.070],.048,.048);}}),
 shovel:haft({at:.52,back:.16,r:.014,hand:.24,raise:.75,reach:.24,head:(b,x)=>{b.slab('dark',[x-.04,0,0],[x+.03,0,0],.036,.018,.110,.010);b.slab('steel',[x+.03,0,0],[x+.17,0,-.012],.150,.006,.140,.005);b.slab('bright',[x+.17,0,-.012],[x+.24,0,0],.140,.005,.030,.002);b.tube('wood',[-.16,-.05,0],[-.16,.05,0],.013);}}),
 pickaxe:haft({at:.62,back:.18,r:.017,flat:1.3,hand:.26,raise:.76,head:(b,x)=>{b.slab('steel',[x,0,-.03],[x,0,.03],.046,.046);for(const s of [-1,1]){b.slab('steel',[x,0,s*.03],[x-.02,0,s*.15],.030,.034,.024,.026);b.slab('bright',[x-.02,0,s*.15],[x-.065,0,s*.26],.024,.026,s>0?.004:.040,s>0?.004:.005);}}}),
 doorShield:b=>{const z0=-.52,z1=.30;b.slab('door',[.05,0,z0],[.05,0,-.08],.62,.030,.64,.034);for(const s of [-1,1])b.slab('door',[.05,s*.30,-.08],[.045,s*.27,z1],.05,.030,.05,.028);b.box('door',.030,.060,-.29,.29,z1-.05,z1);for(let i=0;i<5;i++)b.tube('dark',[.045,-.20+i*.10,-.08],[.045,-.20+i*.10,z1-.04],.007,.007,1,6);b.box('rust',.066,.070,-.24,-.08,-.44,-.30);b.box('dark',.066,.082,.12,.24,-.16,-.13);b.box('pale',-.01,.01,-.10,.10,-.02,.012);for(const s of [-1,1])b.box('dark',0,.05,s*.09-.01,s*.09+.01,-.015,.008);return{butt:-.01,muzzle:.07,fore:[null,0],melee:true,shield:true,raise:0};}
});
// Postes déployés, dans le repère du sol : origine à terre, x vers l'avant.
const legs=(b,z,r)=>{for(const a of [0,2.2,-2.2])b.tube('steel',[0,0,z],[Math.cos(a)*r,Math.sin(a)*r,.02],.018,.014);};
const POSTS=Object.freeze({
 tripod:b=>{legs(b,.72,.46);b.tube('dark',[0,0,.66],[0,0,.86],.030);b.box('olive',-.20,.20,-.07,.07,.84,.98);b.tube('dark',[.20,0,.92],[.72,0,.92],.018,.014,1,12);b.tube('steel',[.66,0,.92],[.74,0,.92],.024,.024,1,12);b.box('olive',-.06,.14,-.20,-.07,.76,.94);b.box('dark',-.08,.02,-.03,.03,.98,1.04);},
 heavyNest:b=>{for(let i=0;i<9;i++){const a=-1.5+i*.375,z=[.10,.29,.46];for(const [k,h]of z.entries())b.slab('cloth',[Math.cos(a)*.78,Math.sin(a)*.78,h],[Math.cos(a+.34)*.78,Math.sin(a+.34)*.78,h+(k%2?.01:0)],.20,.17);}legs(b,.62,.42);b.box('dark',-.30,.24,-.09,.09,.62,.82);b.tube('steel',[.24,0,.73],[1.02,0,.73],.036,.030,1,12);b.tube('dark',[.95,0,.73],[1.12,0,.73],.040,.040,1,12);b.box('steel',.16,.19,-.34,.34,.50,1.06);b.box('olive',-.14,.12,-.32,-.09,.50,.78);},
 boltNest:b=>{legs(b,.62,.44);b.slab('wood',[-.44,0,.68],[.52,0,.72],.09,.09,.08,.07);for(const s of [-1,1]){b.slab('steel',[.48,0,.74],[.38,s*.32,.76],.024,.060,.018,.050);b.slab('steel',[.38,s*.32,.76],[.18,s*.56,.78],.018,.050,.012,.028);b.tube('cord',[.18,s*.555,.785],[-.20,0,.80],.004,.004,1,6,false);}b.tube('pale',[-.20,0,.80],[.62,0,.80],.010,.010,1,6);b.tube('bright',[.62,0,.80],[.74,0,.80],.020,.002,1,6);b.tube('steel',[-.38,-.12,.72],[-.38,.12,.72],.014);},
 spikeFrame:b=>{for(const y of [-.62,.62]){b.tube('wood',[-.32,y,.02],[.28,y,.72],.040);b.tube('wood',[.32,y,.02],[-.28,y,.72],.040);}b.tube('wood',[0,-.78,.40],[0,.78,.40],.048);for(let i=0;i<7;i++){const y=-.6+i*.2;b.tube('pale',[-.22,y,.30],[.52,y,.58+(i%2)*.10],.026,.022);b.tube('bright',[.52,y,.58+(i%2)*.10],[.64,y,.625+(i%2)*.115],.022,.002,1,6);}for(const y of [-.45,0,.45])b.wraps('cloth',[0,y-.05,.40],[0,y+.05,.40],.054,4);}
});
// Affûts de la citadelle, dans le repère de l'œil : le tireur est derrière, la ligne de visée passe au-dessus.
const spade=(b,x=.34,z=-.25)=>{for(const s of [-1,1]){b.tube('black',[x,s*.075,z-.035],[x+.01,s*.075,z+.055],.014,.014);b.tube('steel',[x+.01,s*.075,z+.05],[x+.07,s*.02,z+.03],.009,.009,1,6);}return{hands:[[x,.075,z],[x,-.075,z]]};};
const mountGun=o=>b=>{const {end=1.70,r=.013,rec=[.40,.86],w=.066,h=.080,z=-.235}=o,out=o.stock?{hands:[[.42,.02,z-.055],[.86,-.02,z-.040]]}:spade(b,rec[0]-.06,z-.010);
 b.box(o.stuff||'olive',rec[0],rec[1],-w/2,w/2,z-h/2,z+h/2);b.box('dark',rec[0]+.02,rec[1]-.02,-w/2-.002,w/2+.002,z-.012,z+.004);
 if(o.stock){b.slab('wood',[rec[0],0,z-.012],[.24,0,z-.060],.040,.062,.044,.120);b.slab('wood',[rec[0]+.03,0,z-.03],[rec[0]-.01,0,z-.10],.032,.046);b.slab('wood',[rec[1]-.02,0,z-.014],[rec[1]+.34,0,z-.008],.046,.046,.036,.034);b.tube('bright',[rec[0]+.08,.03,z+.02],[rec[0]+.06,.085,z-.008],.008,.007,1,6);b.tube('bright',[rec[0]+.06,.085,z-.008],[rec[0]+.058,.098,z-.018],.014,.013);}
 const n=o.barrels||1;for(let i=0;i<n;i++){const y=n===1?0:(i%2?1:-1)*r*2.2,dz=n===4?(i<2?r*2.1:-r*2.1):0;
  if(o.jacket){b.tube('dark',[rec[1],y,z+.006+dz],[rec[1]+.42,y,z+.010+dz],r*2.4,r*2.2,1,12);for(let k=0;k<6;k++)b.tube('black',[rec[1]+.03+k*.064,y,z+.006+dz],[rec[1]+.054+k*.064,y,z+.006+dz],r*2.46,r*2.42,1,12,false);}
  b.tube('dark',[rec[1],y,z+.006+dz],[end,y,z+.016+dz],r*1.25,r,1,12);if(o.brake)b.tube('steel',[end-.10,y,z+.015+dz],[end,y,z+.016+dz],r*o.brake,r*o.brake,1,12);b.tube('black',[end,y,z+.016+dz],[end+.001,y,z+.016+dz],r*.62,r*.62,1,12);}
 if(o.box)b.on(1,()=>{b.box('olive',rec[0]+.10,rec[0]+.28,-w/2-.15,-w/2-.012,z-.11,z+.030);b.box('dark',rec[0]+.10,rec[0]+.28,-w/2-.152,-w/2-.010,z-.004,z+.002);for(let i=0;i<5;i++)b.tube('brass',[rec[0]+.14,-w/2-.012+i*.010,z+h/2+.004],[rec[0]+.21,-w/2-.012+i*.010,z+h/2+.004],.006,.006,1,6);});
 if(o.crank){b.tube('steel',[rec[0]+.12,w/2,z],[rec[0]+.12,w/2+.05,z],.012);b.slab('steel',[rec[0]+.12,w/2+.05,z],[rec[0]+.07,w/2+.05,z-.075],.010,.020);b.tube('wood',[rec[0]+.07,w/2+.05,z-.075],[rec[0]+.07,w/2+.11,z-.075],.013);}
 if(o.scope)scope(b,rec[0]+.02,rec[0]+.40,z+h/2+.036,.023);else{b.box('dark',rec[0]+.06,rec[0]+.075,-.018,.018,z+h/2,z+h/2+.022);b.box('dark',end-.06,end-.05,-.004,.004,z+.02,z+.052);}
 if(o.shield)for(const s of [-1,1])b.slab('door',[1.02,s*.16,-.60],[1.02,s*.17,-.12],.22,.014,.20,.014);
 for(const s of [-1,1])b.slab('steel',[rec[1]-.10,s*(w/2+.010),z+.01],[rec[1]-.10,s*(w/2+.020),z-.16],.014,.060,.018,.080);
 return{...out,muzzle:end};};
const MOUNTS=Object.freeze({
 handRifle177:mountGun({stock:true,end:1.60,r:.011,w:.040,h:.056}),handMachineGun177:mountGun({jacket:true,box:true,r:.012,end:1.58}),handSupport177:mountGun({crank:true,r:.021,end:1.55,w:.090,h:.100,stuff:'steel',brake:1.5}),handPrecision177:mountGun({stock:true,scope:true,r:.013,end:1.86,w:.050,h:.064,brake:1.8}),
 sentry:mountGun({box:true,brake:1.6,stuff:'olive'}),heavy:mountGun({jacket:true,box:true,brake:1.7,r:.017,w:.084,h:.096,end:1.80}),precision:mountGun({scope:true,r:.017,end:1.95,w:.070,h:.090,brake:2,stuff:'steel'}),cannon:mountGun({r:.040,end:1.66,w:.130,h:.130,shield:true,brake:1.35,stuff:'steel'}),
 crossBattery177:mountGun({barrels:4,box:true,r:.013,end:1.55,w:.100,h:.100,shield:true}),siegeBattery177:mountGun({r:.054,end:1.72,w:.160,h:.150,shield:true,brake:1.25,stuff:'steel'})
});

// ——— Apparences : mêmes couleurs que la vue du dessus (LOOKS), motifs recalculés sur les volumes ———
// Bandes : [début, fin, couleur, zones] en part de la longueur ; `v` : en part de la largeur ; `slant` : chevrons.
const strips=(a,b,n,...tints)=>Array.from({length:n},(_,i)=>[a+(b-a)*i/n,a+(b-a)*(i+.9)/n,tints[i%tints.length]]);
const BANDS=Object.freeze({
 canvas:[...strips(.05,.27,8,'#8b7c5a','#776a4c'),...strips(.5,.68,6,'#94866a','#7d7053')],d17:[[.3,.335,'#c39a3e'],[.345,.357,'#c39a3e'],[.72,.755,'#c39a3e'],[.09,.15,'#e2d9bd']],carved:strips(.05,.30,8,'#e0b878').map(([a,,c])=>[a,a+.009,c]),
 notched:Array.from({length:20},(_,i)=>[.045+Math.floor(i/5)*.058+i%5*.0095,.050+Math.floor(i/5)*.058+i%5*.0095,'#d8ad74']),winter:[...strips(.03,.25,5,'#e9ebe6','#d5d9d6'),...strips(.34,.5,4,'#e4e7e3','#cfd4d2'),...strips(.6,.82,5,'#eceeea','#d8dcd9')],convoy:[[.6,.63,'#a88f46'],[.65,.68,'#b9b39d'],[.7,.73,'#a88f46'],[.1,.13,'#a88f46']]
});
const RECTS=Object.freeze({
 convoyCar:[[.47,.505,0,1,'#a08a48'],[.525,.56,0,1,'#a08a48'],[.80,.82,.16,.84,'#a08a48'],[.85,.87,.16,.84,'#a08a48'],[.90,.92,.16,.84,'#a08a48']],careCar:[[0,1,.43,.57,'#3f7a5b'],[.03,.06,0,1,'#3f7a5b']],
 roofCar:[[.05,.95,.12,.18,'#b5562f'],[.05,.95,.82,.88,'#b5562f'],[.28,.48,.60,.66,'#f0e6c8'],[.28,.31,.38,.52,'#f0e6c8'],[.28,.48,.38,.43,'#f0e6c8']],roadCar:[...Array.from({length:9},(_,i)=>[.04+i*.105,.102+i*.105,.475,.525,'#e8e4d4']),[0,1,.15,.18,'#e8e4d4'],[0,1,.82,.85,'#e8e4d4']]
});
const parsed=new Map();
function lookOf(id){
 if(!id)return null;if(parsed.has(id))return parsed.get(id);const l=Object.hasOwn(L.LOOKS,id)?L.LOOKS[id]:null;let v=null;
 if(l)v={id,zones:Object.fromEntries(Object.entries(l.zones).map(([k,z])=>[k,{c:rgb(z.c),m:z.m}])),camo:l.camo&&{on:l.camo.on,m:l.camo.m,scale:l.camo.scale,colors:l.camo.colors.map(rgb)},on:l.on||[],wear:l.wear||0,plates:l.plates?.map(rgb)||null,bands:(BANDS[id]||[]).map(([a,b,c])=>[a,b,rgb(c)]),rects:(RECTS[id]||[]).map(([a,b,c,d,e])=>[a,b,c,d,rgb(e)])};
 parsed.set(id,v);return v;
}
// Teinte d'un point : zone, camouflage, bandes, puis usure qui laisse revoir la matière.
function tint(look,zone,base,p,box,cell){
 const u=(p[0]-box[0])/(box[3]-box[0]||1),v=(p[1]-box[1])/(box[4]-box[1]||1),z=look.zones[zone],size=box[3]-box[0];let c=base;
 if(z)c=mix(c,z.c,z.m);
 if(look.camo?.on.includes(zone)){const k=look.camo.colors.length,s=size*look.camo.scale*2.4,n=noise(p[0]/s,p[1]/s,p[2]/s,look.id.length);c=mix(c,look.camo.colors[clamp(Math.floor((n-.2)/.6*k),0,k-1)],look.camo.m);}
 if(look.plates&&look.on.includes(zone)){const i=Math.floor(p[0]/.62),j=Math.floor(p[1]/.48+i*.37),q=noise(i*7.31+.5,j*5.17+.5,.5,3);if(q>.38)c=mix(c,look.plates[Math.floor(q*97)%look.plates.length],.85);}
 if(look.on.includes(zone)){for(const [a,b,t]of look.bands)if(u>=a&&u<b)c=t;for(const [a,b,e,f,t]of look.rects)if(u>=a&&u<b&&v>=e&&v<f)c=t;}
 if(look.wear){const s=cell*2.2;if(noise(p[0]/s,p[1]/s,p[2]/s,11)>1-look.wear*1.5-.10)c=mix(c,base,zone==='body'?.3:.8);}
 return c;
}
// Coupe un polygone convexe par un plan d'axe ; les sommets gardent leurs normales.
function cut(poly,axis,at){
 const lo=[],hi=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a[axis]-at,db=b[axis]-at;if(da<=0)lo.push(a);if(da>=0)hi.push(a);if(da<0&&db>0||da>0&&db<0){const t=da/(da-db),q=a.map((v,k)=>v+(b[k]-v)*t);lo.push(q);hi.push(q);}}
 return[lo.length>2?lo:null,hi.length>2?hi:null];
}
function slice(polys,axis,planes){let list=polys;for(const at of planes){const next=[];for(const p of list){let a=Infinity,b=-Infinity;for(const v of p){a=Math.min(a,v[axis]);b=Math.max(b,v[axis]);}if(at<=a+1e-6||at>=b-1e-6)next.push(p);else for(const q of cut(p,axis,at))if(q)next.push(q);}list=next;}return list;}
const mid=poly=>[0,1,2].map(i=>poly.reduce((n,v)=>n+v[i],0)/poly.length);
// Plans de coupe d'une apparence : bords des bandes, et un quadrillage si elle a des taches ou de l'usure.
function planes(look,box,cell){
 const X=[],Y=[],Z=[],at=(a,i)=>box[i]+a*(box[i+3]-box[i]);for(const [a,b]of look.bands)X.push(at(a,0),at(b,0));for(const [a,b,c,d]of look.rects){X.push(at(a,0),at(b,0));Y.push(at(c,1),at(d,1));}
 if(look.camo||look.wear||look.plates)for(const [i,l]of [[0,X],[1,Y],[2,Z]])for(let v=Math.ceil(box[i]/cell)*cell;v<box[i+3];v+=cell)l.push(v);return[X,Y,Z];
}

// ——— Modèles prêts : 14 nombres par sommet (place, normale, teinte, matière, groupe, repère) ———
const SIZE=11,models=new Map(),stats={built:0,vertices:0,ms:0,worst:0};
function boxOf(faces){const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const f of faces)for(const p of f.p)for(let i=0;i<3;i++){b[i]=Math.min(b[i],p[i]);b[i+3]=Math.max(b[i+3],p[i]);}return b;}
function model(kind,id,look=null){
 const make=kind==='arm'?ARMS:kind==='mount'?MOUNTS:POSTS;if(typeof id!=='string'||!Object.hasOwn(make,id))return null;
 const key=kind+':'+id+':'+(look||''),old=models.get(key);if(old){models.delete(key);models.set(key,old);return old;}
 const t0=root.performance?.now?.()??0,b=new Builder(),info=make[id](b)||{},skin=lookOf(look),box=boxOf(b.faces),data=[],cell=Math.max(.016,(box[3]-box[0])*R.armCell),cuts=skin?planes(skin,box,cell):null;
 for(const f of b.faces){
  let polys=[f.p.map((p,i)=>[...p,...(f.n[i]||f.n[0])])];const painted=skin&&(skin.zones[f.z]||skin.on.includes(f.z)||skin.camo?.on.includes(f.z));
  if(painted)for(let a=0;a<3;a++)polys=slice(polys,a,cuts[a]);
  for(const poly of polys){const c=painted?tint(skin,f.z,f.t,mid(poly),box,cell):f.t;for(let i=1;i+1<poly.length;i++)for(const v of [poly[0],poly[i],poly[i+1]])data.push(v[0],v[1],v[2],v[3],v[4],v[5],c[0]*R.dim,c[1]*R.dim,c[2]*R.dim,f.m,f.g);}
 }
 const out=Object.freeze({id,post:kind==='post',data:new Float32Array(data),count:data.length/SIZE,info:Object.freeze(info),box:Object.freeze(box)}),spent=(root.performance?.now?.()??0)-t0;
 models.set(key,out);stats.built++;stats.ms+=spent;stats.worst=Math.max(stats.worst,spent);while(models.size>R.models)models.delete(models.keys().next().value);return out;
}
// Matière d'une arme : fil du bois dans la longueur, grain du métal à l'échelle de l'objet.
// Pose un modèle : `f` porte la place, les trois axes et l'échelle ; `move` déplace un groupe (mètres, puis angle vertical).
function emit(out,skin,m,f,move=null){
 const d=m.data,{o,x,y,z,k=1}=f,grain=!m.post;skin?.room(m.count);out.reserve(m.count*6);
 for(let i=0;i<d.length;i+=SIZE){let a=d[i],b=d[i+1],c=d[i+2],n=d[i+3],p=d[i+4],q=d[i+5];const g=move&&d[i+10]&&move[d[i+10]];
  if(g){if(g.hide)continue;if(g.turn){const s=Math.sin(g.turn),e=Math.cos(g.turn),dx=a-g.at[0],dz=c-g.at[1];a=g.at[0]+dx*e+dz*s;c=g.at[1]-dx*s+dz*e;const nn=n*e+q*s;q=-n*s+q*e;n=nn;}a+=g.x||0;b+=g.y||0;c+=g.z||0;}
  const A=a*k,B=b*k,E=c*k;out.vertex(o[0]+x[0]*A+y[0]*B+z[0]*E,o[1]+x[1]*A+y[1]*B+z[1]*E,o[2]+x[2]*A+y[2]*B+z[2]*E,d[i+6],d[i+7],d[i+8]);
  skin?.put(x[0]*n+y[0]*p+z[0]*q,x[1]*n+y[1]*p+z[1]*q,x[2]*n+y[2]*p+z[2]*q,d[i+9],...(grain?d[i+9]===-M.wood?[d[i+1],d[i+2]+.12,d[i]]:[d[i]*R.grain,d[i+1]*R.grain,d[i+2]*R.grain]:[a,b,c]));}
}
// Repère d'un regard : avant, droite, haut.
const gaze=(yaw,pitch)=>{const c=Math.cos(yaw),s=Math.sin(yaw),e=Math.cos(pitch),q=Math.sin(pitch);return[[c*e,s*e,q],[-s,c,0],[-c*q,-s*q,e]];};
const place=(eye,[x,y,z],[a,b,c])=>[0,1,2].map(i=>eye[i]+x[i]*a+y[i]*b+z[i]*c);
// Incline un repère : `up` lève l'avant, `roll` penche vers la droite, `turn` tourne vers la gauche.
function tilt([x,y,z],up=0,roll=0,turn=0){
 let a=x,b=y,c=z;const mixv=(p,q,e,s)=>[0,1,2].map(i=>p[i]*e+q[i]*s);
 if(turn){const e=Math.cos(turn),s=Math.sin(turn);[a,b]=[mixv(a,b,e,-s),mixv(b,a,e,s)];}
 if(up){const e=Math.cos(up),s=Math.sin(up);[a,c]=[mixv(a,c,e,s),mixv(c,a,e,-s)];}
 if(roll){const e=Math.cos(roll),s=Math.sin(roll);[b,c]=[mixv(b,c,e,-s),mixv(c,b,e,s)];}
 return[a,b,c];
}

// ——— Mains et manches ———
const cloth=(outfit,zone,base)=>{const l=lookOf(outfit),z=l?.zones[zone],camo=l?.camo?.on.includes(zone)?l.camo:null,b=z?mix(base,z.c,z.m):base;return camo?mix(b,camo.colors[0],camo.m*.8):b;};
const BASE={jacket:[.50,.37,.15],mate:[.30,.34,.24],trousers:[.24,.25,.21],pack:[.33,.30,.20],boots:[.13,.12,.10],glove:[.20,.17,.13]};
// Avant-bras puis main fermée sur `hand` (monde) ; le coude vient du bas de l'image.
function arm(out,skin,axes,eye,hand,side,outfit,view=axes,base=BASE.jacket,bend=[.12,.34,-.52]){
 const T=Matter(),o={x:0,y:0,z:0,c:1,s:0,seed:0,dim:R.dim},j=cloth(outfit,'jacket',base),g=cloth(outfit,'boots',BASE.glove),elbow=place(eye,view,[bend[0],side*bend[1],bend[2]]),d=unit(sub(hand,elbow)),back=(k,w=0)=>hand.map((v,i)=>v-d[i]*k+view[2][i]*w);
 T.limb(out,skin,o,elbow,back(.085),.062,.042,j,M.cloth);T.limb(out,skin,o,back(.10),back(.07),.046,.044,j.map(v=>v*.8),M.cloth);T.limb(out,skin,o,back(.075),back(.01),.030,.036,g,M.cloth,.8,.012);
 for(let i=0;i<4;i++){const a=place(hand,axes,[.030-i*.020,side*.030,.010]),b=place(hand,axes,[.034-i*.020,-side*.012,.030]),c=place(hand,axes,[.030-i*.020,-side*.030,.004]);T.limb(out,skin,o,a,b,.0105,.0100,g,M.cloth,1,.003);T.limb(out,skin,o,b,c,.0100,.0085,g,M.cloth,1,.004);}
}

// ——— Tenue en main, à la première personne ———
// `kick` : recul de 0 à 1 ; `load` : avancement du rechargement de 0 à 1, ou nul.
function held(out,skin,{eye,yaw,pitch,id,look=null,outfit=null,sleeve=BASE.jacket,kick=0,load=null}){
 const m=model('arm',id,look);if(!m)return false;const e=m.info,axes=gaze(yaw,pitch),dip=load===null?0:Math.sin(Math.PI*clamp(load,0,1)),k=clamp(kick,0,1);let at,frame,move=null;
 if(e.shield){at=[.62,-.10,-.20];frame=tilt(axes,.04,0,-.10);}
 else if(e.melee){const thrust=e.raise<.2;at=thrust?[.52,.24,-.30]:[.56,.22,-.32];frame=tilt(axes,thrust?e.raise:e.raise*1.05,thrust?0:.18,thrust?.05:.42);}
 else if(e.bow&&!e.small){at=[.74,.15,-.12];frame=tilt(axes,.02,.38,.04);}
 else if(e.small){at=[.60-k*.030,.12,-.20+k*.018-dip*.05];frame=tilt(axes,k*.16+dip*.30,dip*.35,.035);}
 else{at=[.47-k*.045,.145,-.225+k*.012-dip*.045];frame=tilt(axes,.012+k*.045+dip*.20,dip*.28,.045);}
 const o=place(eye,axes,at),f={o,x:frame[0],y:frame[1],z:frame[2]};
 // Rechargement : le chargeur descend avec la main gauche et remonte ; les canons basculent ; un trait revient sur la corde.
 if(load!==null){const out1=clamp(Math.sin(Math.PI*clamp((load-.12)/.72,0,1))*1.5,0,1);move={1:{z:-.20*out1,x:-.05*out1,y:-.05*out1,hide:out1>=1},2:e.bow||id==='crossbow'?{hide:load<.55,x:-.12*clamp((1-load)*2,0,1)}:{x:-.045*Math.sin(Math.PI*clamp((load-.80)/.2,0,1))},3:{turn:.55*Math.min(1,dip*1.6),at:[e.muzzle>.3?.06:.0,.0]}};}
 else if(k>0)move={2:{x:-.035*k,hide:Boolean(e.bow||id==='crossbow')}};
 emit(out,skin,m,f,move);
 const spot=p=>place(o,frame,p),grab=load===null||e.fore[0]===null?null:clamp(Math.sin(Math.PI*clamp((load-.05)/.9,0,1))*1.4,0,1);
 if(e.shield){arm(out,skin,frame,eye,spot([-.012,.02,0]),-1,outfit,axes,sleeve);return true;}
 arm(out,skin,frame,eye,spot(e.bow&&!e.small?[-.21,.02,0]:e.bow?[0,0,-.03]:e.melee?[0,0,0]:[-.030,0,-.055]),1,outfit,axes,sleeve);
 if(e.fore[0]!==null&&(!e.melee||e.two)){const rest=[e.fore[0],0,e.fore[1]],mag=[.10,-.03,-.16];arm(out,skin,frame,eye,spot(grab===null?rest:rest.map((v,i)=>v+(mag[i]-v)*grab)),-1,outfit,axes,sleeve);}
 return true;
}
// Affût aux commandes : sa forme, les mains du Commandant sur ses poignées, et l'arme de l'arsenal accrochée à son flanc.
function mounted(out,skin,{eye,yaw,pitch,kind,kick=0,empty=false,id=null,look=null,outfit=null}){
 const m=model('mount',kind);if(!m)return false;const axes=gaze(yaw,pitch),spades=(m.info.hands||[])[1]?.[1]<-.05,o=place(eye,axes,[(spades?.16:0)-kick,0,0]);
 emit(out,skin,m,{o,x:axes[0],y:axes[1],z:axes[2]},empty?{1:{hide:true}}:null);
 for(const [i,h]of (m.info.hands||[]).entries())arm(out,skin,axes,eye,place(o,axes,h),i?-1:1,outfit,axes,BASE.jacket,spades?[.10,.44,-.34]:undefined);
 const own=id&&model('arm',id,look);if(own){
  const e=own.info,b=own.box,k=Math.min(1,R.slung/Math.max(b[3]-b[0],b[5]-b[2])),f=e.shield?tilt(axes,0,0,1.35):tilt(axes,.10,-1.15,.03),spot=e.shield?[1.10,-.62,-.44]:[.96,-.47,-.36],mid=(b[0]+b[3])/2*k;
  emit(out,skin,own,{o:place(place(eye,axes,spot),f,[-mid,0,0]),x:f[0],y:f[1],z:f[2],k});
  // Bras et sangles du support : l'arme tient au pivot de l'affût.
  const T=Matter(),w={x:0,y:0,z:0,c:1,s:0,seed:0,dim:R.dim},steel=rgb(STUFF.steel[0]),at=q=>place(place(eye,axes,spot),f,[q,0,-.02]);T.limb(out,skin,w,place(eye,axes,[.92,-.02,-.33]),at(0),.014,.012,steel,M.steel);
  for(const q of e.shield?[]:[-.10,.10])T.limb(out,skin,w,at(q-.012),at(q+.012),.040,.040,rgb(STUFF.black[0]),M.cloth,1.5);}
 return true;
}

// ——— Acteurs vus en FPS : Commandant et joueurs invités ———
let scene=null;const memory={game:null,mag:null,at:-1e9,shots:null,hostAt:-1e9};
const world=()=>scene?.g||root.DEADWALL||null;
// `frame` entoure une peinture de src/coop-views218.js : la façade, l'image reçue et son regard ; sans elle, la partie de l'hôte.
function frame(g,state,paint){const before=scene;scene={g,...state,people:new Map((g.units||[]).filter(u=>u&&(u.host218||u.mate218)).map(u=>[u.id,u]))};try{return paint();}finally{scene=before;}}
// Ce que porte un acteur : rien de particulier pour la garnison.
function worn(id){
 const g=world();if(!g)return null;let u=scene?.people?.get(id)||null;
 if(!u&&!scene){u=(g.units||[]).find(q=>q.id===id&&q.guest217);if(!u)return null;const mates=g.looks219?.chosen?.('mates')||null;return mates?{outfit:mates,hero:false}:null;}
 if(!u)return null;const l=u.look219||null;if(u.host218)return{outfit:l?.outfit||null,arm:typeof u.visualEquipmentId==='string'&&Object.hasOwn(ARMS,u.visualEquipmentId)?u.visualEquipmentId:'rifle',weapon:l?.weapon||null,hero:true,load:Number.isFinite(l?.load)&&l.load>0?l.load:null};
 return l?.outfit?{outfit:l.outfit,hero:false}:null;
}
// Corps d'un porteur de tenue : même peintre, couleurs de la tenue, et l'arme réelle dans les mains.
function actor(out,skin,q){
 const w=worn(q.id);if(!w)return false;const T=Matter(),j=cloth(w.outfit,'jacket',w.hero?BASE.jacket:BASE.mate),from=out.length;
 T.body(out,skin,{...q,kind:'soldier',dress:{jacket:j,trousers:cloth(w.outfit,'trousers',BASE.trousers),pack:cloth(w.outfit,'pack',BASE.pack),arm:w.arm||null}});
 const l=lookOf(w.outfit);if(l?.camo||l?.wear)dapple(out,skin,from,j,l);
 if(!w.arm)return true;const m=model('arm',w.arm,w.weapon),e=m.info,H=q.H,r=q.r,wide=r*.62,axes=gaze(q.yaw,0),eye=[q.x,q.y,q.z],pole=e.melee&&e.raise<.2,f=e.shield?axes:e.melee?tilt(axes,pole?.5:e.raise,0,pole?.35:.1):tilt(axes,w.load?-.25*Math.sin(Math.PI*w.load):.03,0,.10);
 // La poignée suit la main posée par le corps (src/matter-fps219.js).
 emit(out,skin,m,{o:place(eye,axes,e.shield?[r*1.35,0,H*.60]:[r*.62,-wide*.26,H*.705]),x:f[0],y:f[1],z:f[2]},w.load&&!e.melee?{1:{hide:w.load>.2&&w.load<.7}}:null);return true;
}
// Taches et usure du vêtement, triangle par triangle, sur les seuls sommets de la veste.
function dapple(out,skin,from,jacket,look){
 const d=out.data,ref=jacket.map(v=>v*.78);for(let i=from;i<out.length;i+=18){if(Math.abs(d[i+3]-ref[0])+Math.abs(d[i+4]-ref[1])+Math.abs(d[i+5]-ref[2])>.004)continue;const j=i/6*3,n=noise(skin.own[j]*7,skin.own[j+1]*7,skin.own[j+2]*7,5);let c=null;
  if(look.camo?.on.includes('jacket'))c=look.camo.colors[clamp(Math.floor((n-.2)/.6*look.camo.colors.length),0,look.camo.colors.length-1)].map(v=>v*.78);else if(n>.70)c=ref.map(v=>v*1.22);
  if(c)for(let v=0;v<3;v++)for(let a=0;a<3;a++)d[i+v*6+3+a]=c[a];}
}

// ——— Entrée du peintre FPS : l'arme sous le regard ———
// Le recul de l'hôte vient de ses traces ; celui de l'invité, de son chargeur qui baisse d'une image à l'autre.
function mount(out,skin,view,yaw,pitch,kick){
 const g=world(),eye=[view.x,view.y,view.z];if(!g)return false;
 if(scene?.self){const s=scene.self,at=scene.elapsed,since=at-memory.at,load=s.reload>0?clamp(1-s.reload/(s.span219||C.CoopPlay217Rules.avatar.reload),.01,.99):null;
  if(s.dead)return true;return held(out,skin,{eye,yaw,pitch,id:Object.hasOwn(ARMS,s.arm219)?s.arm219:'rifle',look:s.weapon219||null,outfit:scene.looks?.mates||null,sleeve:s.arm219?BASE.jacket:BASE.mate,kick:load===null&&since>=0?clamp(1-since/R.kick,0,1):0,load});}
 const V=g.vertical175,q=V?.moduleRef?.(V.presentation?.().controlled),kind=q?.m?.kind;if(!kind||!MOUNTS[kind])return false;
 const id=g.arsenal134?.visualEquipment?.()?.id||null;return mounted(out,skin,{eye,yaw,pitch,kind,kick,empty:q.m.ammo<q.def.ammoPerShot,id:id&&Object.hasOwn(ARMS,id)?id:null,look:g.looks219?.weapon?.(id)||null,outfit:g.looks219?.chosen?.('outfit')||null});
}
// Tirs que l'invité voit partir : les siens et ceux du Commandant, lus dans les projectiles de l'image ; rien sans projectile.
// Rend des traces au format de la citadelle : le peintre en tire le trait, l'éclair et la lueur.
const SILENT=new Set(['bow','crossbow','slingshot','nailGun']);
function shots(cur,self,host,elapsed,camera){
 const mag=Number(cur.self?.mag);if(memory.game!==cur.seed||elapsed<memory.at-1){memory.game=cur.seed;memory.mag=null;memory.at=memory.hostAt=-1e9;memory.shots=null;}
 if(Number.isFinite(mag)){if(memory.mag!==null&&mag<memory.mag)memory.at=elapsed;memory.mag=mag;}
 const list=(Array.isArray(cur.shots)?cur.shots:[]).filter(s=>Array.isArray(s)&&s.length>=4&&s.every(Number.isFinite)),out=[],near=(p,dx,dy)=>list.find(([x,y,vx,vy])=>{const d=Math.hypot(x-p.x,y-p.y),v=Math.hypot(vx,vy)||1;return d>TILE*.5&&d<R.shotReach&&(vx*dx+vy*dy)/v>.96&&((x-p.x)*vx+(y-p.y)*vy)/(d*v)>.96;});
 if(elapsed-memory.at<=R.flash){const s=near(self,Math.cos(self.facing),Math.sin(self.facing));if(s)out.push({from:{...camera},to:{x:s[0]/TILE,y:s[1]/TILE,z:camera.z-.05}});}
 if(host&&!host.dead&&!SILENT.has(host.visualEquipmentId)&&D[host.visualEquipmentId||'rifle']?.category==='firearm'){const s=near(host,Math.cos(host.facing),Math.sin(host.facing));if(s)out.push({from:{x:host.x/TILE,y:host.y/TILE,z:camera.z-.42},to:{x:s[0]/TILE,y:s[1]/TILE,z:camera.z-.42}});}
 return out;
}

// ——— Véhicule en livrée et postes déployés, joints au service de src/plan-fps219.js ———
let livery=null,pattern=null,warned=false;
// Repère du maillage : même écart aux 45° que `Pen.at` de src/plan-fps219.js.
const heading=a=>Math.abs(Math.abs(Math.cos(a))-Math.abs(Math.sin(a)))<.05?a+.05:a;
// Peinture du véhicule : la teinte la plus étendue hors vitres et pneus ; les nuances d'une même teinte vont ensemble.
// Le motif est découpé une fois dans le repère du véhicule ; en roulant, seules places et lumières sont reprises.
function cutLivery(car,look){
 const d=car.data,angle=heading(car.angle),c=Math.cos(angle),s=Math.sin(angle),ox=car.x/TILE,oy=car.y/TILE,tris=[],area=new Map();let floor=Infinity;for(let i=2;i<d.length;i+=6)floor=Math.min(floor,d[i]);
 for(let i=0;i<d.length;i+=18){const p=[0,6,12].map(k=>{const x=d[i+k]-ox,y=d[i+k+1]-oy;return[x*c+y*s,y*c-x*s,d[i+k+2]-floor];}),t=[d[i+3],d[i+4],d[i+5]],n=cross(sub(p[1],p[0]),sub(p[2],p[0])),peak=Math.max(...t),key=peak>.20?t.map(v=>Math.round(v/peak*24)).join():'';tris.push({p,t,key,v:i/6});if(key)area.set(key,(area.get(key)||0)+Math.hypot(...n));}
 const main=[...area].sort((a,b)=>b[1]-a[1])[0]?.[0];if(!main)return null;const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const t of tris)for(const p of t.p)for(let i=0;i<3;i++){box[i]=Math.min(box[i],p[i]);box[i+3]=Math.max(box[i+3],p[i]);}
 const cell=Math.max(R.carCell,(box[3]-box[0])*R.carShare),cuts=planes(look,box,cell),top=Math.max(...tris.filter(t=>t.key===main).map(t=>Math.max(...t.t))),list=[];
 for(const t of tris){const body=t.key===main;let polys=[t.p];if(body)for(let a=0;a<3;a++)polys=slice(polys,a,cuts[a]);const light=Math.max(...t.t)/top,base=t.t.map(v=>v/light);
  // Rapport entre peinture et teinte d'origine : la lumière du maillage du jour le multiplie.
  for(const poly of polys){const q=body?tint(look,'body',base,mid(poly),box,cell).map((v,i)=>v/(base[i]||1)):[1,1,1];for(let i=1;i+1<poly.length;i++)for(const p of [poly[0],poly[i],poly[i+1]])list.push(t.v,...p,...q);}}
 return new Float32Array(list);
}
function repaint(car,id){
 const look=lookOf(id);if(!look||!car.data.length)return null;const d=car.data,key=[id,car.type,car.dead,d.length].join();if(pattern?.key!==key)pattern={key,list:cutLivery(car,look)};
 const l=pattern.list;if(!l)return null;const angle=heading(car.angle),c=Math.cos(angle),s=Math.sin(angle),ox=car.x/TILE,oy=car.y/TILE,n=l.length/7,data=new Float32Array(n*6),skin=new Int8Array(n*4);let floor=Infinity;for(let i=2;i<d.length;i+=6)floor=Math.min(floor,d[i]);
 for(let i=0,j=0,k=0;i<l.length;i+=7,j+=6,k+=4){const v=l[i],x=l[i+1],y=l[i+2],o=v*6+3;data[j]=ox+x*c-y*s;data[j+1]=oy+x*s+y*c;data[j+2]=l[i+3]+floor;data[j+3]=d[o]*l[i+4];data[j+4]=d[o+1]*l[i+5];data[j+5]=d[o+2]*l[i+6];for(let a=0;a<4;a++)skin[k+a]=car.skin[v*4+a];}
 return{data,skin};
}
let nest=null;
function posts(g,T){
 const list=g.arsenal134?.posted?.();if(!list?.length)return null;
 const key=list.map(p=>[p.id,p.x,p.y,p.angle,p.health>0].join()).join('|');if(nest?.key===key&&nest.world===g.world)return nest;
 const T0=Matter(),buffer={data:[],length:0,reserve(){},vertex(...v){this.data.push(...v);this.length+=6;}},skin=new T0.Skin();
 for(const p of list){const m=p.health>0&&model('post',p.id);if(!m)continue;const [x,y,z]=gaze(p.angle||0,0);emit(buffer,skin,m,{o:[p.x/TILE,p.y/TILE,T?T.elevation(g.world,p.x,p.y):0],x,y,z});}
 return nest={key,world:g.world,data:new Float32Array(buffer.data),skin:skin.data.slice(0,skin.count*4)};
}
function wrap(P){
 if(!P||P.arms219)return P;const plain=P.service;
 return Object.freeze({...P,arms219:true,service(g,T,out){
  const from=out.length;let car=plain(g,T,out);
  try{
   const v=car&&g.expeditions?.car?.(),look=v?v.look219??g.looks219?.vehicle?.()??null:null;
   if(car&&look){if(livery?.of!==car||livery.look!==look)livery={of:car,look,made:repaint(car,look)};const m=livery.made;if(m){out.length=from;out.reserve(m.data.length);out.data.set(m.data,from);out.length=from+m.data.length;car={...car,data:m.data,skin:m.skin};}}
   const more=posts(g,T);if(more?.data.length){out.reserve(more.data.length);out.data.set(more.data,out.length);out.length+=more.data.length;const skin=new Int8Array((car?.skin.length||0)+more.skin.length);if(car)skin.set(car.skin);skin.set(more.skin,car?.skin.length||0);car={x:0,y:0,angle:0,...car,skin};}
  }catch(error){if(!warned){warned=true;root.console?.warn?.('Livrée ou postes FPS non peints : '+(error?.message||error));}}
  return car;}});
}
if(root.DeadwallPlanFPS219)root.DeadwallPlanFPS219=wrap(root.DeadwallPlanFPS219);
return Object.freeze({ARMS,MOUNTS,POSTS,STUFF,BANDS,RECTS,SILENT,model,emit,held,mounted,actor,mount,frame,shots,repaint,posts,wrap,worn,lookOf,gaze,diagnostics:()=>({...stats,models:models.size})});
});
