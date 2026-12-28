// Svi glavni ekrani na 280, 320, 360 i 412 px: bez grešaka, bez vodoravnog skrolovanja,
// bez ćirilice u tekstu aplikacije (korisnik sme da unosi ćirilicu, ali aplikacija piše latinicom).
const {open,ok,watch}=require('./harness.js');
const L=process.argv[2]||'sr';
const PAGES=[['home',null],['home','globe'],['journal',null],['plan','open'],['quiz',null],['ach','stats'],['ach','ach'],['home','country']];
(async()=>{const {b,p}=await open(1,1,L);const errs=watch(p);
await p.evaluate(()=>localStorage.setItem('atlas-putovanja-v1-extra',JSON.stringify({next:{code:'JP',date:'2027-03-20'},plan:{days:['Tokio','Kjoto']},flight:{no:'JU500',date:'2027-03-20',time:'07:15'}})));await p.reload();await p.waitForTimeout(1500);
const ALLOW=/[\u0400-\u04FF]/; // ćirilica
for(const w of [280,320,360,412]){await p.setViewportSize({width:w,height:800});
 for(const [pg,mode] of PAGES){
  await p.evaluate(([pg,mode])=>{setPage(pg);scrollTo(0,0);
    if(mode==='globe'){const g=[...document.querySelectorAll('button')].find(b=>/^(Globus|Globe)$/.test(b.textContent.trim()));g&&g.click();}
    if(mode==='open')document.querySelectorAll('details').forEach(d=>d.open=true);
    if(mode==='stats'||mode==='ach'){try{setMeTab(mode)}catch(e){}}
    if(mode==='country')gotoCountry('JP');},[pg,mode]);
  await p.waitForTimeout(350);
  const r=await p.evaluate(()=>{const W=document.documentElement.clientWidth;
    const over=document.documentElement.scrollWidth>W+1;
    const wide=[...document.querySelectorAll('body *')].filter(e=>{if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return false;const r=e.getBoundingClientRect();if(!r.width)return false;
      // redovi koji se namerno skroluju vodoravno (čipovi, kartice)
      let a=e;while(a){const cs=getComputedStyle(a);if(/auto|scroll/.test(cs.overflowX)&&a!==document.documentElement&&a!==document.body)return false;a=a.parentElement;}
      return r.right>W+2||r.left<-2;}).map(e=>e.tagName+'.'+String(e.className).split(' ')[0]).slice(0,4);
    const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const cyr=[];let n;
    while(n=tw.nextNode()){const el=n.parentElement;if(!el||!el.offsetParent)continue;if(el.closest('input,textarea,[contenteditable],.pz,.pzl,details.pz,[lang]:not(html)'))continue;if(/[\u0400-\u04FF]/.test(n.textContent))cyr.push(n.textContent.trim().slice(0,30));}
    return {over,wide,cyr:cyr.slice(0,3)};});
  ok(!r.over&&!r.wide.length,`${w}px ${pg}${mode?'/'+mode:''}: bez izlaska van ekrana ${r.wide.join(' ')}`);
  ok(!r.cyr.length,`${w}px ${pg}${mode?'/'+mode:''}: bez ćirilice ${r.cyr.join(' | ')}`);
 }}
ok(!errs.length,'bez grešaka u stranici '+errs.slice(0,3));await b.close();})();
