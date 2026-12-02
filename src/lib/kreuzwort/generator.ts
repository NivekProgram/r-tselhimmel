/**
 * Kreuzworträtsel-Generator. Baut aus der Wortliste deterministisch (aus dem Datum)
 * ein frei geformtes Rätsel mit nummerierten Fragen.
 *
 * Regeln beim Einsetzen:
 *  - Jedes neue Wort muss mindestens ein vorhandenes kreuzen.
 *  - Neben einem Wort entstehen keine zufälligen Buchstabenfolgen (keine „Neben-Wörter“).
 *  - Vor und hinter jedem Wort bleibt ein Feld frei.
 *
 * ACHTUNG: Wer den Algorithmus oder die Reihenfolge der Wortliste ändert, ändert auch
 * vergangene Rätsel im Archiv. Neue Wörter dürfen trotzdem jederzeit ergänzt werden –
 * dann ändern sich die Archiv-Rätsel eben (der Test „Fingerabdruck“ zeigt es an).
 */

import { mischen, saatAusText, zufall } from '../wortgruppen/spiel';
import type { Eintrag, Stufe } from './liste';

export type Richtung = 'waagerecht' | 'senkrecht';

export interface KwWort {
  nr: number;
  richtung: Richtung;
  x: number;
  y: number;
  laenge: number;
  loesung: string;
  frage: string;
  /** 1 = leicht, 2 = mittel, 3 = knifflig */
  stufe: Stufe;
}

export interface Kreuzwort {
  breite: number;
  hoehe: number;
  /** Buchstabe je Feld, '' = kein Feld */
  raster: string[];
  woerter: KwWort[];
}

export const GROESSE = 13;
const ZIEL_WOERTER = 16;
const MIN_WOERTER = 12;

interface Platz {
  eintrag: Eintrag;
  x: number;
  y: number;
  richtung: Richtung;
}

