// dungeon.js – baut den Dungeon: einzelne Räume (tropisch, Kerker, Boss-Grube), Gänge, Tore, Gitter und Deko.
//
// Aufbau:  Startraum → 5 Kampfräume → Boss-Grube. Die Räume liegen auf einem Raster und
// sind mit Gängen verbunden. Jeder Raum hat ein Thema, das Licht, Himmel und Nebel bestimmt.

const TUER = 3              // Breite der Durchgänge in Metern
const ZELLE = 36            // Abstand der Raum-Mitten
const RAUM_ANZAHL = 7       // Start + 5 Kampfräume + Boss

// Himmel, Nebel und Licht pro Thema
const THEMEN = {
  tropisch: { background: "#8fd4ff", fog: 75, light: 1.15 },
  kerker: { background: "#14141c", fog: 40, light: 0.8 },
  boss: { background: "#1c0d24", fog: 42, light: 0.8 },
}

const STEINE = ["#5a5a62", "#525259", "#62626a", "#4d4d55", "#58585f"]
const BOSS_STEINE = ["#3b2f45", "#43354f", "#352a3e", "#4a3a57"]
const FELSEN = ["#7d6b5a", "#8a7a66", "#6e6458", "#857565", "#77695b"]

// --- kleine Zufalls-Helfer ---
const zahl = (min, max) => random(min, max)
const eins = (liste) => randomItem(liste)
const vielleicht = (prozent) => chance(prozent)
function mischen(liste) {
  const l = [...liste]
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]]
  }
  return l
}

// --- Alles, was gebaut wird, kommt in die Liste des aktuellen Raums (für Ein-/Ausblenden) ---
let animiert = []           // Deko, die sich bewegt (Fackeln, Wasser, Schmetterlinge …)
let bauListe = null
function mach(ding) {
  ding.data.zeigen = ding.visible       // merken, ob es überhaupt sichtbar sein soll
  if (bauListe) bauListe.push(ding)
  return ding
}

// ============================================================
//  Geometrie: Seiten eines Raums
// ============================================================
const GEGEN = { N: "S", S: "N", E: "W", W: "E" }

// Liefert die Linie einer Raumseite. "fest" = Lage der Wand (Mitte), "von/bis" = Länge, "c" = Mitte (Tür)
function seitenGeo(r, seite) {
  const hw = r.w / 2, hd = r.d / 2
  if (seite === "N") return { laengsX: true, fest: r.cz - hd - 0.5, von: r.cx - hw - 1, bis: r.cx + hw + 1, c: r.cx, raus: -1, laenge: r.w }
  if (seite === "S") return { laengsX: true, fest: r.cz + hd + 0.5, von: r.cx - hw - 1, bis: r.cx + hw + 1, c: r.cx, raus: 1, laenge: r.w }
  // Ost/West-Wände enden an den Nord/Süd-Wänden (sonst liegen in den Ecken zwei Wände ineinander und flackern)
  if (seite === "W") return { laengsX: false, fest: r.cx - hw - 0.5, von: r.cz - hd, bis: r.cz + hd, c: r.cz, raus: -1, laenge: r.d }
  return { laengsX: false, fest: r.cx + hw + 0.5, von: r.cz - hd, bis: r.cz + hd, c: r.cz, raus: 1, laenge: r.d }
}
// Punkt auf einer Seite: "entlang" der Wand, "abstand" von der Wandmitte (positiv = nach außen, negativ = in den Raum)
function aufSeite(g, entlang, abstand) {
  const quer = g.fest + g.raus * abstand
  return g.laengsX ? { x: entlang, z: quer } : { x: quer, z: entlang }
}
// Maße eines Quaders, der entlang der Wand liegt
function entlangMasse(g, laenge, dicke) {
  return g.laengsX ? { width: laenge, depth: dicke } : { width: dicke, depth: laenge }
}

// Wo ist die Tür mit dieser Art ("weiter" oder "zurueck")?
function tuerSeite(r, art) {
  return Object.keys(r.tueren).find((s) => r.tueren[s] === art)
}
function tuerPunkt(r, art) {
  const s = tuerSeite(r, art)
  return s ? aufSeite(seitenGeo(r, s), seitenGeo(r, s).c, 0) : { x: r.cx, z: r.cz - 1 }
}

