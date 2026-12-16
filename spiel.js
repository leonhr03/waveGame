game({ ...THEMEN.kerker })

// ============================================================
//  WAFFEN – werden in Truhen gefunden
// ============================================================
const WAFFEN = {
  schwert:      { name: "Schwert",      schaden: 1, reichweite: 1.6, abklingen: 0.4,  groesse: 0.9,  farbe: null,      effekt: "💥" },
  grossschwert: { name: "Großschwert",  schaden: 2, reichweite: 2.1, abklingen: 0.55, groesse: 1.3,  farbe: "#16337a", effekt: "💥" },
  giftklinge:   { name: "Giftklinge",   schaden: 2, reichweite: 1.8, abklingen: 0.3,  groesse: 1.0,  farbe: "#1f8f2a", effekt: "☠️" },
  feuerklinge:  { name: "Feuerklinge",  schaden: 3, reichweite: 2.1, abklingen: 0.35, groesse: 1.15, farbe: "#d94a00", effekt: "🔥" },
}
// In welchem Raum (Nummer) liegt nach dem Kampf welche Waffe?
const WAFFE_IN_RAUM = { 2: "grossschwert", 3: "giftklinge", 5: "feuerklinge" }

const BOSS_LEBEN = 60

// --- Namen ---
const ZOMBIE_NAMEN = ["Chaufer", "Bösch", "Ode"]
const BOSS_NAME = "Herr Krieg"

// Baut ein schwebendes Namensschild (ein Sprite mit selbst gemaltem Bild)
function namensschild(name, boss = false) {
  const leinwand = document.createElement("canvas")
  leinwand.width = 256
  leinwand.height = 64
  const stift = leinwand.getContext("2d")
  stift.fillStyle = boss ? "rgba(20, 60, 0, 0.75)" : "rgba(0, 0, 0, 0.55)"
  stift.beginPath()
  stift.roundRect(4, 4, 248, 56, 14)
  stift.fill()
  if (boss) {
    stift.strokeStyle = "#7dff4a"
    stift.lineWidth = 4
    stift.stroke()
  }
  stift.font = "bold 36px system-ui, sans-serif"
  stift.textAlign = "center"
  stift.textBaseline = "middle"
  stift.fillStyle = boss ? "#c8ff9e" : "white"
  stift.fillText(name, 128, 34)

  const schild = sprite("🧟", boss ? { width: 2.8, height: 0.7, depth: 0.01 } : { width: 1.6, height: 0.4, depth: 0.01 })
  // Emoji-Bild durch unser Namens-Bild ersetzen (eigenes Bild pro Zombie)
  const altesBild = schild._mat.map
  const bild = new altesBild.constructor(leinwand)
  bild.colorSpace = altesBild.colorSpace
  schild._mat.map = bild
  schild._mat.needsUpdate = true
  return schild
}

// Zeit schön anzeigen: 75 → "1:15"
function uhr(sekunden) {
  const s = Math.floor(sekunden)
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")
}

// Lässt ein Modell dauerhaft in einer Farbe leuchten (z. B. Waffen oder den Boss)
function leuchten(ding, farbe) {
  if (!ding.inner) return
  ding.inner.traverse((teil) => {
    if (!teil.isMesh || !teil.material.emissive) return
    if (!teil.userData.eigenesMaterial) {
      teil.material = teil.material.clone()
      teil.userData.eigenesMaterial = true
    }
    teil.material.emissive.set(farbe)
    teil.userData.normalesLeuchten = teil.material.emissive.getHex()
  })
}

// Färbt ein Modell kurz rot (bei Treffern)
function rotMachen(ding, sekunden) {
  if (!ding.inner) return            // Modell noch nicht geladen
  ding.inner.traverse((teil) => {
    if (!teil.isMesh || !teil.material.emissive) return
    // eigenes Material, damit nicht alle Zombies gleichzeitig rot werden
    if (!teil.userData.eigenesMaterial) {
      teil.material = teil.material.clone()
      teil.userData.eigenesMaterial = true
      teil.userData.normalesLeuchten = teil.material.emissive.getHex()
    }
    teil.material.emissive.set("red")
  })
  after(sekunden, () => {
    if (!ding.inner) return
    ding.inner.traverse((teil) => {
      if (teil.isMesh && teil.userData.eigenesMaterial) {
        teil.material.emissive.setHex(teil.userData.normalesLeuchten)
      }
    })
  })
}

