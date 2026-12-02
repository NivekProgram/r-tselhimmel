/** Wortgruppen im Browser. */

import {
  MAX_FEHLER,
  GRUPPENGROESSE,
  alleWoerter,
  mischen,
  pruefeAuswahl,
  saatAusText,
  schonVersucht,
  schwierigkeitenFuer,
  zufall,
  type Gruppe,
  type WortgruppenRaetsel,
} from '../lib/wortgruppen/spiel';
import { berlinDatum, datumLesbar, istGueltigesDatum, nummerFuerDatum, STARTDATUM } from '../lib/tag';
import { entschleiere } from '../lib/verschleierung';
import { angezeigteSerie, ausJson, eintragen, gewinnQuote } from '../lib/statistik';
import { lesen, leseText, schreiben } from '../lib/speicher';
import { wortgruppenTeilen } from '../lib/teilen';
import {
  bewegungReduziert,
  oeffneDialog,
  startCountdown,
  teilen,
  zeichneStatistik,
  zeigeAbschluss,
  zeigeMeldung,
} from './ui';

interface Spielstand {
  gefunden: string[]; // Gruppennamen in Reihenfolge des Findens
  versuche: string[][];
  fehler: number;
  fertig: boolean;
  gewonnen: boolean;
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export async function starteWortgruppen(): Promise<void> {
  const wurzel = document.querySelector<HTMLElement>('[data-wortgruppen]');
  if (!wurzel) return;
  const $ = <T extends HTMLElement>(sel: string) => wurzel.querySelector<T>(sel)!;
  const hinweis = $<HTMLElement>('[data-hinweis]');
  const istDev = wurzel.dataset.dev === 'ja';
  const istArchiv = wurzel.dataset.modus === 'archiv';
  const heute = berlinDatum();

  const zeigeHinweis = (html: string, entwurf = false) => {
    hinweis.innerHTML = html;
    hinweis.classList.toggle('entwurf', entwurf);
    hinweis.hidden = false;
  };

  // ---------- Daten ----------
  let alle: WortgruppenRaetsel[];
  try {
    const daten = (await (await fetch('/daten/wortgruppen.json')).json()) as { r: string };
    alle = entschleiere<WortgruppenRaetsel[]>(daten.r);
  } catch {
    $<HTMLElement>('[data-laedt]').textContent = 'Das Rätsel konnte nicht geladen werden. Bitte lade die Seite neu.';
    return;
  }

  let datum = wurzel.dataset.datum ?? heute;
  const parameter = new URLSearchParams(location.search).get('datum');
  if (istDev && parameter && istGueltigesDatum(parameter)) datum = parameter;

  let raetsel = alle.find((r) => r.datum === datum);
  if (!raetsel && istDev && !parameter && alle.length > 0) {
    raetsel = alle[0];
    datum = raetsel.datum;
  }

  // Niemals Rätsel aus der Zukunft zeigen (außer in der Entwicklungsansicht)
  if (!raetsel || (!istDev && datum > heute)) {
    $<HTMLElement>('[data-laedt]').hidden = true;
    if (nummerFuerDatum(heute) < 1) {
      zeigeHinweis(
        `Das erste Wortgruppen-Rätsel erscheint am <strong>${datumLesbar(STARTDATUM)}</strong>. Schau dann wieder vorbei – oder spiel schon mal eine <a href="/woertchen/">Übungsrunde Wörtchen</a>.`,
      );
    } else {
      zeigeHinweis(
        'Für heute ist noch kein Rätsel da. Schau später noch einmal vorbei oder stöbere im <a href="/wortgruppen/archiv/">Archiv</a>.',
      );
    }
    return;
  }

  const nummer = nummerFuerDatum(datum);
  if (!istArchiv) $<HTMLElement>('[data-unterzeile]').textContent = `Rätsel Nr. ${nummer} · ${datumLesbar(datum, true)}`;
  if (istDev) {
    zeigeHinweis(
      `Entwicklungsansicht: Rätsel vom ${datumLesbar(datum)}` +
        (raetsel.status === 'entwurf' ? ' – <strong>Entwurf, noch nicht freigegeben</strong>.' : '.') +
        ' Andere Tage: <code>?datum=JJJJ-MM-TT</code>',
      raetsel.status === 'entwurf',
    );
  }

  const r: WortgruppenRaetsel = raetsel;
  const speicherSchluessel = `wortgruppen:spiel:${datum}`;
  const nurLokal = nummer < 1; // in der Entwicklung vor dem Start: nichts speichern
  const stand: Spielstand = nurLokal
    ? { gefunden: [], versuche: [], fehler: 0, fertig: false, gewonnen: false }
    : lesen<Spielstand>(speicherSchluessel, { gefunden: [], versuche: [], fehler: 0, fertig: false, gewonnen: false });
  const speichern = () => {
    if (!nurLokal) schreiben(speicherSchluessel, stand);
  };
  // Falls ein Rätsel nachträglich geändert wurde: unbekannte Gruppen verwerfen
  stand.gefunden = (stand.gefunden ?? []).filter((n) => r.gruppen.some((g) => g.name === n));
  stand.versuche = (stand.versuche ?? []).filter(
    (v) => Array.isArray(v) && v.every((w) => alleWoerter(r).includes(w)),
  );

  let reihenfolge = mischen(alleWoerter(r), zufall(saatAusText(datum)));
  const auswahl = new Set<string>();

  $<HTMLElement>('[data-laedt]').hidden = true;
  $<HTMLElement>('[data-spielbereich]').hidden = false;

  const raster = $<HTMLElement>('[data-raster]');
  const gefundenEl = $<HTMLElement>('[data-gefunden]');
  const pruefenKnopf = $<HTMLButtonElement>('[data-pruefen]');

  const gruppeVonName = (name: string) => r.gruppen.find((g) => g.name === name)!;
  const gefundeneWoerter = () => new Set(stand.gefunden.flatMap((n) => gruppeVonName(n).woerter));

  function zeichneGruppe(g: Gruppe): string {
    return `<div class="gruppe-loesung" data-schwierigkeit="${g.schwierigkeit}">
      <h3>${escape(g.name)}</h3><p>${g.woerter.map(escape).join(', ')}</p></div>`;
  }

  function zeichne(): void {
    gefundenEl.innerHTML = stand.gefunden.map((n) => zeichneGruppe(gruppeVonName(n))).join('');
    const weg = gefundeneWoerter();
    const offen = reihenfolge.filter((w) => !weg.has(w));
    raster.innerHTML = offen
      .map(
        (w) =>
          `<button type="button" class="wort${w.length > 9 ? ' lang' : ''}" data-wort="${escape(w)}" aria-pressed="${auswahl.has(w)}">${escape(w)}</button>`,
      )
      .join('');
    raster.hidden = offen.length === 0;
    pruefenKnopf.disabled = auswahl.size !== GRUPPENGROESSE;
    const uebrig = MAX_FEHLER - stand.fehler;
    $<HTMLElement>('[data-fehleranzeige]').innerHTML = stand.fertig
      ? ''
      : `<span class="nur-screenreader">Noch ${uebrig} Fehlversuche übrig.</span><span aria-hidden="true">Fehlversuche übrig: ${Array.from(
          { length: MAX_FEHLER },
          (_, i) => `<span class="fehlerpunkt${i < uebrig ? '' : ' weg'}"></span>`,
        ).join('')}</span>`;
    $<HTMLElement>('[data-aktionen]').hidden = stand.fertig;
  }

  raster.addEventListener('click', (e) => {
    const knopf = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-wort]');
    if (!knopf || stand.fertig) return;
    const w = knopf.dataset.wort!;
    if (auswahl.has(w)) auswahl.delete(w);
    else if (auswahl.size < GRUPPENGROESSE) auswahl.add(w);
    else {
      zeigeMeldung('Du hast schon vier Wörter gewählt');
      return;
    }
    knopf.setAttribute('aria-pressed', String(auswahl.has(w)));
    pruefenKnopf.disabled = auswahl.size !== GRUPPENGROESSE;
  });

