/**
 * Lädt die Inhalte aus dem Ordner `daten/`. Läuft nur beim Bauen (Node), nie im Browser.
 */

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { WortgruppenRaetsel } from './wortgruppen/spiel';
import { leseFragenText } from './kreuzwort/liste';

const DATEN = join(process.cwd(), 'daten');

/** Liest eine Wortliste: ein Wort pro Zeile, # = Kommentar. */
export function leseWortliste(datei: string): string[] {
  return readFileSync(datei, 'utf8')
    .split('\n')
    .map((z) => z.trim().toLocaleLowerCase('de-DE'))
    .filter((z) => z !== '' && !z.startsWith('#'));
}

export function ladeWortlisten() {
  const loesungen = leseWortliste(join(DATEN, 'woertchen', 'loesungen.txt'));
  const erlaubt = leseWortliste(join(DATEN, 'woertchen', 'erlaubt.txt'));
  return { loesungen, erlaubt };
}

export interface GeladenesRaetsel extends WortgruppenRaetsel {
  datei: string;
}

export function wortgruppenOrdner(): string {
  return join(DATEN, 'wortgruppen');
}

/** Alle Wortgruppen-Dateien (inkl. Entwürfe), sortiert nach Datum. */
export function ladeAlleWortgruppen(): { datei: string; inhalt: unknown; fehler?: string }[] {
  const ordner = wortgruppenOrdner();
  if (!existsSync(ordner)) return [];
  return readdirSync(ordner)
    .filter((d) => d.endsWith('.json'))
    .sort()
    .map((datei) => {
      try {
        return { datei, inhalt: JSON.parse(readFileSync(join(ordner, datei), 'utf8')) };
      } catch (e) {
        return { datei, inhalt: null, fehler: `Kein gültiges JSON: ${(e as Error).message}` };
      }
    });
}

/**
 * Rätsel, die auf der Website erscheinen dürfen.
 * Im Entwicklungsmodus (`npm run dev`) auch Entwürfe, damit du sie testen kannst.
 */
export function ladeWortgruppen(mitEntwuerfen: boolean): GeladenesRaetsel[] {
  return ladeAlleWortgruppen()
    .filter((d) => !d.fehler && d.inhalt)
    .map((d) => ({ ...(d.inhalt as WortgruppenRaetsel), datei: d.datei }))
    .filter((r) => mitEntwuerfen || r.status === 'freigegeben')
    .sort((a, b) => a.datum.localeCompare(b.datum));
}

export interface Buch {
  id: string;
  titel: string;
  untertitel?: string;
  beschreibung?: string;
  cover: string;
  coverAlt?: string;
  link: string;
  affiliate: boolean;
  zeigeBei: string[];
  kategorie?: string | string[];
  /** Nur in diesem Zeitraum bewerben (Monat-Tag, z. B. 11-01 bis 12-24) */
  zeitraum?: { von: string; bis: string };
  aktiv?: boolean;
}

/** Liegt das Datum (JJJJ-MM-TT) im Zeitraum des Buches? Ohne Zeitraum: immer. */
export function buchImZeitraum(b: Buch, datum: string): boolean {
  if (!b.zeitraum) return true;
  const md = datum.slice(5);
  const { von, bis } = b.zeitraum;
  return von <= bis ? md >= von && md <= bis : md >= von || md <= bis;
}

export function buchKategorien(b: Buch): string[] {
  return Array.isArray(b.kategorie) ? b.kategorie : b.kategorie ? [b.kategorie] : [];
}

export interface BuchKategorie {
  slug: string;
  titel: string;
  beschreibung: string;
}

function leseBuchDatei() {
  return JSON.parse(readFileSync(join(DATEN, 'buecher.json'), 'utf8')) as {
    kategorien?: BuchKategorie[];
    buecher: Buch[];
  };
}

/** Alle aktiven Bücher (für die Bücherseite). */
export function ladeAlleBuecher(): Buch[] {
  return leseBuchDatei().buecher.filter((b) => b.aktiv !== false);
}

/** Bücher, die heute beworben werden (Zeitraum beachtet; der tägliche Neu-Build hält das aktuell). */
export function ladeBuecher(): Buch[] {
  const heute = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
  return ladeAlleBuecher().filter((b) => buchImZeitraum(b, heute));
}

export function ladeBuchKategorien(): BuchKategorie[] {
  return leseBuchDatei().kategorien ?? [];
}

export interface DruckRaetsel {
  titel: string;
  beschreibung?: string;
  pdf?: string;
  vorschaubild?: string;
  schwierigkeit?: string;
  seiten?: number;
}

export interface DruckKategorie {
  slug: string;
  titel: string;
  kurz: string;
  beschreibung: string;
  farbe: 'himmel' | 'lavendel' | 'mint' | 'pfirsich' | 'butter';
  tipp?: string;
  tippLink?: string;
  raetsel: DruckRaetsel[];
}

export function ladeAusdrucken(): DruckKategorie[] {
  return JSON.parse(readFileSync(join(DATEN, 'ausdrucken.json'), 'utf8')).kategorien;
}

/** Wörter und Fragen für das Kreuzworträtsel. */
export function ladeKreuzwortListe() {
  return leseFragenText(readFileSync(join(DATEN, 'kreuzwortraetsel', 'fragen.txt'), 'utf8'));
}

/** Wortliste der Kreuzworträtsel-Hilfe (Großbuchstaben, nach Häufigkeit sortiert). */
export function ladeHilfeWoerter(): string[] {
  return readFileSync(join(DATEN, 'kreuzwort-hilfe', 'woerter.txt'), 'utf8')
    .split('\n')
    .filter((z) => z && !z.startsWith('#'));
}
