// Uvoz država iz slika (GPS iz EXIF-a) i ruta putovanja na mapi.
const {open,OUT}=require('./harness.js');const path=require('path');
const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
// mali JPEG sa EXIF GPS-om (samo zaglavlje, dovoljno za čitanje lokacije)
function jpegGps(lat,lon){
  const le=(n,b)=>{const x=Buffer.alloc(b);b===2?x.writeUInt16LE(n):x.writeUInt32LE(n);return x;};
  const rat=v=>{const d=Math.floor(Math.abs(v)),m=Math.floor((Math.abs(v)-d)*60),s=Math.round(((Math.abs(v)-d)*60-m)*60*100);return Buffer.concat([le(d,4),le(1,4),le(m,4),le(1,4),le(s,4),le(100,4)]);};
  const ent=(tag,type,cnt,val)=>Buffer.concat([le(tag,2),le(type,2),le(cnt,4),val]);
  // TIFF: 8 zaglavlje, IFD0 na 8 (1 unos: 2+12+4=18) -> GPS IFD na 26 (4 unosa: 2+48+4=54) -> podaci na 80
  const gpsOff=26,dataOff=80;
  const ifd0=Buffer.concat([le(1,2),ent(0x8825,4,1,le(gpsOff,4)),le(0,4)]);
  const ascii=c=>{const b=Buffer.alloc(4);b.write(c+'\0');return b;};
  const gps=Buffer.concat([le(4,2),ent(1,2,2,ascii(lat<0?'S':'N')),ent(2,5,3,le(dataOff,4)),ent(3,2,2,ascii(lon<0?'W':'E')),ent(4,5,3,le(dataOff+24,4)),le(0,4)]);
  const tiff=Buffer.concat([Buffer.from('II'),le(42,2),le(8,4),ifd0,gps,rat(lat),rat(lon)]);
  const app1=Buffer.concat([Buffer.from('Exif\0\0'),tiff]);const len=Buffer.alloc(2);len.writeUInt16BE(app1.length+2);
  return Buffer.concat([Buffer.from([0xFF,0xD8,0xFF,0xE1]),len,app1,Buffer.from([0xFF,0xD9])]).toString('base64');
}
(async()=>{const {b,p}=await open(0,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));

// država za tačku
const at=await p.evaluate(()=>[[48.857,2.352],[42.663,21.166],[36.393,25.461],[45.44,12.33],[0,-30],[44.787,20.457],[35.69,139.69],[-33.86,151.21],[64.13,-21.9]].map(([a,o])=>countryAt(a,o)));
ok(JSON.stringify(at)==='["FR","RS","GR","IT",null,"RS","JP","AU","IS"]','countryAt '+JSON.stringify(at));
// EXIF GPS iz JPEG-a (pregledač)
const g=await p.evaluate(async b64=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return photoGps(new File([u],'a.jpg',{type:'image/jpeg'}));},jpegGps(37.9715,-23.7257*-1));
ok(g&&Math.abs(g.lat-37.9715)<0.001&&Math.abs(g.lon-23.7257)<0.001,'photoGps '+JSON.stringify(g));
const gw=await p.evaluate(async b64=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return photoGps(new File([u],'a.jpg'));},jpegGps(-33.86,-70.65));
ok(gw&&gw.lat<0&&gw.lon<0,'photoGps south/west');
// uvoz preko telefona (lažni odgovor dodatka)
await p.evaluate(()=>{window.__nativeGeoPhotos=async()=>({picked:7,photos:[
 {lat:37.97,lon:23.72,date:'2019:07:12 10:00:00'},{lat:40.64,lon:22.94,date:'2019:07:15 10:00:00'},{lat:37.98,lon:23.73,date:'2019:07:13 10:00:00'},
 {lat:41.9,lon:12.5,date:'2023:05:01 10:00:00'},{lat:45.44,lon:12.33,date:'2023:05:03 10:00:00'},{lat:48.85,lon:2.35},{lat:0,lon:-30,date:'2020:01:01 00:00:00'}]});
 for(const k of Object.keys(marks)) delete marks[k]; setNotes({}); lsSet(); render(); openQp();});
