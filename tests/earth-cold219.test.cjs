'use strict';
// Vraie Terre (docs/REAL_EARTH_219.md) : une page rechargée n'a encore aucune carte. La sauvegarde doit pourtant se relire entière, puis
// rester admise au retour des cartes. Deux programmes distincts : rien ne passe de l'un à l'autre que le fichier.
const test=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const tool=path.join(__dirname,'helpers/earth-cold219.cjs');
test('reprise à froid : armoire forcée, relais, barricade, bêtes, errants, cueillette, tournée et lieu détruit',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'terre219-')),file=path.join(dir,'partie.json'),run=mode=>execFileSync(process.execPath,[tool,mode,file],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
 try{assert.match(run('ecrire'),/ok/);assert.match(run('lire'),/ok/);}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
