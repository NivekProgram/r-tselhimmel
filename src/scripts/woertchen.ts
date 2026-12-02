/** Wörtchen im Browser: Spielfeld, Tastatur, Speichern, Statistik, Teilen. */

import {
  BESCHREIBUNG,
  MAX_VERSUCHE,
  SYMBOL,
  WORTLAENGE,
  bewerte,
  istGewonnen,
  tastenStatus,
  type Bewertung,
} from '../lib/woertchen/bewertung';
import { berlinDatum, datumLesbar, istGueltigesDatum, nummerFuerDatum, STARTDATUM } from '../lib/tag';
import { entschleiere } from '../lib/verschleierung';
import { angezeigteSerie, ausJson, eintragen, gewinnQuote } from '../lib/statistik';
import { lesen, leseText, schreiben } from '../lib/speicher';
import { woertchenTeilen } from '../lib/teilen';
import {
  bewegungReduziert,
  einDialogOffen,
  oeffneDialog,
  startCountdown,
  teilen,
  zeichneStatistik,
  zeigeAbschluss,
  zeigeMeldung,
} from './ui';

interface Spielstand {
  versuche: string[];
  fertig: boolean;
  gewonnen: boolean;
}

const LOB = ['Genial!', 'Großartig!', 'Klasse!', 'Sehr gut!', 'Geschafft!', 'Puh, knapp!'];
const BUCHSTABE = /^[a-zäöü]$/;

