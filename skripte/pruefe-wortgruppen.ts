/**
 * Prüft alle Wortgruppen-Rätsel in daten/wortgruppen/.
 *
 *   npm run pruefen
 *
 * Fehler (rot) brechen ab – dann wird auch nicht gebaut.
 * Warnungen (gelb) sind Hinweise, z. B. Lücken im Kalender.
 */

import { ladeAlleWortgruppen } from '../src/lib/daten';
import { pruefeRaetsel, pruefeSammlung } from '../src/lib/wortgruppen/validierung';
import { berlinDatum } from '../src/lib/tag';

const ROT = '\x1b[31m';
const GELB = '\x1b[33m';
const GRUEN = '\x1b[32m';
const AUS = '\x1b[0m';

const dateien = ladeAlleWortgruppen();
let fehlerGesamt = 0;
let warnungenGesamt = 0;
let entwuerfe = 0;
let freigegeben = 0;
const gueltige: { datum: string; status: string }[] = [];

for (const { datei, inhalt, fehler: lesefehler } of dateien) {
  const bericht = lesefehler
    ? { fehler: [lesefehler], warnungen: [] }
    : pruefeRaetsel(inhalt, datei);

  const r = inhalt as { datum?: string; status?: string } | null;
  if (r?.status === 'entwurf') entwuerfe++;
  if (r?.status === 'freigegeben') freigegeben++;
  if (bericht.fehler.length === 0 && r?.datum && r.status) {
    gueltige.push({ datum: r.datum, status: r.status });
  }

  const marke = r?.status === 'entwurf' ? ' [Entwurf]' : '';
  if (bericht.fehler.length === 0 && bericht.warnungen.length === 0) {
    console.log(`${GRUEN}✔${AUS} ${datei}${marke}`);
  } else {
    console.log(`${bericht.fehler.length ? `${ROT}✘` : `${GELB}!`}${AUS} ${datei}${marke}`);
  }
  for (const f of bericht.fehler) console.log(`   ${ROT}Fehler:${AUS} ${f}`);
  for (const w of bericht.warnungen) console.log(`   ${GELB}Hinweis:${AUS} ${w}`);
  fehlerGesamt += bericht.fehler.length;
  warnungenGesamt += bericht.warnungen.length;
}

const sammlung = pruefeSammlung(gueltige, berlinDatum());
for (const f of sammlung.fehler) console.log(`${ROT}Fehler:${AUS} ${f}`);
for (const w of sammlung.warnungen) console.log(`${GELB}Hinweis:${AUS} ${w}`);
fehlerGesamt += sammlung.fehler.length;
warnungenGesamt += sammlung.warnungen.length;

console.log(
  `\n${dateien.length} Rätsel geprüft: ${freigegeben} freigegeben, ${entwuerfe} Entwürfe. ` +
    `${fehlerGesamt} Fehler, ${warnungenGesamt} Hinweise.`,
);

if (fehlerGesamt > 0) {
  console.log(`${ROT}Bitte die Fehler beheben.${AUS}`);
  process.exit(1);
}
