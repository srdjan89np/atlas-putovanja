// Znamenitosti u planu puta: ručni unos, pretraga (Photon, lažni odgovor), kategorije, dan, posećeno, mapa, deljenje i prenos u Dnevnik.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
const FEAT={features:[
 {geometry:{coordinates:[139.7766,35.7188]},properties:{name:'Tokyo National Museum',osm_key:'tourism',osm_value:'museum',city:'Tokyo',country:'Japan',countrycode:'JP'}},
 {geometry:{coordinates:[139.7528,35.6852]},properties:{name:'Imperial Palace',osm_key:'historic',osm_value:'castle',city:'Tokyo',country:'Japan',countrycode:'JP'}},
 {geometry:{coordinates:[-0.1276,51.5072]},properties:{name:'Museum elsewhere',osm_key:'tourism',osm_value:'museum',city:'London',country:'UK',countrycode:'GB'}}]};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/photon|Failed to load resource/.test(m.text()))errs.push(m.text())});
let calls=[], fail=false;
await p.route(/photon\.komoot\.io/,r=>{calls.push(r.request().url()); if(fail) return r.abort(); r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(FEAT)});});
await p.evaluate(()=>{localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify({next:{code:'JP',date:'2027-03-20'},plan:{days:['Dolazak','Grad','Izlet']}}));localStorage.setItem('atlas-sec-places','1');});
await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>{window.__T=[];window.toast=(m)=>window.__T.push(m);setPage('plan');planSheetOpen('places');});await p.waitForTimeout(300);
ok(await p.$('[data-sec=places]')!==null,'section shown');
const sum=await p.textContent('[data-sec=places] summary');
ok(L==='sr'?/Znamenitosti/.test(sum):/Places to visit/.test(sum),'title: '+sum.trim());
// ručni unos sa vrstom i danom
await p.fill('[data-pc-form] [name=n]','Ichiran ramen'); await p.selectOption('[data-pc-form] [name=c]','food'); await p.selectOption('[data-pc-form] [name=d]','2');
await p.click('.pcadd [type=submit]'); await p.waitForTimeout(300);
let x=await p.evaluate(()=>extraGet());
ok(x.places&&x.places.length===1&&x.places[0].n==='Ichiran ramen'&&x.places[0].c==='food'&&x.places[0].d===2&&x.places[0].lat==null,'manual add '+JSON.stringify(x.places));
ok(await p.inputValue('[data-pc-form] [name=n]')==='','name cleared after add');
ok(await p.evaluate(()=>document.activeElement&&document.activeElement.name==='n'),'focus back on name');
// prazno ime i duplikat
await p.click('.pcadd [type=submit]'); await p.waitForTimeout(200);
ok((await p.textContent('.pcmsg')).length>3,'empty name message');
await p.fill('[data-pc-form] [name=n]','ichiran  RAMEN'); await p.click('.pcadd [type=submit]'); await p.waitForTimeout(200);
ok((await p.evaluate(()=>extraGet().places.length))===1&&(await p.evaluate(()=>window.__T)).length>0,'duplicate rejected');
// pretraga: rezultati samo iz Japana, vrsta iz OSM oznake
await p.fill('[data-pc-form] [name=n]','museum'); await p.click('[data-pc=search]'); await p.waitForTimeout(600);
ok(calls.length===1&&/q=museum/.test(calls[0])&&/lat=/.test(calls[0]),'photon called with bias: '+calls[0]);
const res=await p.$$eval('[data-pc=pick]',bs=>bs.map(b=>b.textContent.trim()));
ok(res.length===2&&!res.some(r=>/elsewhere/.test(r)),'results filtered to JP: '+res.join(' | '));
await p.click('[data-pc=pick][data-j="1"]'); await p.waitForTimeout(200);
ok(await p.inputValue('[data-pc-form] [name=n]')==='Imperial Palace'&&await p.inputValue('[data-pc-form] [name=c]')==='sight','pick fills name + category (castle -> sight)');
ok(await p.$('.pcpick')!==null,'location shown');
await p.click('.pcadd [type=submit]'); await p.waitForTimeout(300);
await p.fill('[data-pc-form] [name=n]','Tokyo National'); await p.click('[data-pc=search]'); await p.waitForTimeout(500); await p.click('[data-pc=pick][data-j="0"]'); await p.waitForTimeout(150);
await p.selectOption('[data-pc-form] [name=d]','2'); await p.click('.pcadd [type=submit]'); await p.waitForTimeout(300);
x=await p.evaluate(()=>extraGet());
ok(x.places.length===3&&x.places[1].lat===35.6852&&x.places[1].c==='sight'&&x.places[2].c==='museum'&&x.places[2].d===2&&/Tokyo/.test(x.places[2].a),'search adds with coords '+JSON.stringify(x.places.slice(1)));
// mapa i linkovi
ok(await p.$('.pcmap svg')!==null,'mini map with 2+ located places');
const links=await p.$$eval('.pc-map',a=>a.map(x=>x.href));
ok(links.length===2&&links.every(h=>/google\.com\/maps\/search\/\?api=1&query=35\./.test(h)),'map links '+links[0]);
// posećeno + filter
await p.click('[data-pc=tog][data-i="0"]'); await p.waitForTimeout(200);
x=await p.evaluate(()=>extraGet()); ok(x.places[0].v===true,'toggle visited');
ok(/1 \/ 3/.test(await p.textContent('[data-sec=places] summary')),'summary 1 / 3');
ok(await p.getAttribute('[data-pc=tog][data-i="0"]','aria-checked')==='true','aria-checked true');
await p.click('[data-pc=f][data-k=museum]'); await p.waitForTimeout(200);
ok((await p.$$('.pclist li')).length===1,'filter museum -> 1');
await p.click('[data-pc=f][data-k=""]'); await p.waitForTimeout(200);
ok((await p.$$('.pclist li')).length===3,'filter all -> 3');
// greška mreže
fail=true; await p.fill('[data-pc-form] [name=n]','Shibuya'); await p.click('[data-pc=search]'); await p.waitForTimeout(600);
ok(/internet/.test(await p.textContent('.pcmsg')),'offline message'); fail=false;
// deljenje plana nosi mesta
const code=await p.evaluate(()=>planCode()); const rd=await p.evaluate(c=>readPlan(c),code);
ok(rd&&rd.z.length===3&&rd.z[1].lat===35.6852&&!rd.z[0].v,'share roundtrip places (no visited flag)');
// brisanje
await p.click('[data-pc=del][data-i="2"]'); await p.waitForTimeout(200);
ok((await p.evaluate(()=>extraGet().places.length))===2,'delete');
// izbor preuzetog iz deljenja u drugu zemlju briše stara mesta
// putovanje gotovo: posećena mesta idu u belešku u Dnevniku
const pre=await p.evaluate(()=>tripFromPlan(extraGet()));
ok(pre.note&&(L==='sr'?/Posećena mesta: Ichiran ramen/:/Places visited: Ichiran ramen/).test(pre.note)&&!/Imperial/.test(pre.note),'note has visited places: '+JSON.stringify(pre.note));
// normalizacija: loši podaci
const nx=await p.evaluate(()=>normExtra({next:{code:'JP',date:'2027-03-20'},places:[{n:'  A  b ',c:'zzz',d:99,lat:200,lon:5},{n:''},{n:'X',lat:0,lon:0},null]}).places);
ok(nx.length===2&&nx[0].n==='A b'&&nx[0].c==='other'&&!nx[0].d&&nx[0].lat==null&&nx[1].lat==null,'normalize '+JSON.stringify(nx));
// brisanje putovanja briše mesta
await p.evaluate(()=>planSheetClose());await p.click('[data-nx=del]'); await p.waitForTimeout(300);
ok(!(await p.evaluate(()=>extraGet().places)),'delete trip clears places');
// mali ekran: bez horizontalnog skrola
await p.evaluate(()=>{localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify({next:{code:'JP',date:'2027-03-20'},plan:{days:['a','b']},places:[{n:'Veoma dugačak naziv mesta koje ima mnogo reči u sebi',c:'museum',d:1,lat:35.7,lon:139.7,a:'Tokyo, Japan'},{n:'B',c:'food',lat:35.6,lon:139.8}]}));renderPlan();});
await p.setViewportSize({width:280,height:640}); await p.waitForTimeout(300);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
ok(ov<=0,'no overflow at 280px ('+ov+')');
await p.evaluate(()=>{renderPlan();planSheetOpen('places');});await p.waitForTimeout(300);await p.screenshot({path:path.join(OUT,'znamenitosti-'+L+'.png')});
ok(errs.length===0,'no errors '+errs.join(' | '));
await b.close();})();
