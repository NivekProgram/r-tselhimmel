/** Zentrale Einstellungen der Website. */

export const SEITENNAME = 'Rätselhimmel';

/** Domain in lesbarer Schreibweise (für Teilen-Texte und Ausdrucke). */
export const ANZEIGE_DOMAIN = 'raetselhimmel.de';

/** Lesbarer Link zu einer Unterseite, z. B. anzeigeUrl('/sudoku/') → https://rätselhimmel.de/sudoku/ */
export function anzeigeUrl(pfad: string): string {
  return `https://${ANZEIGE_DOMAIN}${pfad}`;
}
export const UNTERTITEL = 'Deutsches Rätselportal für Kinder, Erwachsene und Senioren';

/** Pflichthinweis des Amazon-Partnerprogramms (im Footer und im Buchkasten). */
export const AMAZON_HINWEIS =
  'Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.';

/**
 * Google AdSense – Werbeflächen links und rechts (nur auf breiten Bildschirmen).
 *
 * So schaltest du echte Anzeigen ein (Details in der README, Abschnitt „Werbung“):
 *  1. AdSense-Konto beantragen und die Website bestätigen lassen.
 *  2. In AdSense unter „Datenschutz & Mitteilungen“ die DSGVO-Einwilligungsmitteilung einrichten
 *     (das ist das Cookie-Banner – Google blendet es automatisch ein).
 *  3. Hier `aktiv: true` setzen und Publisher-ID sowie die beiden Anzeigenblock-IDs eintragen.
 *
 * Solange `aktiv: false` ist, zeigen die Flächen deine Buchempfehlungen (kein Tracking, kein Banner).
 */
export const WERBUNG = {
  aktiv: true,
  /** Publisher-ID, z. B. 'ca-pub-1234567890123456' */
  adsenseClient: 'ca-pub-4568849018237594',
  /** Anzeigenblock-IDs (vertikale Anzeigenblöcke, z. B. 160 × 600) */
  slotLinks: '0000000000',
  slotRechts: '0000000000',
  /**
   * Feste Werbeflächen links/rechts. Aus = keine Seitenleisten (Anzeigen platziert Google per „Auto Ads“,
   * einstellbar in AdSense unter Anzeigen → Website bearbeiten).
   */
  seitenleisten: false,
};

/** Publisher-ID ist eingetragen (nicht der Platzhalter) – für Website-Bestätigung und ads.txt. */
export const ADSENSE_ID_GESETZT = /^ca-pub-\d{16}$/.test(WERBUNG.adsenseClient) && !/^ca-pub-0+$/.test(WERBUNG.adsenseClient);

export const BESCHREIBUNG =
  'Kostenlose Rätsel online, jeden Tag neu: Kreuzworträtsel, Sudoku, Wörtchen und Wortgruppen auf Deutsch – ' +
  'ohne Anmeldung, mit großer Schrift für Senioren, Kreuzworträtsel-Hilfe und Rätseln zum Ausdrucken.';
