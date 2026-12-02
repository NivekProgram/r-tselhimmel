import { describe, expect, it } from 'vitest';
import { bewerte, istGewonnen, tastenStatus } from '../src/lib/woertchen/bewertung';

/** R = richtige Stelle, V = vorhanden (andere Stelle), - = fehlt */
const kurz = (loesung: string, versuch: string) =>
  bewerte(loesung, versuch)
    .map((b) => ({ richtig: 'R', vorhanden: 'V', fehlt: '-' })[b])
    .join('');

describe('bewerte – Grundfälle', () => {
  it('alles richtig', () => {
    expect(kurz('katze', 'katze')).toBe('RRRRR');
    expect(istGewonnen(bewerte('katze', 'katze'))).toBe(true);
  });

  it('nichts vorhanden', () => {
    expect(kurz('katze', 'blond')).toBe('-----');
    expect(istGewonnen(bewerte('katze', 'blond'))).toBe(false);
  });

  it('Buchstaben an falscher Stelle', () => {
    expect(kurz('katze', 'tiger')).toBe('V--V-');
  });

  it('ignoriert Groß-/Kleinschreibung', () => {
    expect(kurz('KATZE', 'katze')).toBe('RRRRR');
  });

  it('wirft bei falscher Länge', () => {
    expect(() => bewerte('katze', 'kat')).toThrow();
  });
});

describe('bewerte – doppelte Buchstaben', () => {
  it('Versuch hat einen Buchstaben öfter als die Lösung', () => {
    // STERN hat ein E; in SEELE ist nur das E an Stelle 3 ein Treffer
    expect(kurz('stern', 'seele')).toBe('R-R--');
  });

  it('fünfmal derselbe Buchstabe – nur der Treffer zählt', () => {
    expect(kurz('katze', 'aaaaa')).toBe('-R---');
  });

  it('zwei gleiche Buchstaben an falscher Stelle, Lösung hat ihn nur einmal', () => {
    // APFEL hat ein E: nur das erste E in EBENE wird „vorhanden“
    expect(kurz('apfel', 'ebene')).toBe('V----');
  });

  it('richtige Stellen werden vor „vorhanden“ vergeben', () => {
    // NEBEL / LESEN: beide E richtig, L und N vorhanden
    expect(kurz('nebel', 'lesen')).toBe('VR-RV');
  });

  it('Lösung hat einen Buchstaben doppelt, beide getroffen', () => {
    expect(kurz('tasse', 'sssss')).toBe('--RR-');
  });

  it('Lösung hat Buchstaben doppelt: einer richtig, einer vorhanden', () => {
    // TASSE / SEHST: S(4) richtig, S(1) vorhanden, E und T vorhanden
    expect(kurz('tasse', 'sehst')).toBe('VV-RV');
  });

  it('Lösung hat Buchstaben doppelt, Versuch trifft einen und hat einen an falscher Stelle', () => {
    // NEBEL / EIMER: E(4) richtig, E(1) vorhanden (zweites E der Lösung)
    expect(kurz('nebel', 'eimer')).toBe('V--R-');
  });

  it('drei gleiche Buchstaben im Versuch, zwei in der Lösung', () => {
    // ERBSE / EBENE: E(1) und E(5) richtig, das mittlere E fehlt, B vorhanden
    expect(kurz('erbse', 'ebene')).toBe('RV--R');
  });

  it('Umlaute sind eigene Buchstaben', () => {
    expect(kurz('möhre', 'mohre')).toBe('R-RRR');
    expect(kurz('mühle', 'muhle')).toBe('R-RRR');
  });
});

describe('tastenStatus', () => {
  it('merkt sich den besten Zustand je Buchstabe', () => {
    const versuche = ['tiger', 'katze'].map((wort) => ({ wort, bewertung: bewerte('katze', wort) }));
    const s = tastenStatus(versuche);
    expect(s.get('t')).toBe('richtig');
    expect(s.get('i')).toBe('fehlt');
    expect(s.get('k')).toBe('richtig');
  });

  it('stuft „richtig“ nicht wieder herab', () => {
    const versuche = ['katze', 'tiger'].map((wort) => ({ wort, bewertung: bewerte('katze', wort) }));
    expect(tastenStatus(versuche).get('t')).toBe('richtig');
  });
});