  $<HTMLButtonElement>('[data-mischen]').addEventListener('click', () => {
    reihenfolge = mischen(reihenfolge);
    zeichne();
    zeigeMeldung('Gemischt');
  });

  $<HTMLButtonElement>('[data-abwaehlen]').addEventListener('click', () => {
    auswahl.clear();
    zeichne();
  });

  pruefenKnopf.addEventListener('click', () => {
    if (auswahl.size !== GRUPPENGROESSE || stand.fertig) return;
    const gewaehlt = [...auswahl];
    if (schonVersucht(stand.versuche, gewaehlt)) {
      zeigeMeldung('Das hast du schon probiert');
      return;
    }
    stand.versuche.push(gewaehlt);
    const ergebnis = pruefeAuswahl(r, gewaehlt);

    if (ergebnis.art === 'richtig') {
      stand.gefunden.push(ergebnis.gruppe.name);
      auswahl.clear();
      zeigeMeldung(`Richtig: ${ergebnis.gruppe.name}`);
      if (stand.gefunden.length === r.gruppen.length) beenden(true);
    } else {
      stand.fehler += 1;
      zeigeMeldung(ergebnis.art === 'einerFehlt' ? 'Fast! Einer fehlt noch.' : 'Leider nicht.');
      if (!bewegungReduziert()) {
        raster.classList.remove('wackeln');
        void raster.offsetWidth;
        raster.classList.add('wackeln');
      }
      if (stand.fehler >= MAX_FEHLER) beenden(false);
    }
    speichern();
    zeichne();
    if (stand.fertig) {
      zeigeErgebnis();
      window.setTimeout(() => {
        zeigeAbschluss({
          spiel: 'wortgruppen',
          symbol: stand.gewonnen ? '🎉' : '🌙',
          titel: stand.gewonnen ? (stand.fehler === 0 ? 'Perfekt – ohne einen Fehler!' : 'Geschafft!') : 'Diesmal nicht – morgen klappt’s!',
          text: stand.gewonnen
            ? `Du hast alle vier Gruppen gefunden${stand.fehler ? ` – mit ${stand.fehler} Fehlversuch${stand.fehler > 1 ? 'en' : ''}` : ''}.`
            : 'Die Auflösung siehst du auf der Seite.',
          teilenText: () =>
            wortgruppenTeilen(
              nummer,
              stand.versuche.map((v) => schwierigkeitenFuer(r, v)),
              stand.fehler,
              stand.gewonnen,
              wurzel.dataset.url ?? location.href,
            ),
          countdown: !istArchiv && !nurLokal,
        });
      }, 900);
    }
  });