function baue(rng: () => number, liste: Eintrag[]): Platz[] {
  const N = GROESSE;
  const feld: string[] = new Array(N * N).fill('');
  const richt: number[] = new Array(N * N).fill(0); // Bit 1 = waagerecht, 2 = senkrecht
  const frei = (x: number, y: number) => x < 0 || y < 0 || x >= N || y >= N || feld[y * N + x] === '';

  const passt = (w: string, x0: number, y0: number, r: Richtung): number => {
    const dx = r === 'waagerecht' ? 1 : 0;
    const dy = 1 - dx;
    const bit = dx ? 1 : 2;
    const xEnde = x0 + dx * (w.length - 1);
    const yEnde = y0 + dy * (w.length - 1);
    if (x0 < 0 || y0 < 0 || xEnde >= N || yEnde >= N) return -1;
    if (!frei(x0 - dx, y0 - dy) || !frei(xEnde + dx, yEnde + dy)) return -1;
    let kreuzungen = 0;
    for (let i = 0; i < w.length; i++) {
      const x = x0 + dx * i;
      const y = y0 + dy * i;
      const k = y * N + x;
      if (feld[k]) {
        if (feld[k] !== w[i] || richt[k] & bit) return -1;
        kreuzungen++;
      } else if (!frei(x + dy, y + dx) || !frei(x - dy, y - dx)) {
        return -1;
      }
    }
    return kreuzungen;
  };

  const setze = (p: Platz) => {
    const dx = p.richtung === 'waagerecht' ? 1 : 0;
    const dy = 1 - dx;
    for (let i = 0; i < p.eintrag.wort.length; i++) {
      const k = (p.y + dy * i) * N + p.x + dx * i;
      feld[k] = p.eintrag.wort[i];
      richt[k] |= dx ? 1 : 2;
    }
  };

  // Wörter mit mittleren und kniffligen Fragen werden bevorzugt, damit die Mischung stimmt
  const bonus = (e: Eintrag) => (e.stufen?.includes(2) ? 0.35 : 0) + (e.stufen?.includes(3) ? 0.35 : 0);
  const kandidaten = mischen(liste, rng)
    .map((e) => ({ e, k: rng() + bonus(e) }))
    .sort((a, b) => b.k - a.k)
    .map((x) => x.e);
  const start = kandidaten.find((e) => e.wort.length >= 7 && e.wort.length <= 10) ?? kandidaten[0];
  const r0: Richtung = rng() < 0.5 ? 'waagerecht' : 'senkrecht';
  const mitte = Math.floor((N - start.wort.length) / 2);
  const p0: Platz =
    r0 === 'waagerecht'
      ? { eintrag: start, x: mitte, y: Math.floor(N / 2), richtung: r0 }
      : { eintrag: start, x: Math.floor(N / 2), y: mitte, richtung: r0 };
  setze(p0);
  const plaetze: Platz[] = [p0];
  const benutzt = new Set([start.wort]);

  for (let runde = 0; runde < 3 && plaetze.length < ZIEL_WOERTER; runde++) {
    for (const e of kandidaten) {
      if (plaetze.length >= ZIEL_WOERTER) break;
      if (benutzt.has(e.wort)) continue;
      let bester: Platz | null = null;
      let besteWertung = -Infinity;
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const b = feld[y * N + x];
          if (!b) continue;
          for (let i = 0; i < e.wort.length; i++) {
            if (e.wort[i] !== b) continue;
            for (const r of ['waagerecht', 'senkrecht'] as Richtung[]) {
              const x0 = r === 'waagerecht' ? x - i : x;
              const y0 = r === 'senkrecht' ? y - i : y;
              const k = passt(e.wort, x0, y0, r);
              if (k < 1) continue;
              // mehr Kreuzungen und Nähe zur Mitte bevorzugen, Zufall entscheidet bei Gleichstand
              const mx = x0 + (r === 'waagerecht' ? e.wort.length / 2 : 0) - N / 2;
              const my = y0 + (r === 'senkrecht' ? e.wort.length / 2 : 0) - N / 2;
              const wertung = k * 10 - Math.hypot(mx, my) * 0.6 + rng();
              if (wertung > besteWertung) {
                besteWertung = wertung;
                bester = { eintrag: e, x: x0, y: y0, richtung: r };
              }
            }
          }
        }
      }
      if (bester) {
        setze(bester);
        plaetze.push(bester);
        benutzt.add(e.wort);
      }
    }
  }
  return plaetze;
}

function kreuzungenGesamt(plaetze: Platz[]): number {
  const zaehler = new Map<string, number>();
  for (const p of plaetze) {
    for (let i = 0; i < p.eintrag.wort.length; i++) {
      const k = p.richtung === 'waagerecht' ? `${p.x + i},${p.y}` : `${p.x},${p.y + i}`;
      zaehler.set(k, (zaehler.get(k) ?? 0) + 1);
    }
  }
  return [...zaehler.values()].filter((v) => v > 1).length;
}

