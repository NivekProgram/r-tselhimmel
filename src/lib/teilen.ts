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

const STUFEN_STERNE = { leicht: '⭐', mittel: '⭐⭐', schwer: '⭐⭐⭐' } as const;
const STUFEN_TEXT = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' } as const;

export function sudokuTeilen(
  nummer: number,
  stufe: 'leicht' | 'mittel' | 'schwer',
  zeit: string | null,
  url: string,
): string {
  const kopf = `Rätselhimmel · Sudoku Nr. ${nummer} · ${STUFEN_TEXT[stufe]} ${STUFEN_STERNE[stufe]}`;
  const zeile = zeit ? `✅ Gelöst in ${zeit}` : '✅ Gelöst';
  return `${kopf}\n${zeile}\n\n${url}`;
}

export function kreuzwortTeilen(nummer: number, zeit: string | null, hilfen: number, url: string): string {
  const kopf = `Rätselhimmel · Kreuzworträtsel Nr. ${nummer}`;
  const hilfe = hilfen === 0 ? 'ohne Hilfe' : hilfen === 1 ? '1 Hilfe' : `${hilfen} Hilfen`;
  const zeile = `✅ Gelöst${zeit ? ` in ${zeit}` : ''} · ${hilfe}`;
  return `${kopf}\n${zeile}\n\n${url}`;
}
