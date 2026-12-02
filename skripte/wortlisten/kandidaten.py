"""Erzeugt Kandidaten für die Wörtchen-Wortlisten (nur zur Pflege, nicht Teil des Builds).

Voraussetzungen:
    pip install wordfreq
    sudo apt-get install hunspell hunspell-de-de

Aufruf:
    LANG=C.UTF-8 python3 skripte/wortlisten/kandidaten.py > kandidaten.tsv

Ausgabe: Wort, Häufigkeit (Zipf, Deutsch) – nur 5-Buchstaben-Wörter aus a–z/ä/ö/ü,
die das Hunspell-Wörterbuch de_DE kennt. Daraus werden Lösungswörter von Hand ausgewählt.
Quelle der Wörter: wordfreq (CC BY-SA 4.0), siehe daten/woertchen/loesungen.txt.
"""
import re
import subprocess
from wordfreq import get_frequency_dict, zipf_frequency

muster = re.compile(r"^[a-zäöü]{5}$")
woerter = sorted(
    (w for w in get_frequency_dict("de", "large") if muster.match(w)),
    key=lambda w: -zipf_frequency(w, "de"),
)


def unbekannt(liste):
    ergebnis = subprocess.run(
        ["hunspell", "-d", "de_DE", "-l"],
        input="\n".join(liste), capture_output=True, text=True, check=True,
    )
    return set(ergebnis.stdout.split())


klein = unbekannt(woerter)
gross = unbekannt([w[0].upper() + w[1:] for w in woerter])
for w in woerter:
    if w not in klein or (w[0].upper() + w[1:]) not in gross:
        print(f"{w}\t{zipf_frequency(w, 'de'):.2f}")
