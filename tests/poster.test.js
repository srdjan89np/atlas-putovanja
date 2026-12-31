// Poster mape za štampu: otvaranje iz menija Podeli i iz Statistike, stil, veličina, PDF.
const {open,OUT}=require('./harness.js');const path=require('path');const fs=require('fs');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
ok(await p.$('#shareMenu [data-openposter]')===null&&await p.$('#maptools #posterBtn')!==null,'poster button next to share and compare');
const bt=await p.$$eval('#maptools > .savebtn:not([hidden]), #maptools .sharewrap > .savebtn',b=>b.map(x=>{const r=x.getBoundingClientRect();return [Math.round(r.top),Math.round(r.right)];}));ok(bt.every(x=>x[1]<=390),'buttons fit '+JSON.stringify(bt));
await p.click('#posterBtn');await p.waitForTimeout(500);
ok(await p.isVisible('#poster .poster-card'),'dialog opens');
ok(await p.evaluate(()=>$('shareMenu').hidden),'share menu closed');
ok(await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.pst!==undefined),'focus in dialog');
const px=await p.evaluate(()=>{const c=$('posterPrev'),g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;const s=new Set();for(let i=0;i<d.length;i+=4000)s.add(d[i]+','+d[i+1]+','+d[i+2]);return {w:c.width,h:c.height,colors:s.size};});
ok(px.w===900&&Math.abs(px.h-636)<=1&&px.colors>3,'preview drawn '+JSON.stringify(px));
await p.click('[data-pst=dark]');await p.waitForTimeout(200);
ok(await p.getAttribute('[data-pst=dark]','aria-pressed')==='true'&&await p.getAttribute('[data-pst=paper]','aria-pressed')==='false','style toggle');
await p.click('[data-psz=a4]');await p.waitForTimeout(200);
ok(await p.getAttribute('[data-psz=a4]','aria-pressed')==='true','size toggle');
await (await p.$('#poster .poster-card')).screenshot({path:path.join(OUT,'poster-dialog-'+L+'.png')});
const r=await p.evaluate(async()=>{let got=null;const old=downloads.save;downloads.save=async o=>{got=o;return {status:'saved'};};await savePoster();downloads.save=old;
 if(!got) return null;const t=new TextDecoder('latin1').decode(new Uint8Array(await got.data.arrayBuffer()));return {name:got.filename,type:got.data.type,size:got.data.size,box:(t.match(/MediaBox \[0 0 (\d+) (\d+)\]/)||[]).slice(1).join('x'),img:(t.match(/\/Width (\d+) \/Height (\d+)/)||[]).slice(1).join('x'),head:t.slice(0,8)};});
ok(r&&r.type==='application/pdf'&&r.head.startsWith('%PDF')&&r.box==='842x595'&&/^1754x12(39|40)$/.test(r.img)&&/A4\.pdf$/.test(r.name),'A4 pdf '+JSON.stringify(r));
await p.click('[data-psz=b2]');await p.waitForTimeout(200);
const r2=await p.evaluate(async()=>{let got=null;const old=downloads.save;downloads.save=async o=>{got=o;return {status:'saved'};};await savePoster();downloads.save=old;const t=new TextDecoder('latin1').decode(new Uint8Array(await got.data.arrayBuffer()));return {name:got.filename,box:(t.match(/MediaBox \[0 0 (\d+) (\d+)\]/)||[]).slice(1).join('x'),mb:Math.round(got.data.size/1e5)/10};});
ok(r2.box==='1984x1417'&&/50x70\.pdf$/.test(r2.name),'50x70 pdf '+JSON.stringify(r2));
// sačuvan izbor
ok(await p.evaluate(()=>localStorage.getItem('atlas-poster'))==='dark|b2','choice remembered');
// stari PDF dnevnika i dalje A4 uspravno
ok(await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=10;c.height=10;const jb=await new Promise(o=>c.toBlob(o,'image/jpeg'));const pdf=pdfFromJpegs([{w:10,h:10,bytes:new Uint8Array(await jb.arrayBuffer())}]);return /MediaBox \[0 0 595 842\]/.test(new TextDecoder('latin1').decode(new Uint8Array(await pdf.arrayBuffer())));}),'journal pdf still A4 portrait');
await p.keyboard.press('Escape');await p.waitForTimeout(200);
ok(await p.evaluate(()=>$('poster').hidden),'escape closes');
// iz Statistike
await p.evaluate(()=>{localStorage.setItem('atlas-sec-st-tl','1');setMeTab('stats');setPage('ach');renderAch();});await p.waitForTimeout(500);
const sb=await p.$('.tlbtns [data-openposter]');ok(!!sb,'button in stats');
if(sb){await sb.click();await p.waitForTimeout(400);ok(await p.isVisible('#poster .poster-card'),'opens from stats');}
// slika postera
const big=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1754;c.height=1240;drawPoster(c,'paper','a4');return c.toDataURL('image/jpeg',.85);});
fs.writeFileSync(path.join(OUT,'poster-'+L+'.jpg'),Buffer.from(big.split(',')[1],'base64'));
ok(errs.length===0,'no errors '+errs.join(' | '));
await b.close();})();
