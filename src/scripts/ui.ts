/** Gemeinsame Bausteine für die Oberfläche: Dialoge, Meldungen, Einstellungen, Teilen. */

import { einwilligung, lesen, schreiben, setzeEinwilligung } from '../lib/speicher';
import { berlinDatum, sekundenBisMitternacht } from '../lib/tag';

/* ---------- Dialoge ---------- */

export function oeffneDialog(id: string): void {
  const d = document.getElementById(id) as HTMLDialogElement | null;
  if (d && !d.open) d.showModal();
}

export function initDialoge(): void {
  document.addEventListener('click', (e) => {
    const ziel = e.target as HTMLElement;
    const oeffner = ziel.closest<HTMLElement>('[data-dialog-oeffnen]');
    if (oeffner) {
      oeffneDialog(oeffner.dataset.dialogOeffnen!);
      return;
    }
    if (ziel.closest('[data-dialog-schliessen]')) {
      ziel.closest('dialog')?.close();
      return;
    }
    // Klick auf den abgedunkelten Hintergrund schließt den Dialog
    if (ziel instanceof HTMLDialogElement && ziel.open && ziel.id !== 'dialog-speichern') {
      const r = ziel.getBoundingClientRect();
      const ev = e as MouseEvent;
      const drin =
        ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
      if (!drin) ziel.close();
    }
  });
}

export function einDialogOffen(): boolean {
  return document.querySelector('dialog[open]') !== null;
}

/* ---------- Meldungen ---------- */

let meldungsTimer: number | undefined;

export function zeigeMeldung(text: string, dauer = 2200): void {
  const el = document.getElementById('meldung');
  if (!el) return;
  el.textContent = text;
  el.classList.add('sichtbar');
  window.clearTimeout(meldungsTimer);
  meldungsTimer = window.setTimeout(() => el.classList.remove('sichtbar'), dauer);
}

/* ---------- Einstellungen ---------- */

interface Einstellungen {
  theme?: 'system' | 'hell' | 'dunkel';
  schrift?: '' | 'gross' | 'sehr-gross';
  kontrast?: boolean;
  ruhig?: boolean;
}

function anwenden(e: Einstellungen): void {
  const h = document.documentElement;
  if (e.theme === 'hell' || e.theme === 'dunkel') h.dataset.theme = e.theme;
  else delete h.dataset.theme;
  if (e.schrift) h.dataset.schrift = e.schrift;
  else delete h.dataset.schrift;
  if (e.kontrast) h.dataset.kontrast = 'hoch';
  else delete h.dataset.kontrast;
  if (e.ruhig) h.dataset.ruhig = 'ja';
  else delete h.dataset.ruhig;
}

