/** Spiellogik für „Wortgruppen“: 16 Wörter in 4 Gruppen à 4 sortieren. */

export type Schwierigkeit = 1 | 2 | 3 | 4;

export interface Gruppe {
  name: string;
  schwierigkeit: Schwierigkeit;
  woerter: string[];
}

export interface WortgruppenRaetsel {
  datum: string;
  status?: 'entwurf' | 'freigegeben';
  gruppen: Gruppe[];
}

export const MAX_FEHLER = 4;
export const GRUPPENGROESSE = 4;

export type Pruefergebnis =
  | { art: 'richtig'; gruppe: Gruppe }
  | { art: 'einerFehlt' }
  | { art: 'falsch' };

const norm = (w: string) => w.trim().toLocaleLowerCase('de-DE');

export function pruefeAuswahl(raetsel: WortgruppenRaetsel, auswahl: string[]): Pruefergebnis {
  if (auswahl.length !== GRUPPENGROESSE) {
    throw new Error(`Es müssen genau ${GRUPPENGROESSE} Wörter gewählt sein.`);
  }
  const gewaehlt = new Set(auswahl.map(norm));
  let bester = 0;
  for (const gruppe of raetsel.gruppen) {
    const treffer = gruppe.woerter.filter((w) => gewaehlt.has(norm(w))).length;
    if (treffer === GRUPPENGROESSE) return { art: 'richtig', gruppe };
    bester = Math.max(bester, treffer);
  }
  return bester === GRUPPENGROESSE - 1 ? { art: 'einerFehlt' } : { art: 'falsch' };
}

/** Schwierigkeit je gewähltem Wort – für das Teilen-Raster. */
export function schwierigkeitenFuer(raetsel: WortgruppenRaetsel, auswahl: string[]): Schwierigkeit[] {
  return auswahl.map((w) => {
    const g = raetsel.gruppen.find((gr) => gr.woerter.some((x) => norm(x) === norm(w)));
    if (!g) throw new Error(`Wort gehört zu keiner Gruppe: ${w}`);
    return g.schwierigkeit;
  });
}

/** Gleiche Auswahl (unabhängig von Reihenfolge) wurde schon probiert? */
export function schonVersucht(bisher: string[][], auswahl: string[]): boolean {
  const schluessel = (a: string[]) => a.map(norm).sort().join('|');
  const k = schluessel(auswahl);
  return bisher.some((b) => schluessel(b) === k);
}

export function alleWoerter(raetsel: WortgruppenRaetsel): string[] {
  return raetsel.gruppen.flatMap((g) => g.woerter);
}

/** Deterministischer Zufall, damit die Startreihenfolge für alle gleich ist. */
export function zufall(saat: number): () => number {
  let a = saat >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function saatAusText(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function mischen<T>(liste: T[], rng: () => number = Math.random): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
