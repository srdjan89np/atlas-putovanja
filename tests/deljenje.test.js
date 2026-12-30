// Deljenje: plan po danima + znamenitosti kao tekst i na web stranici bez aplikacije; mapa kroz godine kao slika.
const {open,OUT}=require('./harness.js');const path=require('path');const fs=require('fs');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.evaluate(()=>{localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify({next:{code:'JP',date:'2027-03-20'},plan:{days:['Dolazak, Šinjuku','Grad','']},places:[
 {n:'Ichiran ramen',c:'food',d:1,lat:35.69,lon:139.70},{n:'Imperial Palace',c:'sight',d:2,v:true},{n:'Senso-ji',c:'sight',d:3},{n:'Ghibli Museum',c:'museum',lat:35.6962,lon:139.5704,a:'Mitaka, Japan'}]}));localStorage.setItem('atlas-sec-days','1');});
await p.reload();await p.waitForTimeout(1500);await p.evaluate(()=>setPage('plan'));await p.waitForTimeout(300);
// znamenitosti ispod dana
const d1=await p.$$eval('.pday',ds=>ds.map(d=>[...d.querySelectorAll('.pdpl li')].map(l=>l.textContent.trim())));
ok(d1.length===3&&/Ichiran/.test(d1[0][0])&&/Imperial/.test(d1[1][0])&&/Senso/.test(d1[2][0]),'places under days '+JSON.stringify(d1));
ok(await p.$eval('.pday:nth-of-type(2) .pdpl li',l=>l.classList.contains('ok')),'visited place struck in day');
// tekst za deljenje
const txt=await p.evaluate(async()=>{const x=extraGet();return planText(x,BY_CODE[x.next.code],CMP_URL+await planCode());});
const lines=txt.split('\n');
ok(L==='sr'?/^Planiram put: .* Japan, /.test(lines[0]):/^I’m planning a trip: .* Japan, /.test(lines[0]),'head: '+lines[0]);
ok((L==='sr'?/Dan 1 \(.*\): Dolazak, Šinjuku · 🍽 Ichiran ramen/:/Day 1 \(.*\): Dolazak, Šinjuku · 🍽 Ichiran ramen/).test(txt),'day 1 line');
ok((L==='sr'?/Dan 3 \(.*\): 🏛 Senso-ji/:/Day 3 \(.*\): 🏛 Senso-ji/).test(txt),'empty day text with place');
ok(/🖼 Ghibli Museum \(Mitaka, Japan\)/.test(txt),'free place listed');
ok(/https:\/\/srdjan89np\.github\.io\/atlas-putovanja\/c\/#AT1\./.test(lines[lines.length-1]),'link last');
// deljenje šalje taj tekst
const sent=await p.evaluate(async()=>{let got=null;window.__nativeShareText=async(t)=>{got=t;};await sharePlan();delete window.__nativeShareText;return got;});
ok(sent===txt,'sharePlan sends readable text');
// brisanje poslednjeg dana skida dan sa mesta
await p.click('[data-pl=rm]');await p.waitForTimeout(200);
const pl=await p.evaluate(()=>extraGet().places.map(x=>x.d||0));
ok(pl.join()==='1,2,0,0','remove day clears day on places '+pl.join());
// web stranica za prijatelja bez aplikacije
const code=await p.evaluate(()=>planCode());
const html=fs.readFileSync(path.join(__dirname,'..','docs','c','index.html'),'utf8');
const w=await b.newContext({locale:L==='sr'?'sr-Latn-RS':'en-GB',userAgent:'Mozilla/5.0 (X11; Linux x86_64) Chrome/130'});
await w.route(/^https?:\/\/(?!srdjan89np\.github\.io)/,r=>r.abort());
await w.route(/srdjan89np\.github\.io\/atlas-putovanja\/c\//,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
await w.route(/srdjan89np\.github\.io\/atlas-putovanja\/img\//,r=>r.fulfill({status:404,body:''}));
const wp=await w.newPage();const werr=[];wp.on('pageerror',e=>werr.push(e.message));
await wp.goto('https://srdjan89np.github.io/atlas-putovanja/c/#'+code);await wp.waitForTimeout(800);
const pt=await wp.$eval('#plan',e=>e.hidden?'':e.innerText);
ok(/Japan/.test(pt)&&/Ichiran ramen/.test(pt)&&/Imperial Palace/.test(pt)&&/Ghibli Museum/.test(pt)&&/Senso-ji/.test(pt),'web page shows plan: '+pt.replace(/\n/g,' | ').slice(0,200));
ok((L==='sr'?/Plan po danima/:/Day by day/).test(pt)&&(L==='sr'?/Dan 1/:/Day 1/).test(pt),'web page day headers');
const ml=await wp.$$eval('#plan a',a=>a.map(x=>x.href));
ok(ml.length===2&&ml.every(h=>/google\.com\/maps\/search/.test(h)),'web map links '+ml.length);
ok(werr.length===0,'web no errors '+werr.join('|'));
// XSS: naziv sa HTML-om ostaje tekst
await p.evaluate(()=>{const x=extraGet();x.places.push({n:'<img src=x onerror=alert(1)>',c:'other'});extraSet(x);});
const code2=await p.evaluate(()=>planCode());await wp.goto('about:blank');await wp.goto('https://srdjan89np.github.io/atlas-putovanja/c/#'+code2);await wp.waitForTimeout(600);
ok(await wp.$('#plan img')===null&&/<img src=x/.test(await wp.$eval('#plan',e=>e.innerText)),'web escapes names');
await wp.screenshot({path:path.join(OUT,'plan-web-'+L+'.png'),fullPage:true});await w.close();
// mapa kroz godine: slika
await p.evaluate(()=>{const n={};n.GR={trips:[{year:'2012',cities:'Atina'}]};n.IT={trips:[{year:'2015'}]};n.FR={trips:[{year:'2015'}]};n.JP={trips:[{year:'2019'}]};n.EG={trips:[{year:'2024'}]};
 for(const c of Object.keys(n)) marks[c]='been'; setNotes(n); lsSet(); localStorage.setItem('atlas-sec-st-tl','1'); setPage('me'); renderAch();});
await p.waitForTimeout(500);
const hasBtn=await p.evaluate(()=>!!document.querySelector('[data-tlshare]'));
ok(hasBtn,'share button in map through the years');
const shot=await p.evaluate(async()=>{let got=null;const old=downloads.save;downloads.save=async o=>{got=o;return {status:'saved'};};await tlShare();downloads.save=old;
 if(!got) return null; const u=URL.createObjectURL(got.data); const im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=u;});
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);return {name:got.filename,type:got.data.type,w:im.width,h:im.height,url:c.toDataURL('image/png')};});
ok(shot&&shot.type==='image/png'&&shot.w===1080&&shot.h===1350&&/\.png$/.test(shot.name),'tl image 1080x1350 '+(shot&&shot.name));
if(shot) fs.writeFileSync(path.join(OUT,'mapa-kroz-godine-'+L+'.png'),Buffer.from(shot.url.split(',')[1],'base64'));
ok(await p.evaluate(()=>JSON.stringify(tlPick(2012,2026))==='[2012,2015,2018,2020,2023,2026]'&&JSON.stringify(tlPick(2020,2022))==='[2020,2021,2022]'),'year pick');
ok(errs.length===0,'no errors '+errs.join(' | '));
await b.close();})();
