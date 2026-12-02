import { describe, expect, it } from 'vitest';
import { ladeWortlisten } from '../src/lib/daten';
import { entschleiere, verschleiere } from '../src/lib/verschleierung';
import { woertchenTeilen, wortgruppenTeilen } from '../src/lib/teilen';
import { bewerte } from '../src/lib/woertchen/bewertung';

describe('Wortlisten', () => {
  const { loesungen, erlaubt } = ladeWortlisten();

  it('enthalten nur 5 Buchstaben aus a–z, ä, ö, ü (kein ß)', () => {
    for (const w of [...loesungen, ...erlaubt]) {
      expect(w, w).toMatch(/^[a-zäöü]{5}$/);
    }
  });

  it('keine doppelten Lösungswörter', () => {
    expect(new Set(loesungen).size).toBe(loesungen.length);
  });

  it('genug Lösungswörter für mindestens zwei Jahre', () => {
    expect(loesungen.length).toBeGreaterThanOrEqual(730);
  });

  it('erlaubte Liste ist größer als die Lösungsliste', () => {
    expect(erlaubt.length).toBeGreaterThan(loesungen.length);
  });

  it('Lösungswörter überwiegend ohne Umlaute', () => {
    const mitUmlaut = loesungen.filter((w) => /[äöü]/.test(w)).length;
    expect(mitUmlaut / loesungen.length).toBeLessThan(0.1);
  });
});

describe('Verschleierung', () => {
  it('Hin und zurück, inkl. Umlauten', () => {
    const daten = { loesungen: ['möhre', 'stern', 'glück'] };
    const v = verschleiere(daten);
    expect(v).not.toContain('stern');
    expect(entschleiere(v)).toEqual(daten);
  });
});

describe('Teilen', () => {
  it('Wörtchen: Emoji-Raster ohne Lösung', () => {
    const b = ['tiger', 'katze'].map((w) => bewerte('katze', w));
    const text = woertchenTeilen(7, b, true, 'https://example.org/woertchen');
    expect(text).toBe(
      'Rätselhimmel · Wörtchen Nr. 7 · 2/6\n\n🟨⬜⬜🟨⬜\n🟩🟩🟩🟩🟩\n\nhttps://example.org/woertchen',
    );
    expect(text.toLowerCase()).not.toContain('katze');
  });

  it('Wörtchen: verloren', () => {
    const b = Array.from({ length: 6 }, () => bewerte('katze', 'blond'));
    expect(woertchenTeilen(1, b, false, 'u')).toMatch(/X\/6/);
  });

  it('Wortgruppen', () => {
    const t = wortgruppenTeilen(3, [[1, 1, 2, 1], [1, 1, 1, 1]], 1, true, 'u');
    expect(t).toBe('Rätselhimmel · Wortgruppen Nr. 3 · 1 Fehler\n\n🟨🟨🟩🟨\n🟨🟨🟨🟨\n\nu');
  });
});
