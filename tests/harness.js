// Zajednički deo testova: otvori aplikaciju u Chromium-u sa demo podacima i fiksnim datumom (6. dec 2026).
let pw;try{pw=require('playwright')}catch(e){pw=require('playwright-core')}
const {chromium}=pw;const fs=require('fs');const path=require('path');
const APP=process.env.APP||'http://127.0.0.1:8099/index.html';
const OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const FONT=fs.readFileSync(path.join(__dirname,'..','fonts','manrope.woff')),MONO=fs.readFileSync(path.join(__dirname,'..','fonts','jetbrainsmono.woff'));
const css=`@font-face{font-family:'Manrope';font-weight:500 800;src:url(data:font/woff;base64,${FONT.toString('base64')}) format('woff')}@font-face{font-family:'JetBrains Mono';src:url(data:font/woff;base64,${MONO.toString('base64')}) format('woff')}`;
async function open(dsf=2,K=1,lang='sr'){
  const b=await chromium.launch(process.env.PW_CHANNEL?{channel:process.env.PW_CHANNEL}:{});const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:dsf,locale:lang==='en'?'en-GB':'sr-RS',timezoneId:'Europe/Belgrade'});
  await ctx.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:css}));await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await ctx.route(/atlas-putovanja\.web\.app\/deals\//,r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await ctx.addInitScript(([K,L])=>{window.__K=K;window.__LANG=L},[K,lang]);
  await ctx.addInitScript(()=>{ // fixed clock: Sun 29 Nov 2026 12:30, advancing
    const base=new Date('2026-12-06T12:30:00+01:00').getTime(), t0=Date.now(), RD=Date;
    const K=window.__K||1;
    class FD extends RD{constructor(...a){ if(a.length) super(...a); else super(base+(RD.now()-t0)/K); } static now(){return base+(RD.now()-t0)/K;} }
    if(K>1){const st=setTimeout,si=setInterval;window.setTimeout=(f,d,...a)=>st(f,(d||0)*K,...a);window.setInterval=(f,d,...a)=>si(f,(d||0)*K,...a);
      const pn=performance.now.bind(performance);performance.now=()=>pn()/K;const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(t=>cb(t/K));}
    window.Date=FD; try{localStorage.setItem('atlas-lang',window.__LANG||'sr');localStorage.setItem('atlas-onboarded','1');const dd={};const add=(a,b)=>{for(let d=new RD(a);d<=new RD(b);d.setUTCDate(d.getUTCDate()+1))dd[d.toISOString().slice(0,10)]=1500+Math.round(Math.random()*400);};add('2026-11-01','2026-11-16');add('2026-11-24','2026-12-05');localStorage.setItem('atlas-quiz-daily',JSON.stringify(dd));localStorage.setItem('atlas-quiz-points',JSON.stringify({flags:1840,caps:1620,mix:1710}));localStorage.setItem('atlas-rated','1');}catch(e){} });
  const p=await ctx.newPage();
  // load demo data into real storage
  await p.goto(APP+'?demo');await p.waitForTimeout(1500);
  const D0=JSON.parse(await p.evaluate(()=>JSON.stringify({m:DEMO_DATA.marks,n:DEMO_DATA.notes,p:DEMO_DATA.prio||{}})));
  const add={GR:['Krf','Plavo more i stari grad.'],SI:['Ljubljana, Bled','Ostrvo na jezeru.'],PL:['Krakov','Stari trg u snegu.'],DK:['Kopenhagen','Biciklom kroz grad.'],NL:['Amsterdam','Kanali i tulipani.']};
  for(const [c,[ci,no]] of Object.entries(add)){ if(!D0.m[c]||D0.m[c]==='want') D0.m[c]='been'; D0.n[c]=D0.n[c]||{trips:[]}; D0.n[c].trips.unshift({year:'2026',cities:ci,note:no}); }
  if(lang==='en'){const M={'Rim':'Rome','Firenca':'Florence','Venecija':'Venice','Barselona':'Barcelona','Lisabon':'Lisbon','Atina':'Athens','Pariz':'Paris','Kotor':'Kotor','Beč':'Vienna','Prag':'Prague','Minhen':'Munich','Bangkok':'Bangkok','Puket':'Phuket','Njujork':'New York','Kairo':'Cairo','Hurgada':'Hurghada','Krf':'Corfu','Krakov':'Krakow','Kopenhagen':'Copenhagen'};
    for(const v of Object.values(D0.n)) for(const tr of v.trips) if(tr.cities) tr.cities=tr.cities.split(', ').map(c=>M[c]||c).join(', ');}
  const D=JSON.stringify(D0);
  await p.close();
  await ctx.addInitScript(D=>{if(!/^http/.test(location.protocol))return;const LS='atlas-putovanja-v1';D=JSON.parse(D);try{localStorage.setItem(LS,JSON.stringify(D.m));localStorage.setItem(LS+'-notes',JSON.stringify(D.n));localStorage.setItem(LS+'-prio',JSON.stringify(D.p));}catch(e){}},D);
  const p2=await ctx.newPage(); if(K>1){const c=await ctx.newCDPSession(p2);await c.send('Animation.enable');await c.send('Animation.setPlaybackRate',{playbackRate:1/K});p2.__cdp=c;} await p2.goto(APP); await p2.waitForTimeout(1500*K);
  await p2.addStyleTag({content:'.adbar{display:none!important} :root{--ad-h:0px!important} .rate,.toast{display:none!important}'});
  await p2.waitForTimeout(300);
  return {b,p:p2};
}
// PASS/FAIL ispis; svaki FAIL daje izlazni kod 1
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1;};
// greške iz stranice (bez poruka o blokiranom internetu, koji je u testu namerno isključen)
const watch=p=>{const e=[];p.on('pageerror',x=>e.push(x.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|net::|Failed to load resource/.test(m.text()))e.push(m.text())});return e;};
module.exports={open,ok,watch,APP,OUT};
