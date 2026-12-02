/** Fragen-Seiten der Kreuzworträtsel-Hilfe (eine Seite je Rätselfrage, für Suchmaschinen). */
import { ladeKreuzwortListe } from '../daten';
import { frageSlug } from './suche';

export interface FragenSeite {
  slug: string;
  frage: string;
  loesungen: string[];
}

export function fragenSeiten(): FragenSeite[] {
  const map = new Map<string, FragenSeite>();
  for (const e of ladeKreuzwortListe().eintraege) {
    for (const f of e.fragen) {
      const slug = frageSlug(f);
      if (!slug) continue;
      const s = map.get(slug) ?? { slug, frage: f, loesungen: [] };
      if (!s.loesungen.includes(e.wort)) s.loesungen.push(e.wort);
      map.set(slug, s);
    }
  }
  return [...map.values()].sort((a, b) => a.frage.localeCompare(b.frage, 'de'));
}
