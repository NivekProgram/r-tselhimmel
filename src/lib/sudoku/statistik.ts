/**
 * Sudoku-Statistik je Stufe. Ein Sudoku kann man nicht „verlieren“ – gezählt wird,
 * wie viele Tagesrätsel gelöst wurden, die Serie (gelöst an aufeinanderfolgenden Tagen)
 * sowie Bestzeit und Durchschnitt.
 */

export interface SudokuStatistik {
  geloest: number;
  aktuelleSerie: number;
  besteSerie: number;
  letzteNr: number | null;
  bestzeit: number | null; // Sekunden
  gesamtzeit: number; // Sekunden, für den Durchschnitt
}

export function leereSudokuStatistik(): SudokuStatistik {
  return { geloest: 0, aktuelleSerie: 0, besteSerie: 0, letzteNr: null, bestzeit: null, gesamtzeit: 0 };
}

export function sudokuEintragen(alt: SudokuStatistik, nummer: number, sekunden: number): SudokuStatistik {
  if (alt.letzteNr !== null && nummer <= alt.letzteNr) return alt;
  const serie = alt.letzteNr === nummer - 1 ? alt.aktuelleSerie + 1 : 1;
  return {
    geloest: alt.geloest + 1,
    aktuelleSerie: serie,
    besteSerie: Math.max(alt.besteSerie, serie),
    letzteNr: nummer,
    bestzeit: alt.bestzeit === null ? sekunden : Math.min(alt.bestzeit, sekunden),
    gesamtzeit: alt.gesamtzeit + sekunden,
  };
}

export function sudokuSerieHeute(s: SudokuStatistik, heutigeNr: number): number {
  return s.letzteNr !== null && s.letzteNr >= heutigeNr - 1 ? s.aktuelleSerie : 0;
}

export function durchschnitt(s: SudokuStatistik): number | null {
  return s.geloest === 0 ? null : Math.round(s.gesamtzeit / s.geloest);
}

export function sudokuStatistikAusJson(text: string | null): SudokuStatistik {
  const basis = leereSudokuStatistik();
  if (!text) return basis;
  try {
    const r = JSON.parse(text);
    const zahl = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
    const nr = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
    return {
      geloest: zahl(r.geloest, 0),
      aktuelleSerie: zahl(r.aktuelleSerie, 0),
      besteSerie: zahl(r.besteSerie, 0),
      letzteNr: nr(r.letzteNr),
      bestzeit: nr(r.bestzeit),
      gesamtzeit: zahl(r.gesamtzeit, 0),
    };
  } catch {
    return basis;
  }
}

/** 754 → "12:34", 3725 → "1:02:05" */
export function zeitText(sekunden: number): string {
  const s = Math.max(0, Math.floor(sekunden));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const z = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${z(m)}:${z(s % 60)}` : `${m}:${z(s % 60)}`;
}
