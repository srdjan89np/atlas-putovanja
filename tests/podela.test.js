// Podela troškova puta: saputnici, ko je platio, ko kome duguje, deljenje obračuna.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.evaluate(()=>{localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify({next:{code:'JP',date:'2027-03-20'},exp:{items:[],budget:0,cur:'EUR'}}));localStorage.setItem('atlas-sec-exp','1');});
await p.reload();await p.waitForTimeout(1500);await p.evaluate(()=>{setPage('plan');planSheetOpen('exp');});await p.waitForTimeout(300);
ok(await p.$('.split [data-sp-form]')!==null,'people form');
ok(await p.$('[data-ex-form] [name=p]')===null,'no payer select alone');
for(const n of ['Ana','Marko']){ await p.fill('[data-sp-form] [name=n]',n); await p.click('[data-sp-form] [type=submit]'); await p.waitForTimeout(200); }
let x=await p.evaluate(()=>extraGet().exp);ok(JSON.stringify(x.people)==='["Ana","Marko"]','people saved');
ok(await p.evaluate(()=>document.activeElement&&document.activeElement.name==='n'&&!!document.activeElement.closest('[data-sp-form]')),'focus stays');
await p.fill('[data-sp-form] [name=n]','ana');await p.click('[data-sp-form] [type=submit]');await p.waitForTimeout(200);
ok((await p.evaluate(()=>extraGet().exp.people.length))===2,'duplicate rejected');
const add=async(a,n,pp)=>{await p.fill('[data-ex-form] [name=a]',a);await p.fill('[data-ex-form] [name=n]',n);await p.selectOption('[data-ex-form] [name=p]',String(pp));await p.click('[data-ex-form] [type=submit]');await p.waitForTimeout(200);};
await add('960','Avio karte',1);await add('720','Smeštaj',2);await add('120','Večera',0);
x=await p.evaluate(()=>extraGet().exp);ok(x.items.map(i=>i.p||0).join()==='1,2,0','payer stored '+JSON.stringify(x.items));
const s=await p.evaluate(()=>spSettle(extraGet().exp));
ok(Math.round(s.tot)===1800&&Math.round(s.each)===600,'totals');
const tr=s.tr.map(t=>t.from+'>'+t.to+':'+t.v).join(' ');
ok(tr==='0>1:360 0>2:120','transfers '+tr);
const ui=await p.$$eval('.sptr li',l=>l.map(x=>x.innerText.replace(/\s+/g,' ').trim()));
ok(ui.length===2&&/Ana/.test(ui[0])&&/360/.test(ui[0])&&/Marko/.test(ui[1]),'ui '+JSON.stringify(ui));
ok((await p.$$eval('.exwho',e=>e.length))===3,'payer shown in list');
const txt=await p.evaluate(()=>splitText(extraGet()));
ok(/Japan/.test(txt)&&/1.800|1,800/.test(txt)&&/Ana: |Ana:/.test(txt)&&/→ Ana: /.test(txt),'share text '+JSON.stringify(txt.slice(0,160)));
const sent=await p.evaluate(async()=>{let g=null;window.__nativeShareText=async t=>{g=t};await shareSplit();delete window.__nativeShareText;return g;});
ok(sent===txt,'share sends text');
// ukloni Marka: njegovi troškovi prelaze na Ja
await p.click('[data-sp=rm][data-i="1"]');await p.waitForTimeout(200);
x=await p.evaluate(()=>extraGet().exp);ok(JSON.stringify(x.people)==='["Ana"]'&&x.items.map(i=>i.p||0).join()==='1,0,0','remove person reassigns '+JSON.stringify(x.items));
// normalizacija
const nx=await p.evaluate(()=>normExtra({next:{code:'JP',date:'2027-03-20'},exp:{people:['  A ','',null,'B'],items:[{c:'food',a:'10',p:5},{c:'food',a:'5',p:2}]}}).exp);
ok(JSON.stringify(nx.people)==='["A","B"]'&&!nx.items[0].p&&nx.items[1].p===2,'normalize '+JSON.stringify(nx));
// svi platili isto
await p.evaluate(()=>{const x=extraGet();x.exp={items:[{c:'food',a:50},{c:'food',a:50,p:1}],budget:0,cur:'EUR',people:['Ana']};extraSet(x);renderPlan();});await p.waitForTimeout(200);
ok(/✓/.test(await p.textContent('.split')),'even message');
await p.setViewportSize({width:320,height:700});await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'no overflow 320');
await p.evaluate(()=>{const x=extraGet();x.exp={items:[{c:'transport',a:960,n:'Avio karte',p:1},{c:'stay',a:720,n:'Smeštaj',p:2},{c:'food',a:120,n:'Večera'}],budget:0,cur:'EUR',people:['Ana','Marko']};extraSet(x);renderPlan();});
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(200);
await p.$eval('[data-sec=exp]',e=>e.scrollIntoView());await (await p.$('[data-sec=exp]')).screenshot({path:path.join(OUT,'podela-'+L+'.png')});
ok(errs.length===0,'no errors '+errs.join(' | '));
await b.close();})();
