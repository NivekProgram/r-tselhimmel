import { describe, expect, it } from 'vitest';
import { ladeKreuzwortListe } from '../src/lib/daten';
import { gitterSchreibweise, leseFragenText } from '../src/lib/kreuzwort/liste';
import { buchstabenFolgen, erzeugeKreuzwort, GROESSE } from '../src/lib/kreuzwort/generator';
import { kreuzwortTeilen } from '../src/lib/teilen';
import { datumsBereich } from '../src/lib/tag';

const { eintraege, fehler } = ladeKreuzwortListe();

describe('Kreuzworträtsel – Wortliste', () => {
  it('daten/kreuzwortraetsel/fragen.txt ist fehlerfrei', () => {
    expect(fehler).toEqual([]);
  });

  it('hat genug Einträge', () => {
    expect(eintraege.length).toBeGreaterThanOrEqual(500);
  });

  it('wandelt Umlaute und ß um', () => {
    expect(gitterSchreibweise('Bär')).toBe('BAER');
    expect(gitterSchreibweise('Größe')).toBe('GROESSE');
    expect(gitterSchreibweise('Tür')).toBe('TUER');
  });

  it('erkennt Fehler in der Liste', () => {
    const r = leseFragenText('APFEL | Obst\nAPFEL | Nochmal\nXY | zu kurz\nPILZ | z. B. Steinpilz\nOHNEFRAGE\n');
    expect(r.eintraege).toHaveLength(1);
    const s = leseFragenText('ROM | Hauptstadt Italiens | 2: Stadt am Tiber | 3: Ewige Stadt');
    expect(s.eintraege[0].stufen).toEqual([1, 2, 3]);
    expect(r.eintraege[0].fragen).toEqual(['Obst', 'Nochmal']); // doppelte Wörter werden zusammengeführt
    expect(r.fehler.join('\n')).toMatch(/3–10/);
    expect(r.fehler.join('\n')).toMatch(/verrät/);
    expect(r.fehler.join('\n')).toMatch(/Format/);
  });
});

describe('Kreuzworträtsel – Generator', () => {
  const tage = datumsBereich('2027-01-01', '2027-03-01');

  it('erzeugt gültige Rätsel (60 Tage)', () => {
    for (const d of tage) {
      const kw = erzeugeKreuzwort(d, eintraege);
      expect(kw.breite, d).toBeLessThanOrEqual(GROESSE);
      expect(kw.hoehe, d).toBeLessThanOrEqual(GROESSE);
      expect(kw.woerter.length, d).toBeGreaterThanOrEqual(12);
      // Jedes Wort steht so im Raster
      for (const w of kw.woerter) {
        const gelesen = Array.from({ length: w.laenge }, (_, i) =>
          kw.raster[(w.y + (w.richtung === 'senkrecht' ? i : 0)) * kw.breite + w.x + (w.richtung === 'waagerecht' ? i : 0)],
        ).join('');
        expect(gelesen, `${d} ${w.nr} ${w.richtung}`).toBe(w.loesung);
      }
      // Keine ungewollten Neben-Wörter
      const soll = kw.woerter.map((w) => w.loesung).sort();
      expect(buchstabenFolgen(kw).sort(), d).toEqual(soll);
      // Kein Wort doppelt
      expect(new Set(soll).size).toBe(soll.length);
    }
  });

  it('mischt die Schwierigkeit: 2–3 knifflige, einige leichte, viele mittlere', () => {
    let schwer = 0;
    let mittel = 0;
    let leicht = 0;
    for (const d of tage) {
      const kw = erzeugeKreuzwort(d, eintraege);
      const s3 = kw.woerter.filter((w) => w.stufe === 3).length;
      expect(s3, d).toBeGreaterThanOrEqual(2);
      expect(s3, d).toBeLessThanOrEqual(3);
      schwer += s3;
      mittel += kw.woerter.filter((w) => w.stufe === 2).length;
      leicht += kw.woerter.filter((w) => w.stufe === 1).length;
    }
    expect(mittel).toBeGreaterThan(leicht * 0.8);
    expect(leicht).toBeGreaterThan(schwer);
  });

  it('nummeriert in Lesereihenfolge', () => {
    const kw = erzeugeKreuzwort('2027-01-05', eintraege);
    const starts = [...new Map(kw.woerter.map((w) => [w.nr, w.y * kw.breite + w.x])).entries()].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < starts.length; i++) expect(starts[i][1]).toBeGreaterThan(starts[i - 1][1]);
    expect(starts[0][0]).toBe(1);
  });

  it('ist deterministisch', () => {
    expect(erzeugeKreuzwort('2027-02-02', eintraege)).toEqual(erzeugeKreuzwort('2027-02-02', eintraege));
    expect(erzeugeKreuzwort('2027-02-02', eintraege)).not.toEqual(erzeugeKreuzwort('2027-02-03', eintraege));
  });

  // Ändert sich dieser Fingerabdruck, ändern sich auch die Archiv-Rätsel (z. B. nach Änderungen an der
  // Wortliste). Das ist erlaubt – dann bewusst mit `npx vitest run -u` aktualisieren.
  it('Fingerabdruck 1. Januar 2027', () => {
    const kw = erzeugeKreuzwort('2027-01-01', eintraege);
    expect(kw.woerter.map((w) => `${w.nr}${w.richtung[0]}:${w.loesung}`).join(' ')).toMatchSnapshot();
  });
});

describe('Kreuzworträtsel – Teilen', () => {
  it('ohne Lösung', () => {
    expect(kreuzwortTeilen(4, '8:12', 0, 'u')).toBe('Rätselhimmel · Kreuzworträtsel Nr. 4\n✅ Gelöst in 8:12 · ohne Hilfe\n\nu');
    expect(kreuzwortTeilen(4, null, 3, 'u')).toMatch(/3 Hilfen/);
  });
});
