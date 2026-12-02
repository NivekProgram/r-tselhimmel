/**
 * Kleiner Wrapper um localStorage. Funktioniert auch, wenn der Speicher gesperrt ist
 * (z. B. privates Surfen) – dann geht der Spielstand beim Neuladen eben verloren.
 */

const PRAEFIX = 'raetselhimmel:';

export function lesen<T>(schluessel: string, standard: T): T {
  try {
    const text = localStorage.getItem(PRAEFIX + schluessel);
    return text === null ? standard : (JSON.parse(text) as T);
  } catch {
    return standard;
  }
}

export function leseText(schluessel: string): string | null {
  try {
    return localStorage.getItem(PRAEFIX + schluessel);
  } catch {
    return null;
  }
}

export function schreiben(schluessel: string, wert: unknown): void {
  try {
    localStorage.setItem(PRAEFIX + schluessel, JSON.stringify(wert));
  } catch {
    /* Speicher nicht verfügbar – ignorieren */
  }
}
