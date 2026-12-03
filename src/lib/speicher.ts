/**
 * Speicher für Spielstände, Statistik und Einstellungen – nur mit Einwilligung.
 *
 * - Ohne Einwilligung („nein“ oder noch keine Entscheidung) bleibt alles nur im Arbeitsspeicher
 *   der geöffneten Seite und ist beim Neuladen weg.
 * - Mit Einwilligung („ja“) wird im localStorage des Browsers gespeichert. Daten verlassen das Gerät nie.
 * - Die Entscheidung selbst wird gespeichert, damit nicht bei jedem Aufruf neu gefragt wird.
 */

const PRAEFIX = 'raetselhimmel:';
export const EINWILLIGUNG_SCHLUESSEL = 'raetselhimmel-einwilligung';

export type Einwilligung = 'ja' | 'nein' | null;

const fluechtig = new Map<string, string>();

function ls(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function einwilligung(): Einwilligung {
  try {
    const roh = ls()?.getItem(EINWILLIGUNG_SCHLUESSEL);
    if (!roh) return null;
    const e = JSON.parse(roh) as { wert?: string };
    return e.wert === 'ja' || e.wert === 'nein' ? e.wert : null;
  } catch {
    return null;
  }
}

/** Alle gespeicherten Rätselhimmel-Daten (außer der Entscheidung) aus dem Browser entfernen. */
export function loescheAlles(): void {
  const s = ls();
  if (!s) return;
  const weg: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (k && k.startsWith(PRAEFIX)) weg.push(k);
  }
  weg.forEach((k) => s.removeItem(k));
}

/**
 * Entscheidung speichern. Bei „ja“ wird übernommen, was bisher nur im Arbeitsspeicher lag;
 * bei „nein“ werden alle bereits gespeicherten Daten gelöscht.
 */
export function setzeEinwilligung(wert: 'ja' | 'nein'): void {
  const s = ls();
  try {
    s?.setItem(EINWILLIGUNG_SCHLUESSEL, JSON.stringify({ wert, datum: new Date().toISOString(), version: 1 }));
  } catch {
    /* Speicher gesperrt */
  }
  if (wert === 'ja') {
    for (const [k, v] of fluechtig) {
      try {
        s?.setItem(PRAEFIX + k, v);
      } catch {
        /* ignorieren */
      }
    }
  } else {
    loescheAlles();
  }
  if (typeof document !== 'undefined') {
    document.dispatchEvent(new CustomEvent('speicher-entschieden', { detail: wert }));
  }
}

const darfSpeichern = () => einwilligung() === 'ja';

export function leseText(schluessel: string): string | null {
  if (darfSpeichern()) {
    try {
      const t = ls()?.getItem(PRAEFIX + schluessel);
      if (t !== null && t !== undefined) return t;
    } catch {
      /* ignorieren */
    }
  }
  return fluechtig.get(schluessel) ?? null;
}

export function lesen<T>(schluessel: string, standard: T): T {
  const text = leseText(schluessel);
  if (text === null) return standard;
  try {
    return JSON.parse(text) as T;
  } catch {
    return standard;
  }
}

export function schreiben(schluessel: string, wert: unknown): void {
  const text = JSON.stringify(wert);
  fluechtig.set(schluessel, text);
  if (!darfSpeichern()) return;
  try {
    ls()?.setItem(PRAEFIX + schluessel, text);
  } catch {
    /* Speicher voll oder gesperrt – dann eben nur für diese Sitzung */
  }
}
