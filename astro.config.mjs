// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Hauptdomain: rätselhimmel.de (technisch geschrieben als xn--rtselhimmel-l8a.de).
// Kann auf Netlify mit der Umgebungsvariable SITE_URL überschrieben werden.
// Wird für Sitemap, Canonical-Links und strukturierte Daten genutzt.
const site = process.env.SITE_URL || 'https://xn--rtselhimmel-l8a.de';

export default defineConfig({
  site,
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
  // Aus, damit Leerzeichen zwischen Text und Links erhalten bleiben
  compressHTML: false,
  build: { format: 'directory' },
  integrations: [
    sitemap({
      filter: (seite) => !seite.includes('/404') && !seite.includes('/daten/'),
    }),
  ],
});
