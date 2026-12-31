// Zajednički plan: napravi, pozovi, pridruži se, izmene idu svima, najviše 10, napusti i prestani da deliš (lažni Firestore).
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
const DB={};let calls=[];
const val=v=>v.stringValue!==undefined?v.stringValue:v.integerValue!==undefined?v.integerValue:v.arrayValue?(v.arrayValue.values||[]).map(val):v.mapValue?Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,val(x)])):null;
const enc=o=>({fields:{owner:{stringValue:o.owner},members:{arrayValue:{values:o.members.map(u=>({stringValue:u}))}},names:{mapValue:{fields:Object.fromEntries(Object.entries(o.names).map(([k,v])=>[k,{stringValue:v}]))}},data:{stringValue:o.data},updated:{integerValue:String(o.updated)},by:{stringValue:o.by||''}}});
async function fs(route){const r=route.request(),u=new URL(r.url()),m=r.method();calls.push(m+' '+u.pathname.split('/documents')[1]);
  const body=r.postData()?JSON.parse(r.postData()):null;const j=(s,o)=>route.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o||{})});
  if(u.pathname.endsWith('documents:commit')){const w=body.writes[0],id=w.update.name.split('/').pop(),d=DB[id];if(!d)return j(404);
    const uid=w.updateTransforms[0].appendMissingElements.values[0].stringValue;if(!d.members.includes(uid)){if(d.members.length>=10)return j(403);d.members.push(uid);}
    Object.assign(d.names,val(w.update.fields.names));d.updated=+val(w.update.fields.updated);return j(200,{});}
  const id=u.pathname.split('/trips')[1]?.replace(/^\//,'');
  if(m==='POST'){const nid=u.searchParams.get('documentId');const f=body.fields;DB[nid]={owner:val(f.owner),members:val(f.members),names:val(f.names),data:val(f.data),updated:+val(f.updated),by:val(f.by)};return j(200,enc(DB[nid]));}
  const d=DB[id];if(!d)return j(404);
  if(m==='GET')return j(200,enc(d));
  if(m==='DELETE'){delete DB[id];return j(200,{});}
  if(m==='PATCH'){const f=body.fields;for(const k of u.searchParams.getAll('updateMask.fieldPaths')){const v=val(f[k]);d[k]=k==='updated'?+v:v;}return j(200,enc(d));}
  return j(400);}
async function user(uid,first,extra){const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(/firestore\.googleapis\.com/,fs);
  await p.evaluate(([uid,first,ex])=>{window.__nativeAuth={token:async()=>'tok-'+uid,signIn:async()=>({uid}),signOut:async()=>{}};acc={uid,first,email:''};window.__sent=[];window.__nativeShareText=async t=>{window.__sent.push(t)};window.__T=[];const ot=toast;window.toast=(m,e)=>{window.__T.push(m);};
    localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify(ex));setPage('plan');renderPlan();},[uid,first,extra]);
  await p.waitForTimeout(300);return {b,p,errs};}
