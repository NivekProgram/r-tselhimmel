/**
 * Sudoku-Generator und -Löser.
 *
 * Ein Raster ist ein Array mit 81 Zahlen (Zeile für Zeile), 0 = leeres Feld.
 * Jedes erzeugte Rätsel hat GENAU EINE Lösung und ist ohne Raten lösbar.
 * Die Schwierigkeit ergibt sich aus den Techniken, die man zum Lösen braucht:
 *
 *   leicht  – nur „einzige Möglichkeit“-Schritte, viele Vorgaben
 *   mittel  – nur „einzige Möglichkeit“-Schritte, deutlich weniger Vorgaben
 *   schwer  – braucht zusätzlich Kandidaten-Techniken (Paare, Block-Zeilen-Ausschluss)
 *
 * ACHTUNG: Die Rätsel werden aus dem Datum berechnet. Wer diesen Algorithmus ändert,
 * ändert damit auch alle vergangenen Sudokus im Archiv. Die Tests enthalten deshalb
 * feste Beispielrätsel, die bei einer versehentlichen Änderung rot werden.
 */

import { zufall, saatAusText, mischen } from '../wortgruppen/spiel';

export type Stufe = 'leicht' | 'mittel' | 'schwer';
export const STUFEN: Stufe[] = ['leicht', 'mittel', 'schwer'];
export const STUFEN_NAME: Record<Stufe, string> = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' };

export interface Sudoku {
  vorgabe: number[];
  loesung: number[];
}

const ALLE = 0x3fe; // Bits 1–9

export const zeileVon = (i: number) => Math.floor(i / 9);
export const spalteVon = (i: number) => i % 9;
export const blockVon = (i: number) => Math.floor(zeileVon(i) / 3) * 3 + Math.floor(spalteVon(i) / 3);

/** Die 27 Einheiten (9 Zeilen, 9 Spalten, 9 Blöcke) als Listen von Feldern. */
export const EINHEITEN: number[][] = (() => {
  const e: number[][] = [];
  for (let z = 0; z < 9; z++) e.push(Array.from({ length: 9 }, (_, s) => z * 9 + s));
  for (let s = 0; s < 9; s++) e.push(Array.from({ length: 9 }, (_, z) => z * 9 + s));
  for (let b = 0; b < 9; b++) {
    const z0 = Math.floor(b / 3) * 3;
    const s0 = (b % 3) * 3;
    e.push(Array.from({ length: 9 }, (_, k) => (z0 + Math.floor(k / 3)) * 9 + s0 + (k % 3)));
  }
  return e;
})();

/** Für jedes Feld: alle 20 Nachbarfelder (gleiche Zeile, Spalte oder Block). */
export const NACHBARN: number[][] = Array.from({ length: 81 }, (_, i) => {
  const n = new Set<number>();
  for (let k = 0; k < 81; k++) {
    if (k !== i && (zeileVon(k) === zeileVon(i) || spalteVon(k) === spalteVon(i) || blockVon(k) === blockVon(i))) {
      n.add(k);
    }
  }
  return [...n];
});

const bitZahl = (m: number) => {
  let c = 0;
  while (m) {
    m &= m - 1;
    c++;
  }
  return c;
};
const ersteZiffer = (m: number) => 31 - Math.clz32(m & -m);

function moeglich(raster: number[], i: number): number {
  let m = ALLE;
  for (const n of NACHBARN[i]) if (raster[n]) m &= ~(1 << raster[n]);
  return m;
}

/**
 * Zählt Lösungen (bis `grenze`) per Backtracking. Gibt die erste gefundene Lösung mit zurück.
 * Mit `rng` werden die Ziffern zufällig ausprobiert (zum Erzeugen voller Raster).
 */
