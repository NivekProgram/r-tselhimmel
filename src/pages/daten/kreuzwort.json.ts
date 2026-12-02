/** Wörter und Fragen fürs Kreuzworträtsel (leicht verschleiert). */
import type { APIRoute } from 'astro';
import { ladeKreuzwortListe } from '../../lib/daten';
import { verschleiere } from '../../lib/verschleierung';

export const GET: APIRoute = () => {
  const { eintraege, fehler } = ladeKreuzwortListe();
  if (fehler.length) throw new Error(`Fehler in daten/kreuzwortraetsel/fragen.txt:\n${fehler.join('\n')}`);
  return new Response(JSON.stringify({ l: verschleiere(eintraege) }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
