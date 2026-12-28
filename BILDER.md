# Bilder für Blob & Bones

Alle Figuren liegen in **`assets/sprites/`**. Der Dateiname ist der Asset-Key. Fehlt ein Bild, zeigt das Spiel die gezeichnete Figur.

## Aktueller Stil: einzelne Figuren

Spielfeld (`background.webp`), Grundmonster, Helden und Truhe sind Einzelbilder. Mehrere Figuren dürfen nebeneinander in einem Bild stehen, Grund pink (#FF00FF) oder bei lila Figuren grün (#00FF00):

`python3 tools/cut.py bild.png slime fire skeleton mushroom` schneidet sie von links nach rechts aus und schreibt `assets/sprites/<key>.webp`. Danach den Key in `sprites.json` bei `active` eintragen. Bewegt werden sie im Spiel per Code. Die Wege unten gehen weiterhin.

### Posenbogen für Monster

Ein quadratisches Bild mit 2x2 Posen (oben normal und Angriff, unten benommen und Jubel): `python3 tools/poses.py bogen.png fire evo_fire`, danach den Dateinamen bei `sheets` eintragen. So sind die entwickelten Monster aus der Brutkammer gebaut: `evo_slime`, `evo_fire`, `evo_skeleton`, `evo_bat`, `evo_mushroom`.

## Weg 1: Animationsbogen (am schönsten)

Ein Bild mit allen Posen, aufgebaut wie beim Schleim: 5 Reihen, links die Beschriftung.

| Reihe | Posen | Wann im Spiel |
|---|---|---|
| IDLE | 5 | steht auf dem Brett, winkt ab und zu |
| ATTACK | 5 | bei jedem Schuss |
| HIT / DAMAGE | 4 | nach dem Umsetzen betäubt |
| MERGE / LEVEL UP | 4 | nach dem Verschmelzen (Pose 2 und 4) |
| DEFEAT / DEATH | 4 | beim Freilassen |

Daraus macht `python3 tools/sheet.py bogen.png <key>` den fertigen Atlas `<key>_sheet.webp` und `<key>_sheet.json`. Danach den Key in `sprites.json` bei `sheets` eintragen.

**Prompt**, den Schleim-Bogen als Stil- und Aufbau-Referenz mitgeben und `[MOTIV]` ersetzen:

```
Sprite sheet in exactly the same art style and layout as the reference image: [MOTIV]. Glossy hand-painted mobile game character, dark outline in the character's own color, big shiny eyes, soft highlights, rosy cheeks. Front view, slightly from above. Same character, same size and same ground line in every pose. 5 rows: IDLE (5 poses), ATTACK (5), HIT / DAMAGE (4), MERGE / LEVEL UP (4), DEFEAT / DEATH (4). Aspect ratio 4:3. Plain solid magenta background (#FF00FF), no pink on the character, no ground shadows, no glow or aura around the character.
```

## Weg 2: Einzelbild

1. PNG als `assets/sprites/<key>.png` ablegen, quadratisch, am besten 1024 × 1024.
2. Key in `sprites.json` bei `active` ergänzen.

Hintergrund transparent oder pink (#FF00FF), kein Bodenschatten im Bild, Füße unten. Rand und Schatten übernimmt das Spiel.

## Keys

| Datei | Figur | `[MOTIV]` für den Prompt |
|---|---|---|
| `slime` ✔ Bogen vorhanden | Schleim | `a round glossy green slime with a cheeky grin and small bubbles inside` |
| `fire.png` | Feuergeist | `a small living flame spirit, orange and yellow, cheeky face` |
| `skeleton.png` | Skelett | `a small chubby skeleton warrior with a big skull, glowing ember eyes and an oversized sword` |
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

## Prompt für ein Einzelbild

```
[MOTIV], in exactly the same art style as the reference image. Glossy hand-painted mobile game character, dark outline in the character's own color, big shiny eyes, soft highlights, rosy cheeks. Full body, front view, slightly from above, centered. Plain solid magenta background (#FF00FF), no pink on the character, no ground shadow, no glow, no text. Square 1:1.
```

## Hintergrund `background.png` (freiwillig)

Ersetzt nur den Steinboden. Weg und Brett zeichnet das Spiel darüber, und es kippt das Bild selbst nach hinten. Hochformat, Key `background`.

```
Flat top-down view of a dark dungeon floor for a mobile game, large smooth blue-grey stone slabs, glossy hand-painted cartoon style, large calm empty center, low contrast, no characters, no text, no grid, no path. Vertical 3:4.
```

## Feineinstellung

In `sprites.json` unter `tune`, alles freiwillig:

| Wert | Bedeutung | Standard |
|---|---|---|
| `size` | Größe, 0.5 bis 1.25 | 1 |
| `y` | Höhe über dem Boden, negativ = schwebt, z. B. `-0.1` | 0 |
| `shadow` | Breite des Schattens, 0 = keiner | automatisch |

```json
{ "active": ["bat"], "sheets": ["slime"], "tune": { "bat": { "size": 1.1, "y": -0.1 } } }
```
