// Dnevnik: pečati po datumu, jedno putovanje po pečatu, „ostala putovanja“, novo putovanje.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.setViewportSize({width:390,height:844});
await p.evaluate(()=>{ marks.AT='been'; marks.IT='been';
 setNotes({AT:{trips:[{year:'2024',cities:'Beč',note:'Prvi put'},{year:'2026',cities:'Beč',note:'Rad iz Beča',from:'2026-12-01',to:'2026-12-05'},{year:'2026',cities:'Salcburg',from:'2026-03-10'}]},IT:{trips:[{year:'2026',cities:'Rim',from:'2026-07-01'}]}});
 setPage('home'); setTab('journal'); renderJournal(); });
await p.waitForTimeout(300);
const order=await p.$$eval('.yblock',bs=>bs.map(b=>b.querySelector('.yhead b').textContent+': '+[...b.querySelectorAll('button.stamp')].map(s=>s.dataset.jopen).join(',')));
console.log(order);
ok(order[0]==='2026: AT:1,IT:0,AT:2','sorted by date desc in 2026');
await p.click('button.stamp[data-jopen="AT:1"]'); await p.waitForTimeout(400);
// klik na pečat: prozor sa slikom za deljenje
ok(await p.isVisible('#stampDlg')&&await p.$('#stampDlg #stampShare')!==null,'stamp opens share modal');
ok(/Austrija|Austria/.test(await p.textContent('#stampT')),'modal title');
const px=await p.evaluate(()=>{const c=document.getElementById('stampPrev');const d=c.getContext('2d').getImageData(540,600,1,1).data;return [c.width,c.height,d[0]+d[1]+d[2]];});ok(px[0]===1080&&px[1]===1350,'preview 1080x1350');
await (await p.$('#stampDlg .onb-card')).screenshot({path:path.join(OUT,'pecat-modal-'+L+'.png')});
await p.evaluate(()=>{window.__shared=null;downloads={save:async o=>{window.__shared=o.filename;return {status:'saved'};}};});
await p.click('#stampShare'); await p.waitForTimeout(800);
ok(/^(pecat|stamp)-AT-2026\.png$/.test(await p.evaluate(()=>window.__shared)),'share file '+await p.evaluate(()=>window.__shared));
await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok(!(await p.isVisible('#stampDlg')),'escape closes');
await p.click('button.stamp[data-jopen="AT:1"]'); await p.waitForTimeout(300);
await p.click('#stampDlg [data-stedit]'); await p.waitForTimeout(400);
ok(!(await p.isVisible('#stampDlg')),'edit closes modal');
let trips=await p.$$eval('li.open .trip',t=>t.map(x=>x.dataset.trip)); ok(trips.length===1&&trips[0]==='AT:1','only clicked trip shown '+trips);
ok(await p.$('li.open [data-jothers="AT"]')!==null,'see others button');
const btxt=await p.textContent('li.open [data-jothers="AT"]'); console.log(btxt);
await p.click('li.open [data-jothers="AT"]'); await p.waitForTimeout(300);
const oth=await p.$$eval('li.open .jother',x=>x.map(e=>e.dataset.jopen+' '+e.textContent.trim())); console.log(oth);
ok(oth.length===2&&oth[0].startsWith('AT:2')&&oth[1].startsWith('AT:0'),'others listed newest first');
await p.click('li.open .jother[data-jopen="AT:0"]'); await p.waitForTimeout(400);
trips=await p.$$eval('li.open .trip',t=>t.map(x=>x.dataset.trip)); ok(trips.length===1&&trips[0]==='AT:0','jump to 2024 stamp only that trip');
ok(await p.evaluate(()=>openJ)==='AT:0','openJ moved');
// dodaj putovanje iz pečata: novo prazno se prikazuje uz izabrano
await p.click('li.open [data-addtrip="AT"]'); await p.waitForTimeout(300);
trips=await p.$$eval('li.open .trip',t=>t.map(x=>x.dataset.trip)); ok(trips.length===2&&trips.includes('AT:0'),'add trip shows new empty '+trips);
ok(await p.$('li.open .jph .jplbl svg')!==null,'gallery header icon');
await p.screenshot({path:path.join(OUT,'st61-'+L+'.png'),fullPage:true});
// jedno putovanje: nema dugmeta
await p.evaluate(()=>{openJ='IT:0';renderJournal();}); ok(await p.$('li.open [data-jothers]')===null,'single trip: no others button');
console.log('errs',errs); ok(!errs.length,'no errors'); await b.close();})();
