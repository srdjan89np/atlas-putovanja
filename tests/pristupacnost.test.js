// Pristupačnost: svako vidljivo dugme i link ima naziv za čitač ekrana, slike imaju alt,
// polja za unos imaju oznaku.
const {open,ok,watch}=require('./harness.js');
const L=process.argv[2]||'sr';
(async()=>{const {b,p}=await open(1,1,L);const errs=watch(p);
for(const pg of ['home','journal','plan','quiz','ach']){
 await p.evaluate(pg=>{setPage(pg);scrollTo(0,0)},pg);await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden],details:not([open])>*:not(summary)');};
  const name=e=>(e.getAttribute('aria-label')||e.getAttribute('title')||e.innerText||e.textContent||'').trim()||(e.getAttribute('aria-labelledby')&&document.getElementById(e.getAttribute('aria-labelledby'))?.textContent.trim());
  const noname=[...document.querySelectorAll('button,a[href],[role=button]')].filter(vis).filter(e=>!name(e)&&!e.closest('.adbar')).map(e=>e.tagName+'#'+e.id+'.'+String(e.className).split(' ')[0]);
  const noalt=[...document.querySelectorAll('img')].filter(vis).filter(i=>!i.hasAttribute('alt')).map(i=>i.src.slice(-30));
  const nolab=[...document.querySelectorAll('input:not([type=hidden]):not([type=file]),select,textarea')].filter(vis).filter(e=>!(e.labels&&e.labels.length)&&!e.getAttribute('aria-label')&&!e.getAttribute('title')&&!e.getAttribute('placeholder')).map(e=>e.tagName+'#'+e.id);
  return {noname:[...new Set(noname)].slice(0,6),noalt:noalt.slice(0,4),nolab:[...new Set(nolab)].slice(0,6)};});
 ok(!r.noname.length,pg+': dugmad i linkovi imaju naziv '+r.noname.join(' '));
 ok(!r.noalt.length,pg+': slike imaju alt '+r.noalt.join(' '));
 ok(!r.nolab.length,pg+': polja imaju oznaku '+r.nolab.join(' '));
}
ok(!errs.length,'bez grešaka u stranici '+errs.slice(0,3));await b.close();})();
