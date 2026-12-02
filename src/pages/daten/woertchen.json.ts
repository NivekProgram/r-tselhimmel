/** Wortlisten für das Wörtchen (Lösungen leicht verschleiert). */
import type { APIRoute } from 'astro';
import { ladeWortlisten } from '../../lib/daten';
import { verschleiere } from '../../lib/verschleierung';

export const GET: APIRoute = () => {
  const { loesungen, erlaubt } = ladeWortlisten();
  return new Response(JSON.stringify({ e: erlaubt, l: verschleiere(loesungen) }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
