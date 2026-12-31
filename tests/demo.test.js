// Demo režim: sve funkcije imaju podatke, a pravi podaci korisnika ostaju netaknuti.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.setViewportSize({width:390,height:844});
const before=await p.evaluate(()=>JSON.stringify([localStorage.getItem('atlas-putovanja-v1-extra'),localStorage.getItem('atlas-friends'),localStorage.getItem('atlas-friend')]));
await p.evaluate(()=>enterDemo()); await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const x=extraGet(); return {next:!!x.next, plan:x.plan&&x.plan.days.length, pack:x.pack&&x.pack.items.length, exp:x.exp&&x.exp.items.length, docs:x.docs&&Object.keys(x.docs).length, fl:x.flight&&x.flight.no, fr:friendsGet().length};});
ok(r.next&&r.plan===4&&r.pack===6&&r.exp===4&&r.docs===2&&r.fl&&r.fr===1,'demo data '+JSON.stringify(r));
const shot=async n=>{await p.screenshot({path:path.join(OUT,`d58-${L}-${n}.png`),fullPage:true});};
await p.evaluate(()=>{setPage('plan');scrollTo(0,0)}); await p.waitForTimeout(500);
let plan=await p.textContent('body');
for(const k of ['flight','days','exp','pack']){plan+=await p.evaluate(k=>{planSheetOpen(k);const t=document.getElementById('planSheet').textContent;planSheetClose();return t;},k);}
for(const [k,re] of [['flight',/JU 500/],['days',L==='en'?/Day trip by train/:/Izlet vozom/],['exp',/820/],['pack',L==='en'?/Power adapter/:/Adapter za struju/],['share',L==='en'?/Share plan/:/Podeli plan/]]) ok(re.test(plan),'plan shows '+k);
ok(await p.$$eval('.ptile',a=>a.length)>=5,'plan tiles');
await shot('plan');
await p.evaluate(()=>{setPage('journal');scrollTo(0,0)}); await p.waitForTimeout(400); await shot('journal');
await p.evaluate(()=>{setPage('ach');scrollTo(0,0)}); await p.waitForTimeout(600);
const st=await p.textContent('body'); ok(/(Ana|Anna)/.test(st),'compare shows demo friend'); await shot('stats');
await p.evaluate(()=>gotoCountry('JP')); await p.waitForTimeout(500); ok(await p.$('details.pz')!==null,'phrases in demo');
// demo ne sme da menja prave podatke
await p.evaluate(()=>{const x=extraGet(); x.next=null; extraSet(x); friendAdd(demoFriendCode());}); 
await p.evaluate(()=>exitDemo()); await p.waitForTimeout(500);
const after=await p.evaluate(()=>JSON.stringify([localStorage.getItem('atlas-putovanja-v1-extra'),localStorage.getItem('atlas-friends'),localStorage.getItem('atlas-friend')]));
ok(before===after,'real data untouched');
console.log('errs',errs); ok(!errs.length,'no errors'); await b.close();})();
