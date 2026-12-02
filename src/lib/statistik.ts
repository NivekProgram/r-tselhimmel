/**
 * Statistik und Serie. Gezählt wird nur das Rätsel des jeweiligen Tages
 * (Archiv-Rätsel werden nicht eingetragen) und jede Rätselnummer nur einmal.
 */

export interface Statistik {
  gespielt: number;
  gewonnen: number;
  aktuelleSerie: number;
  besteSerie: number;
  letzteGespielteNr: number | null;
  letzteGewonneneNr: number | null;
  /** Wörtchen: Anzahl Versuche → Häufigkeit. Wortgruppen: Anzahl Fehler → Häufigkeit. */
  verteilung: Record<string, number>;
}

export function leereStatistik(): Statistik {
  return {
    gespielt: 0,
    gewonnen: 0,
    aktuelleSerie: 0,
    besteSerie: 0,
    letzteGespielteNr: null,
    letzteGewonneneNr: null,
    verteilung: {},
  };
}

/** Trägt ein beendetes Tagesrätsel ein. Gibt eine neue Statistik zurück. */
export function eintragen(
  alt: Statistik,
  nummer: number,
  gewonnen: boolean,
  verteilungsSchluessel?: string | number,
): Statistik {
  if (alt.letzteGespielteNr !== null && nummer <= alt.letzteGespielteNr) {
    return alt; // schon gezählt oder älteres Rätsel
  }
  const s: Statistik = { ...alt, verteilung: { ...alt.verteilung } };
  s.gespielt += 1;
  s.letzteGespielteNr = nummer;
  if (gewonnen) {
    s.gewonnen += 1;
    s.aktuelleSerie = alt.letzteGewonneneNr === nummer - 1 ? alt.aktuelleSerie + 1 : 1;
    s.besteSerie = Math.max(s.besteSerie, s.aktuelleSerie);
    s.letzteGewonneneNr = nummer;
    if (verteilungsSchluessel !== undefined) {
      const k = String(verteilungsSchluessel);
      s.verteilung[k] = (s.verteilung[k] ?? 0) + 1;
    }
  } else {
    s.aktuelleSerie = 0;
  }
  return s;
}

/** Serie, wie sie heute angezeigt wird: Sie reißt, wenn gestern nicht gewonnen wurde. */
export function angezeigteSerie(s: Statistik, heutigeNr: number): number {
  if (s.letzteGewonneneNr === null) return 0;
  return s.letzteGewonneneNr >= heutigeNr - 1 ? s.aktuelleSerie : 0;
}

export function gewinnQuote(s: Statistik): number {
  return s.gespielt === 0 ? 0 : Math.round((s.gewonnen / s.gespielt) * 100);
}

/** Robust gegen kaputte oder alte Daten im localStorage. */
export function ausJson(text: string | null): Statistik {
  if (!text) return leereStatistik();
  try {
    const roh = JSON.parse(text);
    const basis = leereStatistik();
    const zahl = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
    const nrOderNull = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
    return {
      gespielt: zahl(roh.gespielt, 0),
      gewonnen: zahl(roh.gewonnen, 0),
      aktuelleSerie: zahl(roh.aktuelleSerie, 0),
      besteSerie: zahl(roh.besteSerie, 0),
      letzteGespielteNr: nrOderNull(roh.letzteGespielteNr),
      letzteGewonneneNr: nrOderNull(roh.letzteGewonneneNr),
      verteilung:
        roh.verteilung && typeof roh.verteilung === 'object' ? roh.verteilung : basis.verteilung,
    };
  } catch {
    return leereStatistik();
  }
}
