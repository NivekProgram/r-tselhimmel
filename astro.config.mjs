// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Hauptdomain: raetselhimmel.de (rätselhimmel.de leitet beim Domain-Anbieter hierher weiter –
// Netlify unterstützt keine Umlaut-Domains). Kann mit der Umgebungsvariable SITE_URL überschrieben werden.
// Wird für Sitemap, Canonical-Links und strukturierte Daten genutzt.
const site = process.env.SITE_URL || 'https://raetselhimmel.de';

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
