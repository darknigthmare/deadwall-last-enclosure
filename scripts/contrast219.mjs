// Lisibilité du carnet : ouvre chaque onglet, domaine et dossier, et rend les textes dont le contraste avec leur fond uni est sous 3:1.
// Un fond en image ou en dégradé n'est pas mesurable ici : il est ignoré, comme les commandes désactivées.
export async function lowContrast(page){
 const ids=selector=>page.evaluate(s=>[...document.querySelectorAll('#commandModal '+s)].filter(e=>e.offsetParent&&!e.disabled).map((e,i)=>e.id||(e.id='contraste-'+s.length+'-'+i)),selector);
 const open=id=>page.evaluate(i=>{const e=document.getElementById(i);if(!e?.offsetParent)return false;e.click();return true;},id);
 const found=new Map();let views=0;
 const measure=async view=>{
  views++;await page.waitForTimeout(30);
  const rows=await page.evaluate(()=>{
   document.getAnimations().forEach(a=>{try{a.finish();}catch{a.cancel();}});
   document.querySelectorAll('#commandModal details').forEach(d=>{d.open=true;});
   const read=c=>{const m=c.match(/[\d.]+/g).map(Number),f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;};return{l:.2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2]),a:m[3]??1};},out=[];
   for(const e of document.querySelectorAll('#commandModal *')){
    if(!e.offsetParent||e.closest(':disabled')||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;
    const own=getComputedStyle(e);if(own.visibility==='hidden')continue;let ground=null;
    for(let q=e;q;q=q.parentElement){const s=getComputedStyle(q),b=read(s.backgroundColor);if(getComputedStyle(q,'::before').backgroundImage!=='none')break;if(b.a>.6){ground=b.l;break;}if(s.backgroundImage!=='none')break;}
    if(ground===null)continue;const ink=read(own.color).l,ratio=(Math.max(ink,ground)+.05)/(Math.min(ink,ground)+.05);
    if(ratio<3)out.push(ratio.toFixed(1)+' '+e.tagName.toLowerCase()+'.'+String(e.className)+' « '+e.textContent.trim().slice(0,40)+' »');
   }
   return out;
  });
  for(const row of rows)if(!found.has(row))found.set(row,view);
 };
 for(const tab of await ids('.command-tabs button')){
  await open(tab);await measure(tab);
  for(const domain of await ids('.notebook-domains194 button')){await open(domain);await measure(domain);for(const dossier of await ids('.field-nav button'))if(await open(dossier))await measure(dossier);}
 }
 return{views,rows:[...found].map(([row,view])=>view+' : '+row)};
}
