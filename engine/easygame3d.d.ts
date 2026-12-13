// Erklärungen zu allen EasyGame-3D-Befehlen. Dein Editor (VS Code, WebStorm, CodeX …) zeigt sie beim Tippen und beim Drüberfahren an.
//
// So funktioniert 3D:  x = links/rechts,  y = Höhe über dem Boden (0 = steht auf dem Boden),  z = vorne/hinten (kleiner = weiter weg).
// Maße sind in Metern: ein Würfel ist 1 × 1 × 1 groß, eine Figur springt mit jump(8) etwa 1,5 m hoch.

/** Ein Ding in der 3D-Welt: Würfel, Kugel, Zylinder, Kegel, Sprite oder Modell. */
interface Thing3D {
  /** Position links/rechts (größer = weiter rechts). */
  x: number;
  /** Höhe der Unterkante über dem Boden. `0` = steht auf dem Boden. */
  y: number;
  /** Position vorne/hinten (kleiner = weiter weg von der Startkamera). */
  z: number;
  /** Breite (links–rechts) in Metern. */
  width: number;
  /** Höhe in Metern. */
  height: number;
  /** Tiefe (vorne–hinten) in Metern. */
  depth: number;
  /** Setzt Breite, Höhe und Tiefe gleichzeitig. */
  size: number;
  /** Geschwindigkeit nach rechts (Meter pro Sekunde, negativ = nach links). */
  vx: number;
  /** Geschwindigkeit nach oben (Meter pro Sekunde, negativ = nach unten). */
  vy: number;
  /** Geschwindigkeit nach vorne zur Kamera (Meter pro Sekunde, negativ = weg). */
  vz: number;
  /** Schwerkraft: wie stark das Ding fällt, z. B. `25`. 0 = schwebt. */
  gravity: number;
  /** Bremst auf dem Boden ab, z. B. `5`. */
  friction: number;
  /** Wie stark es von Wänden abprallt: 0 = gar nicht, 1 = voll. */
  bounce: number;
  /** `true` = fest wie eine Wand oder ein Boden. Andere Dinge können nicht hindurch. */
  solid: boolean;
  /** Ein Name für eine Gruppe, z. B. `"coin"` oder `"enemy"`. Wird für `onHit` und `touches` benutzt. */
  tag: string;
  /** Farbe, z. B. `"red"`, `"#ff8800"`. */
  color: string;
  /** Drehung um die senkrechte Achse in Grad (größer = nach links drehen). Bestimmt, wohin `forward` geht. */
  turn: number;
  /** Nach vorne/hinten kippen in Grad. */
  tilt: number;
  /** Zur Seite rollen in Grad. */
  roll: number;
  /** Durchsichtigkeit: 1 = normal, 0 = unsichtbar. */
  opacity: number;
  /** `false` = wird nicht gezeichnet. */
  visible: boolean;
  /** Nur bei Sprites: spiegelt das Bild. */
  flipX: boolean;
  /** Steht das Ding gerade auf etwas Festem? (nur lesen) */
  readonly onGround: boolean;
  /** Platz für eigene Werte, z. B. `enemy.data.leben = 3`. */
  data: any;
  /** Wurde das Ding schon mit destroy() entfernt? (nur lesen) */
  readonly destroyed: boolean;
  /** Linker Rand. */ readonly left: number;
  /** Rechter Rand. */ readonly right: number;
  /** Unterkante (= y). */ readonly bottom: number;
  /** Oberkante (y + height). */ readonly top: number;
  /** Vorderer Rand (zur Kamera hin). */ readonly front: number;
  /** Hinterer Rand. */ readonly back: number;
  /** Mitte in der Höhe. */ readonly centerY: number;