await p.waitForTimeout(400);
ok(await p.isVisible('#qpPhotos'),'button in quick panel');
await p.click('#qpPhotos');await p.waitForTimeout(800);
const st=await p.evaluate(()=>({m:marks,gr:tripsOf('GR'),it:tripsOf('IT'),fr:tripsOf('FR'),box:$('qpGeo').innerText}));
ok(st.m.GR==='been'&&st.m.IT==='been'&&st.m.FR==='been'&&Object.keys(st.m).length===3,'marks '+JSON.stringify(st.m));
ok(st.gr.length===1&&st.gr[0].year==='2019'&&/Atina|Athens/.test(st.gr[0].cities)&&/Solun|Thessaloniki/.test(st.gr[0].cities),'GR trip '+JSON.stringify(st.gr));
ok(st.it.length===1&&st.it[0].year==='2023'&&/Rim|Rome/.test(st.it[0].cities)&&/Venecija|Venice/.test(st.it[0].cities),'IT trip '+JSON.stringify(st.it));
ok(st.fr.length===0,'no year -> no trip');
ok(/3/.test(st.box)&&/7/.test(st.box),'summary '+st.box.replace(/\n/g,' | '));
const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('atlas-putovanja-v1-notes')||'{}'));
ok(saved.GR&&saved.GR.trips&&saved.GR.trips[0].year==='2019','saved to storage');
// ponovni uvoz ne duplira
await p.click('#qpPhotos');await p.waitForTimeout(800);
ok((await p.evaluate(()=>tripsOf('GR').length))===1,'no duplicate trips');
// poništi
await p.click('#qpPhotos');await p.waitForTimeout(800);
await p.evaluate(()=>{marks={};setNotes({});lsSet();});
await p.click('#qpPhotos');await p.waitForTimeout(800);await p.click('#qpGeoUndo');await p.waitForTimeout(300);
ok((await p.evaluate(()=>Object.keys(marks).length+Object.keys(savedNotes).length))===0,'undo');
// bez lokacije
await p.evaluate(()=>{window.__nativeGeoPhotos=async()=>({picked:4,photos:[]});});
await p.click('#qpPhotos');await p.waitForTimeout(500);
ok(/lokacij|location/i.test(await p.textContent('#qpGeo')),'no gps message');
await p.evaluate(()=>{window.__nativeGeoPhotos=async()=>({picked:0,photos:[],cancelled:true});});
await p.click('#qpPhotos');await p.waitForTimeout(400);
ok(await p.evaluate(()=>$('qpGeo').hidden),'cancel hides box');
await p.evaluate(()=>closeQp());
// ruta
await p.evaluate(()=>{marks={GR:'been'};setNotes({GR:{trips:[{year:'2019',cities:'Atina, Solun, Krf'}]}});lsSet();});
const rh=await p.evaluate(()=>routeHTML('GR',tripsOf('GR')[0]));
ok(/<svg/.test(rh)&&/polyline/.test(rh),'route svg');
const pts=await p.evaluate(()=>tripRoute('GR',tripsOf('GR')[0]).map(x=>x.name));
ok(pts.length===3,'route 3 cities '+pts.join(','));
ok(await p.evaluate(()=>routeHTML('GR',{cities:'Atina'})==='' && routeHTML('GR',{cities:'Pariz, Rim'})===''),'no route for <2 cities in country');
await p.evaluate(()=>{const d=document.createElement('div');d.id='rt';d.style.cssText='width:360px;background:#111';d.innerHTML=routeHTML('GR',tripsOf('GR')[0]);document.body.prepend(d);});
await p.waitForTimeout(2200);await (await p.$('#rt')).screenshot({path:path.join(OUT,'ruta-'+L+'.png')});
ok(errs.length===0,'no errors '+errs.join(' | '));
await b.close();})();