export function loese(
  start: number[],
  grenze = 2,
  rng?: () => number,
): { anzahl: number; loesung: number[] | null } {
  const r = [...start];
  let anzahl = 0;
  let loesung: number[] | null = null;

  const schritt = (): boolean => {
    // Feld mit den wenigsten Möglichkeiten zuerst
    let bestes = -1;
    let besteMaske = 0;
    let besteZahl = 10;
    for (let i = 0; i < 81; i++) {
      if (r[i]) continue;
      const m = moeglich(r, i);
      const c = bitZahl(m);
      if (c === 0) return false;
      if (c < besteZahl) {
        besteZahl = c;
        bestes = i;
        besteMaske = m;
        if (c === 1) break;
      }
    }
    if (bestes === -1) {
      anzahl++;
      if (!loesung) loesung = [...r];
      return anzahl >= grenze;
    }
    let ziffern: number[] = [];
    for (let d = 1; d <= 9; d++) if (besteMaske & (1 << d)) ziffern.push(d);
    if (rng) ziffern = mischen(ziffern, rng);
    for (const d of ziffern) {
      r[bestes] = d;
      if (schritt()) return true;
    }
    r[bestes] = 0;
    return false;
  };

  schritt();
  return { anzahl, loesung };
}

export function istEindeutig(raster: number[]): boolean {
  return loese(raster, 2).anzahl === 1;
}

/* ---------- Logischer Löser zur Einstufung ---------- */

/** 0 = nicht ohne Raten lösbar, 1 = nur Einzel-Schritte, 2 = braucht Kandidaten-Techniken */
export function benoetigteTechnik(raster: number[], maxStufe: 1 | 2 = 2): 0 | 1 | 2 {
  const werte = [...raster];
  const kand = werte.map((w, i) => (w ? 0 : moeglich(werte, i)));
  let gebraucht: 1 | 2 = 1;

  const setze = (i: number, d: number) => {
    werte[i] = d;
    kand[i] = 0;
    for (const n of NACHBARN[i]) kand[n] &= ~(1 << d);
  };

  const einzelschritt = (): boolean => {
    // Nackter Einzelner: nur eine Ziffer möglich
    for (let i = 0; i < 81; i++) {
      if (!werte[i] && bitZahl(kand[i]) === 1) {
        setze(i, ersteZiffer(kand[i]));
        return true;
      }
    }
    // Versteckter Einzelner: Ziffer passt in einer Einheit nur an eine Stelle
    for (const e of EINHEITEN) {
      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        let ort = -1;
        let zahl = 0;
        for (const i of e) {
          if (werte[i] === d) {
            zahl = -1;
            break;
          }
          if (kand[i] & bit) {
            zahl++;
            ort = i;
          }
        }
        if (zahl === 1) {
          setze(ort, d);
          return true;
        }
      }
    }
    return false;
  };

  const kandidatenschritt = (): boolean => {
    let geaendert = false;
    // Block-Zeilen/Spalten-Ausschluss (in beide Richtungen)
    for (let a = 0; a < 27; a++) {
      for (let b = 0; b < 27; b++) {
        if (a === b) continue;
        const ea = EINHEITEN[a];
        const eb = new Set(EINHEITEN[b]);
        const schnitt = ea.filter((i) => eb.has(i));
        if (schnitt.length !== 3) continue;
        for (let d = 1; d <= 9; d++) {
          const bit = 1 << d;
          const inA = ea.filter((i) => kand[i] & bit);
          if (inA.length === 0 || !inA.every((i) => eb.has(i))) continue;
          for (const i of EINHEITEN[b]) {
            if (!schnitt.includes(i) && kand[i] & bit) {
              kand[i] &= ~bit;
              geaendert = true;
            }
          }
        }
      }
    }
    // Nackte Paare
    for (const e of EINHEITEN) {
      for (let x = 0; x < 9; x++) {
        const m = kand[e[x]];
        if (bitZahl(m) !== 2) continue;
        for (let y = x + 1; y < 9; y++) {
          if (kand[e[y]] !== m) continue;
          for (const i of e) {
            if (i !== e[x] && i !== e[y] && kand[i] & m) {
              kand[i] &= ~m;
              geaendert = true;
            }
          }
        }
      }
    }
    // Versteckte Paare
    for (const e of EINHEITEN) {
      for (let d1 = 1; d1 <= 9; d1++) {
        const o1 = e.filter((i) => kand[i] & (1 << d1));
        if (o1.length !== 2) continue;
        for (let d2 = d1 + 1; d2 <= 9; d2++) {
          const o2 = e.filter((i) => kand[i] & (1 << d2));
          if (o2.length !== 2 || o2[0] !== o1[0] || o2[1] !== o1[1]) continue;
          const paar = (1 << d1) | (1 << d2);
          for (const i of o1) {
            if (kand[i] & ~paar) {
              kand[i] &= paar;
              geaendert = true;
            }
          }
        }
      }
    }
    return geaendert;
  };

  for (;;) {
    if (werte.every((w) => w)) return gebraucht;
    if (einzelschritt()) continue;
    if (maxStufe < 2) return 0;
    if (kandidatenschritt()) {
      gebraucht = 2;
      continue;
    }
    return 0;
  }
}