// ============================================================
//  BOSSLEISTE (oben in der Mitte)
// ============================================================
const bossLeiste = (() => {
  const css = document.createElement("style")
  css.textContent = `
    #bossleiste { position: fixed; left: 50%; top: calc(46px + env(safe-area-inset-top)); transform: translateX(-50%);
      width: min(62vw, 560px); z-index: 15; pointer-events: none; display: none; text-align: center;
      font: 800 15px system-ui, sans-serif; letter-spacing: 2px; color: #e2ffd2; text-shadow: 0 0 6px #4dff2e, 0 1px 2px #000 }
    #bossleiste .rahmen { margin-top: 5px; height: 16px; border-radius: 9px; background: rgba(0,0,0,.6);
      border: 2px solid #7dff4a; box-shadow: 0 0 10px rgba(90,255,60,.55); overflow: hidden }
    #bossleiste .fuellung { height: 100%; width: 100%; background: linear-gradient(90deg, #1f8f00, #9dff2e);
      transition: width .25s ease-out }`
  document.head.appendChild(css)
  const box = document.createElement("div")
  box.id = "bossleiste"
  box.innerHTML = `<div>☣ ${BOSS_NAME.toUpperCase()} ☣</div><div class="rahmen"><div class="fuellung"></div></div>`
  document.body.appendChild(box)
  const fuellung = box.querySelector(".fuellung")
  return {
    zeigen(an) { box.style.display = an ? "block" : "none" },
    setzen(anteil) { fuellung.style.width = Math.max(0, anteil) * 100 + "%" },
  }
})()

// ============================================================
//  STARTBILDSCHIRM
// ============================================================
scene("start", () => {
  handy.zeigen(false)
  handy.getippt          // alte Tipper vergessen
  bossLeiste.zeigen(false)

  // ein schöner tropischer Raum als Hintergrund
  animiert = []
  ground({ size: 200, visible: false })
  const raum = { nr: 0, cx: 0, cz: 0, w: 22, d: 22, thema: "tropisch", tueren: {}, dinge: [], hindernisse: [], gitter: {} }
  raumBauen(raum)
  themaSetzen("tropisch")

  for (let i = 0; i < 3; i++) {
    const w = (i / 3) * Math.PI * 2
    const z = model("modelle/zombie.glb", { height: 1.6, x: Math.cos(w) * 2, z: Math.sin(w) * 2, turn: random(0, 360) })
    z.data.takt = random(0, 10)
  }

  const bestzeit = load("bestzeit", 0)

  const titel = text("ZOMBIE-DUNGEON", { x: WIDTH / 2, y: HEIGHT / 2 - 110, size: 60, align: "center", color: "#b6ff5c", outline: "#1b3a10" })
  const unter = text("Kämpf dich durch alle Räume und besiege " + BOSS_NAME + "!", { x: WIDTH / 2, y: HEIGHT / 2 - 40, size: 20, align: "center" })
  const los = text(handy.aktiv ? "Tippen zum Starten" : "Klick oder Enter zum Starten",
    { x: WIDTH / 2, y: HEIGHT / 2 + 40, size: 28, align: "center", color: "yellow" })
  const best = text(bestzeit > 0 ? "Bestzeit: " + uhr(bestzeit) : "",
    { x: WIDTH / 2, y: HEIGHT / 2 + 90, size: 18, align: "center" })
  const steuerung = text(handy.aktiv
    ? "Joystick = laufen · Wischen = umsehen · ⚔️ = schlagen · 🏃 = sprinten"
    : "WASD = laufen · Shift = sprinten · Maus = umsehen · Klick = schlagen · Leertaste = springen",
    { x: WIDTH / 2, y: HEIGHT - 30, size: 15, align: "center", color: "#ddd" })

  let warten = 0.4
  const starten = () => { if (warten <= 0) go("game") }
  onKey("enter", starten)
  onKey("space", starten)
  onClick(starten)

  onUpdate((dt) => {
    warten -= dt
    if (handy.getippt && warten <= 0) {
      go("game")
      return   // wichtig: sonst stellt die Menü-Kamera unten die Ego-Perspektive gleich wieder ab
    }

    // Kamera kreist langsam durch den Raum
    const w = time * 0.12
    camera.moveTo(Math.cos(w) * 7, 3.2, Math.sin(w) * 7)
    camera.lookAt(0, 1.6, 0)
    dekoAnimieren(dt)

    for (const z of all()) {
      if (z.data.takt != null) z.roll = Math.sin(time * 4 + z.data.takt) * 10
    }

    los.opacity = 0.55 + Math.sin(time * 4) * 0.45     // blinkt
    for (const t of [titel, unter, los, best, steuerung]) t.x = WIDTH / 2   // falls das Handy gedreht wird
    titel.y = HEIGHT / 2 - 110
    unter.y = HEIGHT / 2 - 40
    los.y = HEIGHT / 2 + 40
    best.y = HEIGHT / 2 + 90
    steuerung.y = HEIGHT - 30
  })
})

