'use strict';
// Reçus natifs (ci-native186, ci-native-receipt160) : un sous-module optionnel épinglé est un Gitlink opaque. Il compte
// dans l'inventaire des sources par son commit et son état d'emplacement vide ; son contenu n'est jamais lu.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const ROOT=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const load=()=>import(require('node:url').pathToFileURL(path.join(ROOT,'scripts/ci-native-receipt160.mjs')).href);
const gitAt=dir=>args=>execFileSync('git',['--no-optional-locks',...args],{cwd:dir,encoding:'utf8'});

test('gitlinks 218 : commit épinglé et emplacement vide ou absent ; contenu initialisé refusé',async t=>{
 const M=await load(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'gitlinks218-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const git=gitAt(dir),A='a'.repeat(40),B='b'.repeat(40);
 git(['init','-q']);fs.writeFileSync(path.join(dir,'fichier.txt'),'x');git(['add','fichier.txt']);
 git(['update-index','--add','--cacheinfo','160000,'+A+',vendor/amont']);
 const links=M.trackedGitlinks(git);assert.deepEqual([...links],[['vendor/amont',A]],'seuls les Gitlinks, pas les fichiers');
 const absent=M.gitlinkFingerprint(dir,'vendor/amont',A);assert.match(absent,/^[a-f0-9]{64}$/);
 fs.mkdirSync(path.join(dir,'vendor/amont'),{recursive:true});
 const empty=M.gitlinkFingerprint(dir,'vendor/amont',A);assert.match(empty,/^[a-f0-9]{64}$/);assert.notEqual(empty,absent,'l’état de l’emplacement est lié');
 assert.notEqual(M.gitlinkFingerprint(dir,'vendor/amont',B),empty,'le commit épinglé est lié');
 assert.equal(M.canonicalSourceMap({'vendor/amont':empty}),'{"vendor/amont":"'+empty+'"}','empreinte admise par la carte canonique');
 fs.writeFileSync(path.join(dir,'vendor/amont/code.js'),'1');
 assert.throws(()=>M.gitlinkFingerprint(dir,'vendor/amont',A),/uninitialized and empty/);
 fs.rmSync(path.join(dir,'vendor/amont'),{recursive:true});fs.writeFileSync(path.join(dir,'vendor/amont'),'fichier');
 assert.throws(()=>M.gitlinkFingerprint(dir,'vendor/amont',A),/not a real directory/);
 assert.throws(()=>M.gitlinkFingerprint(dir,'vendor/amont','zz'),/Invalid Gitlink commit/);
});

test('gitlinks 218 : les sous-modules du dépôt passent ; les deux captures de sources les lisent sans les ouvrir',async()=>{
 const M=await load(),git=gitAt(ROOT),links=M.trackedGitlinks(git);
 const declared=[...read('.gitmodules').matchAll(/^\s*path = (.+)$/gm)].map(m=>m[1]).sort();
 assert.ok(declared.length>=6);assert.deepEqual([...links.keys()].sort(),declared,'index et .gitmodules d’accord');
 for(const [name,commit] of links)assert.match(M.gitlinkFingerprint(ROOT,name,commit),/^[a-f0-9]{64}$/,name);
 const native=read('scripts/ci-native186.mjs'),receipt=read('scripts/ci-native-receipt160.mjs');
 assert.ok(native.includes("if (links.has(name)) { files[name] = gitlinkFingerprint(directory, name, links.get(name)); continue; }"));
 assert.ok(native.indexOf('if (links.has(name))')<native.indexOf("'Tracked file must be regular: '"),'avant la garde des fichiers ordinaires, qui reste');
 assert.ok(receipt.includes("if(links.has(name)){result[name]=gitlinkFingerprint(root,name,links.get(name));continue;}"));
 assert.ok(native.includes("names.length - links.size > 4200")&&receipt.includes("names.length-links.size>4200"),'le seuil ne compte que les fichiers');
});
