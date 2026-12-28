// Mali statički server za www/ (ono što ide u APK), samo na 127.0.0.1.
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(process.argv[2]||path.join(__dirname,'..','www'));const PORT=+(process.argv[3]||8099);
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.jpg':'image/jpeg','.woff':'font/woff','.json':'application/json','.txt':'text/plain'};
module.exports=()=>new Promise(res=>{const s=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split(/[?#]/)[0]));if(!f.startsWith(ROOT)){r.writeHead(403);return r.end();}
 if(f.endsWith(path.sep))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});r.end(d);});});s.listen(PORT,'127.0.0.1',()=>res(s));});
if(require.main===module)module.exports().then(()=>console.log('http://127.0.0.1:'+PORT+'/index.html'));
