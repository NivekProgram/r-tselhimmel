/**
 * Kreuzworträtsel-Hilfe: Suche nach Frage und/oder Muster (Länge + bekannte Buchstaben).
 * Läuft im Browser und beim Bauen (für die Fragen-Seiten).
 */

import { gitterSchreibweise, type Eintrag } from '../kreuzwort/liste';

export const MIN_LAENGE = 2;
export const MAX_LAENGE = 15;

/** Muster: Array mit Buchstabe oder '' (unbekannt). Länge = Wortlänge. */
export type Muster = string[];

/** "K?TZE", "K_TZE", "K.TZE", "K TZE" → ['K','','T','Z','E'] */
export function musterAusText(text: string): Muster {
  return [...gitterSchreibweise(text.replace(/[?_.* ]/g, '#'))].map((z) => (/[A-Z]/.test(z) ? z : ''));
}

export function musterAlsText(m: Muster): string {
  return m.map((z) => z || '?').join('');
}

export function passtMuster(wort: string, m: Muster): boolean {
  if (wort.length !== m.length) return false;
  for (let i = 0; i < m.length; i++) if (m[i] && wort[i] !== m[i]) return false;
  return true;
}

const STOPPWOERTER = new Set(
  'DER DIE DAS DEN DEM DES EIN EINE EINER EINEM EINEN EINES UND ODER MIT VON VOM IM IN AM AN AUF ZUM ZUR FUER AUS BEI ZU IST WIRD NICHT Z B ALS WIE'.split(
    ' ',
  ),
);

export function woerterVon(text: string): string[] {
  return gitterSchreibweise(text)
    .split(/[^A-Z]+/)
    .filter((t) => t.length > 1 && !STOPPWOERTER.has(t));
}

export interface FragenTreffer {
  wort: string;
  frage: string;
  punkte: number;
}

/** Bewertet, wie gut eine Rätselfrage zur Suchanfrage passt (0 = gar nicht). */
export function frageWertung(anfrage: string, frage: string): number {
  const a = gitterSchreibweise(anfrage).replace(/[^A-Z]+/g, ' ').trim();
  const f = gitterSchreibweise(frage).replace(/[^A-Z]+/g, ' ').trim();
  if (!a) return 0;
  if (a === f) return 100;
  const qa = woerterVon(anfrage);
  const qf = woerterVon(frage);
  if (qa.length === 0) return 0;
  let summe = 0;
  for (const q of qa) {
    let best = 0;
    for (const t of qf) {
      if (t === q) best = Math.max(best, 3);
      else if (q.length >= 4 && (t.startsWith(q) || q.startsWith(t)) && Math.min(q.length, t.length) >= 4) best = Math.max(best, 2);
      else if (q.length >= 4 && t.includes(q)) best = Math.max(best, 1);
    }
    summe += best;
  }
  // Anteil der abgedeckten Suchwörter, leicht bevorzugt kurze, präzise Fragen
  const deckung = summe / (qa.length * 3);
  const laengenFaktor = 1 - Math.min(0.3, Math.max(0, qf.length - qa.length) * 0.05);
  return Math.round(deckung * 80 * laengenFaktor);
}

export function sucheFragen(
  liste: Eintrag[],
  anfrage: string,
  m?: Muster,
  grenze = 40,
): FragenTreffer[] {
  const treffer: FragenTreffer[] = [];
  for (const e of liste) {
    if (m && m.length && !passtMuster(e.wort, m)) continue;
    let beste = 0;
    let besteFrage = e.fragen[0];
    for (const f of e.fragen) {
      const p = frageWertung(anfrage, f);
      if (p > beste) {
        beste = p;
        besteFrage = f;
      }
    }
    if (beste >= 40) treffer.push({ wort: e.wort, frage: besteFrage, punkte: beste });
  }
  treffer.sort((x, y) => y.punkte - x.punkte || x.wort.length - y.wort.length);
  // Gibt es einen exakten Treffer, nur noch gut passende Fragen zeigen
  const mindest = treffer.length && treffer[0].punkte >= 100 ? 60 : 0;
  return treffer.filter((t) => t.punkte >= mindest).slice(0, grenze);
}

/** Vorschläge beim Tippen: Fragen, die mit dem Text beginnen oder ihn enthalten. */
export function fragenVorschlaege(liste: Eintrag[], text: string, grenze = 8): string[] {
  const t = text.trim().toLocaleLowerCase('de-DE');
  if (t.length < 2) return [];
  const anfang: string[] = [];
  const drin: string[] = [];
  for (const e of liste) {
    for (const f of e.fragen) {
      const fl = f.toLocaleLowerCase('de-DE');
      if (fl.startsWith(t)) anfang.push(f);
      else if (fl.includes(t)) drin.push(f);
    }
  }
  return [...new Set([...anfang, ...drin])].slice(0, grenze);
}

/** Wörter aus einer (nach Häufigkeit sortierten) Liste, die aufs Muster passen. */
export function sucheMuster(woerter: string[], m: Muster, grenze = Infinity): string[] {
  const out: string[] = [];
  for (const w of woerter) {
    if (passtMuster(w, m)) {
      out.push(w);
      if (out.length >= grenze) break;
    }
  }
  return out;
}

/** URL-taugliche Kurzform einer Frage: "Hauptstadt Italiens" → "hauptstadt-italiens" */
export function frageSlug(frage: string): string {
  return gitterSchreibweise(frage)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