export async function starteWoertchen(): Promise<void> {
  const gefunden = document.querySelector<HTMLElement>('[data-woertchen]');
  if (!gefunden) return;
  const wurzel: HTMLElement = gefunden;

  const $ = <T extends HTMLElement>(sel: string) => wurzel.querySelector<T>(sel)!;
  const reihen = [...wurzel.querySelectorAll<HTMLElement>('[data-reihe]')];
  const tasten = new Map<string, HTMLButtonElement>();
  wurzel.querySelectorAll<HTMLButtonElement>('[data-taste]').forEach((t) => tasten.set(t.dataset.taste!, t));
  const hinweis = $<HTMLElement>('[data-hinweis]');
  const ansage = $<HTMLElement>('[data-ansage]');
  const istDev = wurzel.dataset.dev === 'ja';

  // ---------- Daten laden ----------
  let loesungen: string[];
  let erlaubt: Set<string>;
  try {
    const antwort = await fetch('/daten/woertchen.json');
    const daten = (await antwort.json()) as { e: string[]; l: string };
    loesungen = entschleiere<string[]>(daten.l);
    erlaubt = new Set([...daten.e, ...loesungen]);
  } catch {
    hinweis.textContent = 'Die Wörter konnten nicht geladen werden. Bitte lade die Seite neu.';
    hinweis.hidden = false;
    return;
  }

  // ---------- Welches Rätsel? ----------
  const heute = berlinDatum();
  const parameter = new URLSearchParams(location.search).get('datum');
  let datum = wurzel.dataset.datum ?? heute;
  if (istDev && parameter && istGueltigesDatum(parameter)) datum = parameter;
  const istArchiv = wurzel.dataset.modus === 'archiv';
  const nummer = nummerFuerDatum(datum);
  const uebung = nummer < 1;

  let loesung: string;
  if (uebung) {
    loesung = loesungen[Math.floor(Math.random() * loesungen.length)];
    hinweis.innerHTML = `Das erste Tagesrätsel erscheint am <strong>${datumLesbar(STARTDATUM)}</strong>. Bis dahin kannst du hier mit zufälligen Wörtern üben.`;
    hinweis.hidden = false;
    $<HTMLElement>('[data-unterzeile]').textContent = 'Übungsrunde';
  } else {
    loesung = loesungen[(nummer - 1) % loesungen.length];
    if (!istArchiv) $<HTMLElement>('[data-unterzeile]').textContent = `Rätsel Nr. ${nummer} · ${datumLesbar(datum, true)}`;
    if (istDev && datum !== heute) {
      hinweis.textContent = `Entwicklungsansicht: Rätsel vom ${datumLesbar(datum)}.`;
      hinweis.hidden = false;
    }
  }

  // ---------- Zustand ----------
  const speicherSchluessel = `woertchen:spiel:${datum}`;
  const stand: Spielstand = uebung
    ? { versuche: [], fertig: false, gewonnen: false }
    : lesen<Spielstand>(speicherSchluessel, { versuche: [], fertig: false, gewonnen: false });
  // Schutz vor manipulierten oder veralteten Daten
  stand.versuche = stand.versuche.filter((v) => typeof v === 'string' && [...v].length === WORTLAENGE).slice(0, MAX_VERSUCHE);
  let eingabe = '';
  let sperre = false;

  const speichern = () => {
    if (!uebung) schreiben(speicherSchluessel, stand);
  };

  // ---------- Darstellung ----------
  const kachelnVon = (z: number) => [...reihen[z].querySelectorAll<HTMLElement>('.kachel')];

  function zeigeBewertung(zeile: number, wort: string, bewertung: Bewertung[], animiert: boolean): Promise<void> {
    const kacheln = kachelnVon(zeile);
    const buchstaben = [...wort];
    const ruhig = !animiert || bewegungReduziert();
    const schritt = ruhig ? 0 : 260;
    kacheln.forEach((k, i) => {
      const setzen = () => {
        k.querySelector('.buchstabe')!.textContent = buchstaben[i];
        k.querySelector('.symbol')!.textContent = SYMBOL[bewertung[i]];
        k.dataset.zustand = bewertung[i];
        k.setAttribute('aria-label', `${buchstaben[i].toUpperCase()}, ${BESCHREIBUNG[bewertung[i]]}`);
      };
      if (ruhig) {
        setzen();
      } else {
        window.setTimeout(() => {
          k.classList.add('aufdecken');
          window.setTimeout(setzen, 220);
        }, i * schritt);
      }
    });
    return new Promise((fertig) => window.setTimeout(fertig, ruhig ? 0 : schritt * WORTLAENGE + 250));
  }

  function zeigeEingabe(): void {
    const zeile = stand.versuche.length;
    if (zeile >= MAX_VERSUCHE) return;
    const buchstaben = [...eingabe];
    kachelnVon(zeile).forEach((k, i) => {
      k.querySelector('.buchstabe')!.textContent = buchstaben[i] ?? '';
      k.dataset.zustand = buchstaben[i] ? 'getippt' : 'leer';
    });
  }

  function aktualisiereTastatur(): void {
    const status = tastenStatus(stand.versuche.map((wort) => ({ wort, bewertung: bewerte(loesung, wort) })));
    for (const [buchstabe, taste] of tasten) {
      const s = status.get(buchstabe);
      if (s) {
        taste.dataset.zustand = s;
        taste.setAttribute('aria-label', `${buchstabe.toUpperCase()}, ${BESCHREIBUNG[s]}`);
      }
    }
  }

  function wackeln(): void {
    const reihe = reihen[stand.versuche.length];
    if (!reihe || bewegungReduziert()) return;
    reihe.classList.remove('wackeln');
    void reihe.offsetWidth;
    reihe.classList.add('wackeln');
  }

  // ---------- Statistik ----------
  const statistikSchluessel = 'woertchen:statistik';

  function zeigeStatistik(): void {
    const s = ausJson(leseText(statistikSchluessel));
    const heutigeNr = nummerFuerDatum(heute);
    const aktuell = stand.fertig && stand.gewonnen && !istArchiv && !uebung ? String(stand.versuche.length) : '';
    zeichneStatistik(
      $<HTMLElement>('[data-statistik-inhalt]'),
      { gespielt: s.gespielt, quote: gewinnQuote(s), serie: angezeigteSerie(s, heutigeNr), beste: s.besteSerie },
      Array.from({ length: MAX_VERSUCHE }, (_, i) => ({
        label: String(i + 1),
        anzahl: s.verteilung[String(i + 1)] ?? 0,
        hervorheben: aktuell === String(i + 1),
      })),
      'Gelöst nach Versuchen',
    );
    oeffneDialog('woertchen-statistik');
  }
  wurzel.querySelectorAll('[data-statistik-oeffnen]').forEach((k) => k.addEventListener('click', zeigeStatistik));

  // ---------- Spielende ----------
  let countdownLaeuft = false;

  function zeigeErgebnis(): void {
    $<HTMLElement>('[data-tastatur]').hidden = true;
    const box = $<HTMLElement>('[data-ergebnis]');
    box.hidden = false;
    const titel = $<HTMLElement>('[data-ergebnis-titel]');
    const text = $<HTMLElement>('[data-ergebnis-text]');
    if (stand.gewonnen) {
      titel.textContent = LOB[stand.versuche.length - 1];
      text.textContent = `Du hast das Wort in ${stand.versuche.length} von ${MAX_VERSUCHE} Versuchen gefunden.`;
    } else {
      titel.textContent = 'Diesmal nicht – morgen klappt’s!';
      text.innerHTML = `Das gesuchte Wort war: <span class="loesung">${loesung.toUpperCase()}</span>`;
    }
    if (uebung) {
      const knoepfe = box.querySelector('.ergebnis-knoepfe')!;
      knoepfe.innerHTML = '<button class="knopf" type="button" data-nochmal>Noch eine Übungsrunde</button>';
      knoepfe.querySelector('[data-nochmal]')!.addEventListener('click', () => location.reload());
      box.querySelector('[data-countdown-zeile]')?.remove();
    }
    const cd = box.querySelector<HTMLElement>('[data-countdown]');
    if (cd && !countdownLaeuft) {
      startCountdown(cd);
      countdownLaeuft = true;
    }
  }

  $<HTMLButtonElement>('[data-teilen]').addEventListener('click', () => {
    const bewertungen = stand.versuche.map((w) => bewerte(loesung, w));
    const url = wurzel.dataset.url ?? location.href;
    void teilen(woertchenTeilen(nummer, bewertungen, stand.gewonnen, url));
  });

  // ---------- Eingabe ----------
  async function raten(): Promise<void> {
    if (sperre || stand.fertig) return;
    if ([...eingabe].length < WORTLAENGE) {
      zeigeMeldung('Zu wenig Buchstaben');
      ansage.textContent = 'Zu wenig Buchstaben.';
      wackeln();
      return;
    }
    if (!erlaubt.has(eingabe)) {
      zeigeMeldung('Dieses Wort kenne ich leider nicht');
      ansage.textContent = 'Dieses Wort kenne ich leider nicht.';
      wackeln();
      return;
    }
    sperre = true;
    const wort = eingabe;
    const zeile = stand.versuche.length;
    const bewertung = bewerte(loesung, wort);
    stand.versuche.push(wort);
    eingabe = '';
    const gewonnen = istGewonnen(bewertung);
    if (gewonnen || stand.versuche.length >= MAX_VERSUCHE) {
      stand.fertig = true;
      stand.gewonnen = gewonnen;
    }
    speichern();
    await zeigeBewertung(zeile, wort, bewertung, true);
    aktualisiereTastatur();
    ansage.textContent =
      `Versuch ${zeile + 1}: ` +
      [...wort].map((b, i) => `${b.toUpperCase()} ${BESCHREIBUNG[bewertung[i]]}`).join(', ') +
      '.';

    if (stand.fertig) {
      if (!istArchiv && !uebung) {
        const alt = ausJson(leseText(statistikSchluessel));
        schreiben(statistikSchluessel, eintragen(alt, nummer, stand.gewonnen, stand.versuche.length));
      }
      zeigeMeldung(stand.gewonnen ? LOB[zeile] : loesung.toUpperCase(), 2500);
      window.setTimeout(zeigeErgebnis, 600);
      window.setTimeout(() => {
        zeigeAbschluss({
          spiel: 'woertchen',
          symbol: stand.gewonnen ? '🎉' : '🌙',
          titel: stand.gewonnen ? LOB[stand.versuche.length - 1] : 'Diesmal nicht – morgen klappt’s!',
          text: stand.gewonnen
            ? `Du hast das Wort in ${stand.versuche.length} von ${MAX_VERSUCHE} Versuchen gefunden.`
            : `Das gesuchte Wort war: ${loesung.toUpperCase()}`,
          teilenText: () =>
            woertchenTeilen(nummer, stand.versuche.map((w) => bewerte(loesung, w)), stand.gewonnen, wurzel.dataset.url ?? location.href),
          countdown: !istArchiv && !uebung,
        });
      }, 1400);
    }
    sperre = false;
  }

  function taste(t: string): void {
    if (stand.fertig || sperre) return;
    if (t === 'enter') {
      void raten();
    } else if (t === 'zurueck') {
      eingabe = [...eingabe].slice(0, -1).join('');
      zeigeEingabe();
    } else if (BUCHSTABE.test(t) && [...eingabe].length < WORTLAENGE) {
      eingabe += t;
      zeigeEingabe();
    }
  }

  wurzel.querySelector('[data-tastatur]')!.addEventListener('click', (e) => {
    const knopf = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-taste]');
    if (knopf) taste(knopf.dataset.taste!);
  });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || einDialogOffen()) return;
    const ziel = e.target as HTMLElement;
    // Enter/Leertaste auf einem fokussierten Knopf soll den Knopf auslösen, nicht raten
    if (ziel.closest('button, a, input, select, textarea') && (e.key === 'Enter' || e.key === ' ')) return;
    if (ziel.closest('input, textarea, select')) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      taste('enter');
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      taste('zurueck');
    } else {
      const k = e.key.toLocaleLowerCase('de-DE');
      if (BUCHSTABE.test(k)) taste(k);
    }
  });

  // ---------- Start ----------
  stand.versuche.forEach((wort, z) => void zeigeBewertung(z, wort, bewerte(loesung, wort), false));
  aktualisiereTastatur();
  if (stand.fertig) zeigeErgebnis();

  const anleitungSchluessel = 'woertchen:anleitung-gesehen';
  if (!lesen<boolean>(anleitungSchluessel, false)) {
    oeffneDialog('woertchen-anleitung');
    schreiben(anleitungSchluessel, true);
  }
}
