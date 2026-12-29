# Langzeitplan

Jeder Schritt ist für sich spielbar. Erst testen, dann der nächste.

## Leitlinien
- **Belohnungs-Schleife:** Auslöser, schnelle Handlung, manchmal überraschende Belohnung, Einsatz, der sich später auszahlt. Belohnung statt Druck: nichts verfällt, keine Energie, keine Countdown-Angebote.
- **Entspannt:** sammeln, freischalten, verbessern, neu starten, stärker werden. Mit der Zeit läuft mehr von selbst.
- **Stimmig:** Ideen aus anderen Spielen nur, wenn sie zu Dungeon, Monstern und dem Drachen passen.
- **Spielstände bleiben immer erhalten.**

## Schritte
1. ✅ Bessere Runden: Beutetruhe, „Fast geschafft“, goldene Helden mit Glut, Monsterart mit Mana verstärken
2. ✅ Der Dungeon als Menü (Look nach Zielbild)
3. ✅ Weltkarte und Reich 1 (Welten 1 bis 10), Relikte (3 Plätze), Endlosziele bis Welle 500
4. ✅ Neu graben ab Welt 7: Urknochen und Drachenskelett (Krallen, Rückgrat, Hinterbeine). Das Labor bleibt beim Neugraben erhalten
5. ✅ Bequemlichkeit: Schwanz und Flügel, Wunschliste für Pakte. Dazu eigene Bosse für Welt 1 bis 10
   ✅ Zwischenschritt: neue Oberfläche in allen Bildschirmen (dunkel, Papierkarten, rote Wachssiegel, runde Knöpfe, Mana und Ziel als Ring)
   ✅ Oberfläche vereinheitlicht: ein Design-System ganz oben in `style.css` (Farben, Abstände, Schriftgrößen, Rundungen, Schatten, Knöpfe). Neue Bildschirme benutzen nur diese Werte
   ✅ Aufgeräumt: vier Reiter (Dungeon, Monster, Verbessern, Beute), genau ein Hinweis „Lohnt sich jetzt“, Listen statt Kacheln, Bereiche tauchen nach und nach auf. Neue Bereiche kommen in `AREAS` und `OPEN` in `src/main.js`, nie als eigener Knopf auf die Startseite
- **Holz-Look und Stufen auf einen Blick** (fertig): Menüs aus Holz, farbige Monsterkarten, dicke dunkle Ränder. Alles mit Stufen (Ausbau, Mächte, Labor, Brutkammer, Knochen) zeigt überall gleich: Stufe n/max, Leiste mit einem Kästchen je Stufe, Jetzt → Danach, Preis oder was noch fehlt. Antippen zeigt die nächsten Stufen und die letzte. Bausteine: `card()`, `meter()`, `gain()`, `pay()`, `about()`.
- **Schlichter Look** (fertig, ersetzt Holz): eine glatte steinblaue Fläche, keine Muster, keine Ränder. Grün heißt immer: jetzt möglich, Fortschritt oder ausgewählt. Jede Verbesserung ist eine Zeile: Bild, Name, Jetzt → Danach, Stufe, Preis. Startseite nur Team, Welt, Kämpfen. Roter Punkt statt Hinweiszeile zeigt, wo es Neues gibt.
6. ✅ Skelett komplett: Schädel (vierte Macht Knochenregen), Rippen, Nest (Drachling kämpft mit).
7. ✅ Sammlung: Monsterbuch (`src/book.js`, 36 Funde mit Schadensbonus und Belohnungen), schillernde Monster, bis zu zwei weitere Relikt-Plätze
8. Reich 2: Königsküche. ✅ Welten 11 bis 20 mit Regeln, Relikten, Bossen und eigener Karte. Dazu Kesselkröte (Welt 11) und Gabelgeier (Welt 15) als Einzelgänger ohne Hybride
9. Entwickelte Hybride und dritte Formen. ✅ Endformen ab Brutkammer-Stufe 6, gekrönte Hybride ab Stufe 3 beider Eltern, 15 neue Funde im Buch
10. Reich 3: Blubberkanal. ✅ Welten 21 bis 30 mit Regeln, Relikten und eigener Karte (Bilder für Bosse und Relikte folgen)
11. Sternenriss: zweiter Neustart mit Sternbildern
12. Reiche 4 bis 7: Frosthöhlen, Kristallminen, Schlummergruft, Drachenschmiede
13. Ur-Ei und Spezial-Dungeons
14. Reiche 8 bis 10 (Bibliothek, Himmelsruinen, Sternenabgrund) und Finale in Welt 100
