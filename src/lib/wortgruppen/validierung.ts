/** Prüfregeln für Wortgruppen-Rätsel. Wird vom Prüfskript und von den Tests genutzt. */

import { istGueltigesDatum, verschiebeDatum } from '../tag';

export interface Pruefbericht {
  fehler: string[];
  warnungen: string[];
}

const STATUS = ['entwurf', 'freigegeben'] as const;
const MAX_WORTLAENGE = 14;

function istObjekt(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** Prüft ein einzelnes Rätsel. `dateiname` (ohne Pfad) wird mit dem Datum verglichen. */
export function pruefeRaetsel(daten: unknown, dateiname?: string): Pruefbericht {
  const fehler: string[] = [];
  const warnungen: string[] = [];

  if (!istObjekt(daten)) {
    return { fehler: ['Die Datei enthält kein JSON-Objekt.'], warnungen };
  }

  // Datum
  if (typeof daten.datum !== 'string' || !istGueltigesDatum(daten.datum)) {
    fehler.push('Pflichtfeld "datum" fehlt oder ist kein gültiges Datum (Format JJJJ-MM-TT).');
  } else if (dateiname && dateiname !== `${daten.datum}.json`) {
    fehler.push(`Dateiname "${dateiname}" passt nicht zum Datum – erwartet "${daten.datum}.json".`);
  }

  // Status
  if (!STATUS.includes(daten.status as (typeof STATUS)[number])) {
    fehler.push('Pflichtfeld "status" muss "entwurf" oder "freigegeben" sein.');
  }

  // Gruppen
  if (!Array.isArray(daten.gruppen)) {
    fehler.push('Pflichtfeld "gruppen" fehlt oder ist keine Liste.');
    return { fehler, warnungen };
  }
  if (daten.gruppen.length !== 4) {
    fehler.push(`Es müssen genau 4 Gruppen sein, gefunden: ${daten.gruppen.length}.`);
  }

  const alleWoerter: string[] = [];
  const schwierigkeiten: number[] = [];
  const namen: string[] = [];

  daten.gruppen.forEach((g: unknown, i: number) => {
    const nr = i + 1;
    if (!istObjekt(g)) {
      fehler.push(`Gruppe ${nr} ist kein Objekt.`);
      return;
    }
    if (typeof g.name !== 'string' || g.name.trim() === '') {
      fehler.push(`Gruppe ${nr}: Pflichtfeld "name" fehlt oder ist leer.`);
    } else {
      namen.push(g.name.trim().toLocaleLowerCase('de-DE'));
    }
    if (typeof g.schwierigkeit !== 'number' || ![1, 2, 3, 4].includes(g.schwierigkeit)) {
      fehler.push(`Gruppe ${nr}: "schwierigkeit" muss 1, 2, 3 oder 4 sein.`);
    } else {
      schwierigkeiten.push(g.schwierigkeit);
    }
    if (!Array.isArray(g.woerter)) {
      fehler.push(`Gruppe ${nr}: Pflichtfeld "woerter" fehlt oder ist keine Liste.`);
      return;
    }
    if (g.woerter.length !== 4) {
      fehler.push(`Gruppe ${nr}: genau 4 Wörter nötig, gefunden: ${g.woerter.length}.`);
    }
    g.woerter.forEach((w: unknown, j: number) => {
      if (typeof w !== 'string' || w.trim() === '') {
        fehler.push(`Gruppe ${nr}, Wort ${j + 1}: leer oder kein Text.`);
        return;
      }
      if (w !== w.trim()) warnungen.push(`Gruppe ${nr}: "${w}" hat Leerzeichen am Rand.`);
      if (w.trim().length > MAX_WORTLAENGE) {
        warnungen.push(
          `Gruppe ${nr}: "${w}" ist länger als ${MAX_WORTLAENGE} Zeichen und passt auf kleinen Handys evtl. nicht.`,
        );
      }
      alleWoerter.push(w.trim().toLocaleLowerCase('de-DE'));
    });
  });

  // 16 verschiedene Wörter
  const doppelt = alleWoerter.filter((w, i) => alleWoerter.indexOf(w) !== i);
  if (doppelt.length > 0) {
    fehler.push(`Doppelte Wörter: ${[...new Set(doppelt)].join(', ')}.`);
  }
  if (alleWoerter.length !== 16) {
    fehler.push(`Es müssen genau 16 Wörter sein, gefunden: ${alleWoerter.length}.`);
  }

  // Schwierigkeiten 1–4 je einmal
  if (schwierigkeiten.length === 4 && new Set(schwierigkeiten).size !== 4) {
    fehler.push('Jede Schwierigkeit (1, 2, 3, 4) muss genau einmal vorkommen.');
  }

  if (new Set(namen).size !== namen.length) {
    warnungen.push('Zwei Gruppen haben denselben Namen.');
  }

  return { fehler, warnungen };
}

/** Prüft die Gesamtheit aller Rätsel (doppelte Daten, Lücken). */
export function pruefeSammlung(
  raetsel: { datum: string; status: string }[],
  heute: string,
): Pruefbericht {
  const fehler: string[] = [];
  const warnungen: string[] = [];

  const daten = raetsel.map((r) => r.datum);
  const doppelt = daten.filter((d, i) => daten.indexOf(d) !== i);
  if (doppelt.length) fehler.push(`Datum mehrfach vergeben: ${[...new Set(doppelt)].join(', ')}.`);

  const freigegeben = raetsel
    .filter((r) => r.status === 'freigegeben')
    .map((r) => r.datum)
    .sort();

  // Lücken zwischen erstem und letztem freigegebenen Rätsel
  for (let i = 1; i < freigegeben.length; i++) {
    let d = verschiebeDatum(freigegeben[i - 1], 1);
    while (d < freigegeben[i]) {
      warnungen.push(`Kein freigegebenes Rätsel für ${d}.`);
      d = verschiebeDatum(d, 1);
    }
  }

  // Vorrat
  const kommend = freigegeben.filter((d) => d >= heute);
  if (kommend.length < 7) {
    warnungen.push(
      `Nur noch ${kommend.length} freigegebene Rätsel ab heute (${heute}). Zeit für Nachschub!`,
    );
  }

  return { fehler, warnungen };
}
