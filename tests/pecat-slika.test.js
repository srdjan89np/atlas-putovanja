// Pečat za deljenje sa istaknutom slikom putovanja; meni „Podeli“ ceo vidljiv; ruta nije na mapi.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=400;c.height=300;const g=c.getContext('2d');g.fillStyle='#d03030';g.fillRect(0,0,400,300);const blob=await new Promise(r=>c.toBlob(r,'image/jpeg'));await idbDo('readwrite',st=>st.put(blob,'p1234567890abc'));
 for(const k in marks) delete marks[k];marks.AT='been';setNotes({AT:{trips:[{year:'2026',cities:'Beč',note:'Rad iz Beča.',ph:['p1234567890abc']}]}});lsSet();setPage('journal');renderJournal();});
await p.waitForTimeout(400);await p.click('button.stamp[data-jopen="AT:0"]');await p.waitForTimeout(1200);
const px=await p.evaluate(()=>{const d=document.getElementById('stampPrev').getContext('2d').getImageData(20,20,1,1).data;return [d[0],d[1],d[2]];});
ok(px[0]>px[2]+40,'cover photo in background '+px);
await (await p.$('#stampDlg .onb-card')).screenshot({path:path.join(OUT,'pecat-slika-'+L+'.png')});
await p.evaluate(()=>{window.__f=null;downloads={save:async o=>{window.__f=o.data;return {status:'saved'};}};});
await p.click('#stampShare');await p.waitForTimeout(1500);
const sz=await p.evaluate(async()=>{const b=window.__f;if(!b)return 0;const im=await createImageBitmap(b);const c=new OffscreenCanvas(im.width,im.height);const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(20,20,1,1).data;return d[0]-d[2];});
ok(sz>40,'shared image has photo');
await p.keyboard.press('Escape');
// ruta nije na mapi
await p.evaluate(()=>{marks.IT='been';setNotes({IT:{trips:[{year:'2025',cities:'Rim, Firenca, Venecija'}]}});lsSet();setPage('home');render();});await p.waitForTimeout(500);
ok(await p.$$eval('#map .city-route',x=>x.length)===0 && await p.$$eval('#map circle.city',x=>x.length)>=3,'no route lines on map, cities stay');
// meni Podeli: ceo vidljiv
await p.setViewportSize({width:360,height:640});await p.evaluate(()=>{const b=document.getElementById('shareBtn');window.scrollTo(0,b.getBoundingClientRect().top+scrollY-120);});await p.waitForTimeout(200);
await p.click('#shareBtn');await p.waitForTimeout(300);
const r=await p.evaluate(()=>{const r=document.getElementById('shareMenu').getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom),innerHeight];});
ok(r[0]>=0&&r[1]<=r[2],'share menu fully visible '+r);
ok(errs.length===0,'no errors '+errs.join('|'));await b.close();})();
