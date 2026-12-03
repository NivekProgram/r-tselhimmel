/** ads.txt für Google AdSense – wird nur mit aktiver Werbung gefüllt. */
import type { APIRoute } from 'astro';
import { WERBUNG, ADSENSE_ID_GESETZT } from '../config';

export const GET: APIRoute = () => {
  const pub = WERBUNG.adsenseClient.replace(/^ca-/, '');
  const text = ADSENSE_ID_GESETZT
    ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`
    : '# Keine Werbepartner aktiv.\n';
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