  /** Entfernt das Ding aus dem Spiel. */
  destroy(): void;
  /**
   * Berührt dieses Ding gerade etwas?
   * @param other ein anderes Ding oder ein Tag wie `"enemy"`
   * @example if (player.touches("lava")) go("gameover")
   */
  touches(other: Thing3D | string): boolean;
  /**
   * Wird einmal aufgerufen, wenn dieses Ding etwas mit diesem Tag (oder genau dieses Ding) berührt.
   * @example player.onHit("coin", (coin) => { coin.destroy(); score++ })
   */
  onHit(tag: string | Thing3D, action: (other: Thing3D, self: Thing3D) => void): Thing3D;
  /**
   * Wird aufgerufen, wenn man das Ding mit der Maus anklickt.
   * @example kiste.onClick(() => kiste.destroy())
   */
  onClick(action: (self: Thing3D) => void): Thing3D;
  /**
   * Springen – klappt nur, wenn das Ding auf etwas steht (braucht `gravity`).
   * @param power Sprungkraft, z. B. `8`
   * @returns `true`, wenn gesprungen wurde
   */
  jump(power?: number): boolean;
  /**
   * Bewegt das Ding in die Richtung, in die es schaut (siehe `turn`). Negativ = rückwärts.
   * @example if (key("w")) player.forward(6 * dt)
   */
  forward(distance: number): void;
  /**
   * Bewegt das Ding zur Seite, von ihm aus gesehen. Positiv = nach rechts, negativ = nach links.
   * @example if (key("d")) player.sideways(6 * dt)
   */
  sideways(distance: number): void;
  /**
   * Dreht das Ding so, dass es ein anderes Ding anschaut (nur `turn`).
   * @example enemy.lookAt(player)
   */
  lookAt(target: Thing3D | { x: number; z: number }): void;
  /** Bewegt sich mit dieser Geschwindigkeit auf ein anderes Ding zu (setzt vx und vz, ohne Schwerkraft auch vy). */
  moveTowards(target: Thing3D, speed: number): void;
  /** Abstand zu einem anderen Ding in Metern. */
  distanceTo(other: Thing3D): number;
  /** Springt sofort an diese Stelle (z. B. zum Neustart). */
  moveTo(x: number, y: number, z: number): void;
  /** Blinkt für ein paar Sekunden (z. B. nach einem Treffer). */
  blink(seconds?: number): void;
  /**
   * Nur bei Modellen: spielt eine Animation aus der .glb-Datei ab, z. B. `"Run"` oder `"Idle"`.
   * Ohne Namen die erste Animation.
   * @example figur.play("Run")
   */
  play(name?: string, options?: { loop?: boolean; speed?: number }): void;
  /** Nur bei Modellen: wird aufgerufen, sobald die Datei geladen ist (dann stimmen width/height/depth). */
  onLoad(action: (self: Thing3D) => void): Thing3D;
}

/** Einstellungen beim Erstellen eines Dings – alles, was du nicht angibst, hat einen Standardwert. */
interface Thing3DOptions {
  /** Position links/rechts. */ x?: number;
  /** Höhe der Unterkante über dem Boden (0 = auf dem Boden). */ y?: number;
  /** Position vorne/hinten. */ z?: number;
  /** Breite, Höhe und Tiefe auf einmal (Standard 1). */ size?: number;
  /** Breite. */ width?: number;
  /** Höhe. */ height?: number;
  /** Tiefe. */ depth?: number;
  /** Geschwindigkeit nach rechts (m/s). */ vx?: number;
  /** Geschwindigkeit nach oben (m/s). */ vy?: number;
  /** Geschwindigkeit nach vorne (m/s). */ vz?: number;
  /** Schwerkraft, z. B. `25`. */ gravity?: number;
  /** Bremsen auf dem Boden, z. B. `5`. */ friction?: number;
  /** Abprallen: 0 bis 1. */ bounce?: number;
  /** Fest wie eine Wand/ein Boden. */ solid?: boolean;
  /** Gruppen-Name, z. B. `"enemy"`. */ tag?: string;
  /** Farbe, z. B. `"tomato"` oder `"#3a7"`. */ color?: string;
  /** Bild auf der Oberfläche, z. B. `"bilder/holz.png"` (braucht einen Server, siehe Anleitung). */ texture?: string;
  /** Wie oft sich das Bild wiederholt, z. B. `4`. */ textureRepeat?: number;
  /** Drehung in Grad (größer = nach links). */ turn?: number;
  /** Kippen in Grad. */ tilt?: number;
  /** Rollen in Grad. */ roll?: number;
  /** Durchsichtigkeit 0–1. */ opacity?: number;
  /** Sichtbar. */ visible?: boolean;
  /** Eigene Werte. */ data?: any;
}

interface GroundOptions extends Thing3DOptions {
  /** Kantenlänge des quadratischen Bodens (Standard 60). */ size?: number;
  /** `false` = ohne Kästchen-Muster. */ grid?: boolean;
}

