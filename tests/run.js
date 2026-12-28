// Pokreće sve testove (*.test.js) na srpskom i engleskom nad www/ i vraća grešku ako ijedan padne.
// Upotreba: node scripts/build.js && node tests/run.js [folder-sa-www]
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(process.argv[2]||path.join(__dirname,'..','www'));
if(!fs.existsSync(path.join(ROOT,'index.html'))){console.error('Nema '+ROOT+'/index.html — prvo: node scripts/build.js');process.exit(2);}
process.env.TZ='Europe/Belgrade'; // isto vreme kao u pregledaču (harness), i na GitHub mašini koja radi po UTC
process.env.APP=process.env.APP||'http://127.0.0.1:8099/index.html';
(async()=>{const srv=await require('./serve.js')(ROOT,8099);
 const files=fs.readdirSync(__dirname).filter(f=>f.endsWith('.test.js')).sort();const res=[];
 for(const f of files)for(const L of ['sr','en']){
  const t0=Date.now();const out=[];
  const code=await new Promise(r=>{const c=spawn(process.execPath,[path.join(__dirname,f),L],{env:process.env});c.stdout.on('data',d=>out.push(d));c.stderr.on('data',d=>out.push(d));const to=setTimeout(()=>{out.push(Buffer.from('FAIL vreme isteklo (180 s)\n'));c.kill('SIGKILL')},180000);c.on('close',x=>{clearTimeout(to);r(x)});});
  const txt=Buffer.concat(out).toString();const fails=txt.split('\n').filter(l=>/^FAIL /.test(l));const passes=txt.split('\n').filter(l=>/^PASS /.test(l)).length;
  const good=code===0&&!fails.length&&passes>0;res.push(good);
  console.log(`${good?'✔':'✘'} ${f} [${L}] ${passes} PASS, ${fails.length} FAIL, ${((Date.now()-t0)/1000).toFixed(0)} s`);
  if(!good){console.log(txt.split('\n').filter(l=>!/^PASS /.test(l)).map(l=>'    '+l).join('\n'));}
 }
 srv.close();const bad=res.filter(x=>!x).length;console.log(`\n${res.length-bad}/${res.length} testova prošlo`);process.exit(bad?1:0);})();
