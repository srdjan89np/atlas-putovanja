# Testovi

Automatski testovi aplikacije u pregledaču (Playwright). Pokreću se na GitHub Actions pre svake verzije
(`.github/workflows/tests.yml`, poziva ga `android.yml`): ako ijedan test padne, APK i AAB se ne prave.

Svaki test se pokreće dva puta, na srpskom i na engleskom, sa demo podacima i fiksnim datumom (6. decembar 2026).

| Fajl | Šta proverava |
| --- | --- |
| `ekrani.test.js` | svi glavni ekrani na 280, 320, 360 i 412 px: ništa ne izlazi van ekrana, nema ćirilice |
| `pristupacnost.test.js` | dugmad i linkovi imaju naziv, slike alt, polja oznaku |
| `plan-let-fraze.test.js` | let i podsetnici, deljenje i uvoz plana puta, osnovne fraze, prevodi |
| `pecati.test.js` | dnevnik: pečati po datumu, ostala putovanja, novo putovanje |
| `demo.test.js` | demo režim ima sve funkcije, pravi podaci ostaju netaknuti |
| `sekcije.test.js` | sekcije su podrazumevano zatvorene i pamte stanje |
| `datumi-nazad.test.js` | prazna polja za datum, dugme Nazad, link koji otvara uvoz plana |

Lokalno: `npm ci && node scripts/build.js && node tests/run.js` (treba `playwright` ili `playwright-core`).
Novi test: fajl `ime.test.js` koji koristi `tests/harness.js` i ispisuje `PASS …` / `FAIL …`.