/** Erzeugt das Kreuzworträtsel für eine Saat (z. B. das Datum). */
export function erzeugeKreuzwort(saat: string, liste: Eintrag[]): Kreuzwort {
  const rng = zufall(saatAusText(`kreuzwort|${saat}`));
  let beste: Platz[] = [];
  let besteWertung = -1;
  for (let v = 0; v < 25; v++) {
    const p = baue(rng, liste);
    const wertung = p.length * 100 + kreuzungenGesamt(p);
    if (wertung > besteWertung) {
      besteWertung = wertung;
      beste = p;
    }
    if (p.length >= ZIEL_WOERTER && kreuzungenGesamt(p) >= ZIEL_WOERTER) break;
  }
  if (beste.length < MIN_WOERTER) {
    // sehr unwahrscheinlich – trotzdem ein gültiges (kleineres) Rätsel liefern
  }

  // Zuschneiden
  const zellen = beste.flatMap((p) =>
    [...p.eintrag.wort].map((_, i) =>
      p.richtung === 'waagerecht' ? [p.x + i, p.y] : [p.x, p.y + i],
    ),
  );
  const minX = Math.min(...zellen.map((z) => z[0]));
  const minY = Math.min(...zellen.map((z) => z[1]));
  const breite = Math.max(...zellen.map((z) => z[0])) - minX + 1;
  const hoehe = Math.max(...zellen.map((z) => z[1])) - minY + 1;
  const raster: string[] = new Array(breite * hoehe).fill('');
  for (const p of beste) {
    for (let i = 0; i < p.eintrag.wort.length; i++) {
      const x = p.x - minX + (p.richtung === 'waagerecht' ? i : 0);
      const y = p.y - minY + (p.richtung === 'senkrecht' ? i : 0);
      raster[y * breite + x] = p.eintrag.wort[i];
    }
  }

  // Schwierigkeit mischen: 2–3 knifflige Fragen, einige leichte, der Rest mittel
  const stufeJe = new Map<Platz, Stufe>();
  const reihe = mischen(beste, rng);
  const hat = (p: Platz, s: Stufe) => p.eintrag.stufen?.includes(s) ?? s === 1;
  const zielSchwer = beste.length >= 14 ? 3 : 2;
  const zielLeicht = Math.round(beste.length * 0.3);
  for (const p of reihe) {
    if ([...stufeJe.values()].filter((s) => s === 3).length >= zielSchwer) break;
    if (hat(p, 3)) stufeJe.set(p, 3);
  }
  for (const p of reihe) {
    if (stufeJe.has(p)) continue;
    if ([...stufeJe.values()].filter((s) => s === 1).length >= zielLeicht) break;
    if (hat(p, 1)) stufeJe.set(p, 1);
  }
  for (const p of reihe) {
    if (stufeJe.has(p)) continue;
    stufeJe.set(p, hat(p, 2) ? 2 : hat(p, 1) ? 1 : 3);
  }
  const frageFuer = (p: Platz): { frage: string; stufe: Stufe } => {
    const s = stufeJe.get(p)!;
    const st = p.eintrag.stufen ?? p.eintrag.fragen.map(() => 1 as Stufe);
    const moegliche = p.eintrag.fragen.filter((_, i) => st[i] === s);
    const liste = moegliche.length ? moegliche : p.eintrag.fragen;
    return { frage: liste[Math.floor(rng() * liste.length)], stufe: moegliche.length ? s : st[0] };
  };

  // Nummerieren in Lesereihenfolge
  const starts = [...new Set(beste.map((p) => (p.y - minY) * breite + (p.x - minX)))].sort((a, b) => a - b);
  const nummer = new Map(starts.map((s, i) => [s, i + 1]));
  const woerter: KwWort[] = beste
    .map((p) => {
      const x = p.x - minX;
      const y = p.y - minY;
      return {
        nr: nummer.get(y * breite + x)!,
        richtung: p.richtung,
        x,
        y,
        laenge: p.eintrag.wort.length,
        loesung: p.eintrag.wort,
        ...frageFuer(p),
      };
    })
    .sort((a, b) => (a.richtung === b.richtung ? a.nr - b.nr : a.richtung === 'waagerecht' ? -1 : 1));

  return { breite, hoehe, raster, woerter };
}

/** Alle zusammenhängenden Buchstabenfolgen (≥ 2) im Raster – zur Prüfung auf „Neben-Wörter“. */
export function buchstabenFolgen(kw: Kreuzwort): string[] {
  const folgen: string[] = [];
  const { breite, hoehe, raster } = kw;
  for (let y = 0; y < hoehe; y++) {
    let f = '';
    for (let x = 0; x <= breite; x++) {
      const b = x < breite ? raster[y * breite + x] : '';
      if (b) f += b;
      else {
        if (f.length > 1) folgen.push(f);
        f = '';
      }
    }
  }
  for (let x = 0; x < breite; x++) {
    let f = '';
    for (let y = 0; y <= hoehe; y++) {
      const b = y < hoehe ? raster[y * breite + x] : '';
      if (b) f += b;
      else {
        if (f.length > 1) folgen.push(f);
        f = '';
      }
    }
  }
  return folgen;
}
