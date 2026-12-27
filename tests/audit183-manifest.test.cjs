'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const M=require('../scripts/public-manifest183.cjs'),root=path.join(__dirname,'..');
function fixture(t,body){const p=fs.mkdtempSync(path.join(os.tmpdir(),'deadwall-manifest-'));t.after(()=>fs.rmSync(p,{recursive:true,force:true}));fs.writeFileSync(path.join(p,'index.html'),body);return p;}
const style='<link rel="stylesheet" href="styles.css">';
test('183 public manifest preserves actual entry order and bundled modules execute once',()=>{
 const {scripts,styles}=M.readPublicEntries(root);assert.equal(scripts.length,290);assert.equal(styles.length,27);
 assert.equal(new Set([...scripts,...styles]).size,317);assert.equal(M.BUNDLED_MODULES.length,36);
 for(const file of ['src/landscape189.js','src/wildlife189.js','src/wildlife-art189.js','src/ecology-codex189.js'])assert.equal(M.BUNDLED_MODULES.filter(p=>p===file).length,1,file);
 const harvest=['src/wildlife-harvest190.js','src/wildlife-harvest190-ui.js','src/husbandry191.js','src/husbandry191-art.js'];
 for(const file of harvest)assert.equal(scripts.filter(p=>p===file).length,1,file);
 const field193=['src/content-codex193.js','src/weather193.js','src/biome-forage193.js','src/forage193.js','src/forage-art193.js','src/field-content193-ui.js'];
 for(const file of field193)assert.equal(scripts.filter(p=>p===file).length,1,file);
 const inspection=['src/codex-layouts2026.js','src/codex-physical2026.js','src/codex-furnishings2026.js','src/codex-inspection2026.js','src/codex-plan-art204.js','src/codex-inspection2026-ui.js'];
 for(const file of inspection)assert.equal(scripts.filter(p=>p===file).length,1,file);
 const campaign=['src/codex-campaign205.js','src/campaign-site-art205.js'];
 for(const file of campaign)assert.equal(scripts.filter(p=>p===file).length,1,file);
 assert.ok(scripts.indexOf('src/codex-furnishings2026.js')<scripts.indexOf(campaign[0]));
 assert.ok(scripts.indexOf(campaign[0])<scripts.indexOf('src/world-codex.js'));
 assert.ok(scripts.indexOf('src/interior-art153.js')<scripts.indexOf(campaign[1]));
 assert.ok(scripts.indexOf('src/seed-detail-art157.js')<scripts.indexOf(campaign[1]));
 assert.ok(scripts.indexOf(campaign[1])<scripts.indexOf('src/frontier-art.js'));
 const water214=['src/campaign-water-supports214.js','src/campaign-water214.js'];
 for(const file of water214)assert.equal(scripts.filter(p=>p===file).length,1,file);
 assert.ok(scripts.indexOf(water214[0])<scripts.indexOf(water214[1]));
 assert.ok(scripts.indexOf('src/expansion-kit.js')<scripts.indexOf(water214[1]));
 assert.ok(scripts.indexOf('src/hero-actions133.js')<scripts.indexOf(water214[1]));
 const services208='src/campaign-services208.js';
 assert.equal(scripts.filter(p=>p===services208).length,1);
 assert.ok(scripts.indexOf(campaign[0])<scripts.indexOf(services208));
 assert.ok(scripts.indexOf(services208)<scripts.indexOf('src/survival-pack.js'));
 assert.ok(scripts.indexOf(services208)<scripts.indexOf('src/context-operations160.js'));
 assert.equal(styles.filter(p=>p==='codex-inspection2026.css').length,1);
 assert.ok(scripts.indexOf('src/core.js')<scripts.indexOf(inspection[0]));
 for(let i=1;i<inspection.length;i++)assert.ok(scripts.indexOf(inspection[i-1])<scripts.indexOf(inspection[i]));
 assert.ok(scripts.indexOf(inspection.at(-1))<scripts.indexOf('src/world-codex.js'));
 assert.equal(scripts.filter(p=>!harvest.includes(p)&&!field193.includes(p)&&!inspection.includes(p)&&!campaign.includes(p)&&!water214.includes(p)&&p!==services208&&p!=='src/city-laws219.js'&&p!=='src/campaign-renewal219.js'&&p!=='src/siege-view219.js'&&p!=='src/plan-fps219.js'&&p!=='src/arsenal219.js'&&p!=='src/looks-art219.js'&&p!=='src/looks219.js'&&p!=='src/arms-fps219.js'&&p!=='src/matter219.js'&&p!=='src/matter-fps219.js'&&p!=='src/post-fps219.js'&&p!=='src/instanced-fps219.js'&&!['src/atmosphere219.js','src/water-surface219.js','src/lumen-fps219.js','src/sky-scene219.js'].includes(p)&&p!=='src/seasons219.js'&&p!=='src/sectors219.js'&&p!=='src/factions219.js'&&p!=='src/faction-colonne219.js'&&p!=='src/faction-fonderie219.js'&&p!=='src/faction-bateliers219.js'&&p!=='src/faction-preau219.js'&&p!=='src/tide219.js'&&p!=='src/site-design219.js'&&p!=='src/open-ground219.js'&&p!=='src/garage219.js'&&p!=='src/horde-mass219.js'&&p!=='src/horde-audio219.js'&&p!=='src/last-stand219.js'&&p!=='src/faction-combat219.js'&&p!=='src/faction-garde219.js'&&p!=='src/faction-eteints219.js'&&p!=='src/faction-tablee219.js'&&p!=='src/faction-deserteurs219.js'&&p!=='src/player-menus194.js'&&p!=='src/earthworks217.js'&&p!=='src/groundworks219.js'&&p!=='src/giant-roles219.js'&&p!=='src/region-abominations219.js'&&p!=='src/roads219.js'&&p!=='src/breach-signs219.js'&&p!=='src/coop-session217.js'&&p!=='src/coop-host217.js'&&p!=='src/coop-ui217.js'&&p!=='src/coop-views218.js'&&p!=='src/openlife217.js'&&p!=='src/openlife218.js'&&p!=='src/quarter-decor218.js'&&p!=='src/citizens218.js'&&p!=='src/coop-sortie218.js'&&p!=='src/intro-studio218.js'&&p!=='src/unit-remains218.js'&&p!=='src/city-water219.js'&&p!=='src/companion-wounds219.js'&&p!=='src/district-command219.js'&&p!=='src/openworld217-atlas.js'&&p!=='src/seed-card217.js'&&p!=='src/factions217.js'&&p!=='src/great-works217.js'&&p!=='src/great-works219.js'&&p!=='src/corpse-chain217.js'&&p!=='src/exploration-needs217.js'&&p!=='src/one-map219.js'&&p!=='src/remarkable217.js'&&p!=='src/biome-nature219.js'&&p!=='src/site-prizes219.js'&&p!=='src/singular219.js'&&p!=='src/outposts217.js'&&p!=='src/biome217.js'&&p!=='src/abominations217.js'&&p!=='src/age-reveal.js'&&p!=='src/siege-readout.js'&&p!=='src/horde-horizon217.js'&&p!=='src/corpse-heaps217.js'&&p!=='src/fallback-order.js'&&p!=='src/city-water215.js'&&p!=='src/city-laws217.js'&&p!=='src/balance217.js'&&p!=='src/breach217.js'&&p!=='src/age-goals218.js'&&p!=='src/city-radio217.js'&&p!=='src/exploration-scales.js'&&p!=='src/districts.js'&&p!=='src/map-recovery216.js'&&p!=='src/world-cantons217.js'&&p!=='src/world-canton-gen217.js'&&p!=='src/world-local217.js'&&p!=='src/world-open217.js'&&p!=='src/world-sites217.js'&&p!=='src/world-save217.js'&&p!=='src/terrain-art217.js'&&p!=='src/terrain-fps217.js'&&p!=='src/codex-guide219-data.js'&&p!=='src/codex-guide219.js'&&p!=='src/openworld217.js'&&!/^src\/(earth(-[a-z]+)?|region-(fps|view))219\.js$/.test(p)).length,164,'historical public entries retained');
 assert.equal(scripts.filter(p=>p==='src/player-menus194.js').length,1);assert.equal(styles.filter(p=>p==='player-menus194.css').length,1);
 assert.ok(scripts.indexOf('src/content-codex193.js')<scripts.indexOf('src/world-codex.js'));
 assert.ok(scripts.indexOf('src/expansion-kit.js')<scripts.indexOf('src/weather193.js'));
 assert.ok(scripts.indexOf('src/biome-forage193.js')<scripts.indexOf('src/forage193.js'));
 assert.ok(scripts.indexOf('src/forage193.js')<scripts.indexOf('src/forage-art193.js'));
 assert.ok(scripts.indexOf('src/hud135.js')<scripts.indexOf('src/field-content193-ui.js'));
 assert.ok(M.BUNDLED_MODULES.includes('src/hydrology165.js'));assert.ok(M.BUNDLED_MODULES.includes('src/biomes164.js'));
 assert.ok(scripts.indexOf('src/codex3000-live-data.js')<scripts.indexOf('src/core.js'));assert.equal(M.verifyBundle(root),true);
});
test('public entry scripts and styles are available offline under the current release cache',()=>{
 const {scripts,styles}=M.readPublicEntries(root),worker=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version;
 const cache=worker.match(/const CACHE\s*=\s*['"]([^'"]+)['"]\s*;/)?.[1];
 assert.ok(cache?.startsWith('deadwall-v'+version+'-'),'Worker cache must identify the released package');
 const declaration=worker.match(/const ASSETS\s*=\s*(\[[\s\S]*?\])\s*;/)?.[1];
 assert.ok(declaration,'Required offline shell manifest');
 const cached=new Set(JSON.parse(declaration));
 for(const file of [...scripts,...styles])assert.ok(cached.has(file),'Missing offline entry: '+file);
});
for(const value of ['https://evil.invalid/game.js','src/../secret.js','src/core.js?q=1','/src/core.js','scripts/secret.js'])test('183 invalid public path rejected: '+value,t=>{
 const p=fixture(t,style+'<script src="'+value+'"></script>');assert.throws(()=>M.readPublicEntries(p),/Invalid public/);
});
test('183 duplicated or double-bundled scripts fail before packaging',t=>{
 const p=fixture(t,style+'<script src="src/core.js"></script><script src="src/core.js"></script>');assert.throws(()=>M.readPublicEntries(p),/Duplicate public/);
 fs.writeFileSync(path.join(p,'index.html'),style+'<script src="src/hydrology165.js"></script>');assert.throws(()=>M.readPublicEntries(p),/execute twice/);
});
test('183 comment examples do not add public permissions and attribute order is irrelevant',t=>{
 const p=fixture(t,"<!-- <script src='src/sample.js'></script> -->"+"<link href='styles.css' rel='stylesheet'><script defer src='src/core.js'></script>");
 assert.deepEqual(M.readPublicEntries(p).scripts,['src/core.js']);assert.deepEqual(M.readPublicEntries(p).styles,['styles.css']);
});
test('183 a stale embedded source is rejected rather than silently packaged',t=>{
 const p=fixture(t,style+'<script src="src/core.js"></script>');fs.mkdirSync(path.join(p,'src'));
 for(const file of M.BUNDLED_MODULES)fs.writeFileSync(path.join(p,file),'/* '+file+' */');
 fs.writeFileSync(path.join(p,'src/codex3000-live-data.js'),M.bundledPrefix(p)+'/* Generated from original Codex 3000. */');assert.equal(M.verifyBundle(p),true);
 fs.appendFileSync(path.join(p,M.BUNDLED_MODULES[0]),' changed');assert.throws(()=>M.verifyBundle(p),/absent, stale or reordered/);
});

for(const quote of ['"',"'"])test('186 quoted angle brackets and multiline notes never hide a later public path: '+quote,t=>{
 const note=quote+'a > b\n and c < d'+quote;
 const p=fixture(t,style+'<script src="src/core.js"></script><script data-note='+note+' src='+quote+'src/new.js'+quote+'></script><link data-note='+note+' rel="stylesheet" href="extra.css">');
 assert.deepEqual(M.readPublicEntries(p),{scripts:['src/core.js','src/new.js'],styles:['styles.css','extra.css']});
});
test('186 raw text and quoted attribute examples cannot invent public entries',t=>{
 const p=fixture(t,style+`<div data-note="<script src='src/fake.js'>"></div><script>const example='<link rel="stylesheet" href="fake.css">';</script><textarea><script src="src/fake2.js"></script></textarea><script src="src/core.js"></script>`);
 assert.deepEqual(M.readPublicEntries(p),{scripts:['src/core.js'],styles:['styles.css']});
});
test('186 an unquoted src is rejected even after a quoted greater-than note',t=>{
 const p=fixture(t,style+'<script src="src/core.js"></script><script data-note="a > b" src=src/new.js></script>');
 assert.throws(()=>M.readPublicEntries(p),/must be quoted/);
});
