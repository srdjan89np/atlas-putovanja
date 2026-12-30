// Vrsta posete: putovanje, život ovde, samo presedanje (ne broji se, isprekidan obris).
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
const n0=await p.evaluate(()=>COUNTRIES.filter(c=>isBeen(c.code)).length);
await p.evaluate(()=>{setPage('home');picked='NL';render();});await p.waitForTimeout(400);
ok(await p.$('#pick .vt [data-vt=trip][aria-pressed=true]')!==null,'row in country card, trip default');
await p.click('#pick [data-vt=live]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>vtOf('NL')==='live'&&isBeen('NL')),'live saved');
ok(await p.evaluate(()=>document.querySelector('#map [data-code="NL"]').classList.contains('live')),'map live class');
await p.evaluate(()=>{picked='AE';render();});await p.waitForTimeout(300);
await p.click('#pick [data-vt=transit]');await p.waitForTimeout(300);
const st=await p.evaluate(()=>({b:isBeen('AE'),v:vtOf('AE'),n:COUNTRIES.filter(c=>isBeen(c.code)).length,cls:document.querySelector('#map [data-code="AE"]').className.baseVal}));
ok(!st.b&&st.v==='transit'&&st.n===n0-1&&/transit/.test(st.cls)&&!/been/.test(st.cls),'transit not counted '+JSON.stringify(st));
ok(await p.$('#pick [data-vt=transit][aria-pressed=true]')!==null&&/presedanje|Layover/i.test(await p.textContent('#pick .vt')),'transit stays selectable');
// statistika
await p.evaluate(()=>{setMeTab('stats');setPage('ach');renderAch();});await p.waitForTimeout(400);
const vs=await p.$eval('.vts',e=>e.innerText.replace(/\s+/g,' '));
ok(/1/.test(vs)&&/AE|Emirati|UAE|Arab/.test(vs),'stats '+vs.slice(0,160));
await p.click('.vts [data-vt=trip]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>isBeen('AE')&&!vtOf('AE')),'transit -> trip from stats');
ok(await p.evaluate(()=>!document.querySelector('.vts')||!/AE/.test(document.querySelector('.vts').innerText)),'list updates');
// čuvanje i normalizacija
ok(await p.evaluate(()=>JSON.stringify(normExtra({vt:{NL:'live',XX:'live',DE:'zzz',AE:'transit'}}).vt))==='{"NL":"live","AE":"transit"}','normalize');
// globus crta isprekidan obris bez greške
await p.evaluate(()=>{picked='QA';setPage('home');render();});await p.waitForTimeout(200);await p.click('#pick [data-vt=transit]').catch(()=>{});
await p.evaluate(()=>{const b=document.querySelector('[data-view=globe]');if(b)b.click();});await p.waitForTimeout(2500);
await p.screenshot({path:path.join(OUT,'vrsta-posete-'+L+'.png')});
ok(errs.length===0,'no errors '+errs.join(' | '));
await b.close();})();