(async()=>{
const A=await user('U1','Srđan',{next:{code:'JP',date:'2027-03-20'},plan:{days:['Dolazak','Grad']},places:[{n:'Ichiran ramen',c:'food',d:1}],docs:{pass:'2030-01-01'}});
ok(await A.p.$('[data-sh=create]')!==null,'create button when logged in');
await A.p.click('[data-sh=hide]');await A.p.waitForTimeout(150);ok(await A.p.$('[data-sh=create]')===null,'remove hides card');
await A.p.evaluate(()=>{localStorage.removeItem('atlas-sh-hide');renderPlan();});await A.p.waitForTimeout(150);
await A.p.click('[data-sh=create]');await A.p.waitForTimeout(600);
const id=Object.keys(DB)[0];
ok(id&&id.length===20&&DB[id].owner==='U1'&&DB[id].members.join()==='U1','doc created');
const sd=JSON.parse(DB[id].data);ok(sd.next.code==='JP'&&sd.plan.days.length===2&&sd.places.length===1&&!sd.docs,'shares plan, not personal docs');
const inv=await A.p.evaluate(()=>window.__sent[0]||'');ok(inv.includes('https://atlas-putovanja.web.app/t/#'+id),'invite text '+inv.slice(0,90));
ok(await A.p.$('.shcard.on')!==null,'shared card on');
// izmena kod vlasnika ide u bazu
await A.p.evaluate(()=>{const x=extraGet();x.plan.days[1]='Grad i muzeji';extraSet(x);});await A.p.waitForTimeout(2600);
ok(JSON.parse(DB[id].data).plan.days[1]==='Grad i muzeji','owner change pushed');
// saputnik: poziv bez naloga
const B=await user('U2','Ana',{next:{code:'IT',date:'2027-06-01'}});
await B.p.evaluate(()=>{acc={};});
await B.p.evaluate(u=>openFriendLink(u),'https://atlas-putovanja.web.app/t/#'+id);await B.p.waitForTimeout(500);
ok(await B.p.$('.shinv [data-sh=login]')!==null,'invite asks to sign in');
await B.p.evaluate(()=>{acc={uid:'U2',first:'Ana',email:''};renderPlan();});await B.p.waitForTimeout(200);
ok(/zamenjen|replaced/.test(await B.p.textContent('.shinv')),'warns plan will be replaced');
await B.p.click('[data-sh=join]');await B.p.waitForTimeout(900);
ok(DB[id].members.join()==='U1,U2'&&DB[id].names.U2==='Ana','joined');
const bx=await B.p.evaluate(()=>extraGet());
ok(bx.next.code==='JP'&&bx.plan.days[1]==='Grad i muzeji'&&bx.shared.id===id&&bx.shared.role==='member','member got the plan');
ok(/Srđan/.test(await B.p.textContent('.shcard.on'))&&/Ana/.test(await B.p.textContent('.shcard.on')),'names listed');
// izmena kod saputnika stiže vlasniku
await B.p.evaluate(()=>{const x=extraGet();x.places.push({n:'Senso-ji',c:'sight',d:2});extraSet(x);});await B.p.waitForTimeout(2600);
await A.p.evaluate(()=>shPull(false));await A.p.waitForTimeout(500);
const ax=await A.p.evaluate(()=>extraGet());ok(ax.places.length===2&&ax.places[1].n==='Senso-ji'&&ax.docs&&ax.docs.pass,'owner receives buddy change, keeps own docs');
ok((await A.p.evaluate(()=>window.__T.join('|'))).includes('Ana'),'toast names who changed');
// link iz aplikacije (atlasputovanja://t/...)
ok(await A.p.evaluate(u=>{const r=shOpenInvite(u);shUi.invite=null;return r;},'atlasputovanja://t/'+id),'custom scheme link');
// najviše 10
for(let k=3;k<=10;k++) DB[id].members.push('U'+k);
const C=await user('U11','Pera',{});
await C.p.evaluate(u=>openFriendLink(u),'https://atlas-putovanja.web.app/t/#'+id);await C.p.waitForTimeout(300);
await C.p.click('[data-sh=join]');await C.p.waitForTimeout(700);
ok(DB[id].members.length===10&&/10/.test(await C.p.textContent('.shinv')),'full at 10');
DB[id].members=DB[id].members.slice(0,2);
// saputnik napušta
await B.p.click('[data-sh=leave]');await B.p.waitForTimeout(150);await B.p.click('[data-sh=leaveok]');await B.p.waitForTimeout(800);
ok(DB[id].members.join()==='U1'&&!(await B.p.evaluate(()=>extraGet().shared))&&(await B.p.evaluate(()=>extraGet().next.code))==='JP','member leaves, keeps copy');
// vlasnik prestaje da deli
await A.p.click('[data-sh=leave]');await A.p.waitForTimeout(150);ok(await A.p.$('[data-sh=invite]')===null,'confirm hides invite');await A.p.click('[data-sh=leaveok]');await A.p.waitForTimeout(800);
ok(!DB[id]&&!(await A.p.evaluate(()=>extraGet().shared)),'owner stops sharing (doc deleted)');ok(/isključen|Sharing is off/.test(await A.p.evaluate(()=>window.__T.join('|'))),'owner stop message');{const h=await A.p.evaluate(()=>{const e=document.querySelector('.shcard');return (e?e.outerHTML:'none').slice(0,300)+' next:'+!!extraGet().next+' hide:'+localStorage.getItem('atlas-sh-hide')});ok(await A.p.$('[data-sh=invite]')===null&&await A.p.$('[data-sh=create]')!==null,'after stop: create, no invite '+h);}
// odjava dok je plan uključen: poruka da se prijavi, bez slanja
await A.p.evaluate(()=>{const x=extraGet();x.shared={id:'Ab3dEf6hIj9kLm2nOp5q',role:'owner',owner:'U1',upd:1,members:['U1','U2'],names:{U1:'S',U2:'A'}};localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify(x));acc={};renderPlan();});await A.p.waitForTimeout(200);
ok(await A.p.$('.shcard:not(.on) [data-sh=login]')!==null && await A.p.$('.shcard.on')===null,'signed out with shared plan: sign-in card');
await A.p.evaluate(()=>{const x=extraGet();delete x.shared;localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify(x));});
// bez naloga: poruka da se prijavi
await A.p.evaluate(()=>{acc={};renderPlan();});await A.p.waitForTimeout(200);
ok(await A.p.$('.shcard [data-sh=login]')!==null,'logged out: sign-in hint');
await A.p.evaluate(()=>{acc={uid:'U1',first:'Srđan'};setMeTab('set');setPage('ach');accRender();});await A.p.waitForTimeout(300);
ok(await A.p.$('#acc .acc-new')!==null,'account box tells about shared plan');
await A.p.evaluate(()=>{setPage('plan');renderPlan();});await A.p.$eval('.shcard',e=>e.scrollIntoView());await (await A.p.$('.shcard')).screenshot({path:path.join(OUT,'zajednicki-'+L+'.png')});
for(const [n,u] of [['A',A],['B',B],['C',C]]) ok(u.errs.length===0,n+' no errors '+u.errs.join(' | '));
await A.b.close();await B.b.close();await C.b.close();})();
