#!/usr/bin/env node
// Pravi www/ za Android (Capacitor) iz app/index.html:
//  - mapa sveta i d3 (globus) idu u paket, pa aplikacija radi bez interneta
//  - dodaje Capacitor i most ka dodacima: AdMob baner, sistemski „Deli“, dugme Nazad
// Pokretanje: node scripts/build.js   (posle "npm install")
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const WWW = path.join(ROOT, "www");
const nm = (rel) => path.join(ROOT, "node_modules", rel);

function need(file, what) {
  if (!fs.existsSync(file)) throw new Error(`Nema ${what} (${path.relative(ROOT, file)}) — pokreni "npm install".`);
  return file;
}
function swap(html, from, to) {
  if (!html.includes(from)) throw new Error(`app/index.html: ne nalazim "${from}"`);
  return html.split(from).join(to);
}
function inline(rel, required) {
  const f = nm(rel);
  if (!fs.existsSync(f)) {
    if (required) throw new Error(`Nema ${rel} — pokreni "npm install".`);
    console.warn(`upozorenje: nema ${rel}, preskačem`);
    return "";
  }
  return `<script>\n${fs.readFileSync(f, "utf8").replace(/<\/script/gi, "<\\/script")}\n</script>\n`;
}

// Redosled: ADMOB_TEST=1 (probni oglasi) > ADMOB_BANNER_ID iz okruzenja > admob.config.json > Google probni ID.
let ADCFG = {};
try { ADCFG = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "admob.config.json"), "utf8")); } catch (e) {}
const TEST_BANNER = "ca-app-pub-3940256099942544/6300978111";
const REAL_BANNER = process.env.ADMOB_BANNER_ID || ADCFG.bannerId || "";
const TESTING = process.env.ADMOB_TEST === "1" || !REAL_BANNER;
const BANNER = TESTING ? TEST_BANNER : REAL_BANNER;
// Reklama sa nagradom za „Podrška autoru“: ADMOB_REWARD_ID > admob.config.json > Google probni ID.
const TEST_REWARD = "ca-app-pub-3940256099942544/5224354917";
const REAL_REWARD = process.env.ADMOB_REWARD_ID || ADCFG.rewardId || "";
const REWARD = TESTING || !REAL_REWARD ? TEST_REWARD : REAL_REWARD;

