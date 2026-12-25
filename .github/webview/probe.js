// Proba izvoza slika u pravom Android WebView-u (debug APK): pokreće se iz test-webview.yml preko CDP-a.
(async () => {
  const out = {}, toasts = [], cap = [];
  const ot = window.toast; window.toast = (m, e, o) => { toasts.push([m, !!e]); return ot(m, e, o); };
  try { closeOnb(); } catch (e) {}
  const cv = document.createElement("canvas"); cv.width = 1200; cv.height = 800; const g = cv.getContext("2d");
  g.fillStyle = "#4a9"; g.fillRect(0, 0, 1200, 800); g.fillStyle = "#fd5"; g.beginPath(); g.arc(600, 400, 250, 0, 7); g.fill();
  const id = "probephoto01";
  try { await photoPut(id, cv.toDataURL("image/jpeg", .9)); out.put = "ok"; } catch (e) { out.put = String(e); }
  marks.IT = "been"; marks.GR = "been";
  savedNotes.IT = { trips: [{ year: "2024", from: "2024-05-01", to: "2024-05-08", cities: "Rim, Firenca", note: "Proba beleške za pečat.", cost: 900, cur: "EUR", ph: [id] }] };
  savedNotes.GR = { trips: [{ year: "2023", cities: "Atina" }] };
  notes = cloneNotes(savedNotes);
  out.url = await photoUrl(id);
  try {
    const im = await new Promise((ok, bad) => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => bad(new Error("load")); x.src = out.url; });
    const c2 = document.createElement("canvas"); c2.width = 20; c2.height = 20; c2.getContext("2d").drawImage(im, 0, 0); c2.toDataURL(); out.rawImage = "not tainted";
  } catch (e) { out.rawImage = e.name + ": " + e.message; }
  try { const b = await fetch(out.url).then(r => r.blob()); out.fetch = b.type + " " + b.size; } catch (e) { out.fetch = String(e); }
  const orig = window.__nativeShareImage;
  window.__nativeShareImage = async (n, b64) => { cap.push([n, b64.length]); };
  const run = async (name, fn) => { cap.length = 0; toasts.length = 0; try { await fn(); } catch (e) { out[name + "Err"] = String(e); } out[name] = { saved: cap.slice(), toasts: toasts.slice() }; };
  await run("stamp", () => exportStamp("IT", 0, null));
  await run("stampNoPhoto", () => exportStamp("GR", 0, null));
  await run("pdf", () => exportPdf(null));
  await run("insta", () => exportInsta());
  await run("year", async () => { await openYear("2024"); await new Promise(r => setTimeout(r, 500)); yrI = 1; yrRender(); await exportYearSlide(); closeYear(); });
  try { localStorage.removeItem("atlas-wmap"); widgetMap(); await new Promise(r => setTimeout(r, 1500)); out.wmap = localStorage.getItem("atlas-wmap") ? "written" : "not written"; } catch (e) { out.wmap = String(e); }
  window.__nativeShareImage = orig;
  try { out.saveImage = await window.__nativeSaveImage("probe-test.png", cv.toDataURL("image/png").split(",")[1]); } catch (e) { out.saveImage = "ERR " + (e && e.message); }
  try { out.savePdf = await window.__nativeSaveImage("probe-test.pdf", btoa("%PDF-1.4 test"), true); } catch (e) { out.savePdf = "ERR " + (e && e.message); }
  // pravi put: upis u keš i Android „Deli“ (sheet se zatvori sa BACK iz skripte)
  toasts.length = 0; exportStamp("IT", 0, null); await new Promise(r => setTimeout(r, 7000)); out.realShareOpen = toasts.slice();
  await new Promise(r => setTimeout(r, 12000)); out.afterCancel = toasts.slice();
  try { localStorage.setItem(XKEY, JSON.stringify({ next: { code: "JP", date: "2027-03-20" }, plan: { days: ["Tokio", "Kjoto"] }, flight: { no: "JU 500", date: "2027-03-20", time: "06:30" } })); const c = await planCode(); const p = await readPlan(c); out.plan = c.slice(0, 4) + " len " + c.length + " -> " + (p && p.c + " " + p.p.length + " " + (p.f && p.f.no)); } catch (e) { out.plan = String(e); }
  try { out.phrases = (pzHTML("JP").match(/<dt>/g) || []).length; } catch (e) { out.phrases = String(e); }
  return JSON.stringify(out);
})()