// Zufälliger freier Platz im Raum
function freierPlatz(r, abstand, rand = 2.5) {
  for (let versuch = 0; versuch < 30; versuch++) {
    const x = r.cx + zahl(-r.w / 2 + rand, r.w / 2 - rand)
    const z = r.cz + zahl(-r.d / 2 + rand, r.d / 2 - rand)
    if (r.hindernisse.every((h) => Math.hypot(h.x - x, h.z - z) > h.r + abstand)) return { x, z }
  }
  return null
}
// Zufälliger freier Platz nah an einer Wand
function platzAnWand(r, abstand, vonWand = 1.3) {
  for (let versuch = 0; versuch < 30; versuch++) {
    const g = seitenGeo(r, eins(["N", "S", "E", "W"]))
    const p = aufSeite(g, g.c + zahl(-g.laenge / 2 + 1.5, g.laenge / 2 - 1.5), -0.5 - vonWand)
    if (r.hindernisse.every((h) => Math.hypot(h.x - p.x, h.z - p.z) > h.r + abstand)) return p
  }
  return null
}
const merken = (r, p, radius) => r.hindernisse.push({ x: p.x, z: p.z, r: radius })

// ============================================================
//  Wände, Tore, Gitter
// ============================================================
function steinStueck(g, a, b, hoehe, farben) {
  const laenge = b - a
  const n = Math.max(1, Math.round(laenge / 2.5))
  const s = laenge / n
  for (let i = 0; i < n; i++) {
    mach(cube({ ...aufSeite(g, a + (i + 0.5) * s, 0), ...entlangMasse(g, s, 1),
      height: hoehe + zahl(-0.4, 0.4), color: eins(farben), solid: true }))
  }
  // dunkle Fußleiste (nur innerhalb des Raums; Ost/West etwas höher, damit sich die Ecken nicht überlappen)
  const la = Math.max(a, g.von + (g.laengsX ? 1 : 0)), lb = Math.min(b, g.bis - (g.laengsX ? 1 : 0))
  if (lb > la) mach(cube({ ...aufSeite(g, (la + lb) / 2, -0.55), ...entlangMasse(g, lb - la, 0.2), height: g.laengsX ? 0.4 : 0.43, color: "#2e2e34" }))
}

function felsStueck(g, a, b, hoehe) {
  const laenge = b - a
  // unsichtbare, feste Wand …
  mach(cube({ ...aufSeite(g, (a + b) / 2, 0), ...entlangMasse(g, laenge, 1), height: hoehe, solid: true, visible: false }))
  // … und davor schöne Felsbrocken
  for (let m = a + 1.4; m <= b - 1.4; m += 2.3) {
    mach(sphere({ ...aufSeite(g, m + zahl(-0.3, 0.3), 0.9), y: -0.6, size: zahl(2.6, 3.2), color: eins(FELSEN) }))
    if (vielleicht(70)) {
      mach(sphere({ ...aufSeite(g, m + zahl(-0.6, 0.6), 1.3), y: zahl(1.8, 2.6), size: zahl(2.2, 3), color: eins(FELSEN) }))
    }
    if (vielleicht(30)) {
      mach(sphere({ ...aufSeite(g, m + zahl(-0.6, 0.6), 1.3), y: zahl(4, 4.6), size: zahl(1.2, 1.8), color: eins(["#4f8f3a", "#5a9c41"]) }))
    }
  }
}

function torbogen(g, stil) {
  const farbe = stil === "fels" ? "#6b4a2b" : stil === "boss" ? "#2a2131" : "#45454c"
  for (const seite of [-1, 1]) {
    // Pfosten ragen 5 cm in den Durchgang, damit sie die Wand-Enden sauber verdecken
    mach(cube({ ...aufSeite(g, g.c + seite * (TUER / 2 + 0.35), -0.1), ...entlangMasse(g, 0.8, 1.3), height: 4.4, color: farbe, solid: true }))
  }
  mach(cube({ ...aufSeite(g, g.c, -0.1), ...entlangMasse(g, TUER + 1.6, 1.3), y: 3.5, height: 0.9, color: farbe }))
  if (stil === "fels") {
    mach(sphere({ ...aufSeite(g, g.c + zahl(-1, 1), -0.6), y: 3.6, size: 0.9, color: "#3f8f2f" }))   // Moos am Tor
  }
}

