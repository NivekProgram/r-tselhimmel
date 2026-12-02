"""Erzeugt daten/kreuzwort-hilfe/woerter.txt (Muster-Suche der Kreuzworträtsel-Hilfe).

Voraussetzungen: pip install wordfreq ; apt-get install hunspell hunspell-de-de
Aufruf: LANG=C.UTF-8 python3 skripte/wortlisten/hilfe_woerter.py
"""
import re
import subprocess
from wordfreq import get_frequency_dict, zipf_frequency

SPERRE = ['SEX', 'PORN', 'FICK', 'NUTTE', 'HURE', 'NYMPH', 'SCHLAMPE', 'ARSCH', 'SCHEISS', 'WICHS', 'PENIS',
          'VAGINA', 'VULVA', 'TITTE', 'BUMS', 'PUFF', 'NAZI', 'HITLER', 'NEGER', 'KANAKE', 'SCHWUCHTEL', 'SPAST',
          'MOESE', 'FOTZE', 'KOKAIN', 'HEROIN', 'VERGEWALT', 'KOTZ', 'KACK', 'PISS', 'ORGAS', 'EROTI', 'BORDELL',
          'STRICHER', 'DILDO', 'ONANI', 'MASTURB', 'SPERM', 'KONDOM', 'LESBE']


def gitter(w):
    return w.upper().replace('Ä', 'AE').replace('Ö', 'OE').replace('Ü', 'UE').replace('ß', 'SS')


def unbekannt(liste):
    r = subprocess.run(['hunspell', '-d', 'de_DE', '-l'], input='\n'.join(liste), capture_output=True, text=True)
    return set(r.stdout.split())


woerter = [w for w in get_frequency_dict('de', 'large') if re.match(r'^[a-zäöüß]{2,}$', w)
           and 2 <= len(gitter(w)) <= 15 and zipf_frequency(w, 'de') >= 1.3]
klein, gross = unbekannt(woerter), unbekannt([w[0].upper() + w[1:] for w in woerter])
gueltig = [w for w in woerter if w not in klein or (w[0].upper() + w[1:]) not in gross]
gueltig.sort(key=lambda w: -zipf_frequency(w, 'de'))
gesehen, aus = set(), []
for w in gueltig:
    g = gitter(w)
    if g not in gesehen and not any(s in g for s in SPERRE):
        gesehen.add(g)
        aus.append(g)
KOPF = ('# Rätselhimmel – Wortliste für die Kreuzworträtsel-Hilfe (Muster-Suche)\n'
        '# Ein Wort pro Zeile in Kreuzworträtsel-Schreibweise (Ä = AE, ß = SS), nach Häufigkeit sortiert.\n'
        '# Quelle: abgeleitet aus wordfreq (Robyn Speer), Daten unter CC BY-SA 4.0; Rechtschreibfilter Hunspell de_DE.\n'
        '# Anstößige Wörter sind herausgefiltert. Diese Liste steht ebenfalls unter CC BY-SA 4.0.\n')
with open('daten/kreuzwort-hilfe/woerter.txt', 'w') as f:
    f.write(KOPF + '\n'.join(aus) + '\n')
print(len(aus), 'Wörter')
