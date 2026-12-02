/** Wortliste für Kreuzworträtsel: Einlesen und Umwandeln (Ä → AE, ß → SS). */

export interface Eintrag {
  /** Schreibweise im Gitter: nur A–Z */
  wort: string;
  fragen: string[];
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

/** Liest den Text der Datei fragen.txt. Ungültige Zeilen werden als Fehler gemeldet. */
export function leseFragenText(text: string): { eintraege: Eintrag[]; fehler: string[] } {
  const eintraege: Eintrag[] = [];
  const fehler: string[] = [];
  const gesehen = new Set<string>();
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
    if (gesehen.has(wort)) {
      fehler.push(`${nr}: „${wort}“ kommt doppelt vor.`);
      return;
    }
    const fragen = teile.slice(1);
    // Verrät die Frage das Wort? (ganzes Wort oder Anfang/Ende eines Wortes, z. B. „Steinpilz“ für PILZ)
    const verraten = fragen.find((f) =>
      gitterSchreibweise(f)
        .split(/[^A-Z]+/)
        .some((t) => t.startsWith(wort) || t.endsWith(wort)),
    );
    if (verraten) {
      fehler.push(`${nr}: Die Frage „${verraten}“ verrät das Wort „${wort}“.`);
      return;
    }
    gesehen.add(wort);
    eintraege.push({ wort, fragen });
  });
  return { eintraege, fehler };
}