function wand(r, seite, hoehe, stil) {
  const g = seitenGeo(r, seite)
  const stuecke = r.tueren[seite] ? [[g.von, g.c - TUER / 2], [g.c + TUER / 2, g.bis]] : [[g.von, g.bis]]
  for (const [a, b] of stuecke) {
    if (stil === "fels") felsStueck(g, a, b, hoehe)
    else steinStueck(g, a, b, hoehe, stil === "boss" ? BOSS_STEINE : STEINE)
  }
  if (r.tueren[seite]) {
    torbogen(g, stil)
    merken(r, aufSeite(g, g.c, -3), 3.2)          // vor der Tür bleibt alles frei
  }
}

// Gitter vor einer Tür (blockiert den Durchgang, bis der Raum geschafft ist)
function gitterZu(r, seite) {
  if (!seite || r.gitter[seite]) return
  const g = seitenGeo(r, seite)
  const teile = []
  teile.push(cube({ ...aufSeite(g, g.c, 0), ...entlangMasse(g, TUER, 1), height: 5, solid: true, visible: false }))
  for (let i = 0; i < 7; i++) {
    teile.push(cylinder({ ...aufSeite(g, g.c - TUER / 2 + (i + 0.5) * (TUER / 7), 0), width: 0.12, depth: 0.12, height: 3.5, color: "#2b2b30" }))
  }
  teile.push(cube({ ...aufSeite(g, g.c, 0), ...entlangMasse(g, TUER, 0.15), y: 1.6, height: 0.12, color: "#2b2b30" }))
  r.gitter[seite] = teile
}
function gitterAuf(r, seite) {
  if (!seite || !r.gitter[seite]) return
  for (const t of r.gitter[seite]) t.destroy()
  delete r.gitter[seite]
}

// ============================================================
//  Deko-Bausteine
// ============================================================
function fackel(p, y = 2.4) {
  mach(cylinder({ x: p.x, z: p.z, y, width: 0.15, depth: 0.15, height: 0.5, color: "#5a3a1e" }))
  const flamme = mach(sprite("🔥", { x: p.x, z: p.z, y: y + 0.4, size: 0.6 }))
  animiert.push({ ding: flamme, art: "flamme", basis: 0.6, takt: zahl(0, 10) })
}

function fackelnAnWand(r, seite) {
  const g = seitenGeo(r, seite)
  for (const f of [-0.3, 0.3]) fackel(aufSeite(g, g.c + f * g.laenge, -0.75))
}

function saeule(r, p, kaputt = false) {
  const h = kaputt ? zahl(1.5, 3.5) : 4.6
  mach(cube({ x: p.x, z: p.z, width: 1.6, depth: 1.6, height: 0.5, color: "#3f3f46" }))
  mach(cylinder({ x: p.x, z: p.z, y: 0.5, width: 1.1, depth: 1.1, height: h - 0.5, color: "#6b6b73", solid: true }))
  if (!kaputt) mach(cube({ x: p.x, z: p.z, y: h, width: 1.6, depth: 1.6, height: 0.4, color: "#3f3f46" }))
  merken(r, p, 1.4)
}

function fass(r, p) {
  mach(cylinder({ x: p.x, z: p.z, width: 0.9, depth: 0.9, height: 1.1, color: "#7a4b25", solid: true }))
  mach(cylinder({ x: p.x, z: p.z, y: 0.2, width: 0.95, depth: 0.95, height: 0.08, color: "#333" }))
  mach(cylinder({ x: p.x, z: p.z, y: 0.85, width: 0.95, depth: 0.95, height: 0.08, color: "#333" }))
  merken(r, p, 0.8)
}

function kiste(r, p) {
  const s = zahl(0.8, 1.1)
  mach(cube({ x: p.x, z: p.z, size: s, turn: zahl(0, 90), color: "#8b5a2b", solid: true }))
  if (vielleicht(40)) mach(cube({ x: p.x, z: p.z, y: s, size: s * 0.7, turn: zahl(0, 90), color: "#9c6a35" }))
  merken(r, p, 0.9)
}

