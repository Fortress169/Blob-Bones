# Bilder für Blob & Bones

Alle Figuren liegen als PNG in **`assets/sprites/`**. Der Dateiname ist der Asset-Key.

## Ein Bild austauschen

1. PNG unter dem Namen aus der Tabelle in `assets/sprites/` legen, z. B. `assets/sprites/slime.png`. Eine vorhandene Datei einfach überschreiben.
2. Nur bei einer neuen Figur: ihren Key in `assets/sprites/sprites.json` bei `active` ergänzen.

Fehlt ein Bild oder ist es kaputt, zeigt das Spiel weiter die gezeichnete Figur.

## So soll das PNG aussehen

- Quadratisch, am besten 1024 × 1024 (mindestens 512 × 512)
- Transparenter Hintergrund. Einfarbiges Pink (#FF00FF) geht auch, das Spiel entfernt es.
- Ganze Figur, leicht von oben gesehen, Füße unten. Rand ist egal, das Spiel schneidet ihn ab.
- **Kein Bodenschatten im Bild.** Das Spiel misst die Standfläche und zeichnet den Schatten selbst.

## Keys

`TEST` = Platzhalterbild liegt schon da, einfach überschreiben.

| Datei | Figur | `[MOTIV]` für den Prompt |
|---|---|---|
| `slime.png` TEST | Schleim | `a round glossy green slime with a cheeky grin and small bubbles inside` |
| `fire.png` TEST | Feuergeist | `a small living flame spirit, orange and yellow, cheeky face` |
| `skeleton.png` TEST | Skelett | `a small chubby skeleton warrior with a big skull, glowing ember eyes and an oversized sword` |
| `bat.png` | Fledermaus | `a chubby dark violet bat with big ears, spread wings and tiny fangs` |
| `mushroom.png` | Pilzling | `a grumpy little mushroom creature with a red spotted cap and stubby legs` |
| `hybrid_lava.png` | Lavaschleim | `a slime made of glowing lava with cracked dark rock plates` |
| `hybrid_bone.png` | Knochengelee | `a translucent teal jelly blob with a skull and bones floating inside` |
| `hybrid_hellknight.png` | Höllenritter | `a skeleton knight in black armor with a burning sword and flaming skull` |
| `hybrid_sticky.png` | Klebeflügler | `a mint green slime with sticky dripping bat wings and tiny fangs` |
| `hybrid_swamp.png` | Sumpfblob | `a swampy olive green slime wearing a dark mushroom cap, toxic bubbles` |
| `hybrid_ember.png` | Glutschwinge | `a bat made of embers with burning orange wings` |
| `hybrid_spore.png` | Sporenbombe | `a round dark mushroom bomb with a glowing orange cap and a lit fuse` |
| `hybrid_vampire.png` | Vampirfürst | `a skeleton vampire lord with a dark red cape and glowing red eyes` |
| `hybrid_rot.png` | Moderkönig | `a skeleton king in mossy robes with a mushroom cap as a crown` |
| `hybrid_dream.png` | Traumfalter | `a dreamy moth with large pale wings and hypnotic patterns` |
| `minion.png` | kleines Skelett | `a tiny simple skeleton running with raised arms` |
| `hero_knight.png` | Ritter | `a greedy little human knight in shiny silver armor carrying an empty loot sack` |
| `hero_thief.png` | Dieb | `a sneaky human thief in a blue hood, running` |
| `hero_healer.png` | Heiler | `a plump human healer in white robes with a pointed hood and a green cross` |
| `hero_boss.png` | Ritterkönig | `a huge pompous knight king with a golden crown, golden armor and a red cape` |

## Prompt

Mach zuerst `slime.png` und nutze es danach als Referenzbild, damit der Stil gleich bleibt.

```
Cute but mischievous mobile game character, [MOTIV]. Polished 3D render, chunky toy-like shapes, soft rounded forms, glossy material, big expressive eyes, readable at very small size. Warm key light from the upper left, subtle red torch rim light from the right. Full body, three-quarter front view, seen slightly from above, centered, single character. Plain solid magenta background (#FF00FF), no pink or magenta on the character, no ground shadow, no text. Square 1:1.
```

## Hintergrund `background.png` (freiwillig)

Ersetzt nur die Mauer im Spielfeld. Weg und Brett zeichnet das Spiel darüber. Hochformat, Key `background`.

```
Top-down view of a dark dungeon stone wall and floor for a mobile game, black and anthracite stone, small red torches only along the outer edges, large calm empty center, low contrast, no characters, no text, no grid, no path. Vertical 3:4.
```

## Feineinstellung

In `sprites.json` unter `tune`, alles freiwillig:

| Wert | Bedeutung | Standard |
|---|---|---|
| `size` | Größe, 0.5 bis 1.25 | 1 |
| `y` | Höhe über dem Boden, negativ = schwebt, z. B. `-0.1` | 0 |
| `shadow` | Breite des Schattens, 0 = keiner | automatisch |

```json
{ "active": ["slime", "fire", "skeleton", "bat"], "tune": { "bat": { "size": 1.1, "y": -0.1 } } }
```
