import { describe, expect, it } from 'vitest';
import {
  berlinDatum,
  datumFuerNummer,
  datumLesbar,
  datumsBereich,
  istGueltigesDatum,
  nummerFuerDatum,
  sekundenBisMitternacht,
  verschiebeDatum,
} from '../src/lib/tag';

describe('berlinDatum', () => {
  it('Winterzeit: 23:30 UTC ist in Berlin schon der nächste Tag', () => {
    expect(berlinDatum(new Date('2027-01-01T23:30:00Z'))).toBe('2027-01-02');
    expect(berlinDatum(new Date('2027-01-01T22:59:59Z'))).toBe('2027-01-01');
  });

  it('Sommerzeit: Tageswechsel um 22:00 UTC', () => {
    expect(berlinDatum(new Date('2027-07-01T21:59:59Z'))).toBe('2027-07-01');
    expect(berlinDatum(new Date('2027-07-01T22:00:00Z'))).toBe('2027-07-02');
  });

  it('Silvester → Neujahr', () => {
    expect(berlinDatum(new Date('2026-12-31T23:00:00Z'))).toBe('2027-01-01');
  });
});

describe('Rätselnummer', () => {
  it('Nr. 1 am Starttag', () => {
    expect(nummerFuerDatum('2027-01-01')).toBe(1);
    expect(nummerFuerDatum('2027-01-02')).toBe(2);
    expect(nummerFuerDatum('2027-02-01')).toBe(32);
  });

  it('vor dem Start ≤ 0', () => {
    expect(nummerFuerDatum('2026-12-31')).toBe(0);
  });

  it('über die Zeitumstellung hinweg ohne Sprung', () => {
    expect(nummerFuerDatum('2027-03-29') - nummerFuerDatum('2027-03-27')).toBe(2);
    expect(nummerFuerDatum('2027-11-01') - nummerFuerDatum('2027-10-30')).toBe(2);
  });

  it('Hin- und Rückrechnung', () => {
    for (const n of [1, 2, 59, 60, 365, 366, 1000]) {
      expect(nummerFuerDatum(datumFuerNummer(n))).toBe(n);
    }
    expect(datumFuerNummer(366)).toBe('2028-01-01');
  });
});

describe('Hilfsfunktionen', () => {
  it('istGueltigesDatum', () => {
    expect(istGueltigesDatum('2027-02-28')).toBe(true);
    expect(istGueltigesDatum('2027-02-29')).toBe(false);
    expect(istGueltigesDatum('2028-02-29')).toBe(true);
    expect(istGueltigesDatum('27-1-1')).toBe(false);
  });

  it('verschiebeDatum und datumsBereich', () => {
    expect(verschiebeDatum('2027-12-31', 1)).toBe('2028-01-01');
    expect(verschiebeDatum('2027-01-01', -1)).toBe('2026-12-31');
    expect(datumsBereich('2027-01-30', '2027-02-02')).toEqual([
      '2027-01-30',
      '2027-01-31',
      '2027-02-01',
      '2027-02-02',
    ]);
  });

  it('datumLesbar', () => {
    expect(datumLesbar('2027-01-05')).toBe('5. Januar 2027');
    expect(datumLesbar('2027-01-05', true)).toBe('Dienstag, 5. Januar 2027');
  });

  it('sekundenBisMitternacht (Berlin)', () => {
    // 22:00 UTC im Winter = 23:00 Berlin → 1 Stunde
    expect(sekundenBisMitternacht(new Date('2027-01-10T22:00:00Z'))).toBe(3600);
    // 21:30 UTC im Sommer = 23:30 Berlin → 30 Minuten
    expect(sekundenBisMitternacht(new Date('2027-07-10T21:30:00Z'))).toBe(1800);
  });
});
