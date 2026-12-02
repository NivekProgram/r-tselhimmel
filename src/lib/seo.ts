/** Strukturierte Daten (schema.org, JSON-LD). */

import { SEITENNAME, BESCHREIBUNG } from '../config';

export function websiteSchema(site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SEITENNAME,
    url: site.href,
    description: BESCHREIBUNG,
    inLanguage: 'de-DE',
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: new URL('/kreuzwortraetsel-hilfe/?frage={frage}', site).href.replace('%7Bfrage%7D', '{frage}') },
      'query-input': 'required name=frage',
    },
  };
}

export function spielSchema(site: URL, pfad: string, name: string, beschreibung: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    url: new URL(pfad, site).href,
    description: beschreibung,
    applicationCategory: 'GameApplication',
    genre: 'Worträtsel',
    operatingSystem: 'Alle (im Browser)',
    inLanguage: 'de-DE',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    publisher: { '@type': 'Organization', name: SEITENNAME, url: site.href },
  };
}

export function brotkrumen(site: URL, schritte: { name: string; pfad: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: SEITENNAME, pfad: '/' }, ...schritte].map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: s.name,
      item: new URL(s.pfad, site).href,
    })),
  };
}
