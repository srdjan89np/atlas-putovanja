// Let i podsetnici, deljenje plana puta (kod, uvoz, spajanje), osnovne fraze, prevodi.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.evaluate(()=>{window.__T=[];const ot=window.toast;window.toast=(m,e)=>{window.__T.push(m);};window.__NS=[];window.__nativeNotify={perm:async()=>true,set:async(l,ids)=>{window.__NS.push({l,ids});}};
 localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify({next:{code:'JP',date:'2027-03-20'},plan:{days:['Tokio: Šibuja','Kjoto']},pack:{items:[{t:'Pasoš',c:'docs',ok:true}],tpl:[]}}));});
await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>{window.__T=[];window.toast=(m)=>window.__T.push(m);window.__NS=[];window.__nativeNotify={perm:async()=>true,set:async(l,ids)=>{window.__NS.push({l,ids});}};});
// ---- let
await p.evaluate(()=>{setPage('plan');});await p.waitForTimeout(300);
ok(await p.$('[data-psheet=flight]')!==null,'flight tile shown');await p.evaluate(()=>planSheetOpen('flight'));await p.waitForTimeout(200);
await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true)); await p.fill('[data-fl=no]','ju500'); await p.dispatchEvent('[data-fl=no]','change'); await p.waitForTimeout(300);
await p.fill('[data-fl=time]','06:30'); await p.dispatchEvent('[data-fl=time]','change'); await p.waitForTimeout(500);
let x=await p.evaluate(()=>extraGet());
ok(x.flight&&x.flight.no==='JU500'&&x.flight.date==='2027-03-20'&&x.flight.time==='06:30','flight saved '+JSON.stringify(x.flight));
let ns=await p.evaluate(()=>window.__NS.filter(s=>s.ids.includes(7501)).pop());
const dep=new Date(2027,2,20,6,30).getTime();
ok(ns&&ns.l.length===2&&ns.l[0].at===dep-24*36e5&&ns.l[1].at===dep-3*36e5,'flight notifications 24h/3h '+(ns&&ns.l.map(z=>new Date(z.at).toString().slice(0,21)+' '+z.title+' | '+z.body).join(' || ')));
await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true)); await p.fill('[data-fl=no]','hello world'); await p.dispatchEvent('[data-fl=no]','change'); await p.waitForTimeout(300);
x=await p.evaluate(()=>extraGet()); ok(x.flight.no==='JU500','invalid number rejected'); ok((await p.evaluate(()=>window.__T)).some(s=>/JU 500|BA 123/.test(s)),'bad flight toast');
await p.evaluate(()=>renderPlan());
ok(/JU500/.test(await p.textContent('[data-sec=flight] summary')),'summary shows flight');ok(/JU500/.test(await p.textContent('[data-psheet=flight]')),'tile shows flight');await p.evaluate(()=>planSheetClose());
// ---- deli plan
const code=await p.evaluate(()=>planCode());
ok(/^AT1\./.test(code),'plan code compressed '+code.length+' chars');
const rd=await p.evaluate(c=>readPlan(c),code);
ok(rd&&rd.c==='JP'&&rd.p.length===2&&rd.p[0]==='Tokio: Šibuja'&&rd.k[0][0]==='Pasoš'&&rd.f.no==='JU500','roundtrip '+JSON.stringify(rd));
ok(await p.evaluate(()=>readPlan('AT1.abcdefghijk'))===null,'broken code -> null');
// share button present
ok(await p.$('[data-nx=share]')!==null,'share button');
await p.evaluate(()=>{navigator.share=undefined; navigator.clipboard.writeText=async t=>{window.__CB=t;};});
await p.click('[data-nx=share]'); await p.waitForTimeout(500);
const cb=await p.evaluate(()=>window.__CB||'');
ok(/atlas-putovanja\.web\.app\/c\/#AT1\./.test(cb),'share text has link: '+cb.slice(0,120));
// promeni sledeće putovanje u Italiju pa otvori link
await p.evaluate(()=>{localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify({next:{code:'IT',date:'2027-05-01'},pack:{items:[{t:'Kišobran',c:'other',ok:false}],tpl:[]}}));renderPlan();});
await p.evaluate(l=>window.__atlasOpenUrl('atlasputovanja://c/'+l.split('#')[1]),cb); await p.waitForTimeout(800);
const card=await p.textContent('#spIn').catch(()=>'');
ok(/Japan/.test(card)&&/(Ital)/.test(card),'import card with replace warning: '+card.replace(/\s+/g,' ').slice(0,200));
await p.click('[data-sp=yes]'); await p.waitForTimeout(500);
x=await p.evaluate(()=>extraGet());
ok(x.next.code==='JP'&&x.plan.days.length===2&&x.flight&&x.flight.no==='JU500'&&x.pack.items.some(i=>i.t==='Pasoš')&&!x.pack.items.some(i=>i.t==='Kišobran'),'imported '+JSON.stringify(x).slice(0,200));
ok(await p.$('#spIn')===null,'card gone');
// isti plan za istu zemlju: spaja spisak
await p.evaluate(()=>{const x=extraGet();x.pack.items.push({t:'Adapter',c:'tech',ok:false});extraSet(x);});
await p.evaluate(l=>openFriendLink(l),cb); await p.waitForTimeout(800); await p.click('[data-sp=yes]'); await p.waitForTimeout(400);
x=await p.evaluate(()=>extraGet()); ok(x.pack.items.some(i=>i.t==='Adapter')&&x.pack.items.filter(i=>i.t==='Pasoš').length===1,'merge keeps own items, no duplicates');
// odbij
await p.evaluate(l=>openFriendLink(l),cb); await p.waitForTimeout(800); await p.click('[data-sp=no]'); await p.waitForTimeout(300); ok(await p.$('#spIn')===null,'decline closes');
// kod nalepljen u polje prijatelja
await p.evaluate(()=>{setMeTab('stats');setPage('ach');}); await p.evaluate(c=>{document.querySelectorAll('.cmpmore').forEach(d=>d.open=true);$('cmpIn').value=c;$('cmpGo').click();},cb); await p.waitForTimeout(900);
ok(await p.$('#spIn')!==null,'pasted plan code opens import'); await p.click('[data-sp=no]');
// brisanje putovanja briše let
await p.evaluate(()=>{setPage('plan');}); await p.click('[data-nx=del]'); await p.waitForTimeout(300);
x=await p.evaluate(()=>extraGet()); ok(!x.flight&&!x.next,'delete trip clears flight');
ns=await p.evaluate(()=>window.__NS.filter(s=>s.ids.includes(7501)).pop()); ok(ns&&ns.l.length===0,'flight notifs cancelled');
// ---- fraze
const pz=await p.evaluate(()=>({jp:(pzHTML('JP').match(/<dt>/g)||[]).length, rs:pzHTML('RS'), us:pzHTML('US'), sa:(pzHTML('SA').match(/<dt>/g)||[]).length, xx:pzHTML('AQ')}));
if(L==='sr') ok(pz.jp===9&&pz.rs===''&&pz.us!==''&&pz.sa===8,'phrases sr '+JSON.stringify({jp:pz.jp,rs:pz.rs.length,us:pz.us.length,sa:pz.sa}));
else ok(pz.jp===9&&pz.rs!==''&&pz.us===''&&pz.sa===8,'phrases en '+JSON.stringify({jp:pz.jp,rs:pz.rs.length,us:pz.us.length,sa:pz.sa}));
const cover=await p.evaluate(()=>COUNTRIES.filter(c=>!PZ_OF[c.code]).map(c=>c.code).join(' ')); console.log('no phrases for:',cover);
const bad=await p.evaluate(()=>Object.keys(PZ_OF).filter(c=>!BY_CODE[c])); ok(!bad.length,'all mapped codes exist '+bad);
await p.evaluate(()=>gotoCountry('JP')); await p.waitForTimeout(500);
ok(await p.$('details.pz')!==null,'country card has phrases');
await p.click('details.pz summary'); await p.waitForTimeout(200);
const txt=await p.textContent('details.pz'); ok(/こんにちは/.test(txt)&&(L==='sr'?/Konničiva/:/Konnichiwa/).test(txt),'JP phrases text');
// i18n ključevi
const miss=await p.evaluate(()=>{const ks=['flTitle','flNone','flNo','flNoPh','flDate','flTime','flText','flCheck','flStatus','flDel','flSet','flBad','flOn','flPast','flCkT','flCkB','flGoT','flGoB','pzTitle','pzHint','pz_hi','pz_thx','pz_pls','pz_yes','pz_no','pz_sorry','pz_much','pz_wc','pz_cheers','spShare','spTitle','spMsg','spInT','spInTn','spInDays','spInFl','spReplace','spPast','spImport','spNo','spDone','spBad','spCopied'];return ks.filter(k=>t(k)===k||!t(k));});
ok(!miss.length,'i18n '+miss);
await p.screenshot({path:path.join(OUT,'f58-'+L+'.png')});
console.log('errs',errs); ok(!errs.length,'no errors'); await b.close();})();
