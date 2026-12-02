/**
 * Welche Rätsel beim Bauen veröffentlicht werden.
 * Produktion: nur freigegebene Rätsel bis einschließlich MORGEN (Puffer, falls der
 * nächtliche Neu-Build sich verspätet – die Seite zeigt sie trotzdem erst am richtigen Tag).
 * Entwicklung (npm run dev): alle Rätsel, auch Entwürfe und Zukunft.
 */
import { ladeWortgruppen } from './daten';
import { berlinDatum, verschiebeDatum, STARTDATUM, datumsBereich } from './tag';

export const IST_DEV = import.meta.env.DEV;

export function bauDatum(): string {
  return berlinDatum();
}

export function veroeffentlichteWortgruppen() {
  const heute = bauDatum();
  const bisMorgen = verschiebeDatum(heute, 1);
  return ladeWortgruppen(IST_DEV).filter((r) => IST_DEV || r.datum <= bisMorgen);
}

/** Wortgruppen-Rätsel, die im Archiv erscheinen (vergangene Tage). */
export function archivWortgruppen() {
  const heute = bauDatum();
  return veroeffentlichteWortgruppen().filter((r) => IST_DEV || r.datum < heute);
}

/** Archivtage für Wörtchen und Sudoku: vom Start bis gestern. In der Entwicklung zusätzlich die ersten 14 Tage. */
export function archivWoertchenDaten(): string[] {
  const gestern = verschiebeDatum(bauDatum(), -1);
  const bis = IST_DEV && gestern < verschiebeDatum(STARTDATUM, 13) ? verschiebeDatum(STARTDATUM, 13) : gestern;
  return bis < STARTDATUM ? [] : datumsBereich(STARTDATUM, bis);
}

export const archivSudokuDaten = archivWoertchenDaten;
export const archivKreuzwortDaten = archivWoertchenDaten;
