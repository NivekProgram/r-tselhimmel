/**
 * Datumslogik für die Tagesrätsel. Maßgeblich ist immer die Zeitzone Europe/Berlin,
 * damit alle Besucher am selben Kalendertag dasselbe Rätsel bekommen.
 */

export const ZEITZONE = 'Europe/Berlin';

/** Tag, an dem Rätsel Nr. 1 erscheint. */
export const STARTDATUM = '2027-01-01';

const TAG_MS = 24 * 60 * 60 * 1000;

const formatierer = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZEITZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Kalenderdatum in Berlin als "JJJJ-MM-TT". */
export function berlinDatum(zeitpunkt: Date = new Date()): string {
  return formatierer.format(zeitpunkt);
}

export function istGueltigesDatum(datum: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) return false;
  const [j, m, t] = datum.split('-').map(Number);
  const d = new Date(Date.UTC(j, m - 1, t));
  return d.getUTCFullYear() === j && d.getUTCMonth() === m - 1 && d.getUTCDate() === t;
}

function alsUtcTag(datum: string): number {
  if (!istGueltigesDatum(datum)) throw new Error(`Ungültiges Datum: ${datum}`);
  const [j, m, t] = datum.split('-').map(Number);
  return Date.UTC(j, m - 1, t) / TAG_MS;
}

/** Rätselnummer für ein Datum. Nr. 1 = STARTDATUM. Vor dem Start ≤ 0. */
export function nummerFuerDatum(datum: string, start: string = STARTDATUM): number {
  return alsUtcTag(datum) - alsUtcTag(start) + 1;
}

export function datumFuerNummer(nummer: number, start: string = STARTDATUM): string {
  return verschiebeDatum(start, nummer - 1);
}

export function verschiebeDatum(datum: string, tage: number): string {
  const d = new Date((alsUtcTag(datum) + tage) * TAG_MS);
  return d.toISOString().slice(0, 10);
}

/** Alle Daten von `von` bis einschließlich `bis`. */
export function datumsBereich(von: string, bis: string): string[] {
  const ergebnis: string[] = [];
  for (let d = von; d <= bis; d = verschiebeDatum(d, 1)) ergebnis.push(d);
  return ergebnis;
}

const lesbar = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const lesbarMitWochentag = new Intl.DateTimeFormat('de-DE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "5. Januar 2027" */
export function datumLesbar(datum: string, mitWochentag = false): string {
  const d = new Date(alsUtcTag(datum) * TAG_MS);
  return (mitWochentag ? lesbarMitWochentag : lesbar).format(d);
}

/** Sekunden bis zur nächsten Mitternacht in Berlin. */
export function sekundenBisMitternacht(zeitpunkt: Date = new Date()): number {
  const teile = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZEITZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(zeitpunkt);
  const wert = (typ: string) => Number(teile.find((t) => t.type === typ)?.value ?? 0);
  const vergangen = wert('hour') * 3600 + wert('minute') * 60 + wert('second');
  return Math.max(0, 86400 - vergangen);
}
