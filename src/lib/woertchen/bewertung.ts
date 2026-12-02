/**
 * Bewertung eines Rateversuchs beim Wörtchen.
 *
 * Doppelte Buchstaben: Jeder Buchstabe der Lösung kann nur einmal „verbraucht“ werden.
 * Zuerst werden alle Treffer an der richtigen Stelle markiert, danach werden die
 * restlichen Buchstaben der Lösung von links nach rechts als „im Wort“ vergeben.
 * Beispiel: Lösung KATZE, Versuch AAAAA → nur das zweite A ist „richtig“, alle anderen „fehlt“.
 */

export type Bewertung = 'richtig' | 'vorhanden' | 'fehlt';

export const WORTLAENGE = 5;
export const MAX_VERSUCHE = 6;

export function normalisiere(wort: string): string {
  return wort.trim().toLocaleLowerCase('de-DE');
}

export function bewerte(loesung: string, versuch: string): Bewertung[] {
  const l = [...normalisiere(loesung)];
  const v = [...normalisiere(versuch)];
  if (l.length !== v.length) {
    throw new Error(`Längen passen nicht: "${loesung}" / "${versuch}"`);
  }

  const ergebnis: Bewertung[] = new Array(v.length).fill('fehlt');
  const rest = new Map<string, number>();

  // 1. Durchgang: richtige Stellen
  for (let i = 0; i < v.length; i++) {
    if (v[i] === l[i]) {
      ergebnis[i] = 'richtig';
    } else {
      rest.set(l[i], (rest.get(l[i]) ?? 0) + 1);
    }
  }

  // 2. Durchgang: vorhandene Buchstaben an falscher Stelle
  for (let i = 0; i < v.length; i++) {
    if (ergebnis[i] === 'richtig') continue;
    const anzahl = rest.get(v[i]) ?? 0;
    if (anzahl > 0) {
      ergebnis[i] = 'vorhanden';
      rest.set(v[i], anzahl - 1);
    }
  }

  return ergebnis;
}

const RANG: Record<Bewertung, number> = { fehlt: 0, vorhanden: 1, richtig: 2 };

/** Bester bekannter Zustand je Buchstabe – für die Färbung der Tastatur. */
export function tastenStatus(
  versuche: { wort: string; bewertung: Bewertung[] }[],
): Map<string, Bewertung> {
  const status = new Map<string, Bewertung>();
  for (const { wort, bewertung } of versuche) {
    [...normalisiere(wort)].forEach((buchstabe, i) => {
      const alt = status.get(buchstabe);
      const neu = bewertung[i];
      if (!alt || RANG[neu] > RANG[alt]) status.set(buchstabe, neu);
    });
  }
  return status;
}

export function istGewonnen(bewertung: Bewertung[]): boolean {
  return bewertung.length > 0 && bewertung.every((b) => b === 'richtig');
}

export const EMOJI: Record<Bewertung, string> = {
  richtig: '🟩',
  vorhanden: '🟨',
  fehlt: '⬜',
};

export const SYMBOL: Record<Bewertung, string> = {
  richtig: '●',
  vorhanden: '○',
  fehlt: '✕',
};

export const BESCHREIBUNG: Record<Bewertung, string> = {
  richtig: 'richtige Stelle',
  vorhanden: 'im Wort, andere Stelle',
  fehlt: 'nicht im Wort',
};
