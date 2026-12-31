// Tastatura: kad se otvori (manja visina prozora dok je polje u fokusu) skrivaju se reklama, donja navigacija i
// opisni delovi prozora; lista država i forme ostaju vidljivi. Posle zatvaranja tastature sve se vraća.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.evaluate(()=>{for(const st of document.querySelectorAll('style'))if(/--ad-h:0px!important/.test(st.textContent)&&!/html.kb/.test(st.textContent))st.textContent=st.textContent.replace(':root{--ad-h:0px!important}','');window.__kb=[];window.addEventListener('atlaskb',e=>__kb.push(e.detail));document.documentElement.style.setProperty('--ad-h','60px');});
// 1) Brzo označi (qp) sa pretragom
await p.evaluate(()=>openQp());await p.waitForTimeout(300);
ok(!(await p.evaluate(()=>document.documentElement.classList.contains('kb'))),'no kb before resize');
await p.setViewportSize({width:390,height:470});await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.documentElement.classList.contains('kb')),'kb on after keyboard');
ok((await p.evaluate(()=>__kb)).join()==='true','event atlaskb true');
const g=await p.evaluate(()=>{const r=document.getElementById('qpGrid').getBoundingClientRect();const q=document.getElementById('qp').getBoundingClientRect();return {gh:r.height,qb:q.bottom,vh:innerHeight,p:getComputedStyle(document.querySelector('.qp-top p')).display,bn:getComputedStyle(document.querySelector('.bnav')).display};});
ok(g.gh>=150,'country list visible '+g.gh);ok(g.qb===g.vh,'qp reaches bottom (no ad gap) '+g.qb+'/'+g.vh);ok(g.p==='none'&&g.bn==='none','description and nav hidden');
await p.fill('#qpQ','Is');await p.waitForTimeout(200);
await p.screenshot({path:path.join(OUT,'tastatura-qp-'+L+'.png')});
await p.evaluate(()=>document.activeElement.blur());await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);
ok(!(await p.evaluate(()=>document.documentElement.classList.contains('kb'))),'kb off after close');
ok((await p.evaluate(()=>__kb)).join()==='true,false','event atlaskb false');
ok(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--ad-h').trim())==='60px','ad height back');
// zatvaranje tastature dugmetom Nazad dok polje ostaje u fokusu
await p.focus('#qpQ');await p.setViewportSize({width:390,height:470});await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.documentElement.classList.contains('kb')),'kb on again');
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);
ok(!(await p.evaluate(()=>document.documentElement.classList.contains('kb'))),'kb off when keyboard hidden, focus kept');
await p.evaluate(()=>{document.getElementById('qpClose').click();});await p.waitForTimeout(200);
// prelazak sa polja na polje ne trepće
// 2) Plan: znamenitosti
await p.evaluate(()=>{const x=extraGet();x.next={code:'JP',date:'2027-03-20'};localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify(x));setPage('plan');renderPlan();planSheetOpen('places');});await p.waitForTimeout(300);
await p.focus('[data-pc-form] [name=n]');await p.setViewportSize({width:390,height:470});await p.waitForTimeout(400);
const n0=await p.evaluate(()=>__kb.length);
await p.focus('[data-pc-form] [name=o]');await p.waitForTimeout(400);
ok(await p.evaluate(()=>__kb.length)===n0&&await p.evaluate(()=>document.documentElement.classList.contains('kb')),'switching fields keeps kb');
const f=await p.evaluate(()=>{const a=document.activeElement.getBoundingClientRect(),s=document.querySelector('#planSheet .psh').getBoundingClientRect();return {at:a.top,ab:a.bottom,sb:s.bottom,vh:innerHeight};});
ok(f.ab<=f.vh&&f.at>=0&&f.sb<=f.vh,'focused field inside screen '+JSON.stringify(f));
await p.screenshot({path:path.join(OUT,'tastatura-plan-'+L+'.png')});
await p.evaluate(()=>document.activeElement.blur());await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);
const sb=await p.evaluate(()=>document.querySelector('#planSheet').getBoundingClientRect().bottom);
ok(sb===844-60,'sheet stops above ad '+sb);
ok(!errs.length,'no errors '+errs.join(' | '));
await b.close();})();