const bridge = `<script>
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  document.documentElement.classList.add("native");
  var setH = function (h) { document.documentElement.style.setProperty("--ad-h", (h || 0) + "px"); };
  setH(0);
  var P = C.Plugins || {};
  var reg = (window.capacitorExports && window.capacitorExports.registerPlugin) || C.registerPlugin;
  var APP = (window.capacitorApp && window.capacitorApp.App) || P.App || (reg ? reg("App") : null);
  var AD = P.AdMob || (reg ? reg("AdMob") : null);
  var FS = P.Filesystem || (reg ? reg("Filesystem") : null);
  var SH = P.Share || (reg ? reg("Share") : null);
  var LN = P.LocalNotifications || (reg ? reg("LocalNotifications") : null);
  var PR = P.Preferences || (reg ? reg("Preferences") : null);
  var RV = P.InAppReview || (reg ? reg("InAppReview") : null);
  var UP = P.AppUpdate || (reg ? reg("AppUpdate") : null);
  var FA = P.FirebaseAuthentication || (reg ? reg("FirebaseAuthentication") : null);
  var PH = P.AtlasPhotos || (reg ? reg("AtlasPhotos") : null);
  // Uvoz država iz slika: izbor slika i čitanje GPS-a i datuma iz EXIF-a na telefonu (scripts/native/AtlasPhotosPlugin.java)
  if (PH) window.__nativeGeoPhotos = function () { return PH.pick(); };
  var ready = function (fn) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn); else setTimeout(fn, 0); };
  // Broj verzije aplikacije za Podešavanja
  if (APP && APP.getInfo) window.__nativeAppInfo = function () { return APP.getInfo(); };

  // Podsetnik za dnevni kviz (lokalna obaveštenja, bez servera)
  if (LN) {
    window.__nativeNotify = {
      perm: function () {
        return LN.checkPermissions().then(function (p) {
          if (p && p.display === "granted") return true;
          return LN.requestPermissions().then(function (r) { return !!(r && r.display === "granted"); });
        });
      },
      set: function (list, idList) {
        var ids = (idList || [7101, 7102, 7103, 7104, 7105, 7106, 7107]).map(function (id) { return { id: id }; });
        return LN.cancel({ notifications: ids }).catch(function () {}).then(function () {
          if (!list || !list.length) return null;
          return LN.checkPermissions().then(function (p) {
            if (!p || p.display !== "granted") return null;
            return LN.schedule({ notifications: list.map(function (n) {
              return { id: n.id, title: n.title, body: n.body, schedule: { at: new Date(n.at), allowWhileIdle: true }, smallIcon: "ic_stat_atlas", iconColor: "#38E1F2", extra: { open: n.open || "quiz" } };
            }) });
          });
        });
      }
    };
    LN.addListener("localNotificationActionPerformed", function (ev) {
      var to = (ev && ev.notification && ev.notification.extra && ev.notification.extra.open) || "quiz";
      ready(function () { setTimeout(function () { if (window.setPage) try { window.setPage(to); } catch (e) {} }, 300); });
    });
  }
  // Automatska rezervna kopija: Preferences (SharedPreferences) ulazi u Android Auto Backup na Google nalogu
  if (PR) {
    window.__nativeKV = {
      get: function (k) { return PR.get({ key: k }).then(function (r) { return r ? r.value : null; }); },
      set: function (k, v) { return PR.set({ key: k, value: v }); }
    };
  }
  // Ocena aplikacije u Google Play (prozor prikazuje Google, najviše par puta godišnje)
  if (RV) window.__nativeReview = function () { return RV.requestReview(); };

  // Nova verzija na Google Play-u (Play In-App Updates): provera i pokretanje ažuriranja.
  if (UP) window.__nativeUpdate = {
    check: function () {
      return UP.getAppUpdateInfo().then(function (i) {
        return { available: !!i && i.updateAvailability === 2, code: i && i.availableVersionCode, immediate: !!(i && i.immediateUpdateAllowed) };
      });
    },
    start: function (immediate) {
      var go = immediate && UP.performImmediateUpdate ? UP.performImmediateUpdate() : UP.openAppStore();
      return Promise.resolve(go).catch(function () { return UP.openAppStore(); });
    }
  };

  // Nalog: Google prijava preko Firebase Authentication (nativno); podatke aplikacija čuva u Firestore preko REST-a.
  if (FA) window.__nativeAuth = {
    // prvo Credential Manager; ako ne uspe (a korisnik nije odustao), stari Google Sign-In prozor
    signIn: function () {
      var done = function (r) { return r && r.user; };
      return FA.signInWithGoogle().then(done, function (e) {
        if (/cancel/i.test(String((e && (e.message || e.code)) || ""))) throw e;
        return FA.signInWithGoogle({ useCredentialManager: false }).then(done);
      });
    },
    user: function () { return FA.getCurrentUser().then(function (r) { return r && r.user; }); },
    token: function () { return FA.getIdToken().then(function (r) { return r && r.token; }); },
    signOut: function () { return FA.signOut(); },
    remove: function () { return FA.deleteUser(); }
  };

  // Slike iz dnevnika: unutrašnja memorija aplikacije (files/photos), bez slanja u oblak.
  if (FS) {
    // Slika mape za widget 4×2 (files/widget/map.png)
    window.__nativeWidgetMap = function (b64) { return FS.writeFile({ path: "widget/map.png", data: b64, directory: "DATA", recursive: true }); };
    var PDIR = "photos/";
    var okName = function (n) { return /^[a-z0-9]{8,24}(_t)?$/.test(n); };
    window.__nativePhotos = {
      put: function (n, b64) { if (!okName(n)) return Promise.reject(new Error("name")); return FS.writeFile({ path: PDIR + n + ".jpg", data: b64, directory: "DATA", recursive: true }); },
      url: function (n) {
        if (!okName(n)) return Promise.resolve(null);
        return FS.getUri({ path: PDIR + n + ".jpg", directory: "DATA" }).then(function (r) {
          var C = window.Capacitor; return C && C.convertFileSrc ? C.convertFileSrc(r.uri) : r.uri;
        });
      },
      del: function (n) { if (!okName(n)) return Promise.resolve(); return FS.deleteFile({ path: PDIR + n + ".jpg", directory: "DATA" }).catch(function () {}); }
    };
  }

  // Rezervna kopija i slika mape: datoteka se upiše u keš aplikacije i otvori se Android „Deli“.
  if (FS && SH) {
    window.__nativeExport = function (name, text) {
      return FS.writeFile({ path: name, data: text, directory: "CACHE", encoding: "utf8" }).then(function (r) {
        return SH.share({ title: name, files: [r.uri], dialogTitle: name });
      });
    };
    // Rezervna kopija ide pravo u telefon: Documents/Atlas putovanja/<datoteka>.json
    // (Android 9 i stariji traže dozvolu za pisanje; Android 10+ ne traži ništa za sopstvene datoteke).
    window.__nativeSaveFile = function (name, text) {
      var ask = FS.requestPermissions ? FS.requestPermissions().catch(function () { return null; }) : Promise.resolve(null);
      return ask.then(function () {
        return FS.writeFile({ path: "Atlas putovanja/" + name, data: text, directory: "DOCUMENTS", encoding: "utf8", recursive: true });
      }).then(function () { return "Documents › Atlas putovanja › " + name; });
    };
    // Tekst (kod za poređenje sa prijateljem) ide kroz Android „Deli“.
    window.__nativeShareText = function (text, title) {
      return SH.share({ title: title, text: text, dialogTitle: title });
    };
    // Slike i PDF se čuvaju i u telefon (Pictures › Atlas putovanja, a ako to ne može: Documents › Atlas putovanja)
    window.__nativeSaveImage = function (name, b64, pdf) {
      var ask = FS.requestPermissions ? FS.requestPermissions().catch(function () { return null; }) : Promise.resolve(null);
      var docs = function () { return FS.writeFile({ path: "Atlas putovanja/" + name, data: b64, directory: "DOCUMENTS", recursive: true }).then(function () { return "Documents › Atlas putovanja"; }); };
      return ask.then(function () {
        if (pdf) return docs();
        return FS.writeFile({ path: "Pictures/Atlas putovanja/" + name, data: b64, directory: "EXTERNAL_STORAGE", recursive: true })
          .then(function () { return "Pictures › Atlas putovanja"; }, docs);
      });
    };
    window.__nativeShareImage = function (name, b64, title) {
      return FS.writeFile({ path: name, data: b64, directory: "CACHE" }).then(function (r) {
        return SH.share({ title: title, files: [r.uri], dialogTitle: title });
      });
    };
  }

  // Google AdMob baner na dnu ekrana. ID dolazi iz ADMOB_BANNER_ID (GitHub Secrets),
  // a bez njega se koristi Google-ov probni baner („Test Ad“).
  var BANNER = ${JSON.stringify(BANNER)};
  var TESTING = ${JSON.stringify(TESTING)};
  var REWARD = ${JSON.stringify(REWARD)};
  var REWARD_ON = ${JSON.stringify(TESTING || !!REAL_REWARD)};
  if (AD) {
    // dok je tastatura otvorena baner se sklanja (inače stoji iznad tastature i zauzima pola ekrana)
    var adShown = false, adKb = false;
    window.addEventListener("atlaskb", function (e) {
      adKb = !!(e && e.detail); if (!adShown) return;
      if (adKb) { if (AD.hideBanner) AD.hideBanner().catch(function () {}); }
      else if (AD.resumeBanner) AD.resumeBanner().catch(function () {});
    });
    AD.addListener("bannerAdSizeChanged", function (s) { setH(s && s.height); });
    AD.addListener("bannerAdFailedToLoad", function () { setH(0); });
    AD.initialize({ initializeForTesting: TESTING })
      .then(function () { return AD.requestConsentInfo ? AD.requestConsentInfo().catch(function () { return null; }) : null; })
      .then(function (c) {
        if (c && c.isConsentFormAvailable && c.status === "REQUIRED") {
          return AD.showConsentForm().catch(function () {}).then(function () {
            return AD.requestConsentInfo().catch(function () { return c; });
          });
        }
        return c;
      })
      .then(function (c) {
        // Korisnik iz EU mora moći da promeni saglasnost: dugme „Privatnost oglasa“ na stranici Dostignuća.
        if (c && c.privacyOptionsRequirementStatus === "REQUIRED" && AD.showPrivacyOptionsForm) {
          window.__adPrivacy = function () { return AD.showPrivacyOptionsForm().catch(function () {}); };
          window.dispatchEvent(new Event("adprivacy"));
        }
        // „Podrška autoru“: reklama sa nagradom, samo kad je korisnik sam zatraži. Vraća true ako je odgledana do kraja.
        // Bez pravog ID-ja reklame sa nagradom (a nije probna verzija), link „Podrška autoru“ se ne prikazuje.
        if (REWARD_ON) window.__nativeReward = function () {
          return new Promise(function (resolve, reject) {
            var got = false, end = false, hs = [];
            var finish = function (fn, v) { if (end) return; end = true; hs.forEach(function (h) { Promise.resolve(h).then(function (x) { if (x && x.remove) x.remove(); }); }); fn(v); };
            hs.push(AD.addListener("onRewardedVideoAdReward", function () { got = true; }));
            hs.push(AD.addListener("onRewardedVideoAdDismissed", function () { setTimeout(function () { finish(resolve, got); }, 400); }));
            hs.push(AD.addListener("onRewardedVideoAdFailedToShow", function (e) { finish(reject, e); }));
            AD.prepareRewardVideoAd({ adId: REWARD, isTesting: TESTING || REWARD === ${JSON.stringify(TEST_REWARD)} })
              .then(function () { return AD.showRewardVideoAd(); })
              .then(function (r) { if (r && (r.amount || r.type)) got = true; }, function (e) { finish(reject, e); });
          });
        };
        if (REWARD_ON) window.dispatchEvent(new Event("adreward"));
        return AD.showBanner({ adId: BANNER, adSize: "ADAPTIVE_BANNER", position: "BOTTOM_CENTER", margin: 0, isTesting: TESTING })
          .then(function () { adShown = true; if (adKb && AD.hideBanner) AD.hideBanner().catch(function () {}); });
      })
      .catch(function () { setH(0); });
  }

  // Link prijatelja (atlasputovanja://c/<kod> ili https://…/c/#<kod>) otvara poređenje
  if (APP) {
    var openUrl = function (u) { if (!u) return; ready(function () { setTimeout(function () { if (window.__atlasOpenUrl) window.__atlasOpenUrl(u); }, 500); }); };
    APP.addListener("appUrlOpen", function (e) { openUrl(e && e.url); });
    if (APP.getLaunchUrl) APP.getLaunchUrl().then(function (r) { openUrl(r && r.url); }).catch(function () {});
  }
  ready(function () { window.dispatchEvent(new Event("nativeready")); });

  // Dugme Nazad: prvo zatvara ono što je otvoreno u aplikaciji, pa tek onda izlazi.
  if (APP) APP.addListener("backButton", function () {
    if (window.__atlasBack && window.__atlasBack()) return;
    if (window.scrollY > 300) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    APP.exitApp();
  });
})();
</script>
`;

