import { describe, expect, it } from 'vitest';
import {
  angezeigteSerie,
  ausJson,
  eintragen,
  gewinnQuote,
  leereStatistik,
} from '../src/lib/statistik';

describe('Statistik', () => {
  it('zählt Siege, Serie und Verteilung', () => {
    let s = leereStatistik();
    s = eintragen(s, 1, true, 3);
    s = eintragen(s, 2, true, 4);
    s = eintragen(s, 3, true, 3);
    expect(s.gespielt).toBe(3);
    expect(s.gewonnen).toBe(3);
    expect(s.aktuelleSerie).toBe(3);
    expect(s.besteSerie).toBe(3);
    expect(s.verteilung).toEqual({ '3': 2, '4': 1 });
    expect(gewinnQuote(s)).toBe(100);
  });

  it('Niederlage beendet die Serie, beste Serie bleibt', () => {
    let s = leereStatistik();
    s = eintragen(s, 1, true, 2);
    s = eintragen(s, 2, true, 2);
    s = eintragen(s, 3, false);
    expect(s.aktuelleSerie).toBe(0);
    expect(s.besteSerie).toBe(2);
    expect(gewinnQuote(s)).toBe(67);
    s = eintragen(s, 4, true, 5);
    expect(s.aktuelleSerie).toBe(1);
  });

  it('ausgelassener Tag startet die Serie neu', () => {
    let s = leereStatistik();
    s = eintragen(s, 1, true, 2);
    s = eintragen(s, 3, true, 2);
    expect(s.aktuelleSerie).toBe(1);
  });

  it('zählt dieselbe Nummer nicht doppelt', () => {
    let s = leereStatistik();
    s = eintragen(s, 5, true, 2);
    const vorher = s;
    s = eintragen(s, 5, true, 2);
    expect(s).toBe(vorher);
    s = eintragen(s, 4, false);
    expect(s).toBe(vorher);
  });

  it('angezeigte Serie reißt, wenn gestern nicht gewonnen wurde', () => {
    let s = leereStatistik();
    s = eintragen(s, 10, true, 1);
    s = eintragen(s, 11, true, 1);
    expect(angezeigteSerie(s, 11)).toBe(2); // heute gelöst
    expect(angezeigteSerie(s, 12)).toBe(2); // heute noch offen
    expect(angezeigteSerie(s, 13)).toBe(0); // gestern verpasst
  });

  it('ausJson ist robust', () => {
    expect(ausJson(null)).toEqual(leereStatistik());
    expect(ausJson('kaputt{')).toEqual(leereStatistik());
    expect(ausJson('{"gespielt":"x","gewonnen":2}').gewonnen).toBe(2);
    expect(ausJson('{"gespielt":"x"}').gespielt).toBe(0);
  });
});
