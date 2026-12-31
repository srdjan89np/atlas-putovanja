// Znamenitosti: recenzije (link), utisci ili napomena pri dodavanju i izmena kod postojećeg mesta; prenos u Dnevnik.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
await p.evaluate(()=>{localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify({next:{code:'JP',date:'2027-03-20'},plan:{days:['Dolazak','Grad']}}));});
await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>{setPage('plan');planSheetOpen('places');});await p.waitForTimeout(300);
await p.fill('[data-pc-form] [name=n]','Ichiran ramen'); await p.fill('[data-pc-form] [name=o]','Doći pre 11h, red je dug');
await p.click('.pcadd [type=submit]'); await p.waitForTimeout(300);
let x=await p.evaluate(()=>extraGet());
ok(x.places.length===1&&x.places[0].o==='Doći pre 11h, red je dug','note saved on add '+JSON.stringify(x.places[0]));
ok(await p.inputValue('[data-pc-form] [name=o]')==='','note field cleared');
ok(/Doći pre 11h/.test(await p.textContent('.pclist .pcnote')),'note shown in list');
await p.fill('[data-pc-form] [name=n]','Senso-ji'); await p.click('.pcadd [type=submit]'); await p.waitForTimeout(300);
ok(!(await p.evaluate(()=>extraGet().places[1].o)),'no note when empty');
// izmena: dodaj napomenu drugom mestu
await p.click('[data-pc=note][data-i="1"]'); await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.activeElement&&document.activeElement.matches('[data-pc-note]')),'editor focused');
await p.fill('[data-pc-note]','Najlepše u sumrak'); await p.click('[data-pc=noteok]'); await p.waitForTimeout(250);
ok(await p.evaluate(()=>extraGet().places[1].o)==='Najlepše u sumrak','note edited');
// otkaži ne menja
await p.click('[data-pc=note][data-i="0"]'); await p.waitForTimeout(150); await p.fill('[data-pc-note]','xxx'); await p.click('[data-pc=notex]'); await p.waitForTimeout(150);
ok(await p.evaluate(()=>extraGet().places[0].o)==='Doći pre 11h, red je dug','cancel keeps note');
// brisanje teksta briše napomenu
await p.click('[data-pc=note][data-i="0"]'); await p.waitForTimeout(150); await p.fill('[data-pc-note]','  '); await p.click('[data-pc=noteok]'); await p.waitForTimeout(150);
ok(!('o' in await p.evaluate(()=>extraGet().places[0])),'empty note removed');
// recenzije: link na Google mape po nazivu i državi
const rev=await p.$$eval('.pc-rev',a=>a.map(e=>e.href));
ok(rev.length===2&&/google\.com\/maps\/search\/\?api=1&query=Ichiran%20ramen%2C%20/.test(rev[0])&&/target/.test(await p.$eval('.pc-rev',e=>e.outerHTML)),'reviews link '+rev[0]);
// dužina i normalizacija
ok(await p.evaluate(()=>normPlace({n:'a',o:'x'.repeat(500)}).o.length)===300,'note max 300');
// posećeno -> prenos u dnevnik sadrži napomenu
await p.click('[data-pc=tog][data-i="1"]'); await p.waitForTimeout(150);
const tr=await p.evaluate(()=>tripFromPlan(extraGet()));
ok(/Senso-ji \(Najlepše u sumrak\)/.test(tr.note||''),'journal note: '+tr.note);
await p.evaluate(()=>{document.querySelector('[data-pc=note][data-i="0"]').click();});await p.waitForTimeout(150);
await (await p.$('#planSheet .psh')).screenshot({path:path.join(OUT,'napomene-'+L+'.png')});
ok(!errs.length,'no errors '+errs.join(' | '));
await b.close();})();
