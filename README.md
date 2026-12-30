# Atlas putovanja

Aplikacija za praćenje putovanja: 195 država sveta koje označavaš kao **posećene** (✓) ili kao one koje **želiš da posetiš** (★).

**Promo stranica:** https://srdjan89np.github.io/atlas-putovanja/
**Politika privatnosti:** https://srdjan89np.github.io/atlas-putovanja/privatnost.html

## Šta je u repozitorijumu

| Folder | Sadržaj |
| --- | --- |
| `app/` | Aplikacija: jedna datoteka `index.html`, bez build koraka. Ovo je izvor za mobilnu aplikaciju. |
| `scripts/`, `package.json`, `capacitor.config.json` | Pakovanje za Android (Capacitor): `scripts/build.js` pravi `www/` sa mapom i d3 u paketu, most ka AdMob-u, sistemskom „Deli“ i dugmetu Nazad. |
| `assets/` | Ikonica i splash ekran (izvor za `capacitor-assets`). |
| `.github/workflows/android.yml` | GitHub pravi APK pri svakoj izmeni aplikacije. |
| `docs/` | Promo stranica koju objavljuje GitHub Pages (*Settings → Pages → `main` / `docs`*). |

Web verzija aplikacije više nije javno objavljena. Na GitHub Pages stoji samo promo stranica.

## Mogućnosti

- **Lista 195 država** grupisana po kontinentima (otvaraju se na dodir), sa pretragom (srpski i engleski nazivi, ISO kod), filterima *Sve / Obišao / Želim*, redosledom *Abecedno / Po godini posete / Po prioritetu* i dugmetom *Na vrh*.
- **Mapa i globus**: države se boje prema oznaci, male države su tačke, prikaz se bira dugmetom *Mapa / Globus*. Kosovo je prikazano kao deo Srbije.
- **Podaci o državi**: glavni grad, stanovništvo, površina, gustina, valuta, jezik, pozivni broj, strana vožnje i najbolje vreme za posetu.
- **Dnevnik**: izbor posećene države i dugme *Dodaj putovanje*, više putovanja po državi (godina, gradovi, beleška), vremenska linija po godinama, poznati gradovi kao tačke na mapi i slika *Moja godina* za deljenje.
- **Plan**: *Ovog meseca* (države kojima je tekući mesec najbolje vreme za posetu), prioritet na listi želja i predlozi država blizu onih koje si obišao. Posećena država može ponovo na listu želja. Predlozi ne obuhvataju države sa upozorenjem za putovanja (State Department SAD, nivo 3 i 4, stanje novembar 2026; spisak je u `TRAVEL_L4` / `TRAVEL_L3`), a takve države na listi želja dobijaju upozorenje.
- **Kviz**: dnevni izazov (ista pitanja za sve tog dana, trenutni i najduži niz dana zaredom), zastave, glavni gradovi i oblik države (obris sa mape), deset pitanja, 15 sekundi po pitanju. Poeni se računaju iz tačnosti i brzine (najviše 2.000).
- **Statistika** (stranica Dostignuća): procenat površine i stanovništva sveta, kontinenti, putovanja, gradovi, putovanja po godinama.
- **Dostignuća**: četrnaest pečata (deset za putovanja, dva za gradove: *Gradski putnik* 25 gradova i *Prestonice* 10 glavnih gradova, dva za kviz: *Bez greške* i *Munjevit*, 1.600+ poena) i napredak po kontinentima, sa porukom kad se dostignuće otključa.
- **Gradovi**: broj gradova i prestonica iz Dnevnika i spisak gradova u Statistici.
- **Uporedi sa prijateljem**: kod mape (deli ili kopiraj), prijateljev kod pokazuje države koje ste obišli oboje, samo jedan od vas i koje želite oboje.
- **Ocena aplikacije**: u Android aplikaciji, posle 10 posećenih država, jednom (najviše dva puta) ponudi ocenu na Google Play-u; link je i na stranici Dostignuća.
- **Podeli mapu**: slika 1080×1350 sa mapom ili globusom i statistikom.
- **Rezervna kopija**: izvoz i uvoz oznaka, beleški i rezultata kviza (JSON), sa podsetnikom posle svakih 10 novih oznaka. U Android aplikaciji kopija se čuva na telefonu u `Documents/Atlas putovanja/`.
- Tri stranice sa donjom navigacijom: **Početna** (mapa, države, dnevnik, plan), **Kviz** i **Dostignuća** (sa rezervnom kopijom).
- Srpski i engleski jezik, svetla i tamna tema, uvodni ekrani.
- Rezervisano mesto za AdMob baner 320×50 na dnu ekrana (`#admob-banner`).

## Čuvanje podataka

Sve se čuva na uređaju:

| Mesto | Sadržaj |
| --- | --- |
| `localStorage` `atlas-putovanja-v1` | oznake država |
| `localStorage` `atlas-putovanja-v1-notes` | putovanja (`{"IT":{"trips":[{"year":"2019","cities":"Rim","note":"…"}]}}`) |
| `localStorage` `atlas-putovanja-v1-prio` | prioriteti liste želja |
| `localStorage` `atlas-lang`, `atlas-view`, `atlas-onboarded`, `atlas-quiz-points`, `atlas-quiz-perfect` | podešavanja |

Kada se stranica otvori kao Claude artifact, oznake i beleške se dodatno čuvaju na Claude nalogu.

## Podaci o državama

Provereno u novembru 2026:

- glavni gradovi, površine, valute i pozivni brojevi upoređeni su sa skupom [mledoze/countries](https://github.com/mledoze/countries);
- broj stanovnika je iz podataka Svetske banke ([datasets/population](https://github.com/datasets/population)), godina 2025.

Nisu provereni prema izvoru: službeni jezici, strana vožnje, najbolje vreme za posetu i koordinate gradova. Koordinate gradova su prošle samo grubu proveru da grad pada u svoju državu na mapi.

## Spoljni resursi

- Mapa: `jsvectormap@1.5.3` (`dist/maps/world.js`) sa jsDelivr-a, samo datoteka sa podacima mape.
- Globus: `d3@7.8.5` sa cdnjs, učitava se kad se globus uključi.
- Fontovi: Bricolage Grotesque, Atkinson Hyperlegible i JetBrains Mono sa Google Fonts.

Za mobilnu aplikaciju ove datoteke treba upakovati lokalno, da aplikacija radi bez interneta.

## Android aplikacija (APK)

APK pravi GitHub, ništa se ne instalira na računar.

- **Gde je APK:** [Releases](https://github.com/srdjan89np/atlas-putovanja/releases/latest) → `atlas-putovanja.apk`.
- **Kada se pravi:** posle svake izmene u `app/`, `scripts/`, `assets/` ili ručno: *Actions → Android APK → Run workflow*.
- **Potpis:** bez tajnih podataka pravi se debug APK, pa nova verzija traži deinstalaciju stare. Za stalni potpis (i `.aab` za Google Play) upiši u *Settings → Secrets and variables → Actions*: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- **Oglasi:** baner je na dnu ekrana. AdMob ID aplikacije i banera su u `admob.config.json` (Secrets `ADMOB_APP_ID` i `ADMOB_BANNER_ID` imaju prednost ako postoje). Za probne oglase: `ADMOB_TEST=1`.
- **Paket:** `rs.atlasputovanja.app`. Mapa i globus rade bez interneta; fontovi se učitavaju sa interneta, a bez njega se koriste sistemski.

Lokalno: `npm install`, `npm run android:init` (jednom), `npm run android:sync`, `npm run android:open`.
