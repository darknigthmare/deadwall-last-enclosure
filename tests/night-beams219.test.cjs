'use strict';
// Faisceaux des projecteurs du rempart (K45) : voile sans marches entre deux secteurs, image de faisceau faite une fois, repli gardé.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas'),C=require('../src/core.js'),source=fs.readFileSync(require.resolve('../src/nightwatch.js'),'utf8');
const load=document=>{const module={exports:{}};vm.runInNewContext(source,{module,require:()=>C,...(document?{document}:{})});return module.exports;};
// Faisceau entier dans le cadre : le canevas de test (@napi-rs/canvas) rogne à tort une image dont le coin sort du cadre en
// composition `destination-out` ; Chromium, non (mesuré par la vérification en navigateur).
const W=900,H=1200,lamp={x:20,y:600,r:860,half:C.GreatWorks219Rules.works.colossalRampart.lamps.half,angle:0,z:30};
function night(N,l=lamp,soft=true){
 const m=createCanvas(W,H).getContext('2d');N.veil(m,[l],{width:W,height:H,opacity:1,zoom:1,sx:x=>x,sy:y=>y,polygon:()=>[{x:0,y:0}],soft});
 const a=m.getImageData(0,0,W,H).data;return(x,y)=>a[(y*W+x)*4+3];
}
const widest=al=>{let max=0;for(const x of [300,450,600])for(let y=1;y<H;y++)max=Math.max(max,Math.abs(al(x,y)-al(x,y-1)));return max;};

test('faisceaux 219 : aucun bord visible dans le voile, même lumière au cœur, noir hors du faisceau',()=>{
 let made=0;const N=load({createElement:()=>{made++;return createCanvas(1,1);}}),smooth=night(N),steps=night(load());
 assert.ok(widest(steps)>=15,'les secteurs emboîtés du repli marquent le voile');assert.ok(widest(smooth)<=4,'écart '+widest(smooth));
 for(const x of [150,400,650])assert.ok(Math.abs(smooth(x,600)-steps(x,600))<=12,'cœur du faisceau à '+x+' : '+smooth(x,600)+' au lieu de '+steps(x,600));// quatorze arrondis de moins
 assert.equal(smooth(300,300),255);assert.equal(smooth(300,900),255);assert.equal(smooth(890,600),255,'au-delà de la portée');
 night(N);night(N,{...lamp,angle:1});assert.equal(made,1,'image faite une seule fois par ouverture');
});

test('faisceaux 219 : sans calque ou pour une ouverture trop large, le repli peint encore',()=>{
 const broken=load({createElement:()=>({getContext:()=>null})});assert.ok(night(broken)(300,600)<120);
 assert.ok(night(load({createElement:()=>createCanvas(1,1)}),{...lamp,half:1.5})(300,600)<120);
});
