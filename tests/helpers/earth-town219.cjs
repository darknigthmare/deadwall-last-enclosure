'use strict';
// Bourg d'essai pour le mode « vraie Terre » : mêmes couches et mêmes étiquettes que les cartes du monde, sans réseau et sans extrait
// de données réelles. Mètres autour du refuge : rues tous les 120 m, une maison par parcelle, étang, ruisseau, bois, falaise à l'est.
const STEP=120,range=(a,b,step)=>{const out=[];for(let v=Math.ceil(a/step)*step;v<=b;v+=step)out.push(v);return out;};
const rect=(x,y,w,h)=>Float64Array.of(x,y,x+w,y,x+w,y+h,x,y+h,x,y);
function layers({x,y,size}){
 const l=x-60,t=y-60,r=x+size+60,b=y+size+60,L={transportation:[],transportation_name:[],building:[],poi:[],water:[],waterway:[],landcover:[],landuse:[]};
 for(const v of range(l,r,STEP)){const p=Float64Array.of(v+50,t,v+50,b),main=v%600===0;L.transportation.push({type:2,tags:{class:main?'secondary':'minor'},parts:[p]});}
 for(const v of range(t,b,STEP)){const p=Float64Array.of(l,v+50,r,v+50);L.transportation.push({type:2,tags:{class:'minor'},parts:[p]});L.transportation_name.push({type:2,tags:{name:'Rue '+(v/STEP+100)},parts:[p]});}
 for(const u of range(l,r,STEP))for(const v of range(t,b,STEP)){const k=((u/STEP*7+v/STEP*13)%5+5)%5;
  L.building.push({type:3,tags:{render_height:4+k*3},parts:[rect(u-62,v-62,14+k*4,14+k*2)]});L.poi.push({type:1,tags:{class:['pharmacy','grocery','clinic','school','cafe'][k],name:k===2?'Cabinet privé':'Enseigne '+k},parts:[Float64Array.of(u-56,v-56)]});}
 const meet=(a,w,c,h)=>a<r&&a+w>l&&c<b&&c+h>t;
 if(meet(-400,120,200,90))L.water.push({type:3,tags:{class:'lake'},parts:[rect(-400,200,120,90)]});
 L.waterway.push({type:2,tags:{class:'stream'},parts:[Float64Array.of(l,-75,r,-75)]});L.landcover.push({type:3,tags:{class:'wood'},parts:[rect(-900,-900,300,1800)]});
 return L;
}
const altitude=(x,y)=>60+y*.02+(x>300&&x<330?(x-300)*1.6:x>=330?48:0);
function source(){const asked=[];return{asked,area:async(frame,box)=>{asked.push(box);return{edition:'essai',box,layers:layers(box),altitude,pixel:2};},search:async()=>[],map:async()=>({}),relief:async()=>null,catalogue:async()=>({url:'',edition:'essai'})};}
module.exports={layers,altitude,source};
