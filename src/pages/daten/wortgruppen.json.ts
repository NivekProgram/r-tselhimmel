/** Veröffentlichte Wortgruppen-Rätsel (leicht verschleiert). */
import type { APIRoute } from 'astro';
import { veroeffentlichteWortgruppen } from '../../lib/veroeffentlichung';
import { verschleiere } from '../../lib/verschleierung';

export const GET: APIRoute = () => {
  const raetsel = veroeffentlichteWortgruppen().map(({ datum, status, gruppen }) => ({
    datum,
    status,
    gruppen,
  }));
  return new Response(JSON.stringify({ r: verschleiere(raetsel) }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
