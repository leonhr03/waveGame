# first3Dgame

Ein 3D-Spiel, gemacht mit CodeX und EasyGame 3D.

- **▶ Spiel starten** öffnet das Spielfenster. Nach jedem Speichern (⌘S) startet es neu.
- Dein Code steht in `spiel.js`. Tippe einfach los – CodeX zeigt dir alle Befehle mit Erklärung.
- Eigene Bilder in `bilder/`, 3D-Modelle (.glb) in `modelle/`, Sounds in `sounds/`.
- Fehler zeigt CodeX rot im Code an, und unten im Spielfenster steht, was falsch ist.

## Spielidee

Kämpf dich durch einen Dungeon aus 7 Räumen – mal tropisch mit Palmen und Wasserfällen, mal Kerker mit Fackeln und Zellen.
In jedem Raum gehen die Gitter zu, bis alle Zombies besiegt sind. Danach gibt es ein Herz und manchmal eine Truhe mit
einer neuen Waffe (Großschwert, Giftklinge, Feuerklinge). Im letzten Raum wartet der Mutanten-Zombie mit Bossleiste.

- `dungeon.js` baut die Räume, Gänge und die Deko.
- `spiel.js` enthält Kampf, Waffen, Boss und die Szenen (Start, Spiel, Game Over, Sieg).

## Steuerung

| | Computer | Handy |
| --- | --- | --- |
| Laufen | W A S D | Joystick links (Daumen hinlegen und ziehen) |
| Umsehen | Maus (ins Spiel klicken) | rechts wischen |
| Schlagen | Klick / Enter | ⚔️-Knopf (halten = weiterschlagen) oder rechts kurz tippen |
| Springen | Leertaste | ⤒-Knopf |
| Sprinten | Shift gedrückt halten | 🏃-Knopf (an/aus, geht aus, wenn du den Joystick loslässt) |

Die Handy-Steuerung und das Fadenkreuz stehen in `handy.js`. Quer halten spielt sich am besten.

So funktioniert 3D: **x** = links/rechts, **y** = Höhe über dem Boden (0 = steht auf dem Boden), **z** = vorne/hinten. Maße sind in Metern.

## Die wichtigsten Befehle

| Befehl | Was er macht |
| --- | --- |
| `game({ background: "skyblue", fog: 80 })` | Himmel, Nebel und Licht festlegen |
| `ground({ size: 60 })` | fester Boden (Oberfläche bei y = 0) |
| `cube({ x: 2, size: 1, color: "orange" })` | Würfel – auch `sphere`, `cylinder`, `cone` |
| `sprite("⭐", { x: 3, y: 1 })` | flaches Emoji-Bild, das zur Kamera schaut |
| `model("modelle/auto.glb", { size: 3 })` | eigenes 3D-Modell laden |
| `level([...], { "#": () => cube({ solid: true }) })` | Level von oben gesehen aus Textzeilen |
| `camera.follow(player)` / `camera.firstPerson(player)` | Kamera hinter der Figur / Ego-Perspektive |
| `player.forward(6 * dt)`, `player.turn += 90 * dt` | in Blickrichtung laufen / drehen |
| `player.jump(8)` | springen (braucht `gravity`) |
| `player.onHit("star", (s) => s.destroy())` | wenn zwei Dinge sich berühren |
| `text(() => "Punkte: " + score, { x: 16, y: 12 })` | Text auf dem Bildschirm |
| `scene("menu", () => ...)` / `go("game")` | Szenen (Menü, Spiel, Game Over) |
| `sound("coin")` | Sound ohne Datei: coin, jump, hit, explosion, powerup, click, lose, win, laser |
| `save("best", score)` / `load("best", 0)` | Werte dauerhaft speichern |

## Teilen

Der Projektordner ist eine ganz normale Webseite, z. B. über GitHub Pages veröffentlichen.
