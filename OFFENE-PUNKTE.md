# Offene Punkte

## Vor dem Start (1. Januar 2027)

- [ ] **14 Wortgruppen-Entwürfe prüfen** (`daten/wortgruppen/2027-01-01.json` bis `2027-01-14.json`):
      durchspielen (`npm run dev`, `?datum=…`), anpassen, dann `"status": "freigegeben"` setzen.
- [ ] **Weitere Wortgruppen-Rätsel** ab dem 15. Januar 2027 schreiben. Das Prüfskript warnt, wenn der Vorrat unter 7 Tage fällt.
- [ ] **Lösungswörter sichten** (`daten/woertchen/loesungen.txt`, 862 Wörter, reicht bis etwa Mai 2029).
      Die ersten 14 Tage sind bewusst leichte Wörter (STERN, WOLKE, KATZE …). Ungeeignete Wörter weiter
      unten einfach durch andere aus `erlaubt.txt` ersetzen.
- [x] Impressum eingetragen.
- [ ] **Netlify-Auftragsverarbeitungsvertrag (DPA) abschließen:** In der Datenschutzerklärung steht, dass er besteht. Netlify stellt ihn unter netlify.com/gdpr-ccpa bereit (unterschreiben und an privacy@netlify.com senden bzw. im Konto akzeptieren).
- [x] Datenschutzerklärung geschrieben (passt sich automatisch an, wenn AdSense eingeschaltet wird). Optional von einem Anwalt oder einem Generator gegenprüfen lassen.
- [x] Domain rätselhimmel.de gekauft und im Code eingetragen.
- [ ] Domain bei Netlify verbinden (README Abschnitt 7, Schritt 5).
- [ ] Google Search Console: Domain bestätigen und `https://xn--rtselhimmel-l8a.de/sitemap-index.xml` einreichen.
- [ ] Empfehlung: zusätzlich `raetselhimmel.de` (ohne Umlaut) sichern und auf rätselhimmel.de umleiten.
- [ ] Prüfen, ob der Name „Rätselhimmel“ markenrechtlich frei ist (DPMA-Register, EUIPO).
- [ ] **Netlify und GitHub einrichten**, inklusive Build-Hook-Secret (siehe README, Abschnitt 7).

## Werbung (AdSense)

- [ ] AdSense-Konto beantragen (geht erst mit eigener Domain und etwas Inhalt).
- [ ] DSGVO-Einwilligungsmitteilung in AdSense einrichten, Anzeigenblöcke anlegen, IDs in `src/config.ts` eintragen und `aktiv: true` setzen.
- [ ] In AdSense ungeeignete Werbekategorien sperren (Kinder als Zielgruppe!).

## Kreuzworträtsel

- [ ] Fragenliste `daten/kreuzwortraetsel/fragen.txt` durchsehen: 1.501 Wörter, davon 492 mit mittlerer und 403 mit
      kniffliger Frage. Vor allem die kniffligen Fragen bitte prüfen, ob sie fair und eindeutig sind.
      Je mehr Wörter, desto seltener wiederholt sich etwas.

## Kreuzworträtsel-Hilfe

- [ ] Die Fragensammlung (1.501 Wörter) weiter ausbauen. Je mehr eigene Fragen in `fragen.txt` stehen, desto öfter findet die
      Hilfe eine Lösung zur Frage, und es entstehen mehr Seiten für Google. Gute Quelle: deine eigenen Rätselbücher.
- [ ] Optional: Formular „Lösung vorschlagen“ (bräuchte einen Dienst wie Netlify Forms, dann Datenschutz ergänzen).

## Inhalte

- [ ] **Echte Cover** für die 9 Bücher als Bild (z. B. .jpg, ca. 300 px breit) in `public/buecher/` legen und in `daten/buecher.json` bei `cover` eintragen – derzeit sind es Platzhalter mit Titel.
- [ ] Weitere Bücher in `daten/buecher.json` ergänzen (Format: siehe die vorhandenen Einträge).
- [ ] **PDFs zum Ausdrucken** erstellen und in `daten/ausdrucken.json` eintragen.
- [ ] Ein Vorschaubild für das Teilen in sozialen Netzen (`og:image`, 1200×630 px) gestalten.

## Ideen für später

- Kinder-Modus (z. B. Wörtchen mit 4 Buchstaben, eigene leichte Wortliste)
- Weitere Spiele (z. B. Wortsuche im Browser)
- Sudoku „Sehr leicht“ (4×4 oder 6×6) für Kinder
- Newsletter oder RSS-Feed für neue Rätsel bzw. Bücher (Datenschutz beachten)
- Spielstand auf ein anderes Gerät übertragen (Export/Import als Code)