function kette(p, oben) {
  mach(cylinder({ x: p.x, z: p.z, y: oben - 2, width: 0.07, depth: 0.07, height: 2, color: "#222" }))
  mach(cylinder({ x: p.x, z: p.z, y: oben - 2.2, width: 0.3, depth: 0.3, height: 0.2, color: "#222" }))
}

// Eine Gefängniszelle an einer Wand
function zelle(r, seite) {
  const g = seitenGeo(r, seite)
  const tiefe = 2.6
  for (let i = 0; i <= 12; i++) {
    mach(cylinder({ ...aufSeite(g, g.c - 3 + i * 0.5, -0.5 - tiefe), width: 0.1, depth: 0.1, height: 3.4, color: "#2b2b30" }))
  }
  mach(cube({ ...aufSeite(g, g.c, -0.5 - tiefe), ...entlangMasse(g, 6.2, 0.15), y: 3.3, height: 0.15, color: "#2b2b30" }))
  mach(cube({ ...aufSeite(g, g.c, -0.5 - tiefe), ...entlangMasse(g, 6.2, 0.5), height: 3.4, solid: true, visible: false }))
  for (const s of [-1, 1]) {   // Seitenwände
    mach(cube({ ...aufSeite(g, g.c + s * 3.25, -0.5 - tiefe / 2), ...entlangMasse(g, 0.5, tiefe), height: 3.6, color: eins(STEINE), solid: true }))
  }
  mach(sprite("💀", { ...aufSeite(g, g.c + zahl(-2, 2), -1.4), size: 0.6 }))
  mach(sprite("🦴", { ...aufSeite(g, g.c + zahl(-2, 2), -1.6), size: 0.45 }))
  kette(aufSeite(g, g.c - 1.5, -0.75), 4.2)
  kette(aufSeite(g, g.c + 1.5, -0.75), 4.2)
  merken(r, aufSeite(g, g.c, -2), 3.8)
}

function palme(r, p) {
  const h = zahl(4.5, 6.5)
  const kipp = zahl(0, Math.PI * 2), stark = zahl(0.2, 0.5)
  let x = p.x, z = p.z
  for (let i = 0; i < 3; i++) {   // leicht gebogener Stamm aus drei Stücken
    mach(cylinder({ x, z, y: (h / 3) * i, width: 0.5 - i * 0.07, depth: 0.5 - i * 0.07, height: h / 3 + 0.1,
      color: i % 2 ? "#8b6b3d" : "#7d5f35", solid: i === 0 }))
    x += Math.cos(kipp) * stark * (i + 1) * 0.4
    z += Math.sin(kipp) * stark * (i + 1) * 0.4
  }
  for (let i = 0; i < 7; i++) {   // Palmwedel
    const w = (i / 7) * 360 + zahl(-10, 10)
    const rad = (w * Math.PI) / 180
    mach(sphere({ x: x + Math.cos(rad) * 1.4, z: z - Math.sin(rad) * 1.4, y: h - 0.2 - zahl(0, 0.3),
      width: 3, height: 0.22, depth: 0.8, turn: w, color: eins(["#2f8f3a", "#3aa045", "#2a7d33"]) }))
  }
  for (let i = 0; i < 3; i++) {
    mach(sphere({ x: x + zahl(-0.3, 0.3), z: z + zahl(-0.3, 0.3), y: h - 0.6, size: 0.35, color: "#5a3a1a" }))
  }
  merken(r, p, 1.3)
}

function bambus(r, p) {
  for (let i = 0; i < 5; i++) {
    const h = zahl(3, 5.5)
    mach(cylinder({ x: p.x + zahl(-0.6, 0.6), z: p.z + zahl(-0.6, 0.6), width: 0.14, depth: 0.14, height: h,
      color: eins(["#7fae3c", "#8fbf45", "#6f9e34"]) }))
  }
  merken(r, p, 1)
}

