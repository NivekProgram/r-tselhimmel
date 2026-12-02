/**
 * Wortliste für Kreuzworträtsel: Einlesen und Umwandeln (Ä → AE, ß → SS).
 *
 * Format einer Zeile:   WORT | Frage | 2: mittlere Frage | 3: knifflige Frage
 * - Ohne Vorsatz ist eine Frage „leicht“ (Stufe 1), „2:“ = mittel, „3:“ = knifflig.
 * - Dasselbe Wort darf in mehreren Zeilen stehen – die Fragen werden zusammengeführt.
 */

export type Stufe = 1 | 2 | 3;

export interface Eintrag {
  /** Schreibweise im Gitter: nur A–Z */
  wort: string;
  fragen: string[];
  /** Schwierigkeit je Frage (gleiche Reihenfolge wie `fragen`) */
  stufen: Stufe[];
}

export const MIN_LAENGE = 3;
export const MAX_LAENGE = 10;

export function gitterSchreibweise(wort: string): string {
  return wort
    .trim()
    .toLocaleUpperCase('de-DE')
    .replace(/Ä/g, 'AE')
    .replace(/Ö/g, 'OE')
    .replace(/Ü/g, 'UE')
    .replace(/ẞ|ß/g, 'SS');
}

/** Verrät die Frage das Wort? (ganzes Wort oder Anfang/Ende eines Wortes, z. B. „Steinpilz“ für PILZ) */
export function verraetWort(frage: string, wort: string): boolean {
  return gitterSchreibweise(frage)
    .split(/[^A-Z]+/)
    .some((t) => t.startsWith(wort) || t.endsWith(wort));
}

/** Liest den Text der Datei fragen.txt. Ungültige Zeilen werden als Fehler gemeldet. */
export function leseFragenText(text: string): { eintraege: Eintrag[]; fehler: string[] } {
  const fehler: string[] = [];
  const nachWort = new Map<string, Eintrag>();
  text.split('\n').forEach((zeile, i) => {
    const z = zeile.trim();
    if (!z || z.startsWith('#')) return;
    const teile = z.split('|').map((t) => t.trim());
    const nr = `Zeile ${i + 1}`;
    if (teile.length < 2 || !teile[0] || teile.slice(1).some((f) => !f)) {
      fehler.push(`${nr}: Format „WORT | Frage“ erwartet.`);
      return;
    }
    const wort = gitterSchreibweise(teile[0]);
    if (!/^[A-Z]+$/.test(wort)) {
      fehler.push(`${nr}: „${teile[0]}“ enthält ungültige Zeichen.`);
      return;
    }
    if (wort.length < MIN_LAENGE || wort.length > MAX_LAENGE) {
      fehler.push(`${nr}: „${wort}“ muss ${MIN_LAENGE}–${MAX_LAENGE} Buchstaben haben.`);
      return;
    }
    const e = nachWort.get(wort) ?? { wort, fragen: [], stufen: [] };
    for (const roh of teile.slice(1)) {
      const m = /^([123])\s*:\s*(.+)$/.exec(roh);
      const stufe = (m ? Number(m[1]) : 1) as Stufe;
      const frage = m ? m[2].trim() : roh;
      if (verraetWort(frage, wort)) {
        fehler.push(`${nr}: Die Frage „${frage}“ verrät das Wort „${wort}“.`);
        continue;
      }
      if (e.fragen.includes(frage)) continue;
      e.fragen.push(frage);
      e.stufen.push(stufe);
    }
    if (e.fragen.length) nachWort.set(wort, e);
  });
  return { eintraege: [...nachWort.values()], fehler };
}