  function beenden(gewonnen: boolean): void {
    stand.fertig = true;
    stand.gewonnen = gewonnen;
    if (!gewonnen) {
      // restliche Gruppen aufdecken (leichteste zuerst)
      const rest = r.gruppen
        .filter((g) => !stand.gefunden.includes(g.name))
        .sort((a, b) => a.schwierigkeit - b.schwierigkeit);
      stand.gefunden.push(...rest.map((g) => g.name));
    }
    auswahl.clear();
    if (!istArchiv && !nurLokal) {
      const alt = ausJson(leseText('wortgruppen:statistik'));
      schreiben('wortgruppen:statistik', eintragen(alt, nummer, gewonnen, stand.fehler));
    }
  }

  // ---------- Ergebnis ----------
  let countdownLaeuft = false;
  function zeigeErgebnis(): void {
    const box = $<HTMLElement>('[data-ergebnis]');
    box.hidden = false;
    $<HTMLElement>('[data-ergebnis-titel]').textContent = stand.gewonnen
      ? stand.fehler === 0
        ? 'Perfekt – ohne einen Fehler!'
        : 'Geschafft!'
      : 'Diesmal nicht – morgen klappt’s!';
    $<HTMLElement>('[data-ergebnis-text]').textContent = stand.gewonnen
      ? `Du hast alle Gruppen gefunden${stand.fehler ? ` – mit ${stand.fehler} Fehlversuch${stand.fehler > 1 ? 'en' : ''}` : ''}.`
      : 'Oben siehst du die Auflösung.';
    const cd = box.querySelector<HTMLElement>('[data-countdown]');
    if (cd && !countdownLaeuft) {
      startCountdown(cd);
      countdownLaeuft = true;
    }
  }

  $<HTMLButtonElement>('[data-teilen]').addEventListener('click', () => {
    const raster = stand.versuche.map((v) => schwierigkeitenFuer(r, v));
    void teilen(wortgruppenTeilen(nummer, raster, stand.fehler, stand.gewonnen, wurzel.dataset.url ?? location.href));
  });

  // ---------- Statistik ----------
  function zeigeStatistik(): void {
    const s = ausJson(leseText('wortgruppen:statistik'));
    zeichneStatistik(
      $<HTMLElement>('[data-statistik-inhalt]'),
      {
        gespielt: s.gespielt,
        quote: gewinnQuote(s),
        serie: angezeigteSerie(s, nummerFuerDatum(heute)),
        beste: s.besteSerie,
      },
      Array.from({ length: MAX_FEHLER }, (_, i) => ({
        label: String(i),
        anzahl: s.verteilung[String(i)] ?? 0,
        hervorheben: stand.fertig && stand.gewonnen && !istArchiv && stand.fehler === i,
      })),
      'Gelöst mit … Fehlern',
    );
    oeffneDialog('wortgruppen-statistik');
  }
  wurzel.querySelectorAll('[data-statistik-oeffnen]').forEach((k) => k.addEventListener('click', zeigeStatistik));

  // ---------- Start ----------
  zeichne();
  if (stand.fertig) zeigeErgebnis();

  const anleitungSchluessel = 'wortgruppen:anleitung-gesehen';
  if (!lesen<boolean>(anleitungSchluessel, false)) {
    oeffneDialog('wortgruppen-anleitung');
    schreiben(anleitungSchluessel, true);
  }
}
