import { describe, expect, it } from 'vitest';
import {
  EINHEITEN,
  NACHBARN,
  STUFEN,
  anzahlVorgaben,
  benoetigteTechnik,
  erzeugeSudoku,
  istEindeutig,
  konflikte,
  loese,
} from '../src/lib/sudoku/generator';
import {
  durchschnitt,
  leereSudokuStatistik,
  sudokuEintragen,
  sudokuSerieHeute,
  sudokuStatistikAusJson,
  zeitText,
} from '../src/lib/sudoku/statistik';
import { sudokuTeilen } from '../src/lib/teilen';
import { datumsBereich } from '../src/lib/tag';

const istGueltigeLoesung = (r: number[]) =>
  r.length === 81 &&
  EINHEITEN.every((e) => new Set(e.map((i) => r[i])).size === 9 && e.every((i) => r[i] >= 1 && r[i] <= 9));

describe('Sudoku – Grundlagen', () => {
  it('27 Einheiten à 9 Felder, 20 Nachbarn je Feld', () => {
    expect(EINHEITEN).toHaveLength(27);
    expect(EINHEITEN.every((e) => e.length === 9)).toBe(true);
    expect(NACHBARN.every((n) => n.length === 20)).toBe(true);
  });

  it('löst ein bekanntes Rätsel eindeutig', () => {
    const r =
      '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
        .split('')
        .map(Number);
    const { anzahl, loesung } = loese(r, 2);
    expect(anzahl).toBe(1);
    expect(loesung!.join('')).toBe(
      '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
    );
  });

  it('erkennt mehrdeutige Rätsel', () => {
    expect(istEindeutig(new Array(81).fill(0))).toBe(false);
  });

  it('findet Konflikte', () => {
    const r = new Array(81).fill(0);
    r[0] = 5;
    r[8] = 5; // gleiche Zeile
    r[40] = 3;
    expect([...konflikte(r)].sort((a, b) => a - b)).toEqual([0, 8]);
  });
});

describe('Sudoku – Erzeugen', () => {
  const tage = datumsBereich('2027-01-01', '2027-01-20');

  for (const stufe of STUFEN) {
    it(`${stufe}: eindeutig, passende Lösung, richtige Schwierigkeit (20 Tage)`, () => {
      for (const d of tage) {
        const s = erzeugeSudoku(d, stufe);
        expect(istGueltigeLoesung(s.loesung), d).toBe(true);
        s.vorgabe.forEach((w, i) => {
          if (w) expect(w).toBe(s.loesung[i]);
        });
        expect(istEindeutig(s.vorgabe), d).toBe(true);
        const technik = benoetigteTechnik(s.vorgabe, 2);
        expect(technik, `${d} ${stufe}`).toBe(stufe === 'schwer' ? 2 : 1);
        if (stufe === 'schwer') expect(anzahlVorgaben(s.vorgabe), d).toBeLessThanOrEqual(26);
      }
    });
  }

  it('Stufen unterscheiden sich in der Zahl der Vorgaben', () => {
    const schnitt = (stufe: (typeof STUFEN)[number]) =>
      tage.reduce((a, d) => a + anzahlVorgaben(erzeugeSudoku(d, stufe).vorgabe), 0) / tage.length;
    expect(schnitt('leicht')).toBeGreaterThan(schnitt('mittel'));
    expect(schnitt('mittel')).toBeGreaterThan(schnitt('schwer'));
  });

  it('ist deterministisch: gleiches Datum → gleiches Rätsel', () => {
    expect(erzeugeSudoku('2027-03-01', 'mittel')).toEqual(erzeugeSudoku('2027-03-01', 'mittel'));
    expect(erzeugeSudoku('2027-03-01', 'mittel')).not.toEqual(erzeugeSudoku('2027-03-02', 'mittel'));
  });

  // Schutz für das Archiv: Wenn sich diese Werte ändern, wurde der Algorithmus geändert
  // und alle vergangenen Sudokus wären andere. Nur bewusst anpassen!
  it('feste Beispielrätsel bleiben unverändert', () => {
    const fingerabdruck = (d: string, s: (typeof STUFEN)[number]) => erzeugeSudoku(d, s).vorgabe.join('');
    expect({
      leicht: fingerabdruck('2027-01-01', 'leicht'),
      mittel: fingerabdruck('2027-01-01', 'mittel'),
      schwer: fingerabdruck('2027-01-01', 'schwer'),
    }).toMatchSnapshot();
  });
});

describe('Sudoku – Statistik', () => {
  it('Serie, Bestzeit und Durchschnitt', () => {
    let s = leereSudokuStatistik();
    s = sudokuEintragen(s, 1, 300);
    s = sudokuEintragen(s, 2, 200);
    s = sudokuEintragen(s, 2, 50); // doppelt → ignoriert
    expect(s.geloest).toBe(2);
    expect(s.aktuelleSerie).toBe(2);
    expect(s.bestzeit).toBe(200);
    expect(durchschnitt(s)).toBe(250);
    s = sudokuEintragen(s, 4, 100); // Tag 3 ausgelassen
    expect(s.aktuelleSerie).toBe(1);
    expect(s.besteSerie).toBe(2);
    expect(sudokuSerieHeute(s, 5)).toBe(1);
    expect(sudokuSerieHeute(s, 6)).toBe(0);
  });

  it('robust gegen kaputte Daten', () => {
    expect(sudokuStatistikAusJson('{{')).toEqual(leereSudokuStatistik());
    expect(sudokuStatistikAusJson(null).geloest).toBe(0);
  });

  it('zeitText', () => {
    expect(zeitText(5)).toBe('0:05');
    expect(zeitText(754)).toBe('12:34');
    expect(zeitText(3725)).toBe('1:02:05');
  });

  it('Teilen enthält keine Zahlen des Rätsels', () => {
    expect(sudokuTeilen(3, 'mittel', '12:34', 'u')).toBe(
      'Rätselhimmel · Sudoku Nr. 3 · Mittel ⭐⭐\n✅ Gelöst in 12:34\n\nu',
    );
  });
});
