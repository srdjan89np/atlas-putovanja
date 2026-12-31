// Avio karte: pločica u Planu, lista ponuda, linija kod države sa liste želja; podaci sa Firebase Hosting-a (lažni odgovor).
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
const D={origin:'BEG',cur:'EUR',updated:new Date().toISOString(),deals:{
 JP:[{cc:'JP',iata:'TYO',city:'Tokyo',price:612,dep:'2027-03-02',ret:'2027-03-14',tr:1,url:'https://www.aviasales.com/search/BEG0203TYO14031?marker=833849'}],
 IS:[{cc:'IS',iata:'REK',city:'Reykjavik',price:189,dep:'2027-02-10',ret:'2027-02-17',tr:0,url:'https://www.aviasales.com/search/BEG1002REK17021?marker=833849'}],
 ES:[{cc:'ES',iata:'BCN',city:'Barcelona',price:79,dep:'2027-01-20',ret:'2027-01-27',tr:0,url:'https://www.aviasales.com/search/BEG2001BCN27011?marker=833849'}],
 XX:[{cc:'XX',price:1,url:'https://evil.example/'}],
 MA:[{cc:'MA',city:'Marrakesh',price:99,dep:'2027-02-01',url:'https://evil.example/x'}]}};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('https://atlas-putovanja.web.app/deals/BEG.json',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(D)}));
const D2={origin:'BUD',cur:'EUR',updated:new Date().toISOString(),deals:{IS:[{cc:'IS',iata:'REK',city:'Reykjavik',price:149,dep:'2027-02-10',ret:'2027-02-17',tr:0,url:'https://www.aviasales.com/search/BUD1002REK17021?marker=833849'}]}};
await p.route('https://atlas-putovanja.web.app/deals/BUD.json',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(D2)}));
await p.evaluate(()=>{for(const k in marks) delete marks[k];marks.IS='want';marks.MA='want';marks.ES='been';prio.IS=3;lsSet();localStorage.removeItem('atlas-deals-v1');const x=extraGet();x.next={code:'JP',date:'2027-03-02'};localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify(x));setPage('plan');renderPlan();});
await p.waitForTimeout(800);
ok(await p.$('[data-psheet=deals]')!==null,'deals tile shown');
ok(/612/.test(await p.textContent('[data-psheet=deals]')),'tile shows next trip price');
await p.click('[data-psheet=deals]');await p.waitForTimeout(300);
const rows=await p.$$eval('#planSheet .dlrow',r=>r.map(e=>e.textContent));
ok(rows.length===2 && /612/.test(rows[0]) && /189/.test(rows[1]),'next trip then wish list '+rows.length);
ok(!rows.join('').includes('Barcelona')&&!rows.join('').includes('Marra'),'visited and bad links skipped');
ok(await p.$$eval('#planSheet a.dlgo',a=>a.every(x=>x.href.startsWith('https://www.aviasales.com/')&&x.href.includes('marker=833849'))),'links with marker');
await (await p.$('#planSheet .psh')).screenshot({path:path.join(OUT,'avio-'+L+'.png')});
await p.selectOption('#planSheet [data-dlfrom]','BUD');await p.waitForTimeout(700);
const rows2=await p.$$eval('#planSheet .dlrow',r=>r.map(e=>e.textContent));ok(rows2.length===1&&/149/.test(rows2[0]),'origin Budapest deals '+rows2.length);
ok(await p.evaluate(()=>localStorage.getItem('atlas-deals-from'))==='BUD','origin saved');
ok(/Polazak sa aerodroma|Departure airport/.test(await p.textContent('#planSheet .dlfrom span')),'origin label');
await p.selectOption('#planSheet [data-dlfrom]','BEG');await p.waitForTimeout(700);
await p.evaluate(()=>planSheetClose());
await p.evaluate(()=>{setPage('home');gotoCountry('IS')});await p.waitForTimeout(600);
ok(/189/.test(await p.evaluate(()=>(document.querySelector('.dlline')||{}).textContent||'')),'country line');
ok(errs.length===0,'no errors '+errs.join('|'));await b.close();})();