let html = fs.readFileSync(path.join(ROOT, "app", "index.html"), "utf8");
html = swap(html, "https://cdn.jsdelivr.net/npm/jsvectormap@1.5.3/dist/maps/world.js", "world.js");
html = swap(html, "https://cdnjs.cloudflare.com/ajax/libs/d3/7.8.5/d3.min.js", "d3.min.js");
// Android (Capacitor 8, SystemBars "native"): bez viewport-fit=cover sadržaj ne ulazi pod sistemske trake.
html = html.replace(",viewport-fit=cover", "").replace(", viewport-fit=cover", "");
// Slika Zemlje (satelitski globus) kao poseban fajl: kraći kod, brže pokretanje; učitava se tek kad zatreba
var EARTH_JPG = null;
{
  const m = html.match(/const EARTH_SRC = "data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)"/);
  if (!m) throw new Error("EARTH_SRC nije pronađen");
  EARTH_JPG = Buffer.from(m[1], "base64");
  html = html.replace(m[0], 'const EARTH_SRC = "earth.jpg"');
}
// Fontovi su u paketu (rade bez interneta): Manrope i JetBrains Mono, OFL licenca
html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.(googleapis|gstatic)\.com"[^>]*>\s*/g, "");
html = html.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2[^"]*">/g, `<style>
@font-face{font-family:"Manrope";src:url(fonts/manrope.woff) format("woff");font-weight:200 800;font-display:swap}
@font-face{font-family:"JetBrains Mono";src:url(fonts/jetbrainsmono.woff) format("woff");font-weight:100 800;font-display:swap}
</style>`);
if (html.includes("fonts.googleapis.com/css2")) throw new Error("Google Fonts link nije zamenjen lokalnim fontovima");
const scripts = inline("@capacitor/core/dist/capacitor.js", true) + inline("@capacitor/app/dist/plugin.js", false) + bridge;
if (!html.includes("</head>")) throw new Error("app/index.html: nema </head>");
html = html.replace("</head>", scripts + "</head>");

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });
fs.writeFileSync(path.join(WWW, "index.html"), html);
fs.writeFileSync(path.join(WWW, "earth.jpg"), EARTH_JPG);
fs.copyFileSync(need(nm("jsvectormap/dist/maps/world.js"), "mape sveta"), path.join(WWW, "world.js"));
// Globus koristi samo d3-geo (i d3-array koji mu treba): oko 60 KB umesto 276 KB celog d3. Ako ih nema, ide ceo d3.
{
  const geo = nm("d3-geo/dist/d3-geo.min.js"), arr = nm("d3-array/dist/d3-array.min.js");
  if (fs.existsSync(geo) && fs.existsSync(arr)) {
    fs.writeFileSync(path.join(WWW, "d3.min.js"), fs.readFileSync(arr, "utf8") + "\n" + fs.readFileSync(geo, "utf8"));
    console.log("d3: samo d3-array + d3-geo");
  } else fs.copyFileSync(need(nm("d3/dist/d3.min.js"), "d3"), path.join(WWW, "d3.min.js"));
}
fs.mkdirSync(path.join(WWW, "fonts"), { recursive: true });
for (const f of ["manrope.woff", "jetbrainsmono.woff", "OFL-Manrope.txt", "OFL-JetBrainsMono.txt"]) fs.copyFileSync(path.join(ROOT, "fonts", f), path.join(WWW, "fonts", f));
console.log(`www/ spreman: index.html ${(html.length / 1024).toFixed(0)} KB, AdMob baner: ${TESTING ? "probni (Google test)" : "pravi"}, nagrada: ${REAL_REWARD && !TESTING ? "prava" : TESTING ? "probna" : "isključena (nema rewardId)"}`);
