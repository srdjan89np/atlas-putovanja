#!/usr/bin/env node
// Capacitor hook (package.json "capacitor:copy:after"): upisuje AdMob ID aplikacije
// u android/app/src/main/AndroidManifest.xml. Bez njega Google Mobile Ads ruši
// aplikaciju pri pokretanju. ID dolazi iz ADMOB_APP_ID, a bez njega ide Google-ov probni ID.
const fs = require("fs");
const put0 = (from, to) => { fs.mkdirSync(require("path").dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
const path = require("path");

const file = path.join(__dirname, "..", "android", "app", "src", "main", "AndroidManifest.xml");
if (!fs.existsSync(file)) process.exit(0);

let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "admob.config.json"), "utf8")); } catch (e) {}
const id = process.env.ADMOB_APP_ID || cfg.appId || "ca-app-pub-3940256099942544~3347511713";
let xml = fs.readFileSync(file, "utf8");
const tag = `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${id}"/>`;
const re = /<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[^>]*\/>/;

if (re.test(xml)) xml = xml.replace(re, tag);
else xml = xml.replace("</application>", `    ${tag}\n    </application>`);
// Rezervna kopija u Documents: Android 9 i stariji traže WRITE_EXTERNAL_STORAGE, Android 10 legacy pristup.
const perm = `<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28"/>`;
if (!xml.includes("android.permission.WRITE_EXTERNAL_STORAGE")) xml = xml.replace(/(<application\b)/, `${perm}\n    $1`);
if (!/requestLegacyExternalStorage/.test(xml)) xml = xml.replace(/<application\b/, `<application android:requestLegacyExternalStorage="true"`);
// Automatska rezervna kopija (Android Auto Backup na Google nalogu): podaci aplikacije, uklj. Preferences
if (!/android:allowBackup=/.test(xml)) xml = xml.replace(/<application\b/, `<application android:allowBackup="true"`);
else xml = xml.replace(/android:allowBackup="false"/, 'android:allowBackup="true"');
// Link prijatelja za poređenje: atlasputovanja://c/<kod> otvara aplikaciju
if (!xml.includes('android:scheme="atlasputovanja"')) {
  const filter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="atlasputovanja" />
            </intent-filter>`;
  xml = xml.replace(/(<activity\b[^>]*MainActivity[\s\S]*?<\/intent-filter>)/, `$1${filter}`);
}
fs.writeFileSync(file, xml);
// Mala ikonica za obaveštenja (bela silueta globusa)
const draw = path.join(__dirname, "..", "android", "app", "src", "main", "res", "drawable");
fs.mkdirSync(draw, { recursive: true });
fs.writeFileSync(path.join(draw, "ic_stat_atlas.xml"), `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#FFFFFFFF" android:pathData="M12,2A10,10 0,1 0,22 12,10 10,0 0,0 12,2ZM19.9,11H16.95A15.7,15.7 0,0 0,15.4 4.8,8 8,0 0,1 19.9,11ZM12,4.04C12.83,5.24 13.95,7.6 14.15,11H9.85C10.05,7.6 11.17,5.24 12,4.04ZM8.6,4.8A15.7,15.7 0,0 0,7.05 11H4.1A8,8 0,0 1,8.6 4.8ZM4.1,13H7.05A15.7,15.7 0,0 0,8.6 19.2,8 8,0 0,1 4.1,13ZM12,19.96C11.17,18.76 10.05,16.4 9.85,13H14.15C13.95,16.4 12.83,18.76 12,19.96ZM15.4,19.2A15.7,15.7 0,0 0,16.95 13H19.9A8,8 0,0 1,15.4 19.2Z"/>
</vector>
`);
console.log("AdMob APPLICATION_ID:", id.startsWith("ca-app-pub-3940256099942544") ? "probni (Google test)" : "pravi");

// Firebase (Google prijava): google-services.json ide u android/app (Capacitor tada sam uključuje
// com.google.gms.google-services), a plugin za prijavu dobija Google zavisnosti preko rgcfaIncludeGoogle.
const gs = path.join(__dirname, "..", "google-services.json");
if (fs.existsSync(gs)) {
  fs.copyFileSync(gs, path.join(__dirname, "..", "android", "app", "google-services.json"));
  const vars = path.join(__dirname, "..", "android", "variables.gradle");
  if (fs.existsSync(vars)) {
    let v = fs.readFileSync(vars, "utf8");
    if (!/rgcfaIncludeGoogle/.test(v)) { v = v.replace(/ext\s*\{/, "ext {\n    rgcfaIncludeGoogle = true"); fs.writeFileSync(vars, v); }
  }
  console.log("Firebase: google-services.json + rgcfaIncludeGoogle");
}

// Mali widget 2×2 (posećene države + sledeće putovanje): klasa, izgled i prijemnik u manifestu.
{
  const root = path.join(__dirname, "..", "android", "app", "src", "main");
  const src = path.join(__dirname, "widget");
  const put = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(src, from), to); };
  put("AtlasWidget.java", path.join(root, "java", "rs", "atlasputovanja", "app", "AtlasWidget.java"));
  put("atlas_widget.xml", path.join(root, "res", "layout", "atlas_widget.xml"));
  put("atlas_widget_bg.xml", path.join(root, "res", "drawable", "atlas_widget_bg.xml"));
  put("atlas_widget_ring.xml", path.join(root, "res", "drawable", "atlas_widget_ring.xml"));
  put("atlas_widget_info.xml", path.join(root, "res", "xml", "atlas_widget_info.xml"));
  put("AtlasWidgetWide.java", path.join(root, "java", "rs", "atlasputovanja", "app", "AtlasWidgetWide.java"));
  put("atlas_widget_wide.xml", path.join(root, "res", "layout", "atlas_widget_wide.xml"));
  put("atlas_widget_wide_info.xml", path.join(root, "res", "xml", "atlas_widget_wide_info.xml"));
  const str = (dir, label, desc, wide) => {
    fs.mkdirSync(path.join(root, "res", dir), { recursive: true });
    fs.writeFileSync(path.join(root, "res", dir, "atlas_widget_strings.xml"),
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="atlas_widget_label">${label}</string>\n    <string name="atlas_widget_desc">${desc}</string>\n    <string name="atlas_widget_wide_desc">${wide}</string>\n</resources>\n`);
  };
  str("values", "Atlas putovanja", "Posećene države i sledeće putovanje", "Mapa posećenih država i odbrojavanje do sledećeg putovanja");
  str("values-en", "Travel Atlas", "Countries visited and your next trip", "Map of countries visited and a countdown to your next trip");
  let mx = fs.readFileSync(file, "utf8");
  if (!mx.includes('".AtlasWidget"')) {
    mx = mx.replace("</application>", `    <receiver android:name=".AtlasWidget" android:exported="false" android:label="@string/atlas_widget_label">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/atlas_widget_info" />
        </receiver>
    </application>`);
    fs.writeFileSync(file, mx);
  }
  if (!mx.includes('".AtlasWidgetWide"')) {
    mx = mx.replace("</application>", `    <receiver android:name=".AtlasWidgetWide" android:exported="false" android:label="@string/atlas_widget_label">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/atlas_widget_wide_info" />
        </receiver>
    </application>`);
    fs.writeFileSync(file, mx);
  }
  // Kad korisnik izađe iz aplikacije, widget odmah dobija nove brojeve.
  const main = path.join(root, "java", "rs", "atlasputovanja", "app", "MainActivity.java");
  if (fs.existsSync(main)) {
    let j = fs.readFileSync(main, "utf8");
    if (!j.includes("AtlasWidget.refresh")) {
      const body = `public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(AtlasPhotosPlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onPause() {
        super.onPause();
        AtlasWidget.refresh(this);
    }
}`;
      const re = /public class MainActivity extends BridgeActivity\s*\{\s*\}/;
      if (re.test(j)) { j = j.replace(re, body); fs.writeFileSync(main, j); }
      else console.log("MainActivity nije podrazumevana — widget se osvežava samo periodično");
    }
  }
  console.log("Widget: AtlasWidget 2×2 + AtlasWidgetWide 4×2");
  // Uvoz država iz slika (GPS iz EXIF-a, čita se na telefonu): dodatak + dozvola za lokaciju u slikama
  put0(path.join(__dirname, "native", "AtlasPhotosPlugin.java"), path.join(root, "java", "rs", "atlasputovanja", "app", "AtlasPhotosPlugin.java"));
  const mf = path.join(root, "AndroidManifest.xml");
  let m2 = fs.readFileSync(mf, "utf8");
  if (!m2.includes("ACCESS_MEDIA_LOCATION")) { m2 = m2.replace("<application", `<uses-permission android:name="android.permission.ACCESS_MEDIA_LOCATION" />\n    <application`); fs.writeFileSync(mf, m2); }
  { const jm = fs.readFileSync(main, "utf8"); if (!jm.includes("AtlasPhotosPlugin")) throw new Error("MainActivity: AtlasPhotosPlugin nije registrovan"); }
}