function wasserfall(r, seite) {
  const g = seitenGeo(r, seite)
  // höherer Felsen hinter dem Wasserfall
  for (const s of [-2.2, 0, 2.2]) {
    mach(sphere({ ...aufSeite(g, g.c + s, 1.2), y: zahl(4.2, 5), size: zahl(2.6, 3.2), color: eins(FELSEN) }))
  }
  // das fallende Wasser
  mach(cube({ ...aufSeite(g, g.c, -0.9), ...entlangMasse(g, 3.2, 0.3), height: 6.8, color: "#cdeeff", opacity: 0.75 }))
  mach(cube({ ...aufSeite(g, g.c, -1.2), ...entlangMasse(g, 2.2, 0.1), height: 6.8, color: "#ffffff", opacity: 0.35 }))
  // Becken mit Steinrand
  const becken = aufSeite(g, g.c, -3.2)
  mach(cylinder({ ...becken, y: 0, ...entlangMasse(g, 7.5, 5), height: 0.09, color: "#2f9bd6", opacity: 0.9 }))
  mach(cylinder({ ...becken, y: 0, ...entlangMasse(g, 8.5, 6), height: 0.07, color: "#8a8478" }))
  for (let i = 0; i < 8; i++) {
    const w = (i / 8) * Math.PI * 2
    const versatz = g.laengsX ? { x: Math.cos(w) * 4.2, z: Math.sin(w) * 2.9 } : { x: Math.cos(w) * 2.9, z: Math.sin(w) * 4.2 }
    if (Math.abs(Math.sin(w)) > 0.9 && Math.sin(w) * g.raus > 0) continue   // zur Wand hin keine Steine
    mach(sphere({ x: becken.x + versatz.x, z: becken.z + versatz.z, y: -0.2, size: zahl(0.6, 1), color: eins(["#8a8a8a", "#7b7f85"]) }))
  }
  // Schaum
  for (const s of [-1, 0, 1]) {
    const p = aufSeite(g, g.c + s, -1.3)
    animiert.push({ ding: mach(sphere({ ...p, y: -0.3, size: zahl(0.8, 1.1), color: "#ffffff", opacity: 0.85 })), art: "schaum", takt: zahl(0, 10) })
  }
  // fallende Tropfen
  for (let i = 0; i < 12; i++) {
    const p = aufSeite(g, g.c + zahl(-1.5, 1.5), -1.1)
    animiert.push({ ding: mach(cube({ ...p, y: zahl(0, 6.5), size: 0.12, color: "#ffffff", opacity: 0.8 })), art: "tropfen" })
  }
  merken(r, becken, 4.2)
}

function schmetterling(r) {
  const p = freierPlatz(r, 0, 3) || { x: r.cx, z: r.cz }
  animiert.push({ ding: mach(sprite("🦋", { x: p.x, z: p.z, y: 1.5, size: 0.4 })), art: "flattern", x0: p.x, z0: p.z, takt: zahl(0, 10) })
}

// Jeder Fleck bekommt eine eigene Höhe – liegen zwei Flächen genau übereinander, flackern sie
let fleckHoehe = 0
function bodenFleck(p, b, t, farbe) {
  fleckHoehe = (fleckHoehe + 1) % 25
  mach(cylinder({ x: p.x, z: p.z, y: 0, width: b, depth: t, height: 0.008 + fleckHoehe * 0.002, color: farbe }))
}

// ============================================================
//  Räume
// ============================================================
function steinBoden(r, farben) {
  const nx = Math.max(1, Math.round(r.w / 4)), nz = Math.max(1, Math.round(r.d / 4))
  const bx = r.w / nx, bz = r.d / nz
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      mach(cube({ x: r.cx - r.w / 2 + (i + 0.5) * bx, z: r.cz - r.d / 2 + (j + 0.5) * bz, y: -0.2,
        width: bx - 0.06, depth: bz - 0.06, height: 0.2, color: eins(farben) }))
    }
  }
  mach(cube({ x: r.cx, z: r.cz, y: -0.25, width: r.w + 2, depth: r.d + 2, height: 0.2, color: "#202024" }))   // Fugen
}

function freieSeiten(r) {
  return mischen(["N", "S", "E", "W"].filter((s) => !r.tueren[s]))
}

