/** Sudoku im Browser: Auswahl, Eingabe, Notizen, Zeit, Speichern, Statistik, Drucken. */

import {
  NACHBARN,
  STUFEN,
  STUFEN_NAME,
  anzahlVorgaben,
  blockVon,
  erzeugeSudoku,
  spalteVon,
  zeileVon,
  type Stufe,
  type Sudoku,
} from '../lib/sudoku/generator';
import {
  durchschnitt,
  sudokuEintragen,
  sudokuSerieHeute,
  sudokuStatistikAusJson,
  zeitText,
} from '../lib/sudoku/statistik';
import { berlinDatum, datumLesbar, istGueltigesDatum, nummerFuerDatum, STARTDATUM } from '../lib/tag';
import { lesen, leseText, schreiben } from '../lib/speicher';
import { sudokuTeilen } from '../lib/teilen';
import { bewegungReduziert, einDialogOffen, oeffneDialog, teilen, zeigeAbschluss, zeigeMeldung } from './ui';

interface Spielstand {
  werte: number[]; // eigene Eintragungen, 0 = leer
  notizen: number[]; // Bitmaske der Notizen je Feld
  sekunden: number;
  fertig: boolean;
}

interface Optionen {
  fehlerZeigen: boolean;
  zeitZeigen: boolean;
}

const leererStand = (): Spielstand => ({
  werte: new Array(81).fill(0),
  notizen: new Array(81).fill(0),
  sekunden: 0,
  fertig: false,
});

