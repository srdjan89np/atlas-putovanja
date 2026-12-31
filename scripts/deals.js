// Najjeftiniji letovi sa izabranih aerodroma (Travelpayouts / Aviasales Data API) → web/deals/<IATA>.json
// Pokreće ga GitHub Actions (deals.yml, hosting.yml). Token je tajna TRAVELPAYOUTS_TOKEN i NIKAD ne ide u aplikaciju.
// Cene su iz keša pretraga (2–7 dana), zato aplikacija piše „od …“.
const fs = require("fs"), path = require("path");
const TOKEN = process.env.TRAVELPAYOUTS_TOKEN, MARKER = "833849", CUR = "eur";
// polazni aerodromi koje korisnik može da izabere u aplikaciji (isti spisak je u app/index.html, DEALS_FROM)
const ORIGINS = ["BEG","INI","BUD","TSR","ZAG","SJJ","TZL","SKP","TGD","SOF","OTP","VIE","MUC","FRA","BER","ZRH","LON","PAR","AMS","IST","MIL","ROM","CPH","STO"];
async function j(url){ const r = await fetch(url, {headers: {"X-Access-Token": TOKEN, "Accept-Encoding": "gzip"}}); if(!r.ok) throw new Error(url.split("?")[0] + " " + r.status); return r.json(); }
(async()=>{
  if(!TOKEN){ console.log("TRAVELPAYOUTS_TOKEN nije podešen, preskačem."); return; }
  const cities = await j("https://api.travelpayouts.com/data/en/cities.json");
  const C = new Map(cities.map(c=>[c.code, c]));
  for(const ORIGIN of ORIGINS){ try{ await one(ORIGIN, C); }catch(e){ console.log(ORIGIN, e.message); } }
})().catch(e=>{ console.error(e.message); process.exit(0); });
async function one(ORIGIN, C){
  const OUT = path.join(__dirname, "..", "web", "deals", ORIGIN + ".json");
  const items = [];
  // povratne karte za narednih 12 meseci, najjeftinija po odredištu
  const now = new Date();
  for(let i = 0; i < 12; i++){
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1), ym = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    const url = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=${ORIGIN}&departure_at=${ym}&unique=true&sorting=price&direct=false&currency=${CUR}&limit=1000&page=1&one_way=false`;
    try{ const r = await j(url); for(const x of r.data || []) items.push(x); }catch(e){ console.log(ORIGIN, "mesec", ym, e.message); }
    await new Promise(r=>setTimeout(r, 120));
  }
  const best = new Map();
  for(const x of items){
    const c = C.get(x.destination); if(!c || !c.country_code || !(x.price > 0)) continue;
    let cc = c.country_code; if(cc === "XK") cc = "RS"; // Kosovo je deo Srbije
    const oc = C.get(ORIGIN); let occ = oc && oc.country_code; if(occ === "XK") occ = "RS"; if(cc === occ) continue; // letovi unutar iste države nisu ponude
    const o = {cc, iata: x.destination, city: (c.name_translations && c.name_translations.en) || c.name, price: Math.round(x.price), dep: (x.departure_at || "").slice(0, 10), ret: (x.return_at || "").slice(0, 10),
      tr: (x.transfers || 0) + (x.return_transfers || 0) > 0 ? Math.max(x.transfers || 0, x.return_transfers || 0) : 0, air: x.airline || "",
      url: "https://www.aviasales.com" + (x.link || `/search/${ORIGIN}${x.destination}`) + ((x.link || "").includes("?") ? "&" : "?") + "marker=" + MARKER};
    const k = cc + ":" + o.iata, b = best.get(k); if(!b || o.price < b.price) best.set(k, o);
  }
  // po državi najviše 3 grada, najjeftiniji prvi
  const byCc = {};
  for(const o of [...best.values()].sort((a,b)=>a.price-b.price)){ (byCc[o.cc] = byCc[o.cc] || []); if(byCc[o.cc].length < 3) byCc[o.cc].push(o); }
  const out = {origin: ORIGIN, cur: "EUR", updated: new Date().toISOString(), deals: byCc};
  fs.mkdirSync(path.dirname(OUT), {recursive: true}); fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(ORIGIN, "ponude:", Object.keys(byCc).length, "država,", items.length, "cena");
}
