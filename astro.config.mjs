// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Deine Domain – auf Netlify als Umgebungsvariable SITE_URL setzen
// (z. B. https://www.raetselhimmel.de). Wird für Sitemap, Canonical-Links und Teilen genutzt.
const site = process.env.SITE_URL || 'https://www.raetselhimmel.de';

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
