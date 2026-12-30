// Dostignuća: nivo, filteri, medalje (bronza/srebro/zlato), napredak; slike u svetloj i tamnoj temi.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{for(const [th,w] of [['dark',360],['light',320]]){const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewportSize({width:w,height:900});
await p.evaluate(th=>{document.documentElement.dataset.theme=th;setPage('ach');if(typeof setMeTab==='function')setMeTab('ach');renderAch();},th);await p.waitForTimeout(500);
const n=await p.$$eval('.badge',x=>x.length);ok(n===14,'14 medals');
const lv=await p.textContent('#achLvl');ok(/(Nivo|Level) \d+/.test(lv),'level '+lv.slice(0,60));
ok(await p.$$eval('.badge.on',x=>x.length)>0 && await p.$$eval('.badge.m-g,.badge.m-s,.badge.m-b',x=>x.length)>0,'metals shown');
const ov=await p.evaluate(()=>[...document.querySelectorAll('.badge, .achlvl, .achf')].filter(e=>e.scrollWidth>e.clientWidth+1).length);ok(ov===0,'no overflow');
const el=await p.$('[data-mt=ach]');await el.scrollIntoViewIfNeeded();await el.screenshot({path:path.join(OUT,`dostignuca-${L}-${th}.png`)});
await p.click('[data-achf=q]');await p.waitForTimeout(200);ok(await p.$$eval('.badge',x=>x.length)===2,'quiz filter');
ok(await p.getAttribute('[data-achf=q]','aria-pressed')==='true','filter pressed');
await p.click('[data-achf=all]');
// oblačić sa objašnjenjem
await p.click('.badge[data-achtip="3"]');await p.waitForTimeout(200);
ok(await p.isVisible('#achTip')&&/50/.test(await p.textContent('#achTip')),'tooltip explains medal');
const tb=await p.evaluate(()=>{const r=document.getElementById('achTip').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;});ok(tb,'tooltip inside screen');
if(w===320) await (await p.$('[data-mt=ach]')).screenshot({path:path.join(OUT,`dostignuca-tip-${L}.png`)});
await p.click('#achLvl');await p.waitForTimeout(150);ok(!(await p.isVisible('#achTip')),'click outside closes');
await p.click('[data-achtip=lv]');await p.waitForTimeout(150);ok(/20/.test(await p.textContent('#achTip')),'level info');
await p.keyboard.press('Escape');ok(!(await p.isVisible('#achTip')),'escape closes');
ok(errs.length===0,'no errors '+errs.join('|'));await b.close();}})();
