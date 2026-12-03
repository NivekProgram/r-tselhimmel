import { beforeEach, describe, expect, it } from 'vitest';

class SpeicherAttrappe {
  daten = new Map<string, string>();
  get length() {
    return this.daten.size;
  }
  key(i: number) {
    return [...this.daten.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.daten.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.daten.set(k, v);
  }
  removeItem(k: string) {
    this.daten.delete(k);
  }
  clear() {
    this.daten.clear();
  }
}

let speicher: SpeicherAttrappe;

async function neuLaden() {
  const { vi } = await import('vitest');
  vi.resetModules();
  return import('../src/lib/speicher');
}

describe('Speichern nur mit Einwilligung', () => {
  beforeEach(() => {
    speicher = new SpeicherAttrappe();
    (globalThis as unknown as { localStorage: SpeicherAttrappe }).localStorage = speicher;
  });

  it('ohne Entscheidung wird nichts dauerhaft gespeichert', async () => {
    const s = await neuLaden();
    expect(s.einwilligung()).toBeNull();
    s.schreiben('test', { a: 1 });
    expect(s.lesen('test', null)).toEqual({ a: 1 }); // in dieser Sitzung verfügbar
    expect(speicher.daten.size).toBe(0); // aber nicht im Browser
    const neu = await neuLaden();
    expect(neu.lesen('test', null)).toBeNull(); // nach dem Neuladen weg
  });

  it('nach „ja“ wird gespeichert – auch was vorher gespielt wurde', async () => {
    const s = await neuLaden();
    s.schreiben('vorher', 1);
    s.setzeEinwilligung('ja');
    s.schreiben('nachher', 2);
    const neu = await neuLaden();
    expect(neu.einwilligung()).toBe('ja');
    expect(neu.lesen('vorher', 0)).toBe(1);
    expect(neu.lesen('nachher', 0)).toBe(2);
  });

  it('„nein“ löscht alles Gespeicherte, merkt sich aber die Entscheidung', async () => {
    const s = await neuLaden();
    s.setzeEinwilligung('ja');
    s.schreiben('stand', 5);
    s.setzeEinwilligung('nein');
    expect([...speicher.daten.keys()]).toEqual(['raetselhimmel-einwilligung']);
    const neu = await neuLaden();
    expect(neu.einwilligung()).toBe('nein');
    expect(neu.lesen('stand', 0)).toBe(0);
    neu.schreiben('stand', 7);
    expect(speicher.daten.has('raetselhimmel:stand')).toBe(false);
  });
});