/* ---------- Erzeugen ---------- */

const ZIEL: Record<Stufe, { vorgaben: number; technik: 1 | 2 }> = {
  leicht: { vorgaben: 38, technik: 1 },
  mittel: { vorgaben: 30, technik: 1 },
  schwer: { vorgaben: 23, technik: 2 },
};

function versuch(rng: () => number, stufe: Stufe): Sudoku & { technik: number } {
  const loesung = loese(new Array(81).fill(0), 1, rng).loesung!;
  const raster = [...loesung];
  const { vorgaben, technik } = ZIEL[stufe];
  let anzahl = 81;
  // symmetrisch entfernen (Feld i und sein Gegenstück 80 - i)
  const paare = mischen(
    Array.from({ length: 41 }, (_, i) => i),
    rng,
  );
  for (const i of paare) {
    if (anzahl <= vorgaben) break;
    const j = 80 - i;
    const a = raster[i];
    const b = raster[j];
    raster[i] = 0;
    raster[j] = 0;
    const weg = i === j ? 1 : 2;
    if (istEindeutig(raster) && benoetigteTechnik(raster, technik) !== 0) {
      anzahl -= weg;
    } else {
      raster[i] = a;
      raster[j] = b;
    }
  }
  return { vorgabe: raster, loesung, technik: benoetigteTechnik(raster, 2) };
}

/** Erzeugt deterministisch ein Sudoku aus einer Saat (z. B. Datum) und Stufe. */
export function erzeugeSudoku(saat: string, stufe: Stufe): Sudoku {
  const rng = zufall(saatAusText(`sudoku|${saat}|${stufe}`));
  const sollTechnik = stufe === 'schwer' ? 2 : 1;
  // Schwer: höchstens so viele Vorgaben, damit es auch optisch schwerer ist als Mittel
  const maxVorgaben = stufe === 'schwer' ? 26 : 81;
  let bestes: (Sudoku & { technik: number }) | null = null;
  for (let n = 0; n < 80; n++) {
    const v = versuch(rng, stufe);
    if (v.technik !== sollTechnik) {
      if (!bestes) bestes = v;
      continue;
    }
    if (anzahlVorgaben(v.vorgabe) <= maxVorgaben) return { vorgabe: v.vorgabe, loesung: v.loesung };
    if (!bestes || bestes.technik !== sollTechnik || anzahlVorgaben(v.vorgabe) < anzahlVorgaben(bestes.vorgabe)) {
      bestes = v;
    }
  }
  return { vorgabe: bestes!.vorgabe, loesung: bestes!.loesung };
}

export function anzahlVorgaben(raster: number[]): number {
  return raster.filter((w) => w !== 0).length;
}

/** Felder, deren Ziffer mit einem Nachbarn kollidiert. */
export function konflikte(raster: number[]): Set<number> {
  const k = new Set<number>();
  for (let i = 0; i < 81; i++) {
    if (!raster[i]) continue;
    for (const n of NACHBARN[i]) if (raster[n] === raster[i]) k.add(i);
  }
  return k;
}