export function bewegungReduziert(): boolean {
  return (
    document.documentElement.dataset.ruhig === 'ja' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function initEinstellungen(): void {
  const form = document.querySelector<HTMLFormElement>('form.einstellungen');
  if (!form) return;
  const e = lesen<Einstellungen>('einstellungen', {});

  const setze = (name: string, wert: string) => {
    const el = form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${wert}"]`);
    if (el) el.checked = true;
  };
  setze('theme', e.theme ?? 'hell');
  setze('schrift', e.schrift ?? '');
  (form.elements.namedItem('kontrast') as HTMLInputElement).checked = !!e.kontrast;
  (form.elements.namedItem('ruhig') as HTMLInputElement).checked = !!e.ruhig;

  form.addEventListener('change', () => {
    const daten = new FormData(form);
    const neu: Einstellungen = {
      theme: (daten.get('theme') as Einstellungen['theme']) ?? 'hell',
      schrift: (daten.get('schrift') as Einstellungen['schrift']) ?? '',
      kontrast: daten.get('kontrast') === 'on',
      ruhig: daten.get('ruhig') === 'on',
    };
    schreiben('einstellungen', neu);
    anwenden(neu);
  });
}

/* ---------- Teilen ---------- */

export async function teilen(text: string): Promise<void> {
  const mobil = window.matchMedia('(pointer: coarse)').matches;
  if (mobil && navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    zeigeMeldung('Ergebnis kopiert – jetzt einfügen und teilen!');
  } catch {
    zeigeMeldung('Kopieren hat leider nicht geklappt.');
  }
}

/* ---------- Countdown bis Mitternacht ---------- */

export function startCountdown(el: HTMLElement): void {
  const zwei = (n: number) => String(n).padStart(2, '0');
  const tick = () => {
    const s = sekundenBisMitternacht();
    el.textContent = `${zwei(Math.floor(s / 3600))}:${zwei(Math.floor((s % 3600) / 60))}:${zwei(s % 60)}`;
  };
  tick();
  window.setInterval(tick, 1000);
}

/* ---------- Statistik-Anzeige ---------- */

export function zeichneStatistik(
  ziel: HTMLElement,
  werte: { gespielt: number; quote: number; serie: number; beste: number },
  verteilung: { label: string; anzahl: number; hervorheben?: boolean }[],
  verteilungsTitel: string,
): void {
  const max = Math.max(1, ...verteilung.map((v) => v.anzahl));
  ziel.innerHTML = `
    <dl class="stat-zahlen">
      <div><dt>Gespielt</dt><dd>${werte.gespielt}</dd></div>
      <div><dt>Gewonnen</dt><dd>${werte.quote}&nbsp;%</dd></div>
      <div><dt>Serie</dt><dd>${werte.serie}</dd></div>
      <div><dt>Beste Serie</dt><dd>${werte.beste}</dd></div>
    </dl>
    <h3 class="stat-titel">${verteilungsTitel}</h3>
    <ol class="stat-verteilung">
      ${verteilung
        .map(
          (v) => `<li><span class="stat-label">${v.label}</span>
          <span class="stat-balken${v.hervorheben ? ' stat-aktuell' : ''}" style="--anteil:${Math.max(
            8,
            (v.anzahl / max) * 100,
          )}%"><span>${v.anzahl}</span></span></li>`,
        )
        .join('')}
    </ol>
    <p class="leise stat-hinweis">Gezählt werden nur Tagesrätsel. Gespeichert nur auf diesem Gerät.</p>`;
}

/* ---------- Datenschutz-Einstellungen (Google-Einwilligung erneut öffnen) ---------- */

export function initDatenschutzEinstellungen(): void {
  document.querySelector('[data-datenschutz-einstellungen]')?.addEventListener('click', () => {
    const w = window as unknown as { googlefc?: { callbackQueue?: unknown[]; showRevocationMessage?: () => void } };
    w.googlefc = w.googlefc || {};
    w.googlefc.callbackQueue = w.googlefc.callbackQueue || [];
    w.googlefc.callbackQueue.push(() => w.googlefc?.showRevocationMessage?.());
  });
}

/* ---------- Pop-up nach Abschluss eines Rätsels ---------- */

export function zeigeAbschluss(o: {
  spiel: 'woertchen' | 'wortgruppen' | 'sudoku' | 'kreuzwortraetsel';
  symbol: string;
  titel: string;
  text: string;
  teilenText: () => string;
  countdown: boolean;
}): void {
  const d = document.getElementById('dialog-abschluss') as HTMLDialogElement | null;
  if (!d) return;
  const $ = (sel: string) => d.querySelector<HTMLElement>(sel)!;
  $('[data-abschluss-symbol]').textContent = o.symbol;
  $('[data-abschluss-titel]').textContent = o.titel;
  $('[data-abschluss-text]').textContent = o.text;
  // Nur Spiele zeigen, die heute noch nicht erledigt sind
  const heute = berlinDatum();
  const fertig = (k: string) => lesen<{ fertig?: boolean } | null>(k, null)?.fertig === true;
  const erledigt: Record<string, boolean> = {
    woertchen: fertig(`woertchen:spiel:${heute}`),
    wortgruppen: fertig(`wortgruppen:spiel:${heute}`),
    sudoku: ['leicht', 'mittel', 'schwer'].every((s) => fertig(`sudoku:spiel:${heute}:${s}`)),
    kreuzwortraetsel: fertig(`kreuzwortraetsel:spiel:${heute}`),
  };
  let offen = 0;
  d.querySelectorAll<HTMLElement>('[data-abschluss-spiel]').forEach((li) => {
    const id = li.dataset.abschlussSpiel!;
    li.hidden = id === o.spiel || erledigt[id];
    if (!li.hidden) offen++;
  });
  $('[data-weiter-bereich]').hidden = offen === 0;
  d.querySelectorAll<HTMLElement>('[data-buch-fuer]').forEach((a) => {
    a.hidden = a.dataset.buchFuer !== o.spiel;
  });
  $('[data-fertig-titel]').textContent =
    offen === 0 ? 'Alle Tagesrätsel geschafft – stark!' : 'Für heute geschafft!';
  const teilenKnopf = $('[data-abschluss-teilen]') as HTMLButtonElement;
  teilenKnopf.onclick = () => void teilen(o.teilenText());
  const zeile = $('[data-abschluss-countdown-zeile]');
  zeile.hidden = !o.countdown;
  if (o.countdown && !zeile.dataset.laeuft) {
    startCountdown($('[data-abschluss-countdown]'));
    zeile.dataset.laeuft = 'ja';
  }
  document.dispatchEvent(new CustomEvent('raetsel-fertig'));
  if (!d.open) d.showModal();
  teilenKnopf.focus();
}

/* ---------- Einwilligung zum Speichern ---------- */

/** Führt fn aus, sobald über das Speichern entschieden ist (sofort, wenn schon entschieden). */
export function nachEntscheidung(fn: () => void): void {
  if (einwilligung() !== null) {
    fn();
    return;
  }
  document.addEventListener('speicher-entschieden', () => fn(), { once: true });
}

/** Anleitung beim ersten Besuch – erst nach der Speicher-Entscheidung, damit sich nichts überlagert. */
export function zeigeAnleitungEinmal(schluessel: string, dialogId: string): void {
  nachEntscheidung(() => {
    if (!lesen<boolean>(schluessel, false)) {
      oeffneDialog(dialogId);
      schreiben(schluessel, true);
    }
  });
}

export function initEinwilligung(): void {
  const d = document.getElementById('dialog-speichern') as HTMLDialogElement | null;
  if (!d) return;
  const status = d.querySelector<HTMLElement>('[data-speichern-status]')!;
  const zeigeStatus = () => {
    const e = einwilligung();
    status.textContent =
      e === 'ja'
        ? 'Aktuell: Speichern ist erlaubt.'
        : e === 'nein'
          ? 'Aktuell: Es wird nichts gespeichert.'
          : '';
    status.hidden = e === null;
  };
  d.querySelector('[data-speichern-ja]')!.addEventListener('click', () => {
    setzeEinwilligung('ja');
    d.close();
    zeigeMeldung('Dein Fortschritt wird jetzt auf diesem Gerät gespeichert.');
  });
  d.querySelector('[data-speichern-nein]')!.addEventListener('click', () => {
    setzeEinwilligung('nein');
    d.close();
    zeigeMeldung('In Ordnung – es wird nichts gespeichert.');
  });
  // ESC schließt ohne Entscheidung; dann fragen wir beim nächsten Seitenaufruf erneut
  d.addEventListener('cancel', () => {
    if (einwilligung() === null) document.dispatchEvent(new CustomEvent('speicher-entschieden', { detail: null }));
  });
  document.querySelectorAll('[data-speicher-einstellungen]').forEach((k) =>
    k.addEventListener('click', () => {
      zeigeStatus();
      if (!d.open) d.showModal();
    }),
  );
  // Impressum und Datenschutz müssen ohne Entscheidung lesbar sein
  const rechtsseite = /^\/(impressum|datenschutz)\/?$/.test(location.pathname);
  if (einwilligung() === null && !rechtsseite) {
    zeigeStatus();
    d.showModal();
  }
}
