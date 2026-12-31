// Godišnji pregled („Tvoja 2026“): slajdovi se prave bez grešaka; nema slajda „Dana u kvizu“.
const {open}=require('./harness.js');const L=process.argv[2]||'sr';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) process.exitCode=1;};
(async()=>{const {b,p}=await open(1,1,L);const errs=[];p.on('pageerror',e=>errs.push(e.message));
const r=await p.evaluate(()=>{const d=yearData('2026');const S=yrBuild(d);return {n:S.length,txt:S.map(s=>s.html).join(' '),q:d.quizDays};});
ok(r.n>=4,'slides '+r.n);ok(r.q>0,'quiz days exist in data '+r.q);ok(!/Dana u kvizu|Days in the quiz/i.test(r.txt),'no quiz days slide');
ok(!errs.length,'no errors '+errs.join(' | '));await b.close();})();
