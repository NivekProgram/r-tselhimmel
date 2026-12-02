import { describe, expect, it } from 'vitest';
import {
  fragenVorschlaege,
  frageSlug,
  frageWertung,
  musterAlsText,
  musterAusText,
  passtMuster,
  sucheFragen,
  sucheMuster,
} from '../src/lib/hilfe/suche';
import { ladeKreuzwortListe, ladeHilfeWoerter } from '../src/lib/daten';

const { eintraege } = ladeKreuzwortListe();

describe('Kreuzworträtsel-Hilfe – Muster', () => {
  it('liest Platzhalter ? _ . und Leerzeichen', () => {
    expect(musterAusText('K?TZE')).toEqual(['K', '', 'T', 'Z', 'E']);
    expect(musterAusText('k_t.e')).toEqual(['K', '', 'T', '', 'E']);
    expect(musterAlsText(['A', '', 'C'])).toBe('A?C');
  });

  it('Umlaute im Muster werden zu AE usw.', () => {
    expect(musterAusText('Bär')).toEqual(['B', 'A', 'E', 'R']);
  });

  it('passtMuster prüft Länge und bekannte Buchstaben', () => {
    expect(passtMuster('KATZE', musterAusText('K?TZE'))).toBe(true);
    expect(passtMuster('KATZE', musterAusText('K?TZ'))).toBe(false);
    expect(passtMuster('KATZE', musterAusText('?????'))).toBe(true);
    expect(passtMuster('KATZE', musterAusText('M????'))).toBe(false);
  });

  it('findet Wörter in der großen Liste, häufige zuerst', () => {
    const woerter = ladeHilfeWoerter();
    const t = sucheMuster(woerter, musterAusText('K?TZE'), 10);
    expect(t).toContain('KATZE');
    expect(t[0]).toBe('KATZE');
  });
});

describe('Kreuzworträtsel-Hilfe – Fragen', () => {
  it('Wertung: exakt > ähnlich > nichts', () => {
    expect(frageWertung('Hauptstadt Italiens', 'Hauptstadt Italiens')).toBe(100);
    expect(frageWertung('hauptstadt von italien', 'Hauptstadt Italiens')).toBeGreaterThanOrEqual(40);
    expect(frageWertung('Gemüse', 'Hauptstadt Italiens')).toBe(0);
  });

  it('findet die Lösung zu einer Frage', () => {
    const t = sucheFragen(eintraege, 'Hauptstadt Italiens');
    expect(t[0].wort).toBe('ROM');
    expect(t).toHaveLength(1); // exakter Treffer blendet halbe Treffer aus
  });

  it('Frage + Muster schränkt ein', () => {
    const t = sucheFragen(eintraege, 'Hauptstadt', musterAusText('?????'));
    expect(t.every((x) => x.wort.length === 5)).toBe(true);
    expect(t.map((x) => x.wort)).toContain('PARIS');
  });

  it('Vorschläge beim Tippen', () => {
    const v = fragenVorschlaege(eintraege, 'hauptst');
    expect(v.length).toBeGreaterThan(0);
    expect(v.every((x) => x.toLowerCase().includes('hauptst'))).toBe(true);
  });

  it('Slug', () => {
    expect(frageSlug('Größtes Tier, z. B. Wal!')).toBe('groesstes-tier-z-b-wal');
  });
});

describe('Kreuzworträtsel-Hilfe – Wortliste', () => {
  it('Format und familienfreundlich', () => {
    const w = ladeHilfeWoerter();
    expect(w.length).toBeGreaterThan(100000);
    for (const x of w.slice(0, 5000)) expect(x).toMatch(/^[A-Z]{2,15}$/);
    expect(w.some((x) => x.includes('PORN') || x.includes('FICK'))).toBe(false);
  });
});