export function starteSudoku(): void {
  const gefunden = document.querySelector<HTMLElement>('[data-sudoku]');
  if (!gefunden) return;
  const wurzel: HTMLElement = gefunden;
  const $ = <T extends HTMLElement>(sel: string) => wurzel.querySelector<T>(sel)!;

  const istDev = wurzel.dataset.dev === 'ja';
  const istArchiv = wurzel.dataset.modus === 'archiv';
  const heute = berlinDatum();
  const parameter = new URLSearchParams(location.search);
  let datum = wurzel.dataset.datum ?? heute;
  const pDatum = parameter.get('datum');
  if (istDev && pDatum && istGueltigesDatum(pDatum)) datum = pDatum;
  const nummer = nummerFuerDatum(datum);
  const vorStart = nummer < 1;
  const zaehlt = !istArchiv && !vorStart && datum === heute;

  const hinweis = $<HTMLElement>('[data-hinweis]');
  if (vorStart) {
    hinweis.innerHTML = `Ab dem <strong>${datumLesbar(STARTDATUM)}</strong> zählen die Sudokus für Statistik und Serie. Bis dahin kannst du hier schon üben.`;
    hinweis.hidden = false;
  } else if (!istArchiv) {
    $<HTMLElement>('[data-unterzeile]').textContent = `Rätsel Nr. ${nummer} · ${datumLesbar(datum, true)}`;
    if (istDev && datum !== heute) {
      hinweis.textContent = `Entwicklungsansicht: Sudokus vom ${datumLesbar(datum)}.`;
      hinweis.hidden = false;
    }
  }

  const zellen = [...wurzel.querySelectorAll<HTMLElement>('.zelle')];
  const zifferKnoepfe = [...wurzel.querySelectorAll<HTMLButtonElement>('[data-ziffer]')];
  const stufenKnoepfe = [...wurzel.querySelectorAll<HTMLButtonElement>('[data-stufe]')];
  const steuerung = $<HTMLElement>('[data-steuerung]');
  const notizKnopf = $<HTMLButtonElement>('[data-notizen]');
  const ansage = $<HTMLElement>('[data-ansage]');
  const uhr = $<HTMLElement>('[data-uhr]');
  const uhrBereich = $<HTMLElement>('[data-uhr-bereich]');
  const startKnopf = $<HTMLButtonElement>('[data-uhr-start]');
  const resetKnopf = $<HTMLButtonElement>('[data-uhr-reset]');
  const schleier = $<HTMLElement>('[data-pause-schleier]');

  const optionen = lesen<Optionen>('sudoku:optionen', { fehlerZeigen: false, zeitZeigen: true });
  wurzel.querySelectorAll<HTMLInputElement>('[data-option]').forEach((cb) => {
    const k = cb.dataset.option as keyof Optionen;
    cb.checked = optionen[k];
    cb.addEventListener('change', () => {
      optionen[k] = cb.checked;
      schreiben('sudoku:optionen', optionen);
      zeichne();
    });
  });

  // ---------- Zustand ----------
  const cache = new Map<Stufe, Sudoku>();
  const holeSudoku = (s: Stufe) => {
    if (!cache.has(s)) cache.set(s, erzeugeSudoku(datum, s));
    return cache.get(s)!;
  };
  const schluessel = (s: Stufe) => `sudoku:spiel:${datum}:${s}`;
  const ladeStand = (s: Stufe): Spielstand => {
    const roh = lesen<Spielstand | null>(schluessel(s), null);
    if (!roh || !Array.isArray(roh.werte) || roh.werte.length !== 81) return leererStand();
    return {
      werte: roh.werte.map((w) => (Number.isInteger(w) && w >= 0 && w <= 9 ? w : 0)),
      notizen: Array.isArray(roh.notizen) && roh.notizen.length === 81 ? roh.notizen : new Array(81).fill(0),
      sekunden: Number.isFinite(roh.sekunden) ? roh.sekunden : 0,
      fertig: !!roh.fertig,
    };
  };

  const pStufe = parameter.get('stufe') as Stufe | null;
  let stufe: Stufe = pStufe && STUFEN.includes(pStufe) ? pStufe : lesen<Stufe>('sudoku:letzte-stufe', 'leicht');
  if (!STUFEN.includes(stufe)) stufe = 'leicht';

  let raetsel = holeSudoku(stufe);
  let stand = ladeStand(stufe);
  let gewaehlt = raetsel.vorgabe.findIndex((w) => w === 0);
  let notizModus = false;
  let pausiert = false;
  let verlauf: { werte: number[]; notizen: number[] }[] = [];

  const speichern = () => schreiben(schluessel(stufe), stand);
  const wertAn = (i: number) => raetsel.vorgabe[i] || stand.werte[i];

  // ---------- Zeichnen ----------
  function zeichne(): void {
    const auswahlWert = gewaehlt >= 0 ? wertAn(gewaehlt) : 0;
    const zaehler = new Array(10).fill(0);
    zellen.forEach((el, i) => {
      const vorgabe = raetsel.vorgabe[i];
      const w = wertAn(i);
      if (w) zaehler[w]++;
      el.classList.toggle('vorgabe', !!vorgabe);
      el.querySelector('.wert')!.textContent = w ? String(w) : '';
      const notiz = !w ? stand.notizen[i] : 0;
      el.classList.toggle('hat-notizen', notiz !== 0);
      el.querySelectorAll<HTMLElement>('.notizen span').forEach((sp, k) => {
        sp.textContent = notiz & (1 << (k + 1)) ? String(k + 1) : '';
      });
      const istFehler = optionen.fehlerZeigen && !vorgabe && w !== 0 && w !== raetsel.loesung[i];
      el.classList.toggle('fehler', istFehler);
      el.classList.toggle('gewaehlt', i === gewaehlt);
      el.classList.toggle(
        'bereich',
        gewaehlt >= 0 &&
          i !== gewaehlt &&
          (zeileVon(i) === zeileVon(gewaehlt) ||
            spalteVon(i) === spalteVon(gewaehlt) ||
            blockVon(i) === blockVon(gewaehlt)),
      );
      el.classList.toggle('gleich', auswahlWert !== 0 && i !== gewaehlt && w === auswahlWert);
      el.tabIndex = i === Math.max(gewaehlt, 0) ? 0 : -1;
      const ort = `Zeile ${zeileVon(i) + 1}, Spalte ${spalteVon(i) + 1}`;
      const notizText = notiz
        ? `, Notizen ${[1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => notiz & (1 << d)).join(' ')}`
        : '';
      el.setAttribute(
        'aria-label',
        `${ort}: ${w ? `${w}${vorgabe ? ', vorgegeben' : ''}${istFehler ? ', falsch' : ''}` : 'leer'}${notizText}`,
      );
      el.setAttribute('aria-selected', String(i === gewaehlt));
    });
    zifferKnoepfe.forEach((k) => {
      const d = Number(k.dataset.ziffer);
      const rest = 9 - zaehler[d];
      k.querySelector('[data-rest]')!.textContent = rest > 0 ? String(rest) : '';
      k.disabled = stand.fertig || (!notizModus && rest <= 0);
      k.setAttribute('aria-label', `Zahl ${d}${rest > 0 ? `, noch ${rest}` : ', alle gesetzt'}`);
    });
    stufenKnoepfe.forEach((k) => {
      const s = k.dataset.stufe as Stufe;
      k.setAttribute('aria-selected', String(s === stufe));
      const fertig = s === stufe ? stand.fertig : ladeStand(s).fertig;
      k.querySelector('[data-haken]')!.textContent = fertig ? '✓' : '';
      k.querySelector('[data-haken-text]')!.textContent = fertig ? ' (gelöst)' : '';
    });
    steuerung.classList.toggle('notizmodus', notizModus);
    notizKnopf.setAttribute('aria-pressed', String(notizModus));
    steuerung.hidden = stand.fertig;
    uhrBereich.hidden = !optionen.zeitZeigen;
    schleier.hidden = !pausiert || stand.fertig;
    startKnopf.hidden = stand.fertig;
    resetKnopf.hidden = stand.fertig;
    startKnopf.setAttribute('aria-pressed', String(pausiert));
    startKnopf.querySelector('[data-uhr-start-symbol]')!.textContent = pausiert ? '▶' : '⏸';
    startKnopf.querySelector('[data-uhr-start-text]')!.textContent = pausiert ? 'Start' : 'Pause';
    uhr.textContent = zeitText(stand.sekunden);
    $<HTMLElement>('[data-vorgaben]').textContent = `${anzahlVorgaben(raetsel.vorgabe)} Vorgaben`;
    $<HTMLElement>('[data-druck-titel]').textContent = `${STUFEN_NAME[stufe]} · ${datumLesbar(datum)}`;
    zeigeErgebnis();
  }

  // ---------- Eingabe ----------
  function merken(): void {
    verlauf.push({ werte: [...stand.werte], notizen: [...stand.notizen] });
    if (verlauf.length > 200) verlauf.shift();
  }

  function setzeZiffer(d: number): void {
    if (pausiert) return;
    if (stand.fertig || gewaehlt < 0 || raetsel.vorgabe[gewaehlt]) return;
    if (notizModus) {
      if (stand.werte[gewaehlt]) return;
      merken();
      stand.notizen[gewaehlt] ^= 1 << d;
    } else {
      // Gleiche Zahl nochmal → nichts tun (Löschen geht über „Löschen“)
      if (stand.werte[gewaehlt] === d) return;
      merken();
      stand.werte[gewaehlt] = d;
      // Notizen dieser Zahl bei den Nachbarn entfernen
      for (const n of NACHBARN[gewaehlt]) stand.notizen[n] &= ~(1 << d);
      ansage.textContent = `${d} eingetragen.`;
    }
    pruefeFertig();
    speichern();
    zeichne();
  }

  function loeschen(): void {
    if (pausiert) return;
    if (stand.fertig || gewaehlt < 0 || raetsel.vorgabe[gewaehlt]) return;
    if (!stand.werte[gewaehlt] && !stand.notizen[gewaehlt]) return;
    merken();
    if (stand.werte[gewaehlt]) stand.werte[gewaehlt] = 0;
    else stand.notizen[gewaehlt] = 0;
    speichern();
    zeichne();
  }

  function rueckgaengig(): void {
    const letzter = verlauf.pop();
    if (!letzter || stand.fertig) return;
    stand.werte = letzter.werte;
    stand.notizen = letzter.notizen;
    speichern();
    zeichne();
  }

  function waehle(i: number, fokus = true): void {
    gewaehlt = Math.max(0, Math.min(80, i));
    zeichne();
    if (fokus) zellen[gewaehlt].focus();
  }

  function pruefeFertig(): void {
    const voll = zellen.every((_, i) => wertAn(i) !== 0);
    if (!voll) return;
    const richtig = zellen.every((_, i) => wertAn(i) === raetsel.loesung[i]);
    if (!richtig) {
      zeigeMeldung(
        optionen.fehlerZeigen
          ? 'Alle Felder voll – die roten Zahlen stimmen noch nicht.'
          : 'Alle Felder voll – aber noch nicht ganz richtig. Tipp: „Fehler sofort zeigen“.',
        3500,
      );
      return;
    }
    stand.fertig = true;
    if (zaehlt) {
      const k = `sudoku:statistik:${stufe}`;
      schreiben(k, sudokuEintragen(sudokuStatistikAusJson(leseText(k)), nummer, stand.sekunden));
    }
    window.setTimeout(() => {
      const offen = STUFEN.filter((s) => s !== stufe && !ladeStand(s).fertig).map((s) => STUFEN_NAME[s]);
      zeigeAbschluss({
        spiel: 'sudoku',
        symbol: '🎉',
        titel: 'Gelöst – wunderbar!',
        text:
          `Sudoku ${STUFEN_NAME[stufe]}` +
          (optionen.zeitZeigen ? ` in ${zeitText(stand.sekunden)}` : '') +
          '.' +
          (offen.length ? ` Noch offen heute: ${offen.join(' und ')}.` : ''),
        teilenText: () =>
          sudokuTeilen(
            Math.max(nummer, 0),
            stufe,
            optionen.zeitZeigen ? zeitText(stand.sekunden) : null,
            wurzel.dataset.url ?? location.href,
          ),
        countdown: !istArchiv,
      });
    }, bewegungReduziert() ? 300 : 1300);
    ansage.textContent = 'Sudoku gelöst!';
    if (!bewegungReduziert()) {
      zellen.forEach((el, i) => {
        el.style.animationDelay = `${(zeileVon(i) + spalteVon(i)) * 25}ms`;
        el.classList.add('geloest-animation');
      });
      window.setTimeout(() => zellen.forEach((el) => el.classList.remove('geloest-animation')), 1200);
    }
  }

  function zeigeErgebnis(): void {
    const box = $<HTMLElement>('[data-ergebnis]');
    box.hidden = !stand.fertig;
    if (!stand.fertig) return;
    $<HTMLElement>('[data-ergebnis-titel]').textContent = 'Gelöst – wunderbar!';
    $<HTMLElement>('[data-ergebnis-text]').textContent =
      `Sudoku ${STUFEN_NAME[stufe]}` + (optionen.zeitZeigen ? ` in ${zeitText(stand.sekunden)}` : '') + '.';
    const offen = STUFEN.filter((s) => s !== stufe && !ladeStand(s).fertig);
    const naechste = $<HTMLElement>('[data-naechste-stufe]');
    naechste.innerHTML = offen.length
      ? `Lust auf mehr? ${offen
          .map((s) => `<button type="button" class="knopf knopf-zweit" data-wechsel="${s}">${STUFEN_NAME[s]} spielen</button>`)
          .join(' ')}`
      : istArchiv
        ? '<a href="/sudoku/">Zu den heutigen Sudokus</a>'
        : 'Alle drei Sudokus für heute gelöst. Morgen gibt es neue!';
  }

  // ---------- Ereignisse ----------
  $<HTMLElement>('[data-feld]').addEventListener('click', (e) => {
    const z = (e.target as HTMLElement).closest<HTMLElement>('.zelle');
    if (z) waehle(Number(z.dataset.i));
  });
  zifferKnoepfe.forEach((k) => k.addEventListener('click', () => setzeZiffer(Number(k.dataset.ziffer))));
  notizKnopf.addEventListener('click', () => {
    notizModus = !notizModus;
    zeichne();
  });
  $<HTMLButtonElement>('[data-loeschen]').addEventListener('click', loeschen);
  $<HTMLButtonElement>('[data-rueckgaengig]').addEventListener('click', rueckgaengig);
  $<HTMLButtonElement>('[data-drucken]').addEventListener('click', () => window.print());

  stufenKnoepfe.forEach((k) => k.addEventListener('click', () => wechsleStufe(k.dataset.stufe as Stufe)));
  $<HTMLElement>('[data-naechste-stufe]').addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>('[data-wechsel]');
    if (k) {
      wechsleStufe(k.dataset.wechsel as Stufe);
      wurzel.scrollIntoView({ behavior: bewegungReduziert() ? 'auto' : 'smooth' });
    }
  });

  function wechsleStufe(s: Stufe): void {
    if (s === stufe) return;
    speichern();
    stufe = s;
    schreiben('sudoku:letzte-stufe', s);
    raetsel = holeSudoku(s);
    stand = ladeStand(s);
    verlauf = [];
    notizModus = false;
    pausiert = false;
    gewaehlt = raetsel.vorgabe.findIndex((w) => w === 0);
    const url = new URL(location.href);
    url.searchParams.set('stufe', s);
    history.replaceState(null, '', url);
    zeichne();
  }

  document.addEventListener('keydown', (e) => {
    if (e.altKey || einDialogOffen()) return;
    const ziel = e.target as HTMLElement;
    if (ziel.closest('input, textarea, select')) return;
    const imFeld = !!ziel.closest('[data-feld]');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      rueckgaengig();
      return;
    }
    if (e.ctrlKey || e.metaKey) return;
    const pfeile: Record<string, number> = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
    if (e.key in pfeile && imFeld) {
      e.preventDefault();
      const d = pfeile[e.key];
      const z = zeileVon(gewaehlt);
      const s = spalteVon(gewaehlt);
      if ((d === -1 && s === 0) || (d === 1 && s === 8) || (d === -9 && z === 0) || (d === 9 && z === 8)) return;
      waehle(gewaehlt + d);
    } else if (/^[1-9]$/.test(e.key)) {
      setzeZiffer(Number(e.key));
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      if (imFeld || e.key !== 'Backspace') {
        e.preventDefault();
        loeschen();
      }
    } else if (e.key.toLowerCase() === 'n' && !ziel.closest('button, a')) {
      notizModus = !notizModus;
      zeichne();
      zeigeMeldung(notizModus ? 'Notizen an' : 'Notizen aus', 1200);
    }
  });

  // ---------- Zeit ----------
  let letzteSicherung = 0;

  function setzePause(an: boolean): void {
    if (stand.fertig) an = false;
    pausiert = an;
    speichern();
    zeichne();
    if (an) $<HTMLButtonElement>('[data-weiter]').focus();
    else zellen[Math.max(gewaehlt, 0)].focus({ preventScroll: true });
    ansage.textContent = an ? 'Pause. Die Uhr steht.' : 'Weiter. Die Uhr läuft.';
  }
  startKnopf.addEventListener('click', () => setzePause(!pausiert));
  $<HTMLButtonElement>('[data-weiter]').addEventListener('click', () => setzePause(false));
  resetKnopf.addEventListener('click', () => {
    if (stand.fertig) return;
    stand.sekunden = 0;
    letzteSicherung = 0;
    speichern();
    zeichne();
    zeigeMeldung('Uhr auf 0:00 zurückgesetzt');
  });

  window.setInterval(() => {
    if (stand.fertig || pausiert || document.visibilityState !== 'visible' || einDialogOffen()) return;
    stand.sekunden += 1;
    uhr.textContent = zeitText(stand.sekunden);
    if (stand.sekunden - letzteSicherung >= 10) {
      letzteSicherung = stand.sekunden;
      speichern();
    }
  }, 1000);
  window.addEventListener('pagehide', speichern);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') speichern();
  });

  // ---------- Teilen & Statistik ----------
  $<HTMLButtonElement>('[data-teilen]').addEventListener('click', () => {
    void teilen(
      sudokuTeilen(
        Math.max(nummer, 0),
        stufe,
        optionen.zeitZeigen ? zeitText(stand.sekunden) : null,
        wurzel.dataset.url ?? location.href,
      ),
    );
  });

  function zeigeStatistik(): void {
    const heutigeNr = nummerFuerDatum(heute);
    const zeilen = STUFEN.map((s) => {
      const st = sudokuStatistikAusJson(leseText(`sudoku:statistik:${s}`));
      const d = durchschnitt(st);
      return `<tr><th scope="row">${STUFEN_NAME[s]}</th><td>${st.geloest}</td><td>${sudokuSerieHeute(st, heutigeNr)}</td>
        <td>${st.bestzeit === null ? '–' : zeitText(st.bestzeit)}</td><td>${d === null ? '–' : zeitText(d)}</td></tr>`;
    }).join('');
    $<HTMLElement>('[data-statistik-inhalt]').innerHTML = `
      <table class="stat-tabelle">
        <thead><tr><th scope="col"><span class="nur-screenreader">Stufe</span></th><th scope="col">Gelöst</th><th scope="col">Serie</th><th scope="col">Bestzeit</th><th scope="col">Ø Zeit</th></tr></thead>
        <tbody>${zeilen}</tbody>
      </table>
      <p class="leise stat-hinweis">Gezählt werden nur Tagesrätsel. Die Serie zählt Tage hintereinander, an denen du die Stufe gelöst hast. Gespeichert nur auf diesem Gerät.</p>`;
    oeffneDialog('sudoku-statistik');
  }
  wurzel.querySelectorAll('[data-statistik-oeffnen]').forEach((k) => k.addEventListener('click', zeigeStatistik));

  // ---------- Start ----------
  zeichne();
  if (!lesen<boolean>('sudoku:anleitung-gesehen', false)) {
    oeffneDialog('sudoku-anleitung');
    schreiben('sudoku:anleitung-gesehen', true);
  }
}
