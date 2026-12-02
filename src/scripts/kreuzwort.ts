/** Kreuzworträtsel im Browser. */

import { erzeugeKreuzwort, type Kreuzwort, type KwWort, type Richtung } from '../lib/kreuzwort/generator';
import type { Eintrag } from '../lib/kreuzwort/liste';
import { entschleiere } from '../lib/verschleierung';
import {
  durchschnitt,
  sudokuEintragen,
  sudokuSerieHeute,
  sudokuStatistikAusJson,
  zeitText,
} from '../lib/sudoku/statistik';
import { berlinDatum, datumLesbar, istGueltigesDatum, nummerFuerDatum, STARTDATUM } from '../lib/tag';
import { lesen, leseText, schreiben } from '../lib/speicher';
import { kreuzwortTeilen } from '../lib/teilen';
import { bewegungReduziert, einDialogOffen, oeffneDialog, teilen, zeigeAbschluss, zeigeMeldung } from './ui';

interface Spielstand {
  eingaben: string[];
  aufgedeckt: number[];
  sekunden: number;
  fertig: boolean;
}
interface Optionen {
  fehlerZeigen: boolean;
  zeitZeigen: boolean;
}

const STAT = 'kreuzwortraetsel:statistik';

export async function starteKreuzwort(): Promise<void> {
  const gefunden = document.querySelector<HTMLElement>('[data-kreuzwort]');
  if (!gefunden) return;
  const wurzel: HTMLElement = gefunden;
  const $ = <T extends HTMLElement>(sel: string) => wurzel.querySelector<T>(sel)!;

  const istDev = wurzel.dataset.dev === 'ja';
  const istArchiv = wurzel.dataset.modus === 'archiv';
  const heute = berlinDatum();
  let datum = wurzel.dataset.datum ?? heute;
  const pDatum = new URLSearchParams(location.search).get('datum');
  if (istDev && pDatum && istGueltigesDatum(pDatum)) datum = pDatum;
  const nummer = nummerFuerDatum(datum);
  const vorStart = nummer < 1;
  const zaehlt = !istArchiv && !vorStart && datum === heute;

  const hinweis = $<HTMLElement>('[data-hinweis]');
  if (vorStart) {
    hinweis.innerHTML = `Ab dem <strong>${datumLesbar(STARTDATUM)}</strong> zählt das Kreuzworträtsel für Statistik und Serie. Bis dahin kannst du schon üben.`;
    hinweis.hidden = false;
  } else if (!istArchiv) {
    $<HTMLElement>('[data-unterzeile]').textContent = `Rätsel Nr. ${nummer} · ${datumLesbar(datum, true)}`;
    if (istDev && datum !== heute) {
      hinweis.textContent = `Entwicklungsansicht: Rätsel vom ${datumLesbar(datum)}.`;
      hinweis.hidden = false;
    }
  }

  // ---------- Daten ----------
  let kw: Kreuzwort;
  try {
    const daten = (await (await fetch('/daten/kreuzwort.json')).json()) as { l: string };
    kw = erzeugeKreuzwort(datum, entschleiere<Eintrag[]>(daten.l));
  } catch {
    $<HTMLElement>('[data-laedt]').textContent = 'Das Rätsel konnte nicht geladen werden. Bitte lade die Seite neu.';
    return;
  }
  $<HTMLElement>('[data-laedt]').hidden = true;
  $<HTMLElement>('[data-spielbereich]').hidden = false;

  const { breite, hoehe, raster, woerter } = kw;
  const anzahl = breite * hoehe;
  const istFeld = (i: number) => raster[i] !== '';
  const felder = raster.map((_, i) => i).filter(istFeld);

  // Welche Wörter gehen durch welches Feld?
  const wortZellen = (w: KwWort) =>
    Array.from({ length: w.laenge }, (_, k) => (w.y + (w.richtung === 'senkrecht' ? k : 0)) * breite + w.x + (w.richtung === 'waagerecht' ? k : 0));
  const zellenJeWort = new Map(woerter.map((w) => [w, wortZellen(w)]));
  const wortAn = (i: number, r: Richtung) => woerter.find((w) => w.richtung === r && zellenJeWort.get(w)!.includes(i));

  // ---------- Zustand ----------
  const schluessel = `kreuzwortraetsel:spiel:${datum}`;
  const roh = lesen<Spielstand | null>(schluessel, null);
  const stand: Spielstand =
    roh && Array.isArray(roh.eingaben) && roh.eingaben.length === anzahl
      ? {
          eingaben: roh.eingaben.map((b) => (typeof b === 'string' && /^[A-Z]?$/.test(b) ? b : '')),
          aufgedeckt: Array.isArray(roh.aufgedeckt) ? roh.aufgedeckt.filter((i) => istFeld(i)) : [],
          sekunden: Number.isFinite(roh.sekunden) ? roh.sekunden : 0,
          fertig: !!roh.fertig,
        }
      : { eingaben: new Array(anzahl).fill(''), aufgedeckt: [], sekunden: 0, fertig: false };
  const optionen = lesen<Optionen>('kreuzwortraetsel:optionen', { fehlerZeigen: false, zeitZeigen: true });
  const speichern = () => schreiben(schluessel, stand);

  let richtung: Richtung = woerter[0].richtung;
  let gewaehlt = woerter[0].y * breite + woerter[0].x;
  let pausiert = false;

  // ---------- Gitter aufbauen ----------
  const gitter = $<HTMLElement>('[data-gitter]');
  // Gitter füllt die verfügbare Breite, Felder höchstens 2,6rem groß
  gitter.style.gridTemplateColumns = `repeat(${breite}, 1fr)`;
  gitter.style.maxWidth = `${breite * 2.6}rem`;
  gitter.style.setProperty('--spalten', String(breite));
  const nummerAn = new Map(woerter.map((w) => [w.y * breite + w.x, w.nr]));
  const zellen: HTMLElement[] = [];
  for (let i = 0; i < anzahl; i++) {
    const el = document.createElement('div');
    el.className = `kw-zelle${istFeld(i) ? ' feld' : ''}`;
    if (istFeld(i)) {
      el.setAttribute('role', 'gridcell');
      el.tabIndex = -1;
      el.dataset.i = String(i);
      const nr = nummerAn.get(i);
      el.innerHTML = `${nr ? `<span class="kw-nr" aria-hidden="true">${nr}</span>` : ''}<span class="kw-buchstabe"></span>`;
    } else {
      el.setAttribute('aria-hidden', 'true');
    }
    zellen.push(el);
    gitter.append(el);
  }
  void hoehe;

  // Fragenlisten
  const listen = {
    waagerecht: $<HTMLElement>('[data-liste="waagerecht"]'),
    senkrecht: $<HTMLElement>('[data-liste="senkrecht"]'),
  };
  const frageKnoepfe = new Map<KwWort, HTMLButtonElement>();
  for (const w of woerter) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span class="nr">${w.nr}</span><span class="text"></span>`;
    b.querySelector('.text')!.textContent = `${w.frage} (${w.laenge})`;
    if (w.stufe === 3) b.querySelector('.text')!.insertAdjacentHTML('beforeend', ' <span class="knifflig">knifflig</span>');
    b.addEventListener('click', () => {
      richtung = w.richtung;
      waehle(ersteLeere(w) ?? zellenJeWort.get(w)![0]);
    });
    li.append(b);
    listen[w.richtung].append(li);
    frageKnoepfe.set(w, b);
  }

  // ---------- Darstellung ----------
  const aktuellesWort = () => wortAn(gewaehlt, richtung) ?? wortAn(gewaehlt, richtung === 'waagerecht' ? 'senkrecht' : 'waagerecht')!;
  const wortFertig = (w: KwWort) => zellenJeWort.get(w)!.every((i) => stand.eingaben[i] !== '');
  const ersteLeere = (w: KwWort) => zellenJeWort.get(w)!.find((i) => !stand.eingaben[i]);

  function zeichne(): void {
    const w = aktuellesWort();
    richtung = w.richtung;
    const imWort = new Set(zellenJeWort.get(w));
    for (const i of felder) {
      const el = zellen[i];
      const b = stand.eingaben[i];
      el.querySelector('.kw-buchstabe')!.textContent = b;
      el.classList.toggle('gewaehlt', i === gewaehlt);
      el.classList.toggle('im-wort', imWort.has(i) && i !== gewaehlt);
      el.classList.toggle('aufgedeckt', stand.aufgedeckt.includes(i));
      const falsch = optionen.fehlerZeigen && b !== '' && b !== raster[i];
      el.classList.toggle('fehler', falsch);
      el.tabIndex = i === gewaehlt ? 0 : -1;
      const ws = [wortAn(i, 'waagerecht'), wortAn(i, 'senkrecht')].filter(Boolean) as KwWort[];
      el.setAttribute(
        'aria-label',
        `${ws.map((x) => `${x.nr} ${x.richtung}`).join(' und ')}: ${b ? `${b}${falsch ? ', falsch' : ''}` : 'leer'}`,
      );
    }
    $<HTMLElement>('[data-aktuelle-frage]').innerHTML = `<span class="nr">${w.nr} ${w.richtung}</span><br>`;
    $<HTMLElement>('[data-aktuelle-frage]').append(`${w.frage} (${w.laenge})`);
    if (w.stufe === 3) $<HTMLElement>('[data-aktuelle-frage]').insertAdjacentHTML('beforeend', ' <span class="knifflig">knifflig</span>');
    for (const [x, b] of frageKnoepfe) {
      b.classList.toggle('aktiv', x === w);
      b.classList.toggle('erledigt', wortFertig(x));
    }
    const voll = felder.filter((i) => stand.eingaben[i]).length;
    $<HTMLElement>('[data-fortschritt]').textContent = `${voll} von ${felder.length} Feldern`;
    $<HTMLElement>('[data-uhr-bereich]').hidden = !optionen.zeitZeigen;
    $<HTMLElement>('[data-uhr]').textContent = zeitText(stand.sekunden);
    $<HTMLElement>('[data-pause-schleier]').hidden = !pausiert || stand.fertig;
    const start = $<HTMLButtonElement>('[data-uhr-start]');
    start.hidden = stand.fertig;
    $<HTMLButtonElement>('[data-uhr-reset]').hidden = stand.fertig;
    start.setAttribute('aria-pressed', String(pausiert));
    start.querySelector('[data-uhr-start-symbol]')!.textContent = pausiert ? '▶' : '⏸';
    start.querySelector('[data-uhr-start-text]')!.textContent = pausiert ? 'Start' : 'Pause';
    $<HTMLElement>('[data-tastatur]').hidden = stand.fertig;
    $<HTMLElement>('[data-hilfen]').hidden = stand.fertig;
    $<HTMLElement>('[data-druck-titel]').textContent = datumLesbar(datum);
    const box = $<HTMLElement>('[data-ergebnis]');
    box.hidden = !stand.fertig;
    if (stand.fertig) {
      $<HTMLElement>('[data-ergebnis-text]').textContent = ergebnisText();
    }
  }

  const hilfeText = () =>
    stand.aufgedeckt.length === 0 ? 'ganz ohne Hilfe' : `mit ${stand.aufgedeckt.length} aufgedeckten Buchstaben`;
  const ergebnisText = () =>
    `Du hast das Kreuzworträtsel ${hilfeText()} gelöst` + (optionen.zeitZeigen ? ` – in ${zeitText(stand.sekunden)}.` : '.');

  function waehle(i: number, fokus = true): void {
    gewaehlt = i;
    if (!wortAn(i, richtung)) richtung = richtung === 'waagerecht' ? 'senkrecht' : 'waagerecht';
    zeichne();
    if (fokus) zellen[i].focus({ preventScroll: true });
  }

  function naechstesWort(schritt: 1 | -1): void {
    const aktuell = aktuellesWort();
    const idx = woerter.indexOf(aktuell);
    for (let k = 1; k <= woerter.length; k++) {
      const w = woerter[(idx + schritt * k + woerter.length * 2) % woerter.length];
      if (!wortFertig(w) || k === woerter.length) {
        richtung = w.richtung;
        waehle(ersteLeere(w) ?? zellenJeWort.get(w)![0]);
        return;
      }
    }
  }

  // ---------- Eingabe ----------
  function tippe(buchstaben: string): void {
    if (stand.fertig || pausiert) return;
    for (const b of buchstaben) {
      if (stand.aufgedeckt.includes(gewaehlt)) {
        // aufgedeckte Felder bleiben – einfach weiter
      } else {
        stand.eingaben[gewaehlt] = b;
      }
      const w = aktuellesWort();
      const z = zellenJeWort.get(w)!;
      const pos = z.indexOf(gewaehlt);
      if (pos < z.length - 1) gewaehlt = z[pos + 1];
      else if (wortFertig(w)) {
        speichern();
        pruefeFertig();
        if (!stand.fertig) naechstesWort(1);
        return;
      }
    }
    speichern();
    pruefeFertig();
    zeichne();
  }

  function loeschen(): void {
    if (stand.fertig || pausiert) return;
    const z = zellenJeWort.get(aktuellesWort())!;
    if (stand.eingaben[gewaehlt] && !stand.aufgedeckt.includes(gewaehlt)) {
      stand.eingaben[gewaehlt] = '';
    } else {
      const pos = z.indexOf(gewaehlt);
      if (pos > 0) {
        gewaehlt = z[pos - 1];
        if (!stand.aufgedeckt.includes(gewaehlt)) stand.eingaben[gewaehlt] = '';
      }
    }
    speichern();
    zeichne();
  }

  function decke(indizes: number[]): void {
    if (stand.fertig || pausiert) return;
    let neu = 0;
    for (const i of indizes) {
      if (stand.eingaben[i] === raster[i] && !stand.aufgedeckt.includes(i)) continue;
      if (!stand.aufgedeckt.includes(i)) {
        stand.aufgedeckt.push(i);
        neu++;
      }
      stand.eingaben[i] = raster[i];
    }
    if (neu === 0) zeigeMeldung('Hier stimmt schon alles');
    speichern();
    pruefeFertig();
    zeichne();
  }

  function pruefeFertig(): void {
    if (stand.fertig) return;
    if (!felder.every((i) => stand.eingaben[i])) return;
    if (!felder.every((i) => stand.eingaben[i] === raster[i])) {
      zeigeMeldung(
        optionen.fehlerZeigen
          ? 'Alles ausgefüllt – die rot markierten Buchstaben stimmen noch nicht.'
          : 'Alles ausgefüllt – aber noch nicht ganz richtig. Tipp: „Fehler sofort zeigen“.',
        3500,
      );
      return;
    }
    stand.fertig = true;
    speichern();
    if (zaehlt) schreiben(STAT, sudokuEintragen(sudokuStatistikAusJson(leseText(STAT)), nummer, stand.sekunden));
    $<HTMLElement>('[data-ansage]').textContent = 'Kreuzworträtsel gelöst!';
    if (!bewegungReduziert()) {
      felder.forEach((i, k) => {
        zellen[i].style.animationDelay = `${k * 12}ms`;
        zellen[i].classList.add('richtig-animation');
      });
    }
    zeichne();
    window.setTimeout(
      () =>
        zeigeAbschluss({
          spiel: 'kreuzwortraetsel',
          symbol: '🎉',
          titel: 'Gelöst – wunderbar!',
          text: ergebnisText(),
          teilenText: teilenText,
          countdown: !istArchiv,
        }),
      bewegungReduziert() ? 300 : 1200,
    );
  }

  const teilenText = () =>
    kreuzwortTeilen(
      Math.max(nummer, 0),
      optionen.zeitZeigen ? zeitText(stand.sekunden) : null,
      stand.aufgedeckt.length,
      wurzel.dataset.url ?? location.href,
    );

  // ---------- Ereignisse ----------
  gitter.addEventListener('click', (e) => {
    const z = (e.target as HTMLElement).closest<HTMLElement>('.kw-zelle.feld');
    if (!z) return;
    const i = Number(z.dataset.i);
    if (i === gewaehlt) {
      const anders: Richtung = richtung === 'waagerecht' ? 'senkrecht' : 'waagerecht';
      if (wortAn(i, anders)) richtung = anders;
    }
    waehle(i);
  });
  $<HTMLElement>('[data-tastatur]').addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-taste]');
    if (!t) return;
    const k = t.dataset.taste!;
    if (k === 'zurueck') loeschen();
    else if (k === 'richtung') {
      const anders: Richtung = richtung === 'waagerecht' ? 'senkrecht' : 'waagerecht';
      if (wortAn(gewaehlt, anders)) richtung = anders;
      zeichne();
    } else tippe(k);
  });
  $<HTMLButtonElement>('[data-wort-vor]').addEventListener('click', () => naechstesWort(1));
  $<HTMLButtonElement>('[data-wort-zurueck]').addEventListener('click', () => naechstesWort(-1));
  $<HTMLButtonElement>('[data-hilfe-buchstabe]').addEventListener('click', () => decke([gewaehlt]));
  $<HTMLButtonElement>('[data-hilfe-wort]').addEventListener('click', () => decke(zellenJeWort.get(aktuellesWort())!));
  $<HTMLButtonElement>('[data-drucken]').addEventListener('click', () => window.print());
  $<HTMLButtonElement>('[data-teilen]').addEventListener('click', () => void teilen(teilenText()));

  wurzel.querySelectorAll<HTMLInputElement>('[data-option]').forEach((cb) => {
    const k = cb.dataset.option as keyof Optionen;
    cb.checked = optionen[k];
    cb.addEventListener('change', () => {
      optionen[k] = cb.checked;
      schreiben('kreuzwortraetsel:optionen', optionen);
      zeichne();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || einDialogOffen()) return;
    const ziel = e.target as HTMLElement;
    if (ziel.closest('input, textarea, select')) return;
    const aufKnopf = !!ziel.closest('button, a');
    const k = e.key;
    const pfeile: Record<string, [number, number, Richtung]> = {
      ArrowLeft: [-1, 0, 'waagerecht'],
      ArrowRight: [1, 0, 'waagerecht'],
      ArrowUp: [0, -1, 'senkrecht'],
      ArrowDown: [0, 1, 'senkrecht'],
    };
    if (k in pfeile) {
      if (aufKnopf) return;
      e.preventDefault();
      const [dx, dy, r] = pfeile[k];
      if (richtung !== r && wortAn(gewaehlt, r)) {
        richtung = r;
        zeichne();
        return;
      }
      let x = (gewaehlt % breite) + dx;
      let y = Math.floor(gewaehlt / breite) + dy;
      while (x >= 0 && y >= 0 && x < breite && y < hoehe) {
        if (istFeld(y * breite + x)) {
          waehle(y * breite + x);
          return;
        }
        x += dx;
        y += dy;
      }
    } else if (k === 'Tab' && !aufKnopf && ziel.closest('[data-gitter]')) {
      e.preventDefault();
      naechstesWort(e.shiftKey ? -1 : 1);
    } else if (k === ' ' && !aufKnopf) {
      e.preventDefault();
      const anders: Richtung = richtung === 'waagerecht' ? 'senkrecht' : 'waagerecht';
      if (wortAn(gewaehlt, anders)) richtung = anders;
      zeichne();
    } else if (k === 'Backspace' || k === 'Delete') {
      if (aufKnopf) return;
      e.preventDefault();
      loeschen();
    } else if (k.length === 1 && !aufKnopf) {
      const u = k.toLocaleUpperCase('de-DE');
      const umlaut: Record<string, string> = { Ä: 'AE', Ö: 'OE', Ü: 'UE', ß: 'SS', ẞ: 'SS' };
      if (umlaut[u] || u === 'ß') tippe(umlaut[u] ?? 'SS');
      else if (/^[A-Z]$/.test(u)) tippe(u);
    }
  });

  // ---------- Uhr ----------
  const setzePause = (an: boolean) => {
    pausiert = an && !stand.fertig;
    speichern();
    zeichne();
  };
  $<HTMLButtonElement>('[data-uhr-start]').addEventListener('click', () => setzePause(!pausiert));
  $<HTMLButtonElement>('[data-weiter]').addEventListener('click', () => setzePause(false));
  $<HTMLButtonElement>('[data-uhr-reset]').addEventListener('click', () => {
    if (stand.fertig) return;
    stand.sekunden = 0;
    speichern();
    zeichne();
    zeigeMeldung('Uhr auf 0:00 zurückgesetzt');
  });
  let letzteSicherung = 0;
  window.setInterval(() => {
    if (stand.fertig || pausiert || document.visibilityState !== 'visible' || einDialogOffen()) return;
    stand.sekunden += 1;
    $<HTMLElement>('[data-uhr]').textContent = zeitText(stand.sekunden);
    if (stand.sekunden - letzteSicherung >= 10) {
      letzteSicherung = stand.sekunden;
      speichern();
    }
  }, 1000);
  window.addEventListener('pagehide', speichern);

  // ---------- Statistik ----------
  wurzel.querySelectorAll('[data-statistik-oeffnen]').forEach((k) =>
    k.addEventListener('click', () => {
      const s = sudokuStatistikAusJson(leseText(STAT));
      const d = durchschnitt(s);
      $<HTMLElement>('[data-statistik-inhalt]').innerHTML = `
        <dl class="stat-zahlen">
          <div><dt>Gelöst</dt><dd>${s.geloest}</dd></div>
          <div><dt>Serie</dt><dd>${sudokuSerieHeute(s, nummerFuerDatum(heute))}</dd></div>
          <div><dt>Bestzeit</dt><dd>${s.bestzeit === null ? '–' : zeitText(s.bestzeit)}</dd></div>
          <div><dt>Ø Zeit</dt><dd>${d === null ? '–' : zeitText(d)}</dd></div>
        </dl>
        <p class="leise stat-hinweis">Gezählt werden nur Tagesrätsel. Gespeichert nur auf diesem Gerät.</p>`;
      oeffneDialog('kw-statistik');
    }),
  );

  // ---------- Start ----------
  const erste = woerter.find((w) => !wortFertig(w)) ?? woerter[0];
  richtung = erste.richtung;
  gewaehlt = ersteLeere(erste) ?? zellenJeWort.get(erste)![0];
  zeichne();
  if (!lesen<boolean>('kreuzwortraetsel:anleitung-gesehen', false)) {
    oeffneDialog('kw-anleitung');
    schreiben('kreuzwortraetsel:anleitung-gesehen', true);
  }
}