function kerkerRaum(r) {
  steinBoden(r, ["#4a4a52", "#525259", "#45454c", "#56565e"])
  for (const s of ["N", "S", "E", "W"]) wand(r, s, 5, "stein")
  for (const s of ["N", "S", "E", "W"]) fackelnAnWand(r, s)

  // Säulen in den Ecken
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    saeule(r, { x: r.cx + sx * (r.w / 2 - 3.5), z: r.cz + sz * (r.d / 2 - 3.5) }, vielleicht(25))
  }
  const frei = freieSeiten(r)
  if (frei.length && r.w >= 16) zelle(r, frei[0])

  for (let i = 0, n = Math.floor(zahl(2, 5)); i < n; i++) {
    const p = platzAnWand(r, 1)
    if (p) (vielleicht(50) ? fass : kiste)(r, p)
  }
  for (let i = 0; i < 4; i++) {
    const p = freierPlatz(r, 0.5, 2)
    if (p) bodenFleck(p, zahl(1, 2.5), zahl(1, 2), eins(["#3d5a2e", "#1f2a3a", "#34492a"]))   // Moos und Pfützen
  }
  for (let i = 0; i < 5; i++) {
    const p = freierPlatz(r, 0.3, 1.5)
    if (p) mach(sprite(eins(["🦴", "💀", "🦴"]), { x: p.x, z: p.z, size: 0.4 }))
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // Spinnweben in den Ecken
    if (vielleicht(60)) mach(sprite("🕸️", { x: r.cx + sx * (r.w / 2 - 0.6), z: r.cz + sz * (r.d / 2 - 0.6), y: 3.2, size: 1.6 }))
  }
}

function tropenRaum(r) {
  mach(cube({ x: r.cx, z: r.cz, y: -0.2, width: r.w + 2, depth: r.d + 2, height: 0.2, color: "#4f9a3c" }))
  for (let i = 0; i < 4; i++) {
    const p = freierPlatz(r, 0, 2)
    if (p) bodenFleck(p, zahl(3, 6), zahl(3, 6), eins(["#5aa845", "#468c35", "#d8c38a"]))
  }
  for (const s of ["N", "S", "E", "W"]) wand(r, s, 5.5, "fels")

  const frei = freieSeiten(r)
  if (frei.length) wasserfall(r, frei[0])

  for (let i = 0, n = Math.floor(zahl(3, 6)); i < n; i++) {
    const p = freierPlatz(r, 1.5, 3)
    if (p) palme(r, p)
  }
  for (let i = 0, n = Math.floor(zahl(1, 3)); i < n; i++) {
    const p = platzAnWand(r, 1, 1.5)
    if (p) bambus(r, p)
  }
  for (let i = 0, n = Math.floor(zahl(1, 3)); i < n; i++) {
    const p = freierPlatz(r, 1, 3)
    if (p) {
      const b = zahl(1.5, 2.4)
      mach(sphere({ x: p.x, z: p.z, y: -0.3, width: b, depth: b * 0.9, height: b * 0.7, color: eins(FELSEN), solid: true }))
      merken(r, p, b / 2 + 0.3)
    }
  }
  for (let i = 0; i < 6; i++) {
    const p = platzAnWand(r, 0.5, 1.6)
    if (p) mach(sphere({ x: p.x, z: p.z, y: -0.2, size: zahl(0.9, 1.6), color: eins(["#3d7a2f", "#4b8b35", "#2f6b2a"]) }))
  }
  for (let i = 0; i < 9; i++) {
    const p = freierPlatz(r, 0.2, 1.5)
    if (p) mach(sprite(eins(["🌺", "🌼", "🌸", "🌺"]), { x: p.x, z: p.z, size: 0.45 }))
  }
  schmetterling(r)
  schmetterling(r)
}

