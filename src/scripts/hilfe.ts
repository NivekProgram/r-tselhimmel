/** Kreuzworträtsel-Hilfe im Browser. */

import type { Eintrag } from '../lib/kreuzwort/liste';
import { gitterSchreibweise } from '../lib/kreuzwort/liste';
import {
  fragenVorschlaege,
  frageSlug,
  musterAlsText,
  musterAusText,
  sucheFragen,
  sucheMuster,
  type Muster,
} from '../lib/hilfe/suche';
import { entschleiere } from '../lib/verschleierung';

const SEITE = 60;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function starteHilfe(): void {
  const gefunden = document.querySelector<HTMLFormElement>('[data-hilfe]');
  if (!gefunden) return;
  const form: HTMLFormElement = gefunden;
  const frageFeld = form.querySelector<HTMLInputElement>('[data-frage]')!;
  const vorschlaege = form.querySelector<HTMLDataListElement>('[data-vorschlaege]')!;
  const laengenKnoepfe = [...form.querySelectorAll<HTMLButtonElement>('[data-laenge]')];
  const musterBereich = form.querySelector<HTMLElement>('[data-muster-bereich]')!;
  const kaestchen = form.querySelector<HTMLElement>('[data-kaestchen]')!;
  const ergebnisse = document.querySelector<HTMLElement>('[data-ergebnisse]')!;

  let laenge = 0;
  let fragenListe: Eintrag[] | null = null;
  const woerterCache = new Map<number, string[]>();

  const ladeFragen = async () => {
    if (!fragenListe) {
      const d = (await (await fetch('/daten/kreuzwort.json')).json()) as { l: string };
      fragenListe = entschleiere<Eintrag[]>(d.l);
    }
    return fragenListe;
  };
  const ladeWoerter = async (n: number) => {
    if (!woerterCache.has(n)) woerterCache.set(n, (await (await fetch(`/daten/hilfe/${n}.json`)).json()) as string[]);
    return woerterCache.get(n)!;
  };

  // ---------- Kästchen ----------
  function baueKaestchen(n: number, vorgabe: Muster = []): void {
    kaestchen.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.inputMode = 'text';
      inp.maxLength = 1;
      inp.autocomplete = 'off';
      inp.placeholder = ' ';
      inp.setAttribute('aria-label', `Buchstabe ${i + 1} von ${n}`);
      inp.value = vorgabe[i] ?? '';
      kaestchen.append(inp);
    }
  }
  const felder = () => [...kaestchen.querySelectorAll<HTMLInputElement>('input')];
  const aktuellesMuster = (): Muster => felder().map((f) => gitterSchreibweise(f.value).slice(0, 1).replace(/[^A-Z]/, ''));

  kaestchen.addEventListener('input', (e) => {
    const f = e.target as HTMLInputElement;
    const alle = felder();
    let wert = gitterSchreibweise(f.value).replace(/[^A-Z]/g, '');
    // Ä → AE: zweiten Buchstaben ins nächste Feld schreiben
    const i = alle.indexOf(f);
    f.value = wert.slice(0, 1);
    wert = wert.slice(1);
    let k = i + 1;
    while (wert && k < alle.length) {
      alle[k].value = wert[0];
      wert = wert.slice(1);
      k++;
    }
    if (f.value && k < alle.length) alle[k].focus();
    planeSuche();
  });
  kaestchen.addEventListener('keydown', (e) => {
    const f = e.target as HTMLInputElement;
    const alle = felder();
    const i = alle.indexOf(f);
    if (e.key === 'Backspace' && !f.value && i > 0) {
      e.preventDefault();
      alle[i - 1].value = '';
      alle[i - 1].focus();
      planeSuche();
    } else if (e.key === 'ArrowLeft' && i > 0) {
      alle[i - 1].focus();
    } else if (e.key === 'ArrowRight' && i < alle.length - 1) {
      alle[i + 1].focus();
    } else if (e.key === ' ' || e.key === '?') {
      e.preventDefault();
      f.value = '';
      if (i < alle.length - 1) alle[i + 1].focus();
      planeSuche();
    }
  });
  kaestchen.addEventListener('focusin', (e) => (e.target as HTMLInputElement).select());

  function setzeLaenge(n: number, vorgabe: Muster = []): void {
    laenge = n;
    laengenKnoepfe.forEach((k) => k.setAttribute('aria-pressed', String((Number(k.dataset.laenge) || 0) === n)));
    musterBereich.hidden = n === 0;
    if (n) baueKaestchen(n, vorgabe);
  }
  laengenKnoepfe.forEach((k) =>
    k.addEventListener('click', () => {
      setzeLaenge(Number(k.dataset.laenge) || 0);
      if (laenge) felder()[0]?.focus();
      planeSuche();
    }),
  );

  // ---------- Vorschläge beim Tippen ----------
  frageFeld.addEventListener('input', async () => {
    const liste = await ladeFragen();
    vorschlaege.innerHTML = fragenVorschlaege(liste, frageFeld.value)
      .map((f) => `<option value="${esc(f)}"></option>`)
      .join('');
    planeSuche();
  });

  // ---------- Suche ----------
  let timer: number | undefined;
  const planeSuche = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void suche(false), 350);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void suche(true);
  });
  form.querySelector('[data-zuruecksetzen]')!.addEventListener('click', () => {
    frageFeld.value = '';
    setzeLaenge(0);
    ergebnisse.innerHTML = '';
    history.replaceState(null, '', location.pathname);
    frageFeld.focus();
  });

  const wortKaestchen = (w: string, m?: Muster) =>
    `<span class="loesung-wort" aria-label="${w}">${[...w]
      .map((b, i) => `<span class="${m && m[i] ? 'bekannt' : ''}" aria-hidden="true">${b}</span>`)
      .join('')}</span>`;

  async function suche(ausgeloest: boolean): Promise<void> {
    const frage = frageFeld.value.trim();
    const muster = laenge ? aktuellesMuster() : undefined;
    const bekannte = muster ? muster.filter(Boolean).length : 0;

    // URL merken (teilbar, Zurück-Taste)
    const p = new URLSearchParams();
    if (frage) p.set('frage', frage);
    if (laenge) p.set('laenge', String(laenge));
    if (muster && bekannte) p.set('muster', musterAlsText(muster));
    history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);

    if (!frage && !laenge) {
      ergebnisse.innerHTML = ausgeloest
        ? '<p class="leer-hinweis">Gib eine Frage ein oder wähle die Anzahl der Buchstaben.</p>'
        : '';
      return;
    }

    let html = '';
    let fragenTreffer: { wort: string; frage: string }[] = [];
    if (frage) {
      fragenTreffer = sucheFragen(await ladeFragen(), frage, muster);
      html += `<h2>Lösungen zur Frage <span class="zahl">(${fragenTreffer.length})</span></h2>`;
      html += fragenTreffer.length
        ? `<ul class="treffer">${fragenTreffer
            .map(
              (t) => `<li>${wortKaestchen(t.wort, muster)}
                <span><a href="/kreuzwortraetsel-hilfe/frage/${frageSlug(t.frage)}/">${esc(t.frage)}</a>
                <span class="meta"> · ${t.wort.length} Buchstaben</span></span></li>`,
            )
            .join('')}</ul>`
        : `<p class="leer-hinweis">Zu dieser Frage kennen wir noch keine Lösung.${
            laenge ? ' Schau in die Wortliste darunter.' : ' Tipp: Wähle die Anzahl der Buchstaben – dann zeigen wir alle passenden Wörter.'
          }</p>`;
    }

    if (laenge && muster) {
      const woerter = await ladeWoerter(laenge);
      const schon = new Set(fragenTreffer.map((t) => t.wort));
      const alle = sucheMuster(woerter, muster).filter((w) => !schon.has(w));
      const titel = bekannte
        ? `Wörter mit ${laenge} Buchstaben nach dem Muster ${musterAlsText(muster)}`
        : `Wörter mit ${laenge} Buchstaben`;
      html += `<h2>${titel} <span class="zahl">(${alle.length.toLocaleString('de-DE')})</span></h2>`;
      if (!bekannte && alle.length > SEITE) {
        html += '<p class="leise">Tipp: Trage bekannte Buchstaben ein, dann wird die Liste kürzer. Häufige Wörter stehen oben.</p>';
      }
      html += alle.length
        ? `<ul class="wortwolke" data-wolke>${alle.slice(0, SEITE).map((w) => `<li>${w}</li>`).join('')}</ul>
           ${alle.length > SEITE ? `<button type="button" class="knopf knopf-zweit mehr" data-mehr>Mehr anzeigen</button>` : ''}`
        : '<p class="leer-hinweis">Kein Wort passt. Prüfe die Buchstaben – oder lass ein Feld frei.</p>';
      ergebnisse.innerHTML = html;
      let gezeigt = SEITE;
      ergebnisse.querySelector('[data-mehr]')?.addEventListener('click', (e) => {
        const wolke = ergebnisse.querySelector('[data-wolke]')!;
        wolke.insertAdjacentHTML('beforeend', alle.slice(gezeigt, gezeigt + SEITE).map((w) => `<li>${w}</li>`).join(''));
        gezeigt += SEITE;
        if (gezeigt >= alle.length) (e.target as HTMLElement).remove();
      });
    } else {
      ergebnisse.innerHTML = html;
    }
    if (ausgeloest) ergebnisse.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- Start: Werte aus der Adresse übernehmen ----------
  const p = new URLSearchParams(location.search);
  if (p.get('frage')) frageFeld.value = p.get('frage')!;
  const n = Number(p.get('laenge'));
  if (n >= 2 && n <= 15) {
    const m = p.get('muster') ? musterAusText(p.get('muster')!) : [];
    setzeLaenge(n, m.length === n ? m : []);
  }
  if (p.toString()) void suche(false);
}