// ============================================================
//  DAS SPIEL
// ============================================================
scene("game", () => {
  handy.zeigen(true)
  bossLeiste.zeigen(false)

  const raeume = baueDungeon()
  const startRaum = raeume[0]

  let playerHP = 5
  const MAX_HP = 5
  const LAUF_TEMPO = 6      // Meter pro Sekunde
  const SPRINT_TEMPO = 10   // beim Sprinten
  let unverwundbar = 0      // nach einem Treffer kurz unverwundbar
  let kills = 0
  let zeit = 0
  let vorbei = false

  const player = cube({ x: startRaum.cx, z: startRaum.cz, color: "orange", gravity: 20, friction: 10, tag: "player" })
  camera.firstPerson(player)
  player.lookAt(tuerPunkt(startRaum, "weiter"))

  let aktuell = 0
  themaSetzen(startRaum.thema)
  raeumeZeigen(raeume, 0)

  // --- Waffe ---
  let waffe = WAFFEN.schwert
  let schwert = model("modelle/schwert.glb", { height: waffe.groesse })
  let cooldown = 0
  let schlagZeit = 0
  const SCHLAG_DAUER = 0.25
  let schonGetroffen = []

  // --- Bildschirm-Anzeigen ---
  text(() => "❤️".repeat(Math.max(0, playerHP)) + "🖤".repeat(MAX_HP - Math.max(0, playerHP)), { x: 16, y: 12 })
  const rechts = text(() => "⚔️ " + waffe.name + "   🚪 " + (aktuell + 1) + "/" + raeume.length + "   ⏱ " + uhr(zeit),
    { x: WIDTH - 16, y: 12, align: "right" })
  const ansage = text("", { x: WIDTH / 2, y: HEIGHT / 2 - 70, size: 38, align: "center", color: "yellow", visible: false })
  let ansageTimer = 0
  function zeigeAnsage(inhalt, sekunden = 1.8, farbe = "yellow") {
    ansage.content = inhalt
    ansage.color = farbe
    ansage.visible = true
    ansageTimer = sekunden
  }
  after(0.5, () => zeigeAnsage("Finde " + BOSS_NAME + "!", 2.5))

  // ============================================================
  //  Räume betreten, Kämpfe starten, Belohnungen
  // ============================================================
  let belohnungen = []
  let boss = null

  function spawnPlatz(r) {
    for (let versuch = 0; versuch < 40; versuch++) {
      const x = r.cx + random(-r.w / 2 + 2.5, r.w / 2 - 2.5)
      const z = r.cz + random(-r.d / 2 + 2.5, r.d / 2 - 2.5)
      const weitWeg = Math.hypot(x - player.x, z - player.z) > 6
      if (weitWeg && r.hindernisse.every((h) => Math.hypot(h.x - x, h.z - z) > h.r + 0.6)) return { x, z }
    }
    return { x: r.cx + random(-2, 2), z: r.cz + random(-2, 2) }
  }

  function wolke(x, z, emoji = "💨", groesse = 1.2) {
    const w = sprite(emoji, { x, z, y: 0.3, size: groesse })
    after(0.5, () => w.destroy())
  }

  // Zombies mit Namensschild (das Schild schwebt über dem Kopf)
  let zombiesMitSchild = []
  function schildDran(mob, name, boss = false) {
    mob.data.name = name
    mob.data.schild = namensschild(name, boss)
    zombiesMitSchild.push(mob)
  }
  // Schilder über den Köpfen halten, Schilder besiegter Zombies entfernen
  function schilderBewegen() {
    zombiesMitSchild = zombiesMitSchild.filter((mob) => {
      if (mob.destroyed) {
        mob.data.schild.destroy()
        return false
      }
      mob.data.schild.moveTo(mob.x, mob.y + mob.height + 0.25, mob.z)
      return true
    })
  }

  function zombieSpawnen(r) {
    const p = spawnPlatz(r)
    wolke(p.x, p.z)
    const zombie = model("modelle/zombie.glb", {
      height: 1.6, x: p.x, z: p.z, gravity: 25, tag: "mob",
      data: {
        leben: 2 + Math.floor(r.nr / 2),      // spätere Räume: zähere Zombies
        tempo: 2.4 + r.nr * 0.25,             // und schnellere
        takt: random(0, 10),                  // damit nicht alle im Gleichschritt wanken
      },
    })
    schildDran(zombie, randomItem(ZOMBIE_NAMEN))
    return zombie
  }

  function raumStarten(r) {
    r.zustand = "kampf"
    gitterZu(r, tuerSeite(r, "zurueck"))      // Tür hinter dir geht zu!
    sound("click")
    camera.shake(0.08, 0.2)
    if (r.art === "boss") {
      bossSpawnen(r)
      return
    }
    const anzahl = 2 + r.nr                   // Raum 1: 3 Zombies … Raum 5: 7 Zombies
    zeigeAnsage("Raum " + r.nr + ": " + anzahl + " Zombies!", 1.8, "#ff7070")
    for (let i = 0; i < anzahl; i++) after(0.3 + i * 0.25, () => zombieSpawnen(r))
    r.nochZuSpawnen = anzahl
    after(0.3 + anzahl * 0.25, () => (r.nochZuSpawnen = 0))
  }

  function raumGeschafft(r) {
    r.zustand = "geschafft"
    gitterAuf(r, tuerSeite(r, "zurueck"))
    gitterAuf(r, tuerSeite(r, "weiter"))
    sound("win")
    zeigeAnsage("Raum geschafft!", 2, "#9dff7a")

    // Belohnung: ein Herz …
    const herz = sprite("❤️", { x: r.cx, z: r.cz, y: 0.8, size: 0.8 })
    belohnungen.push({ ding: herz, art: "herz", y0: 0.8 })
    // … und manchmal eine Truhe mit neuer Waffe
    const neue = WAFFE_IN_RAUM[r.nr]
    if (neue) truheAufstellen(r.cx + 3, r.cz, WAFFEN[neue])
  }

  function truheAufstellen(x, z, w) {
    cube({ x, z, width: 1.4, height: 0.8, depth: 0.9, color: "#8b5a2b", solid: true })
    cube({ x, z, y: 0.8, width: 1.45, height: 0.25, depth: 0.95, color: "#6e4520" })
    cube({ x, z, y: 0.35, width: 1.48, height: 0.12, depth: 0.98, color: "#e0b84a" })
    const vorschau = model("modelle/schwert.glb", { x, z, y: 1.4, height: w.groesse })
    if (w.farbe) vorschau.onLoad(() => leuchten(vorschau, w.farbe))
    const funkeln = sprite("✨", { x, z, y: 2.4, size: 0.6 })
    belohnungen.push({ ding: vorschau, art: "waffe", waffe: w, extra: funkeln, y0: 1.4 })
  }

  function waffeNehmen(w) {
    waffe = w
    schwert.destroy()
    schwert = model("modelle/schwert.glb", { height: w.groesse })
    if (w.farbe) {
      const neu = schwert
      neu.onLoad(() => leuchten(neu, w.farbe))
    }
    sound("powerup")
    zeigeAnsage("Neue Waffe: " + w.name + "!", 2.2, "#ffd84a")
  }

  function belohnungenPruefen(dt) {
    belohnungen = belohnungen.filter((b) => {
      b.ding.y = b.y0 + Math.sin(time * 3) * 0.15
      if (b.art === "waffe") b.ding.turn += 120 * dt
      if (Math.hypot(b.ding.x - player.x, b.ding.z - player.z) > 1.8) return true
      if (b.art === "herz") {
        if (playerHP >= MAX_HP) return true           // volle Herzen: liegen lassen
        playerHP++
        sound("coin")
        zeigeAnsage("+1 ❤️", 1.2, "#ff7aa8")
      } else {
        waffeNehmen(b.waffe)
        b.extra.destroy()
      }
      b.ding.destroy()
      return false
    })
  }

  // ============================================================
  //  Der Boss: Mutanten-Zombie
  // ============================================================
  // Klebt ein einfaches Ding (Kugel, Kegel …) fest an den Boss – es bewegt und dreht sich mit ihm mit.
  // x/y/z sind vom Boss-Mittelpunkt aus gemessen (z positiv = Rücken).
  function anBossKleben(b, ding, farbe, x, y, z, breite, hoehe, tiefe, kippen = 0) {
    const teil = ding.inner
    ding._mat.color.set(farbe)
    b.obj.add(teil)                  // Teil vom Ding abnehmen und an den Boss hängen
    ding.destroy()
    teil.position.set(x, y, z)
    teil.scale.set(breite, hoehe, tiefe)
    teil.rotation.x = kippen
    teil.castShadow = true
  }

  // Macht aus dem Zombie-Modell einen breiten Hulk-Mutanten
  function hulkMachen(b) {
    const BREITER = 1.75, TIEFER = 1.45
    b.inner.scale.x *= BREITER
    b.inner.scale.z *= TIEFER
    b.inner.position.x *= BREITER
    b.inner.position.z *= TIEFER
    b.width *= BREITER
    b.depth *= TIEFER
    leuchten(b, "#1f5c00")           // giftgrün
    const w = b.width, h = b.height, haut = "#3f8f1f", dunkel = "#2d6b14"
    // riesige Schultermuskeln und Nacken
    anBossKleben(b, sphere(), haut, -w * 0.38, h * 0.22, 0.05, w * 0.5, h * 0.24, b.depth * 0.6)
    anBossKleben(b, sphere(), haut, w * 0.38, h * 0.22, 0.05, w * 0.5, h * 0.24, b.depth * 0.6)
    anBossKleben(b, sphere(), dunkel, 0, h * 0.3, 0.15, w * 0.45, h * 0.16, b.depth * 0.55)
    // dicke Oberarme
    anBossKleben(b, sphere(), haut, -w * 0.5, h * 0.05, -0.05, w * 0.3, h * 0.26, w * 0.3)
    anBossKleben(b, sphere(), haut, w * 0.5, h * 0.05, -0.05, w * 0.3, h * 0.26, w * 0.3)
    // lila Mutations-Stacheln auf dem Rücken
    for (let i = 0; i < 5; i++) {
      const seite = (i % 2 ? 1 : -1) * (i ? 0.18 : 0) * w
      anBossKleben(b, cone(), i % 2 ? "#9b4dff" : "#c18bff", seite, h * (0.05 + i * 0.07), b.depth * 0.42,
        0.35, 0.9 + (i % 3) * 0.2, 0.35, 0.9)
    }
  }

  function bossSpawnen(r) {
    const p = { x: r.cx, z: r.cz }
    wolke(p.x, p.z, "💨", 3)
    boss = model("modelle/zombie.glb", {
      height: 3.4, x: p.x, z: p.z, gravity: 25, tag: "mob",
      data: { boss: true, leben: BOSS_LEBEN, tempo: 2.2, takt: 0, zustand: "laufen", timer: 4, wut: false, rx: 0, rz: 0, angriff: 0, schritt: 0 },
    })
    const b = boss
    schildDran(b, BOSS_NAME, true)
    b.onLoad(() => hulkMachen(b))
    b.lookAt(player)
    bossLeiste.setzen(1)
    bossLeiste.zeigen(true)
    sound("explosion")
    camera.shake(0.3, 0.6)
    zeigeAnsage(BOSS_NAME.toUpperCase() + " ERWACHT!", 2.5, "#7dff4a")
  }

  // Schockwelle beim Stampfen: grüner Ring, der sich ausbreitet. Wer am Boden steht, wird getroffen.
  let schockwellen = []
  function schockwelle(b) {
    const ring = cylinder({ x: b.x, z: b.z, y: 0.05, width: 1, depth: 1, height: 0.15, color: "#7dff4a", opacity: 0.6 })
    schockwellen.push({ ring, quelle: b, radius: 0.5, getroffen: false })
    sound("explosion")
    camera.shake(0.45, 0.5)
    for (let i = 0; i < 6; i++) {
      const w = (i / 6) * Math.PI * 2
      wolke(b.x + Math.cos(w) * 2, b.z + Math.sin(w) * 2, "💨", 1.5)
    }
  }
  function schockwellenBewegen(dt) {
    schockwellen = schockwellen.filter((s) => {
      s.radius += 14 * dt
      s.ring.width = s.ring.depth = s.radius * 2
      s.ring.opacity = Math.max(0, 0.6 - s.radius / 14)
      const abstand = Math.hypot(player.x - s.ring.x, player.z - s.ring.z)
      // die Welle trifft, wenn sie gerade bei dir ist und du nicht springst
      if (!s.getroffen && Math.abs(abstand - s.radius) < 0.8 && player.onGround) {
        s.getroffen = true
        schadenNehmen(2, s.quelle)
      }
      if (s.radius > 9) {
        s.ring.destroy()
        return false
      }
      return true
    })
  }

  function bossKI(b, dt) {
    const d = b.data
    d.timer -= dt
    if (d.zustand === "laufen") {
      b.lookAt(player)
      b.moveTowards(player, d.tempo)
      zombieAnimation(b, dt)
      // schwere Schritte
      d.schritt -= dt
      if (d.schritt <= 0) {
        d.schritt = 0.55
        if (Math.hypot(player.x - b.x, player.z - b.z) < 14) camera.shake(0.05, 0.08)
      }
      if (d.timer <= 0) {
        d.angriff++
        if (d.angriff % 2 === 1) {        // Angriff 1: Anlauf und Ansturm
          d.zustand = "aufladen"
          d.timer = 0.9
          sound("laser")
          rotMachen(b, 0.9)
        } else {                          // Angriff 2: hochspringen und stampfen
          d.zustand = "sprung"
          d.timer = 2
          b.vx = 0
          b.vz = 0
          b.vy = 11
          d.inLuft = false
          zeigeAnsage("SPRING!", 0.9, "#7dff4a")
        }
      }
    } else if (d.zustand === "aufladen") {
      b.vx = 0
      b.vz = 0
      b.lookAt(player)
      b.roll = Math.sin(time * 40) * 6  // zittert vor Wut
      b.tilt = -10
      if (d.timer <= 0) {               // … und stürmt los!
        const dx = player.x - b.x, dz = player.z - b.z
        const l = Math.hypot(dx, dz) || 1
        d.rx = dx / l
        d.rz = dz / l
        d.zustand = "ansturm"
        d.timer = 0.9
        camera.shake(0.1, 0.3)
      }
    } else if (d.zustand === "ansturm") {
      b.vx = d.rx * 13
      b.vz = d.rz * 13
      b.tilt = 25
      if (d.timer <= 0) {
        d.zustand = "laufen"
        d.timer = d.wut ? random(2.5, 3.5) : random(4, 6)
      }
    } else if (d.zustand === "sprung") {
      b.vx = 0
      b.vz = 0
      b.tilt = -15
      b.roll = 0
      if (!b.onGround) d.inLuft = true
      if ((d.inLuft && b.onGround) || d.timer <= 0) {   // gelandet: STAMPF!
        schockwelle(b)
        d.zustand = "laufen"
        d.timer = d.wut ? random(2.5, 3.5) : random(4, 6)
      }
    }

    // Bei halben Leben wird er wütend und ruft Verstärkung
    if (!d.wut && d.leben <= BOSS_LEBEN / 2) {
      d.wut = true
      d.tempo = 3.2
      zeigeAnsage(BOSS_NAME + " ruft Verstärkung!", 2.2, "#7dff4a")
      sound("powerup")
      for (let i = 0; i < 3; i++) after(0.4 + i * 0.3, () => { if (!vorbei) zombieSpawnen(raeume[raeume.length - 1]) })
    }
  }

  function bossBesiegt(b) {
    b.destroy()
    boss = null
    kills++
    bossLeiste.setzen(0)
    sound("explosion")
    camera.shake(0.4, 1)
    for (let i = 0; i < 8; i++) {
      after(i * 0.12, () => wolke(b.x + random(-1.5, 1.5), b.z + random(-1.5, 1.5), "💥", 2))
    }
    for (const m of all("mob")) m.destroy()   // seine Helfer fallen mit um
    zeigeAnsage("DU HAST " + BOSS_NAME.toUpperCase() + " BESIEGT!", 3, "#9dff7a")
    vorbei = true
    after(3, () => go("sieg", { kills, zeit }))
  }

  // ============================================================
  //  Schaden nehmen
  // ============================================================
  function schadenNehmen(menge, quelle) {
    if (unverwundbar > 0 || vorbei) return
    playerHP -= menge
    unverwundbar = 1
    sound("sounds/schaden.mp3")   // Au!
    player.blink(1)
    camera.shake(0.2, 0.25)
    // zurückgestoßen werden
    const dx = player.x - quelle.x, dz = player.z - quelle.z
    const l = Math.hypot(dx, dz) || 1
    player.vx = (dx / l) * 9
    player.vz = (dz / l) * 9
    if (!quelle.data.boss) quelle.forward(-1)
    if (playerHP <= 0) {
      vorbei = true
      go("gameover", { raum: aktuell + 1, kills, zeit })
    }
  }

  // ============================================================
  //  Jedes Bild
  // ============================================================
  onUpdate((dt) => {
    if (playerHP <= 0) return
    if (!vorbei) zeit += dt
    unverwundbar -= dt
    if (camera.mode !== "first") camera.firstPerson(player)   // immer Ego-Perspektive

    // --- Laufen (Handy-Joystick: handy.y = -1 heißt nach vorne) ---
    // Sprinten: Shift gedrückt halten oder am Handy der 🏃-Knopf
    const tempo = key("shift") || handy.sprinten ? SPRINT_TEMPO : LAUF_TEMPO
    player.forward(-handy.y * tempo * dt)
    player.sideways(handy.x * tempo * dt)
    if (key("w")) player.forward(tempo * dt)
    if (key("s")) player.forward(-tempo * dt)
    if (key("a")) player.sideways(-tempo * dt)   // seitlich nach links
    if (key("d")) player.sideways(tempo * dt)    // seitlich nach rechts
    if (keyPressed("space") || handy.springen) player.jump(8)

    // --- Schlagen ---
    cooldown -= dt
    if ((keyPressed("enter") || mouse.down || handy.schlagen) && cooldown <= 0) {
      schlagZeit = SCHLAG_DAUER
      schonGetroffen = []
      cooldown = waffe.abklingen
      sound("click")
    }

    // --- In welchem Raum bin ich? ---
    const hier = raumBei(raeume, player.x, player.z)
    if (hier && hier.nr !== aktuell) {
      aktuell = hier.nr
      themaSetzen(hier.thema)          // Licht und Himmel passend zum Raum
      raeumeZeigen(raeume, aktuell)
    }
    const drin = raumBei(raeume, player.x, player.z, 1.5)   // richtig drin (nicht nur in der Tür)
    if (drin && drin.zustand === "neu") raumStarten(drin)
    for (const r of raeume) {
      if (r.zustand === "kampf" && r.art !== "boss" && !r.nochZuSpawnen && all("mob").length === 0) raumGeschafft(r)
    }

    // --- Zombies ---
    for (const mob of all("mob")) {
      if (mob.data.boss) bossKI(mob, dt)
      else {
        mob.lookAt(player)
        mob.moveTowards(player, mob.data.tempo)
        zombieAnimation(mob, dt)
      }
      const nah = mob.data.boss ? 2.3 : 1.0
      if (Math.hypot(mob.x - player.x, mob.z - player.z) < nah) {
        schadenNehmen(mob.data.boss && mob.data.zustand === "ansturm" ? 2 : 1, mob)
        if (playerHP <= 0) return
      }
    }

    belohnungenPruefen(dt)
    schockwellenBewegen(dt)
    schilderBewegen()
    if (playerHP <= 0) return
    schwertBewegen(dt)
    dekoAnimieren(dt)

    // --- Anzeigen ---
    if (ansageTimer > 0) {
      ansageTimer -= dt
      if (ansageTimer <= 0) ansage.visible = false
    }
    rechts.x = WIDTH - 16              // falls das Handy gedreht wurde
    ansage.x = WIDTH / 2
    ansage.y = HEIGHT / 2 - 70
  })

  // Schlurf-Animation: hin und her wanken, nach vorne gebeugt.
  // Nach einem Treffer kippt der Zombie kurz nach hinten.
  function zombieAnimation(mob, dt) {
    const schritt = time * mob.data.tempo * 2.2 + mob.data.takt
    mob.roll = Math.sin(schritt) * (mob.data.boss ? 6 : 12)
    let vorbeugen = 10 + Math.sin(schritt * 2) * 4
    if (mob.data.getroffen > 0) {
      mob.data.getroffen -= dt
      vorbeugen = -25
    }
    mob.tilt = vorbeugen
  }

  function zombieBesiegt(mob) {
    mob.destroy()
    sound("explosion")
    kills++
  }

  function schwertBewegen(dt) {
    // Schwert vor die Spielfigur setzen (rechts vorne)
    schwert.moveTo(player.x, player.centerY - 0.5 - (waffe.groesse - 0.9) * 0.3, player.z)
    schwert.turn = player.turn
    schwert.forward(0.7)
    schwert.sideways(0.35)

    if (schlagZeit > 0) {
      schlagZeit -= dt
      // Fortschritt 0 → 1 während des Schlags
      const t = 1 - schlagZeit / SCHLAG_DAUER
      schwert.roll = -80 + t * 140  // schwingt von links nach rechts
      schwert.tilt = -40

      for (const mob of all("mob")) {
        if (schonGetroffen.includes(mob)) continue
        const reichweite = waffe.reichweite + (mob.data.boss ? 1.2 : 0)
        if (Math.hypot(mob.x - schwert.x, mob.z - schwert.z) < reichweite) {
          schonGetroffen.push(mob)
          mob.data.leben -= waffe.schaden
          mob.data.getroffen = 0.2   // kurz nach hinten kippen
          if (!mob.data.boss) mob.forward(-1.5)          // zurückstoßen
          rotMachen(mob, 0.15)
          handy.treffer()            // Fadenkreuz blitzt rot
          sound("hit")
          camera.shake(0.1, 0.1)
          const fx = sprite(waffe.effekt, { x: mob.x, z: mob.z, y: mob.height * 0.6, size: mob.data.boss ? 1.2 : 0.7 })
          after(0.25, () => fx.destroy())
          if (mob.data.boss) bossLeiste.setzen(mob.data.leben / BOSS_LEBEN)
          if (mob.data.leben <= 0) {
            if (mob.data.boss) bossBesiegt(mob)
            else zombieBesiegt(mob)
          }
        }
      }
    } else {
      // Ruhe-Haltung
      schwert.roll = 20
      schwert.tilt = -20
    }
  }
})

