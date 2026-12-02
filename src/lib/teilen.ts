/** Text zum Teilen – nur Emojis, niemals die Lösung. */

import { EMOJI, MAX_VERSUCHE, type Bewertung } from './woertchen/bewertung';
import type { Schwierigkeit } from './wortgruppen/spiel';
import { MAX_FEHLER } from './wortgruppen/spiel';

export const SCHWIERIGKEIT_EMOJI: Record<Schwierigkeit, string> = {
  1: '🟨',
  2: '🟩',
  3: '🟦',
  4: '🟪',
};

export function woertchenTeilen(
  nummer: number,
  bewertungen: Bewertung[][],
  gewonnen: boolean,
  url: string,
): string {
  const kopf = `Rätselhimmel · Wörtchen Nr. ${nummer} · ${gewonnen ? bewertungen.length : 'X'}/${MAX_VERSUCHE}`;
  const raster = bewertungen.map((zeile) => zeile.map((b) => EMOJI[b]).join('')).join('\n');
  return `${kopf}\n\n${raster}\n\n${url}`;
}

export function wortgruppenTeilen(
  nummer: number,
  versuche: Schwierigkeit[][],
  fehler: number,
  gewonnen: boolean,
  url: string,
): string {
  const ergebnis = gewonnen
    ? fehler === 0
      ? 'fehlerfrei'
      : `${fehler} Fehler`
    : `nicht gelöst (${MAX_FEHLER} Fehler)`;
  const kopf = `Rätselhimmel · Wortgruppen Nr. ${nummer} · ${ergebnis}`;
  const raster = versuche.map((z) => z.map((s) => SCHWIERIGKEIT_EMOJI[s]).join('')).join('\n');
  return `${kopf}\n\n${raster}\n\n${url}`;
}