function bossRaum(r) {
  steinBoden(r, ["#2c2533", "#352c3d", "#2a2230", "#3a3042"])
  for (const s of ["N", "S", "E", "W"]) wand(r, s, 6, "boss")
  for (const s of ["N", "S", "E", "W"]) fackelnAnWand(r, s)

  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    saeule(r, { x: r.cx + sx * (r.w / 2 - 4), z: r.cz + sz * (r.d / 2 - 4) }, vielleicht(50))
  }
  // giftige Pfützen mit Blasen
  for (let i = 0; i < 3; i++) {
    const p = freierPlatz(r, 2, 5)
    if (!p) continue
    const b = zahl(3, 5)
    mach(cylinder({ x: p.x, z: p.z, y: 0, width: b + 0.6, depth: b * 0.8 + 0.6, height: 0.07, color: "#1d2a14" }))
    mach(cylinder({ x: p.x, z: p.z, y: 0, width: b, depth: b * 0.8, height: 0.09, color: "#59ff3a", opacity: 0.8 }))
    for (let j = 0; j < 3; j++) {
      animiert.push({ ding: mach(sphere({ x: p.x + zahl(-b / 3, b / 3), z: p.z + zahl(-b / 4, b / 4), y: -0.3, size: zahl(0.3, 0.6), color: "#9dff7a" })),
        art: "schaum", takt: zahl(0, 10) })
    }
    merken(r, p, b / 2)
  }
  // lila Kristalle an den Wänden
  for (let i = 0; i < 7; i++) {
    const p = platzAnWand(r, 1, 1.2)
    if (!p) continue
    for (let j = 0; j < 3; j++) {
      const h = zahl(1.2, 3)
      mach(cone({ x: p.x + zahl(-0.5, 0.5), z: p.z + zahl(-0.5, 0.5), width: h * 0.35, depth: h * 0.35, height: h,
        tilt: zahl(-20, 20), roll: zahl(-20, 20), color: eins(["#9b4dff", "#c18bff", "#7a2fd6"]) }))
    }
    merken(r, p, 1.2)
  }
  for (let i = 0; i < 10; i++) {
    const p = freierPlatz(r, 0.3, 1.5)
    if (p) mach(sprite(eins(["🦴", "💀", "🦴", "🦴"]), { x: p.x, z: p.z, size: zahl(0.35, 0.6) }))
  }
  for (const s of ["N", "S", "E", "W"]) {
    const g = seitenGeo(r, s)
    for (const f of [-0.15, 0.15]) kette(aufSeite(g, g.c + f * g.laenge, -0.75), 5.8)
  }
}

// Baut einen Raum je nach Thema
function raumBauen(r) {
  bauListe = r.dinge
  merken(r, { x: r.cx, z: r.cz }, 2.5)     // Mitte frei lassen
  if (r.thema === "tropisch") tropenRaum(r)
  else if (r.thema === "boss") bossRaum(r)
  else kerkerRaum(r)
  bauListe = null
}

// Gang zwischen zwei Räumen
function gangBauen(a, b, seite) {
  const liste = []
  bauListe = liste
  const ga = seitenGeo(a, seite), gb = seitenGeo(b, GEGEN[seite])
  const start = Math.min(ga.fest, gb.fest), ende = Math.max(ga.fest, gb.fest)
  const mitte = (start + ende) / 2, laenge = ende - start
  const quer = ga.c
  const P = (entlang, versatz) => (ga.laengsX ? { x: quer + versatz, z: entlang } : { x: entlang, z: quer + versatz })
  const M = (lang, breit) => (ga.laengsX ? { width: breit, depth: lang } : { width: lang, depth: breit })

  // Boden 2 cm tiefer als die Raumböden (sonst flackert es in der Tür)
  mach(cube({ ...P(mitte, 0), ...M(laenge + 1, TUER), y: -0.22, height: 0.2, color: "#3e3e45" }))
  // Wände erst ab der Außenseite der Raumwände (sonst stecken sie ineinander)
  const wa = start + 0.5, wl = laenge - 1
  for (const s of [-1, 1]) {
    const n = Math.max(1, Math.round(wl / 2.5))
    for (let i = 0; i < n; i++) {
      mach(cube({ ...P(wa + (i + 0.5) * (wl / n), s * (TUER / 2 + 0.5)), ...M(wl / n, 1),
        height: 4.5 + zahl(-0.3, 0.3), color: eins(STEINE), solid: true }))
    }
  }
  for (let e = start + 3, s = 1; e < ende - 2; e += 5, s = -s) {
    fackel(P(e, s * (TUER / 2 - 0.15)), 2.3)
  }
  bauListe = null
  a.dinge.push(...liste)
  b.dinge.push(...liste)
}

