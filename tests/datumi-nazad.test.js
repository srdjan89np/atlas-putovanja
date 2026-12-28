// Polja za datum bez sistemskog „dd.mm.gggg“ i dugme Nazad / link koji otvara uvoz plana.
const {open,ok,watch,APP}=require('./harness.js');
const L=process.argv[2]||'sr';
(async()=>{const {b,p}=await open(1,1,L);const errs=watch(p);
await p.evaluate(()=>localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify({next:{code:'ES',date:'2027-03-20'}})));await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>{setPage('plan');document.querySelectorAll('.plsec').forEach(d=>d.open=true);});await p.waitForTimeout(300);
const r=await p.$$eval('input[type=date]',a=>a.map(e=>({v:!!e.value,d:e.classList.contains('dempty')})));
ok(r.length>0&&r.every(x=>x.v?!x.d:x.d),'prazna polja za datum su označena (dempty), popunjena nisu: '+r.length);
const el=await p.$('input[type=date][data-doc]');
if(el){await el.fill('2030-05-01');await el.dispatchEvent('input');ok(!(await el.evaluate(e=>e.classList.contains('dempty'))),'posle unosa datuma oznaka nestaje');}
const c=await p.evaluate(()=>planCode());await p.evaluate(c=>openFriendLink(c),c);await p.waitForTimeout(800);
ok(!!await p.$('#spIn'),'link sa planom otvara karticu za uvoz');
const r2=await p.evaluate(()=>window.__atlasBack());await p.waitForTimeout(200);
ok(r2&&!(await p.$('#spIn')),'Nazad zatvara karticu za uvoz');
await p.goto('about:blank');await p.goto(APP+'#'+c);await p.waitForTimeout(3000);
ok(!!await p.$('#spIn'),'link sa #kodom otvara uvoz pri pokretanju');
ok(!errs.length,'bez grešaka u stranici '+errs.slice(0,3));await b.close();})();
