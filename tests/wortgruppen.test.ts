import { describe, expect, it } from 'vitest';
import {
  mischen,
  pruefeAuswahl,
  saatAusText,
  schonVersucht,
  schwierigkeitenFuer,
  zufall,
  type WortgruppenRaetsel,
} from '../src/lib/wortgruppen/spiel';
import { pruefeRaetsel, pruefeSammlung } from '../src/lib/wortgruppen/validierung';
import { ladeAlleWortgruppen } from '../src/lib/daten';

const beispiel = (): WortgruppenRaetsel & { status: string } => ({
  datum: '2027-01-03',
  status: 'entwurf',
  gruppen: [
    { name: 'Farben', schwierigkeit: 1, woerter: ['ROT', 'GELB', 'BLAU', 'GRÜN'] },
    { name: 'Instrumente', schwierigkeit: 2, woerter: ['GEIGE', 'TROMMEL', 'FLÖTE', 'HARFE'] },
    { name: 'Kartenspiele', schwierigkeit: 3, woerter: ['SKAT', 'ROMMÉ', 'DOPPELKOPF', 'MAU-MAU'] },
    { name: 'Blau___', schwierigkeit: 4, woerter: ['BEERE', 'LICHT', 'WAL', 'MEISE'] },
  ],
});

describe('Wortgruppen – Spiel', () => {
  it('erkennt eine richtige Gruppe in beliebiger Reihenfolge', () => {
    const e = pruefeAuswahl(beispiel(), ['grün', 'ROT', 'Blau', 'GELB']);
    expect(e.art).toBe('richtig');
    if (e.art === 'richtig') expect(e.gruppe.name).toBe('Farben');
  });

  it('meldet „einer fehlt“ bei 3 von 4', () => {
    expect(pruefeAuswahl(beispiel(), ['ROT', 'GELB', 'BLAU', 'WAL']).art).toBe('einerFehlt');
  });

  it('meldet „falsch“ bei 2 von 4', () => {
    expect(pruefeAuswahl(beispiel(), ['ROT', 'GELB', 'WAL', 'SKAT']).art).toBe('falsch');
  });

  it('verlangt genau 4 Wörter', () => {
    expect(() => pruefeAuswahl(beispiel(), ['ROT'])).toThrow();
  });

  it('Schwierigkeiten für das Teilen-Raster', () => {
    expect(schwierigkeitenFuer(beispiel(), ['ROT', 'WAL', 'SKAT', 'GEIGE'])).toEqual([1, 4, 3, 2]);
  });

  it('erkennt wiederholte Versuche unabhängig von Reihenfolge', () => {
    expect(schonVersucht([['A', 'B', 'C', 'D']], ['d', 'c', 'b', 'a'])).toBe(true);
    expect(schonVersucht([['A', 'B', 'C', 'D']], ['A', 'B', 'C', 'E'])).toBe(false);
  });

  it('mischen ist mit gleicher Saat reproduzierbar und verliert nichts', () => {
    const liste = Array.from({ length: 16 }, (_, i) => i);
    const a = mischen(liste, zufall(saatAusText('2027-01-03')));
    const b = mischen(liste, zufall(saatAusText('2027-01-03')));
    expect(a).toEqual(b);
    expect([...a].sort((x, y) => x - y)).toEqual(liste);
  });
});

describe('Wortgruppen – Prüfregeln', () => {
  it('gültiges Rätsel hat keine Fehler', () => {
    const b = pruefeRaetsel(beispiel(), '2027-01-03.json');
    expect(b.fehler).toEqual([]);
  });

  it('Dateiname muss zum Datum passen', () => {
    expect(pruefeRaetsel(beispiel(), '2027-01-04.json').fehler.join()).toMatch(/Dateiname/);
  });

  it('erkennt doppelte Wörter (ohne Groß-/Kleinschreibung)', () => {
    const r = beispiel();
    r.gruppen[3].woerter[0] = 'rot';
    expect(pruefeRaetsel(r).fehler.join()).toMatch(/Doppelte Wörter: rot/);
  });

  it('erkennt falsche Gruppenanzahl', () => {
    const r = beispiel();
    r.gruppen.pop();
    const f = pruefeRaetsel(r).fehler.join();
    expect(f).toMatch(/genau 4 Gruppen/);
    expect(f).toMatch(/genau 16 Wörter/);
  });

  it('erkennt Gruppe mit falscher Wortanzahl', () => {
    const r = beispiel();
    r.gruppen[0].woerter.push('LILA');
    expect(pruefeRaetsel(r).fehler.join()).toMatch(/Gruppe 1: genau 4 Wörter/);
  });

  it('erkennt fehlende Pflichtfelder', () => {
    const f = pruefeRaetsel({ gruppen: [{ woerter: [] }] }).fehler.join('\n');
    expect(f).toMatch(/"datum"/);
    expect(f).toMatch(/"status"/);
    expect(f).toMatch(/"name"/);
    expect(f).toMatch(/"schwierigkeit"/);
  });

  it('erkennt doppelte Schwierigkeit', () => {
    const r = beispiel();
    r.gruppen[1].schwierigkeit = 1;
    expect(pruefeRaetsel(r).fehler.join()).toMatch(/genau einmal/);
  });

  it('kein Objekt', () => {
    expect(pruefeRaetsel([]).fehler.length).toBe(1);
  });

  it('Sammlung: doppeltes Datum und Lücken', () => {
    const b = pruefeSammlung(
      [
        { datum: '2027-01-01', status: 'freigegeben' },
        { datum: '2027-01-01', status: 'entwurf' },
        { datum: '2027-01-03', status: 'freigegeben' },
      ],
      '2027-01-01',
    );
    expect(b.fehler.join()).toMatch(/mehrfach/);
    expect(b.warnungen.join()).toMatch(/2027-01-02/);
  });
});

describe('Mitgelieferte Rätsel', () => {
  it('alle Dateien in daten/wortgruppen bestehen die Prüfung', () => {
    for (const { datei, inhalt, fehler } of ladeAlleWortgruppen()) {
      expect(fehler, datei).toBeUndefined();
      expect(pruefeRaetsel(inhalt, datei).fehler, datei).toEqual([]);
    }
  });
});