interface ModelOptions extends Thing3DOptions {
  /** Größe: die längste Seite des Modells wird so lang. */ size?: number;
  /** Höhe des Modells (die anderen Maße passen sich an). */ height?: number;
  /** Vergrößerung, wenn weder size noch height angegeben ist (Standard 1 = Originalgröße). */ scale?: number;
}

interface Text3DOptions {
  /** Position von links in Pixeln (0 bis WIDTH). */ x?: number;
  /** Position von oben in Pixeln (0 bis HEIGHT). */ y?: number;
  /** Schriftgröße (Standard 24). */ size?: number;
  /** Farbe (Standard weiß). */ color?: string;
  /** Ausrichtung: bei "center" ist x die Mitte des Textes, bei "right" der rechte Rand. */ align?: 'left' | 'center' | 'right';
  /** Fett (Standard true). */ bold?: boolean;
  /** Farbe des Rands, oder `false` für keinen Rand. */ outline?: string | false;
  /** Schriftart, z. B. `"monospace"`. */ font?: string;
  /** Durchsichtigkeit 0–1. */ opacity?: number;
  /** Sichtbar. */ visible?: boolean;
  /** Reihenfolge (höher = vorne). */ z?: number;
}

/** Ein Text auf dem Bildschirm (liegt über der 3D-Welt). */
interface Text3D extends Required<Omit<Text3DOptions, 'outline' | 'font'>> {
  /** Der Text – ein String oder eine Funktion, die den Text liefert. */
  content: string | (() => any);
  /** Entfernt den Text. */
  destroy(): void;
}

interface Game3DOptions {
  /** Breite des Bildes in Pixeln (Standard 800) – bestimmt das Seitenverhältnis und die Text-Koordinaten. */ width?: number;
  /** Höhe des Bildes in Pixeln (Standard 450). */ height?: number;
  /** Himmelsfarbe, z. B. `"skyblue"` oder `"#223"`. */ background?: string;
  /** Nebel: `true` oder eine Entfernung in Metern, ab der alles im Nebel verschwindet, z. B. `60`. */ fog?: boolean | number;
  /** Helligkeit: 1 = normal, 0.5 = dämmrig, 1.5 = hell. */ light?: number;
  /** `false` = keine Schatten (schneller auf alten Computern). */ shadows?: boolean;
  /** `true` = eigene Pixel-Bilder bleiben scharf (Minecraft-Look). */ pixelArt?: boolean;
  /** Titel des Fensters. */ title?: string;
}

/** Tastennamen für key(), keyPressed() und onKey(). Buchstaben und Zahlen gehen auch: "a", "w", "1" … */
type KeyName = 'left' | 'right' | 'up' | 'down' | 'space' | 'enter' | 'escape' | 'shift' | 'control' | 'alt' | 'backspace' | 'tab'
  | 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j' | 'k' | 'l' | 'm' | 'n' | 'o' | 'p' | 'q' | 'r' | 's' | 't' | 'u' | 'v' | 'w' | 'x' | 'y' | 'z'
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | (string & {});

/** Eingebaute Sounds – ganz ohne Dateien. Oder eine eigene Datei wie `"sounds/boom.mp3"`. */
type SoundName = 'coin' | 'jump' | 'hit' | 'explosion' | 'powerup' | 'click' | 'lose' | 'win' | 'laser' | (string & {});

/**
 * Startet das 3D-Spiel und legt Himmel, Nebel und Licht fest. Steht ganz oben in spiel.js.
 * @example game({ background: "skyblue", fog: 80 })
 */
declare function game(options?: Game3DOptions): void;

/**
 * Ein Würfel bzw. Quader – für Mauern, Kisten, Plattformen und Spielfiguren.
 * @example cube({ x: 2, size: 1, color: "orange" })
 * @example cube({ x: 0, z: -5, width: 10, height: 3, depth: 1, color: "gray", solid: true }) // Mauer
 */
declare function cube(options?: Thing3DOptions): Thing3D;

/**
 * Eine Kugel.
 * @example sphere({ y: 3, size: 1, color: "red", gravity: 20, bounce: 0.7 })
 */
declare function sphere(options?: Thing3DOptions): Thing3D;

/**
 * Ein Zylinder (Säule, Baumstamm, Münze …).
 * @example cylinder({ width: 0.5, depth: 0.5, height: 3, color: "sienna" })
 */
declare function cylinder(options?: Thing3DOptions): Thing3D;