// Slike iz dnevnika (files/photos) ne idu u Google rezervnu kopiju u oblaku (ostaju samo na telefonu);
// pri prenosu na novi telefon kablom/uređaj-na-uređaj se prenose.
{
  const res = path.join(__dirname, "..", "android", "app", "src", "main", "res", "xml");
  fs.mkdirSync(res, { recursive: true });
  fs.writeFileSync(path.join(res, "atlas_backup_rules.xml"), `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
    <exclude domain="file" path="photos/" />
</full-backup-content>
`);
  fs.writeFileSync(path.join(res, "atlas_extraction_rules.xml"), `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup>
        <exclude domain="file" path="photos/" />
    </cloud-backup>
</data-extraction-rules>
`);
  let mx = fs.readFileSync(file, "utf8");
  if (!mx.includes("atlas_backup_rules")) {
    mx = mx.replace(/<application\b/, '<application android:fullBackupContent="@xml/atlas_backup_rules" android:dataExtractionRules="@xml/atlas_extraction_rules"');
    fs.writeFileSync(file, mx);
  }
  console.log("Backup: slike isključene iz rezervne kopije u oblaku");
}

// R8: smanjivanje, optimizacija i maskiranje koda (Google Play traži bar 25% pokrivenosti).
// Pravila čuvaju Capacitor most i dodatke, koji se pozivaju po imenu iz JavaScript-a.
{
  const app = path.join(__dirname, "..", "android", "app");
  const gradle = path.join(app, "build.gradle");
  if (fs.existsSync(gradle)) {
    let g = fs.readFileSync(gradle, "utf8");
    if (!g.includes("atlas-r8")) {
      const before = g;
      g = g.replace(/release\s*\{\s*minifyEnabled\s+false\s*\n\s*proguardFiles getDefaultProguardFile\('proguard-android\.txt'\),\s*'proguard-rules\.pro'/,
        "release { // atlas-r8\n            minifyEnabled true\n            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'");
      if (g === before) console.log("R8: build.gradle nema očekivani release blok — maskiranje nije uključeno");
      else { fs.writeFileSync(gradle, g); console.log("R8: uključeno (minifyEnabled true)"); }
    }
  }
  const rules = path.join(app, "proguard-rules.pro");
  let pr = fs.existsSync(rules) ? fs.readFileSync(rules, "utf8") : "";
  if (!pr.includes("atlas-r8")) {
    pr += `
# atlas-r8 — Capacitor most i dodaci se pozivaju po imenu iz JavaScript-a
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keep public class * extends com.getcapacitor.Plugin { *; }
-keepclassmembers class * { @com.getcapacitor.PluginMethod public <methods>; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-keep class io.capawesome.** { *; }
-keep class com.getcapacitor.community.** { *; }
-keep class rs.atlasputovanja.app.** { *; }
-dontwarn com.getcapacitor.**
-dontwarn io.capawesome.**
`;
    fs.writeFileSync(rules, pr);
  }
}
