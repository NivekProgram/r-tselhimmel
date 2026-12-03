# Rätselhimmel

Deutsches Rätselportal für Kinder, Erwachsene und Senioren: jeden Tag neue Worträtsel, ohne Werbebanner,
ohne Tracking, ohne Anmeldung.

- **Wörtchen**: Errate ein deutsches Wort mit 5 Buchstaben in 6 Versuchen.
- **Wortgruppen**: Sortiere 16 Wörter in 4 Gruppen à 4.
- **Sudoku**: jeden Tag drei neue Sudokus (Leicht, Mittel, Schwer), auch zum Ausdrucken.
- **Kreuzworträtsel**: jeden Tag ein neues Rätsel mit rund 16 Fragen, auch zum Ausdrucken.
- **Rätsel zum Ausdrucken**: Großdruck, Wortsuche und Sudoku als PDF.
- **Buch-Hinweise**: dezente Hinweise auf deine Rätselbücher (Amazon KDP).

Technik: [Astro](https://astro.build) mit TypeScript, rein statisch. Es gibt keinen Server und keine Datenbank.
Spielstände liegen nur im Browser (localStorage).

---

## 1. Starten

Voraussetzung ist **Node.js 22** ([nodejs.org](https://nodejs.org), die LTS-Version).

```bash
npm install
```

```bash
npm run dev
```

Danach öffnest du <http://localhost:4321>.

Im Entwicklungsmodus siehst du **auch Entwürfe und künftige Rätsel**. Mit `?datum=` springst du zu einem bestimmten Tag:

- `http://localhost:4321/wortgruppen/?datum=2027-01-05`
- `http://localhost:4321/woertchen/?datum=2027-01-05`

So prüfst du jedes Rätsel, bevor du es freigibst.

## 2. Testen und bauen

| Befehl | Was passiert |
|---|---|
| `npm test` | Unit-Tests (Bewertung inkl. doppelter Buchstaben, Datum/Zeitzone, Statistik, Wortgruppen, Wortlisten, Sudoku-Generator, Teilen) |
| `npm run pruefen` | Prüft alle Wortgruppen-Rätsel in `daten/wortgruppen/` |
| `npm run build` | Prüft die Rätsel und baut die fertige Website nach `dist/` |
| `npm run preview` | Zeigt den fertigen Build lokal an, also so wie online |

Hat ein Rätsel einen Fehler, bricht `npm run build` ab. So geht nichts Kaputtes online.

## 3. Neue Wortgruppen-Rätsel eintragen

Pro Tag gibt es eine Datei `daten/wortgruppen/JJJJ-MM-TT.json`:

```json
{
  "datum": "2027-01-15",
  "status": "entwurf",
  "gruppen": [
    { "name": "Obst", "schwierigkeit": 1, "woerter": ["APFEL", "BIRNE", "KIRSCHE", "PFLAUME"] },
    { "name": "…", "schwierigkeit": 2, "woerter": ["…", "…", "…", "…"] },
    { "name": "…", "schwierigkeit": 3, "woerter": ["…", "…", "…", "…"] },
    { "name": "…", "schwierigkeit": 4, "woerter": ["…", "…", "…", "…"] }
  ]
}
```

**Regeln** (das Prüfskript kontrolliert sie):

- Der Dateiname muss zum `datum` passen.
- Genau 4 Gruppen mit je 4 Wörtern, also 16 **verschiedene** Wörter.
- Jede `schwierigkeit` (1 = leicht/gelb, 2 = mittel/grün, 3 = knifflig/blau, 4 = um die Ecke gedacht/lila) kommt genau einmal vor.
- `status` ist entweder `"entwurf"` oder `"freigegeben"`. **Online erscheint nur „freigegeben“.**
- Wörter mit mehr als 14 Zeichen erzeugen einen Hinweis, weil sie auf kleinen Handys eng werden.

**Wichtig beim Ausdenken:** Es darf nur **eine** gültige Aufteilung geben. Passt ein Wort in zwei Gruppen,
muss die andere Gruppe auch ohne dieses Wort vollständig sein. Sonst ist das Rätsel unfair.

**Ablauf:**

1. Datei anlegen mit `"status": "entwurf"`.
2. Mit `npm run dev` und `?datum=…` durchspielen.
3. `"status": "freigegeben"` setzen.
4. `npm run pruefen` ausführen, dann committen und pushen.

Online erscheint ein Rätsel frühestens an seinem Tag. Im Archiv steht es ab dem Folgetag.

## 4. Wörtchen-Wortlisten

- `daten/woertchen/loesungen.txt` enthält die Lösungswörter. **Die Reihenfolge ist der Spielplan:**
  Zeile 1 gehört zum 1. Januar 2027, Zeile 2 zum 2. Januar und so weiter. Aktuell sind es 862 Wörter, das reicht etwa bis Mai 2029.
  Danach beginnt die Liste von vorn.
  - Neue Wörter hängst du **nur unten an**.
  - Wörter vergangener Tage änderst oder löschst du **nicht**, sonst ändern sich die Archiv-Rätsel.
  - Künftige Wörter darfst du austauschen. Ein Austausch an Ort und Stelle verschiebt nichts.
- `daten/woertchen/erlaubt.txt` enthält zusätzlich erlaubte Rateversuche. Alle Lösungswörter sind automatisch erlaubt.
- Format beider Dateien: ein Wort pro Zeile, Kleinbuchstaben, a–z, ä, ö, ü, **kein ß**. Zeilen mit `#` sind Kommentare.
- `npm test` prüft das Format, doppelte Wörter und den Vorrat.

**Quelle und Lizenz:** Die Listen sind aus [wordfreq](https://github.com/rspeer/wordfreq) von Robyn Speer abgeleitet
(Daten unter **CC BY-SA 4.0**). Hunspell `de_DE` diente als Rechtschreibfilter, die Lösungswörter habe ich von Hand ausgewählt.
Deshalb stehen auch diese Listen unter CC BY-SA 4.0. Die Namensnennung steht auf `/lizenzen/`. Diese Seite muss online bleiben.

Neue Kandidaten erzeugst du mit `skripte/wortlisten/kandidaten.py`. Wie das geht, steht in der Datei selbst.

## 4b. Sudoku

Die Sudokus werden **automatisch aus dem Datum berechnet** (`src/lib/sudoku/generator.ts`). Du musst nichts
pflegen. Jedes Rätsel hat genau eine Lösung und ist ohne Raten lösbar:

| Stufe | Vorgaben | Nötige Techniken |
|---|---|---|
| Leicht | 37–38 | nur „einzige Möglichkeit“ |
| Mittel | 29–31 | nur „einzige Möglichkeit“, aber versteckter |
| Schwer | 24–26 | zusätzlich Paare bzw. Block-Zeilen-Ausschluss |

- Mit `?datum=JJJJ-MM-TT&stufe=schwer` siehst du in der Entwicklung jeden Tag an.
- Der Knopf „Drucken“ erzeugt ein DIN-A4-Blatt nur mit den Vorgaben.
- **Achtung:** Eine Änderung am Generator ändert auch alle vergangenen Sudokus im Archiv. Ein Test
  (`feste Beispielrätsel bleiben unverändert`) schlägt dann Alarm. Bewusst ändern geht mit `npx vitest run -u`.

## 4c. Kreuzworträtsel

Das Rätsel des Tages baut ein Generator (`src/lib/kreuzwort/generator.ts`) aus dem Datum und der Liste
`daten/kreuzwortraetsel/fragen.txt` zusammen, mit etwa 16 Wörtern auf höchstens 13 × 13 Feldern.

**Format der Liste:** eine Zeile pro Wort.

```
APFEL | Kernobst | 2: Wurde Schneewittchen zum Verhängnis | 3: Fällt nicht weit vom Stamm
KARTE | Gruß aus dem Urlaub | Plan zum Wandern
BÄR | Großes Raubtier, das Honig liebt
```

- Mehrere Fragen trennst du mit `|`.
- **Schwierigkeit:** Fragen ohne Vorsatz sind leicht. `2:` steht für mittel, `3:` für knifflig.
  Jedes Tagesrätsel mischt automatisch **2–3 knifflige**, etwa ein Drittel leichte und sonst mittlere Fragen.
  Knifflige Fragen sind im Rätsel mit „knifflig“ markiert.
- Dasselbe Wort darf in mehreren Zeilen stehen, die Fragen werden zusammengeführt. So kannst du später einfach
  unten neue Fragen ergänzen, zum Beispiel `ROM | 3: Ewige Stadt`.
- Umlaute und ß darfst du normal schreiben. Im Gitter werden daraus AE, OE, UE und SS.
- Erlaubt sind 3 bis 10 Buchstaben. Jedes Wort darf nur einmal vorkommen.
- Die Frage darf das Wort nicht verraten, also etwa „Steinpilz“ als Frage zu PILZ ist nicht erlaubt.
- `npm test` prüft all das und nennt die Zeilennummer.
- **Hinweis:** Neue Wörter oder geänderte Fragen verändern auch vergangene Archiv-Rätsel. Das ist unproblematisch,
  der Test „Fingerabdruck“ zeigt es nur an. Bestätigen kannst du das mit `npx vitest run -u`.
- Mit `?datum=JJJJ-MM-TT` siehst du in der Entwicklung jeden Tag an.

## 4d. Kreuzworträtsel-Hilfe (`/kreuzwortraetsel-hilfe/`)

Das Konzept ist wie bei bekannten Lösungshilfen: Frage eingeben, mit Vorschlägen beim Tippen. Dazu wählst du die Anzahl der Buchstaben,
und es erscheinen Kästchen für bekannte Buchstaben. Der Inhalt ist **eigen bzw. frei lizenziert**:

- **Fragen-Suche:** durchsucht `daten/kreuzwortraetsel/fragen.txt`, also dieselbe Liste wie das tägliche Kreuzworträtsel.
  Jede neue Frage dort macht die Hilfe besser.
- **Muster-Suche:** `daten/kreuzwort-hilfe/woerter.txt` mit rund 187.000 Wörtern von 2 bis 15 Buchstaben, häufige zuerst, aus wordfreq
  (CC BY-SA 4.0). Anstößige Wörter sind herausgefiltert. Zum Neu-Erzeugen dient `skripte/wortlisten/hilfe_woerter.py`.
- **Fragen-Seiten für Google:** Für jede Frage entsteht automatisch eine eigene Seite, z. B.
  `/kreuzwortraetsel-hilfe/frage/hauptstadt-italiens/`, mit strukturierten Daten (FAQ). Eine Übersicht gibt es unter
  `/kreuzwortraetsel-hilfe/fragen/`.
- Suchen sind als Link teilbar, z. B. `/kreuzwortraetsel-hilfe/?laenge=5&muster=K?TZE`.

**Bitte keine Einträge fremder Lösungsseiten übernehmen.** Solche Sammlungen sind als Datenbank geschützt (§ 87b UrhG).

## 5. Bücher eintragen (`daten/buecher.json`)

```json
{
  "id": "grossdruck-band-1",
  "titel": "Mein Rätselbuch in großer Schrift",
  "untertitel": "Band 1",
  "beschreibung": "Kurzer, neutraler Satz zum Buch.",
  "cover": "/buecher/grossdruck-band-1.webp",
  "coverAlt": "Cover: Mein Rätselbuch in großer Schrift",
  "link": "https://www.amazon.de/dp/ASIN?tag=DEINTAG-21",
  "affiliate": true,
  "zeigeBei": ["woertchen", "wortgruppen", "ausdrucken", "start"]
}
```

- Lege das Cover als Datei in `public/buecher/` ab, am besten als WebP, etwa 300 px breit. Bitte **nicht** von Amazon verlinken:
  Das wäre eine Verbindung zu einem Drittanbieter.
- `zeigeBei` steuert, unter welchen Seiten das Buch erscheint (`woertchen`, `wortgruppen`, `sudoku`, `ausdrucken`, `start`). Pro Seite werden höchstens 2 Bücher gezeigt.
- Deine eigenen Bücher tragen `"affiliate": false`. Nur bei fremden Büchern mit Partnerlink setzt du `true`, dann erscheint „Werbung / Affiliate-Link“ samt Amazon-Partner-Hinweis.
- Das passende Buch erscheint auch im „Geschafft“-Hinweis über dem Tagesrätsel (über `zeigeBei`, z. B. `"sudoku"`).
- Mit `"aktiv": false` blendest du ein Buch aus.
- Die Texte bleiben bitte neutral, ohne „Kauf jetzt!“. Auch Kinder lesen mit, und direkte Kaufaufforderungen an Kinder sind unzulässig (UWG).

## 5b. Seite „Buchempfehlungen“ (`/buchempfehlungen/`)

Die Kategorien stehen oben in `daten/buecher.json` unter `kategorien`, z. B. Rätselbücher, Großdruck,
Rätsel-Duelle, Quizbücher, Sudoku und Kinder. Jedes Buch ordnest du mit `"kategorie": "raetsel-duell"` ein.
Kategorien ohne Bücher zeigen „Hier kommen bald Empfehlungen“.

Zusätzliche Orte über `zeigeBei`:
- `abschluss`: Buchtipp im Pop-up nach dem Lösen (das erste passende Buch)
- `seitenleiste`: Werbefläche links und rechts, solange AdSense aus ist

## 5c. Werbung links und rechts (Google AdSense)

Auf breiten Bildschirmen ab etwa 1200 px gibt es links und rechts je eine Werbefläche. Auf dem Handy erscheinen sie nicht,
auf Impressum, Datenschutz, Lizenzen und der 404-Seite auch nicht.

**Solange AdSense aus ist** (`WERBUNG.aktiv: false` in `src/config.ts`), zeigen die Flächen deine Bücher.
Dafür braucht es weder Cookies noch Banner.

**AdSense einschalten:**
1. Bei <https://adsense.google.com> ein Konto anlegen und die Website (mit deiner Domain) bestätigen lassen.
2. In AdSense **zwei vertikale Anzeigenblöcke** anlegen, z. B. 160 × 600, und deren IDs notieren.
3. **Einwilligungsbanner:** Unter **Datenschutz & Mitteilungen → DSGVO** eine Mitteilung erstellen und veröffentlichen.
   Das ist Googles zertifiziertes Einwilligungs-Tool, das in der EU Pflicht ist. Es wird automatisch mit den Anzeigen eingeblendet.
   Einen eigenen Code brauchst du dafür nicht.
4. In `src/config.ts` diese Werte setzen:
   - `aktiv: true`
   - `adsenseClient` (deine Publisher-ID, `ca-pub-…`)
   - `slotLinks` und `slotRechts`
5. Committen und hochladen. Danach passiert automatisch:
   - Das Google-Skript wird geladen, und die Anzeigen erscheinen mit der Kennzeichnung „Anzeige“.
   - `/ads.txt` wird mit deiner Publisher-ID gefüllt.
   - Im Footer erscheint „Datenschutz-Einstellungen“, über den Besucher ihre Einwilligung ändern können.
   - Die Texte „ohne Werbebanner, ohne Tracking“ werden ausgetauscht.
6. **Datenschutzerklärung anpassen**: In `src/pages/datenschutz.astro` steht in Abschnitt 4 ein Platzhalter dafür.

**Wichtig, weil auch Kinder die Seite nutzen:** Prüfe in AdSense unter **Blockierungseinstellungen**, welche Werbekategorien
erlaubt sind (z. B. Glücksspiel, Dating und Alkohol sperren), und ob personalisierte Werbung überhaupt angeboten werden soll.

## 6. Rätsel zum Ausdrucken (`daten/ausdrucken.json`)

So machst du aus einem Platzhalter ein echtes PDF:

1. PDF in einen Ordner unter `public/pdf/` legen, z. B. `public/pdf/sudoku/sudoku-leicht-01.pdf`.
2. In `daten/ausdrucken.json` beim Eintrag `"pdf": "/pdf/sudoku/sudoku-leicht-01.pdf"` ergänzen.

Optional sind `"seiten": 2` und `"vorschaubild": "/pdf/sudoku/sudoku-leicht-01.webp"`.
Einträge ohne `pdf` erscheinen als „Bald verfügbar“.

## 7. Kostenlos online stellen mit Netlify

> Warum nicht Vercel? Der kostenlose Hobby-Tarif von Vercel ist nur für **nicht-kommerzielle** Projekte erlaubt.
> Affiliate-Links machen die Seite kommerziell. Netlify erlaubt das im kostenlosen Tarif.

1. **GitHub-Repository anlegen:** auf <https://github.com/new> ein Repository erstellen, z. B. `raetselhimmel`, gern privat.
2. **Projekt hochladen:**

   ```bash
   git remote add origin https://github.com/DEIN-NAME/raetselhimmel.git
   ```

   ```bash
   git push -u origin main
   ```

3. **Netlify verbinden:** Bei <https://app.netlify.com> mit GitHub anmelden. Dann **Add new site → Import an existing project**
   wählen und das Repository aussuchen. Build-Befehl und Ordner liest Netlify aus `netlify.toml`, dort musst du nichts eintragen.
4. **Domain im Code:** `rätselhimmel.de` ist bereits eingetragen (`astro.config.mjs`, technisch `xn--rtselhimmel-l8a.de`).
   Eine Umgebungsvariable `SITE_URL` brauchst du nicht. Falls du sie bei Netlify schon angelegt hast, lösche sie oder setze sie auf
   `https://xn--rtselhimmel-l8a.de`.
5. **Domain bei Netlify verbinden:** **Domain management → Add a domain** → `rätselhimmel.de` eingeben.
   - Variante A (einfachste): Netlify DNS nutzen. Netlify zeigt dir vier Nameserver, die du beim Domain-Anbieter einträgst.
   - Variante B: DNS beim Anbieter behalten und dort eintragen: einen `A`-Eintrag für die Hauptdomain auf die IP, die Netlify anzeigt,
     und einen `CNAME`-Eintrag für `www` auf `deine-seite.netlify.app`.
   - Als **primäre Domain** `rätselhimmel.de` (ohne www) wählen. Netlify leitet dann `www` und die `.netlify.app`-Adresse automatisch dorthin um.
   - HTTPS richtet Netlify automatisch ein (kann nach der DNS-Umstellung ein paar Stunden dauern).
6. **Täglichen Neu-Build einrichten:** Er sorgt dafür, dass neue Archivseiten und Rätsel um Mitternacht online gehen.
   - In Netlify unter **Site configuration → Build & deploy → Build hooks** einen Hook anlegen, Name z. B. „täglich“, und die URL kopieren.
   - In GitHub unter **Settings → Secrets and variables → Actions → New repository secret** das Secret `NETLIFY_BUILD_HOOK` anlegen und die kopierte URL eintragen.
   - Fertig: Der Workflow `.github/workflows/taeglich-neu-bauen.yml` ruft den Hook jede Nacht auf.
     Unter **Actions → Täglich neu bauen → Run workflow** kannst du ihn zum Test auch von Hand starten.

Auch ohne Neu-Build wechselt das Wörtchen im Browser pünktlich um Mitternacht. Wortgruppen-Rätsel liegen jeweils einen Tag im Voraus bereit.
Nur neue Archivseiten brauchen den Build.

**Netlify-Logs und Datenschutz:** Netlify verarbeitet beim Seitenaufruf IP-Adressen (Server-Logs) in den USA.
Das gehört in deine Datenschutzerklärung. Wer das vermeiden möchte, kann denselben `dist/`-Ordner bei einem deutschen
Hoster hochladen, z. B. per FTP. Die Seite ist rein statisch und läuft überall.

## 8. Projektstruktur

```
daten/                     ← hier pflegst du Inhalte
  woertchen/               Wortlisten (Lösungen = Spielplan, erlaubte Wörter)
  wortgruppen/             ein Rätsel pro Tag als JSON
  buecher.json             Buch-Hinweise
  ausdrucken.json          Kategorien und PDFs
public/                    Cover-Bilder, PDFs, Favicon
src/
  config.ts                Seitenname, Beschreibung, Amazon-Hinweis
  lib/                     Spiellogik (getestet): Bewertung, Datum, Statistik, Prüfregeln …
  scripts/                 Browser-Code der Spiele
  components/ layouts/     Bausteine der Seiten
  pages/                   eine Datei = eine Seite
  styles/                  Farben, Schriften, Hell/Dunkel/Kontrast
skripte/                   Prüfskript, Wortlisten-Helfer
tests/                     Unit-Tests
```

Farben änderst du zentral in `src/styles/global.css` unter `:root`.

## 9. Datenschutz und Barrierefreiheit (Stand der ersten Version)

- Kein Tracking, keine externen Schriften oder Skripte.
- **Speichern nur mit Einwilligung:** Beim ersten Besuch fragt ein Pop-up, ob der Fortschritt auf dem Gerät
  gespeichert werden darf (gelöste Tagesrätsel, Statistik, Einstellungen). Ohne „Ja“ bleibt alles nur bis zum
  Schließen der Seite erhalten. Ändern lässt sich das jederzeit über „Speicher-Einstellungen“ im Seitenfuß; „Nein“
  löscht sofort alle gespeicherten Daten. Impressum und Datenschutz sind ohne Pop-up lesbar (Logik: `src/lib/speicher.ts`).
- Einstellungen: Hell, Dunkel oder automatisch, große und sehr große Schrift, hoher Kontrast, Animationen aus.
- Die Spiele lassen sich vollständig mit der Tastatur bedienen. Bildschirmleser bekommen die Rückmeldungen angesagt.
- Rückmeldungen gibt es immer als Farbe **und** Symbol (● ○ ✕), damit auch farbenblinde Menschen spielen können.