/**
 * Ein Kegel (Baumkrone, Hütchen, Dach …).
 * @example cone({ y: 2, size: 2, color: "forestgreen" })
 */
declare function cone(options?: Thing3DOptions): Thing3D;

/**
 * Ein flaches Bild aus einem Emoji (oder einer Bilddatei), das immer zur Kamera schaut.
 * @param look ein Emoji wie `"⭐"` oder eine Bilddatei wie `"bilder/baum.png"`
 * @example sprite("🌳", { x: 4, size: 3 })
 */
declare function sprite(look: string, options?: Thing3DOptions): Thing3D;

/**
 * Lädt ein 3D-Modell aus einer .glb- oder .gltf-Datei (z. B. von kenney.nl). Braucht einen Server – siehe Anleitung.
 * @example const auto = model("modelle/auto.glb", { size: 3 })
 */
declare function model(file: string, options?: ModelOptions): Thing3D;

/**
 * Ein fester Boden mit Kästchen-Muster. Seine Oberfläche liegt bei y = 0.
 * @example ground({ size: 60, color: "green" })
 */
declare function ground(options?: GroundOptions): Thing3D;

/**
 * Text auf dem Bildschirm (über der 3D-Welt), z. B. für Punkte und Leben. Mit einer Funktion wird er ständig aktualisiert.
 * @example text(() => "Punkte: " + score, { x: 16, y: 16 })
 */
declare function text(content: string | (() => any), options?: Text3DOptions): Text3D;

/**
 * Baut ein Level aus Textzeilen – von oben gesehen. Jedes Zeichen ist ein Feld, Leerzeichen sind leer.
 * Würfel ohne eigene Größe füllen ihr Feld aus. Zeile = z (nach unten = näher), Spalte = x.
 * @param rows die Zeilen des Levels
 * @param legend was jedes Zeichen bedeutet: eine Funktion, die ein Ding erstellt (bekommt den Platz `{ x, z, tile, row, column }`)
 * @param options `tile` = Größe eines Feldes in Metern (Standard 2)
 * @example
 * level([
 *   "#####",
 *   "#  *#",
 *   "#####",
 * ], {
 *   "#": () => cube({ color: "gray", solid: true }),
 *   "*": () => sprite("⭐", { tag: "star" }),
 * })
 */
declare function level(rows: string[], legend: { [char: string]: (place: { x: number; z: number; tile: number; row: number; column: number }) => Thing3D | void }, options?: { tile?: number }): Thing3D[];

/**
 * Alle Dinge mit diesem Tag (oder alle Dinge überhaupt).
 * @example for (const e of all("enemy")) e.moveTowards(player, 3)
 */
declare function all(tag?: string): Thing3D[];

/**
 * Wird die Taste gerade gedrückt gehalten? Gut für Laufen.
 * @example if (key("w")) player.forward(6 * dt)
 */
declare function key(name: KeyName): boolean;

/**
 * Wurde die Taste gerade eben (in diesem Moment) gedrückt? Gut für Springen oder Schießen.
 * @example if (keyPressed("space")) player.jump(8)
 */
declare function keyPressed(name: KeyName): boolean;

/**
 * Führt etwas aus, sobald eine Taste gedrückt wird. `"any"` = jede Taste.
 * @example onKey("enter", () => go("game"))
 */
declare function onKey(name: KeyName | 'any', action: (key: string) => void): void;

/** Die Maus: Position auf dem Bildschirm (`x`, `y` in Pixeln), ob gedrückt (`down`) und ob sie gefangen ist (`locked`, Ego-Perspektive). */
declare const mouse: { readonly x: number; readonly y: number; readonly down: boolean; readonly locked: boolean };

/**
 * Wird bei jedem Mausklick ins Spiel aufgerufen. `thing` ist das angeklickte Ding (oder null).
 * @example onClick((m, thing) => { if (thing) thing.destroy() })
 */
declare function onClick(action: (m: typeof mouse, thing: Thing3D | null) => void): void;

/**
 * Wird ca. 60-mal pro Sekunde aufgerufen – hier kommt die Steuerung und Spiel-Logik hin.
 * @param action bekommt `dt`: die Zeit seit dem letzten Mal in Sekunden. `geschwindigkeit * dt` = gleichmäßige Bewegung.
 * @example onUpdate((dt) => { if (key("left")) player.x -= 6 * dt })
 */
declare function onUpdate(action: (dt: number) => void): void;

