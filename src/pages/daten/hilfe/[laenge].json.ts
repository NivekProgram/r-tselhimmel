/** Wörter einer Länge für die Muster-Suche der Kreuzworträtsel-Hilfe. */
import type { APIRoute, GetStaticPaths } from 'astro';
import { ladeHilfeWoerter } from '../../../lib/daten';
import { MAX_LAENGE, MIN_LAENGE } from '../../../lib/hilfe/suche';

export const getStaticPaths = (() =>
  Array.from({ length: MAX_LAENGE - MIN_LAENGE + 1 }, (_, i) => ({
    params: { laenge: String(i + MIN_LAENGE) },
  }))) satisfies GetStaticPaths;

let cache: string[] | null = null;

export const GET: APIRoute = ({ params }) => {
  cache ??= ladeHilfeWoerter();
  const n = Number(params.laenge);
  return new Response(JSON.stringify(cache.filter((w) => w.length === n)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