// ============================================================
//  Den ganzen Dungeon bauen
// ============================================================
function wegSuchen() {
  const weg = [{ gx: 0, gz: 0 }]
  const besucht = new Set(["0,0"])
  while (weg.length < RAUM_ANZAHL) {
    const hier = weg[weg.length - 1]
    const moeglich = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dz]) => ({ gx: hier.gx + dx, gz: hier.gz + dz }))
      .filter((z) => !besucht.has(z.gx + "," + z.gz))
    if (!moeglich.length) return null
    const weiter = eins(moeglich)
    besucht.add(weiter.gx + "," + weiter.gz)
    weg.push(weiter)
  }
  return weg
}

function seiteZwischen(a, b) {
  if (b.gx > a.gx) return "E"
  if (b.gx < a.gx) return "W"
  if (b.gz > a.gz) return "S"
  return "N"
}

function baueDungeon() {
  animiert = []
  ground({ size: 1000, visible: false })

  let weg = null
  while (!weg) weg = wegSuchen()

  const themen = mischen(["tropisch", "tropisch", "kerker", "kerker", eins(["tropisch", "kerker"])])
  const letzter = weg.length - 1
  const raeume = weg.map((z, i) => {
    const art = i === 0 ? "start" : i === letzter ? "boss" : "kampf"
    const groesse = art === "start" ? [14, 14] : art === "boss" ? [28, 28] : [2 * Math.round(zahl(9, 12)), 2 * Math.round(zahl(9, 12))]
    return {
      nr: i, art, gx: z.gx, gz: z.gz, cx: z.gx * ZELLE, cz: z.gz * ZELLE, w: groesse[0], d: groesse[1],
      thema: art === "start" ? "kerker" : art === "boss" ? "boss" : themen[i - 1],
      tueren: {}, dinge: [], hindernisse: [], gitter: {}, zustand: art === "kampf" || art === "boss" ? "neu" : "geschafft",
    }
  })
  for (let i = 0; i < letzter; i++) {
    const s = seiteZwischen(raeume[i], raeume[i + 1])
    raeume[i].tueren[s] = "weiter"
    raeume[i + 1].tueren[GEGEN[s]] = "zurueck"
  }
  for (const r of raeume) raumBauen(r)
  for (let i = 0; i < letzter; i++) gangBauen(raeume[i], raeume[i + 1], seiteZwischen(raeume[i], raeume[i + 1]))

  // Ausgänge von Kampfräumen sind zu, bis alle Zombies besiegt sind
  for (const r of raeume) if (r.art === "kampf") gitterZu(r, tuerSeite(r, "weiter"))
  return raeume
}

// Nur der aktuelle Raum und seine Nachbarn werden gezeichnet (schont das Handy)
function raeumeZeigen(raeume, index) {
  const sichtbar = new Set()
  for (const r of raeume) if (Math.abs(r.nr - index) <= 1) r.dinge.forEach((d) => sichtbar.add(d))
  for (const r of raeume) for (const d of r.dinge) d.visible = sichtbar.has(d) && d.data.zeigen
}

// In welchem Raum steht man? (rand = wie weit man schon drin sein muss)
function raumBei(raeume, x, z, rand = -0.6) {
  return raeume.find((r) => Math.abs(x - r.cx) < r.w / 2 - rand && Math.abs(z - r.cz) < r.d / 2 - rand)
}

function themaSetzen(thema) {
  game({ ...THEMEN[thema] })
}

// Bewegt Fackeln, Wasser, Blasen und Schmetterlinge
function dekoAnimieren(dt) {
  for (const a of animiert) {
    const d = a.ding
    if (d.destroyed || !d.visible) continue
    if (a.art === "flamme") d.size = a.basis * (0.88 + Math.sin(time * 17 + a.takt) * 0.08 + Math.random() * 0.06)
    else if (a.art === "schaum") d.y = -0.3 + Math.sin(time * 5 + a.takt) * 0.1
    else if (a.art === "tropfen") { d.y -= 9 * dt; if (d.y < 0) d.y = 6.5 }
    else if (a.art === "flattern") {
      d.x = a.x0 + Math.sin(time * 0.7 + a.takt) * 3
      d.z = a.z0 + Math.cos(time * 0.9 + a.takt) * 3
      d.y = 1.4 + Math.sin(time * 3 + a.takt) * 0.4
    }
  }
}