/**
 * Wiederholt etwas alle paar Sekunden.
 * @example every(1, () => sphere({ x: random(-5, 5), y: 10, gravity: 20 }))
 */
declare function every(seconds: number, action: () => void): void;

/**
 * Führt etwas einmal nach ein paar Sekunden aus.
 * @example after(3, () => go("menu"))
 */
declare function after(seconds: number, action: () => void): void;

/** Die Kamera: bestimmt, von wo aus du die Welt siehst. */
declare const camera: {
  /** Position der Kamera (links/rechts). */ x: number;
  /** Höhe der Kamera. */ y: number;
  /** Position der Kamera (vorne/hinten). */ z: number;
  /** Ego-Perspektive: Blick nach oben/unten in Grad. */ pitch: number;
  /**
   * Die Kamera fliegt hinter einem Ding her (dritte Person).
   * @param options `distance` = Abstand (Standard 8), `height` = Höhe darüber (Standard 4), `turnWithIt` = dreht sich mit dem Ding mit
   * @example camera.follow(player, { distance: 8, height: 5 })
   */
  follow(thing: Thing3D | null, options?: { distance?: number; height?: number; turnWithIt?: boolean }): void;
  /**
   * Ego-Perspektive: Du siehst durch die Augen des Dings. Klick ins Spiel = mit der Maus umsehen.
   * @param options `mouse: false` = ohne Maus-Steuerung
   * @example camera.firstPerson(player)
   */
  firstPerson(thing: Thing3D | null, options?: { mouse?: boolean }): void;
  /**
   * Stellt die Kamera fest an eine Stelle.
   * @example camera.moveTo(0, 10, 15)
   */
  moveTo(x: number, y: number, z: number): void;
  /**
   * Die feste Kamera schaut auf diesen Punkt (oder dieses Ding).
   * @example camera.lookAt(0, 0, 0)
   */
  lookAt(x: number | Thing3D, y?: number, z?: number): void;
  /** Wackelt kurz – z. B. bei einer Explosion. Stärke in Metern, z. B. `0.3`. */
  shake(power?: number, seconds?: number): void;
};

/**
 * Legt eine Szene an (z. B. Menü, Spiel, Game Over). Die erste Szene startet automatisch.
 * @example scene("menu", () => { text("Drücke Enter", { x: 300, y: 200 }); onKey("enter", () => go("game")) })
 */
declare function scene(name: string, build: (data?: any) => void): void;

/**
 * Wechselt zu einer Szene. Alles aus der alten Szene wird entfernt, die Kamera zurückgesetzt.
 * @param data optional: Werte, die die neue Szene bekommt, z. B. die Punkte
 * @example go("gameover", { score })
 */
declare function go(name: string, data?: any): void;

/** Zufallszahl zwischen min und max (mit Kommastellen). @example random(-10, 10) */
declare function random(min?: number, max?: number): number;
/** Ganze Zufallszahl von min bis max (beide möglich). @example randomInt(1, 6) // Würfel */
declare function randomInt(min: number, max: number): number;
/** Zufälliges Element aus einer Liste. @example randomItem(["red", "blue", "gold"]) */
declare function randomItem<T>(list: T[]): T;
/** `true` mit dieser Wahrscheinlichkeit in Prozent. @example if (chance(10)) sound("powerup") */
declare function chance(percent: number): boolean;

/** Speichert einen Wert dauerhaft (bleibt nach dem Neustart erhalten). @example save("highscore", score) */
declare function save(name: string, value: any): void;
/** Lädt einen gespeicherten Wert. @example let best = load("highscore", 0) */
declare function load<T = any>(name: string, fallback?: T): T;

/**
 * Spielt einen Sound: eingebaut (`"coin"`, `"jump"`, `"hit"`, `"explosion"`, `"powerup"`, `"click"`, `"lose"`, `"win"`, `"laser"`) oder eine Datei.
 * @example sound("coin")
 */
declare function sound(name: SoundName, volume?: number): void;

/** Spielt Hintergrundmusik in Dauerschleife. `music(null)` stoppt sie. @example music("sounds/musik.mp3") */
declare function music(file: string | null, volume?: number): void;

/** Sekunden seit Spielstart. */
declare const time: number;
/** Breite des Bildes in Pixeln (für Text-Positionen). */
declare const WIDTH: number;
/** Höhe des Bildes in Pixeln (für Text-Positionen). */
declare const HEIGHT: number;
