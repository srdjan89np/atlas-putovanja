// Pređeni put (km), liste za obilazak (čuda sveta, prestonice Evrope) i „Najčešće“ u brzom označavanju.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(2,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
// km: jedno putovanje Beograd → Rim → Beograd
await p.evaluate(()=>{for(const k in marks) delete marks[k];marks.IT='been';marks.FR='been';setNotes({IT:{trips:[{year:'2025',cities:'Rim',note:''}]},FR:{trips:[{year:'2024',cities:'',note:''}]}});lsSet();setMeTab('stats');setPage('ach');renderAch();});await p.waitForTimeout(400);
const km=await p.evaluate(()=>kmStats(cleanNotes()));
// Beograd–Rim ≈ 722 km, Beograd–Pariz ≈ 1446 km (bez gradova: prestonica)
ok(Math.abs(km.km-(2*722+2*1446))<120,'km round trips '+km.km);
ok(km.far && /Pariz|Paris/.test(km.far.c.sr+km.far.c.en),'farthest Paris');
ok(await p.$('.kmcard')!==null,'km card shown');
await (await p.$('.kmcard')).screenshot({path:path.join(OUT,'km-'+L+'.png')});
// liste
await p.evaluate(()=>{setMeTab('ach');setPage('ach');renderAch();document.querySelectorAll('#achLists details').forEach(d=>d.open=true);});await p.waitForTimeout(300);
ok(await p.$$eval('#achLists details',d=>d.length)===3,'3 lists');
await p.click('[data-lsi="w:colosseum"]');await p.waitForTimeout(200);
ok(await p.getAttribute('[data-lsi="w:colosseum"]','aria-pressed')==='true','toggle wonder');
ok((await p.evaluate(()=>extraGet().lists.w)).join()==='colosseum','saved');
ok(/1\/7/.test(await p.textContent('#achLists details:first-of-type summary')),'count 1/7');
ok(await p.evaluate(()=>{const x=normExtra({lists:{w:['colosseum','bad'],cap:['x']}});return JSON.stringify(x.lists)})==='{"w":["colosseum"]}','normExtra cleans');
const capTxt=await p.textContent('#achLists details:nth-of-type(3) summary');ok(/1\/\d+/.test(capTxt),'Rome capital counted '+capTxt.trim());
await p.evaluate(()=>document.querySelectorAll('#achLists details').forEach((d,i)=>d.open=i===0));
const el=await p.$('#achLists');await el.scrollIntoViewIfNeeded();await el.screenshot({path:path.join(OUT,'liste-'+L+'.png')});
// brzo označavanje: Najčešće
await p.evaluate(()=>{for(const k in marks) delete marks[k];lsSet();openQp();});await p.waitForTimeout(300);
ok(await p.getAttribute('[data-qpc=pop]','aria-pressed')==='true','qp opens on popular');
const pop=await p.$$eval('#qpGrid [data-qp]',x=>x.map(e=>e.dataset.qp));ok(pop[0]==='RS'&&pop.includes('ME')&&pop.length===18,'popular list '+pop.slice(0,4));
await p.click('[data-qpc=E]');ok((await p.$$eval('#qpGrid [data-qp]',x=>x.length))>40,'europe tab');
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);ok(!ov,'no hscroll');
ok(errs.length===0,'no errors '+errs.join('|'));await b.close();})();