// ============================================================
//  GAME OVER
// ============================================================
scene("gameover", (ergebnis = { raum: 1, kills: 0, zeit: 0 }) => {
  handy.zeigen(false)
  handy.getippt          // alte Tipper vergessen
  bossLeiste.zeigen(false)
  themaSetzen("kerker")

  text("GAME OVER", { x: WIDTH / 2, y: HEIGHT / 2 - 90, size: 52, align: "center", color: "red" })
  text("🚪 Raum " + ergebnis.raum + " / " + RAUM_ANZAHL + "   🧟 " + ergebnis.kills + "   ⏱ " + uhr(ergebnis.zeit),
    { x: WIDTH / 2, y: HEIGHT / 2 - 10, size: 24, align: "center" })
  text(handy.aktiv ? "Tippen = Neustart" : "Enter = Neustart · M = Menü",
    { x: WIDTH / 2, y: HEIGHT / 2 + 70, size: 18, align: "center" })

  onKey("enter", () => go("game"))
  onKey("m", () => go("start"))
  let warten = 0.6       // kurz warten, damit ein letzter Schlag nicht sofort neu startet
  onUpdate((dt) => {
    warten -= dt
    if (handy.getippt && warten <= 0) go("game")
  })
})

// ============================================================
//  SIEG
// ============================================================
scene("sieg", (ergebnis = { kills: 0, zeit: 0 }) => {
  handy.zeigen(false)
  handy.getippt
  bossLeiste.zeigen(false)
  themaSetzen("tropisch")

  const alteBestzeit = load("bestzeit", 0)
  const neueBestzeit = alteBestzeit === 0 || ergebnis.zeit < alteBestzeit
  if (neueBestzeit) save("bestzeit", ergebnis.zeit)

  text("SIEG!", { x: WIDTH / 2, y: HEIGHT / 2 - 100, size: 64, align: "center", color: "#9dff7a", outline: "#1b3a10" })
  text(BOSS_NAME + " ist besiegt!", { x: WIDTH / 2, y: HEIGHT / 2 - 35, size: 24, align: "center" })
  text("🧟 " + ergebnis.kills + " Zombies   ⏱ " + uhr(ergebnis.zeit),
    { x: WIDTH / 2, y: HEIGHT / 2 + 10, size: 24, align: "center" })
  if (neueBestzeit) text("Neue Bestzeit!", { x: WIDTH / 2, y: HEIGHT / 2 + 48, size: 22, align: "center", color: "yellow" })
  text(handy.aktiv ? "Tippen = Menü" : "Enter = Menü",
    { x: WIDTH / 2, y: HEIGHT / 2 + 95, size: 18, align: "center" })

  onKey("enter", () => go("start"))
  let warten = 1
  onUpdate((dt) => {
    warten -= dt
    if (handy.getippt && warten <= 0) go("start")
  })
})

go("start")
