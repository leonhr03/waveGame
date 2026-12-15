game({ background: "#9fd3f0", fog: 55 })

// ============================================================
//  DIE WELT: Wiese, Bäume, Felsen, Büsche, Teich und Ruinen
// ============================================================
const WELT = 70             // die Welt geht von -70 bis +70 Meter (140 × 140 m)
const ZOMBIE_NAMEN = ["Chaufer", "Ode", "Bösch"]

// Merkt sich, wo schon etwas steht (damit nichts ineinander wächst)
let hindernisse = []

function platzFrei(x, z, abstand) {
  return hindernisse.every((h) => Math.hypot(h.x - x, h.z - z) > h.r + abstand)
}

// Sucht eine freie Stelle (nicht zu nah an der Mitte, wo der Spieler startet)
function freierPlatz(abstand, rand = 4) {
  for (let versuch = 0; versuch < 40; versuch++) {
    const x = random(-WELT + rand, WELT - rand)
    const z = random(-WELT + rand, WELT - rand)
    if (Math.hypot(x, z) > 8 && platzFrei(x, z, abstand)) return { x, z }
  }
  return null
}

function tanne(x, z) {
  const h = random(4, 7)
  cylinder({ x, z, width: 0.5, depth: 0.5, height: h * 0.35, color: "#6b4226", solid: true })
  cone({ x, z, y: h * 0.25, width: h * 0.6, depth: h * 0.6, height: h * 0.5, color: "#1f5f2e" })
  cone({ x, z, y: h * 0.55, width: h * 0.42, depth: h * 0.42, height: h * 0.45, color: "#2a7a3b" })
  hindernisse.push({ x, z, r: 1.2 })
}

function laubbaum(x, z) {
  const h = random(3.5, 6)
  cylinder({ x, z, width: 0.55, depth: 0.55, height: h * 0.55, color: "#7a4e2d", solid: true })
  sphere({ x, z, y: h * 0.4, size: h * 0.6, color: randomItem(["#3f8f3a", "#4fa045", "#5c9e32", "#77a83a"]) })
  hindernisse.push({ x, z, r: 1.3 })
}

function baum(x, z) {
  if (chance(50)) tanne(x, z)
  else laubbaum(x, z)
}

function fels(x, z) {
  const b = random(1, 2.2)
  sphere({ x, z, y: -0.2, width: b, depth: b * random(0.7, 1.1), height: b * random(0.5, 0.8),
    color: randomItem(["#8a8a8a", "#7b7f85", "#999"]), solid: true })
  hindernisse.push({ x, z, r: b / 2 + 0.3 })
}

function busch(x, z) {
  sphere({ x, z, y: -0.2, size: random(0.8, 1.4), color: randomItem(["#3d7a2f", "#4b8b35", "#2f6b2a"]) })
}

function teich(x, z) {
  cylinder({ x, z, y: 0.01, width: 12, depth: 8, height: 0.04, color: "#3d7fc9", opacity: 0.85 })
  cylinder({ x, z, y: 0, width: 13.5, depth: 9.5, height: 0.03, color: "#c2b280" })   // Sandufer
  hindernisse.push({ x, z, r: 7 })
}

// Eine kaputte Steinmauer – gut zum Verstecken
function ruine(x, z) {
  const stein = "#9a9488"
  cube({ x: x - 2, z, width: 1, height: 2.6, depth: 1, color: stein, solid: true })
  cube({ x, z, width: 3, height: 1.6, depth: 0.8, color: stein, solid: true })
  cube({ x: x + 2, z, width: 1, height: 2, depth: 1, color: stein, solid: true })
  cube({ x: x + 2, z: z + 2, width: 0.8, height: 1.2, depth: 3, color: stein, solid: true })
  cube({ x: x - 0.5, z: z + 1.5, y: 0, width: 0.7, height: 0.5, depth: 0.7, color: "#8a857a", turn: 30 })
  hindernisse.push({ x, z, r: 4 })
}

function baueWelt() {
  hindernisse = []
  ground({ size: WELT * 2 + 40, color: "#5b9e45", grid: false })

  // unsichtbare Mauern am Rand der Welt
  const H = 6
  cube({ x: 0, z: -WELT - 1, width: WELT * 2 + 4, depth: 2, height: H, solid: true, visible: false })
  cube({ x: 0, z: WELT + 1, width: WELT * 2 + 4, depth: 2, height: H, solid: true, visible: false })
  cube({ x: -WELT - 1, z: 0, width: 2, depth: WELT * 2 + 4, height: H, solid: true, visible: false })
  cube({ x: WELT + 1, z: 0, width: 2, depth: WELT * 2 + 4, height: H, solid: true, visible: false })

  // dichter Waldrand, damit man die Mauern nicht merkt
  for (let i = -WELT; i <= WELT; i += 6) {
    baum(i + random(-1, 1), -WELT + random(0, 2))
    baum(i + random(-1, 1), WELT - random(0, 2))
    baum(-WELT + random(0, 2), i + random(-1, 1))
    baum(WELT - random(0, 2), i + random(-1, 1))
  }

  // Teich und Ruinen zuerst (die brauchen am meisten Platz)
  const t = freierPlatz(8, 15)
  if (t) teich(t.x, t.z)
  for (let i = 0; i < 4; i++) {
    const p = freierPlatz(5, 10)
    if (p) ruine(p.x, p.z)
  }

  for (let i = 0; i < 75; i++) {
    const p = freierPlatz(2.5)
    if (p) baum(p.x, p.z)
  }
  for (let i = 0; i < 25; i++) {
    const p = freierPlatz(1.5)
    if (p) fels(p.x, p.z)
  }
  for (let i = 0; i < 40; i++) {
    busch(random(-WELT, WELT), random(-WELT, WELT))
  }
  for (let i = 0; i < 35; i++) {
    sprite(randomItem(["🌼", "🌷", "🌸", "🍄"]), { x: random(-WELT, WELT), z: random(-WELT, WELT), size: 0.45 })
  }
}

// Zeit schön anzeigen: 75 → "1:15"
function uhr(sekunden) {
  const s = Math.floor(sekunden)
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")
}

// ============================================================
//  STARTBILDSCHIRM
// ============================================================
scene("start", () => {
  handy.zeigen(false)
  handy.getippt          // alte Tipper vergessen
  baueWelt()

  // ein paar Zombies stehen in der Mitte herum
  for (let i = 0; i < 4; i++) {
    const w = (i / 4) * Math.PI * 2
    const z = model("modelle/zombie.glb", { height: 1.6, x: Math.cos(w) * 3, z: Math.sin(w) * 3, turn: random(0, 360) })
    z.data.takt = random(0, 10)
  }

  const rekord = load("rekord", 0)
  const rekordZeit = load("rekordZeit", 0)

  const titel = text("ZOMBIE-WALD", { x: WIDTH / 2, y: HEIGHT / 2 - 110, size: 64, align: "center", color: "#b6ff5c", outline: "#1b3a10" })
  const unter = text("Überlebe so lange du kannst!", { x: WIDTH / 2, y: HEIGHT / 2 - 40, size: 22, align: "center" })
  const los = text(handy.aktiv ? "Tippen zum Starten" : "Klick oder Enter zum Starten",
    { x: WIDTH / 2, y: HEIGHT / 2 + 40, size: 28, align: "center", color: "yellow" })
  const best = text(rekord > 0 ? "Rekord: " + rekord + " Zombies · " + uhr(rekordZeit) : "",
    { x: WIDTH / 2, y: HEIGHT / 2 + 90, size: 18, align: "center" })
  const steuerung = text(handy.aktiv
    ? "Joystick = laufen · Wischen = umsehen · ⚔️ = schlagen"
    : "WASD = laufen · Maus = umsehen · Klick = schlagen · Leertaste = springen",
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

    // Kamera kreist langsam um die Mitte
    const w = time * 0.12
    camera.moveTo(Math.cos(w) * 16, 6, Math.sin(w) * 16)
    camera.lookAt(0, 1.5, 0)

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
  baueWelt()

  let playerHP = 5
  const MAX_HP = 5
  let cooldown = 0
  const COOLDOWN_ZEIT = 0.4
  const player = cube({ x: 0, z: 0, color: "orange", gravity: 20, tag: "player" })
  camera.firstPerson(player)
  const schwert = model("modelle/schwert.glb", { height: 0.9 })
  let schlagZeit = 0
  const SCHLAG_DAUER = 0.25
  let schonGetroffen = []
  let kills = 0
  let zeit = 0              // wie lange du schon überlebst
  let bisZumSpawn = 4       // erster Zombie nach 4 Sekunden

  // --- Spawn-Einstellungen ---
  const SPAWN_ZEIT_START = 6     // am Anfang kommt alle 6 Sekunden ein Zombie
  const SPAWN_ZEIT_MIN = 3       // schneller als alle 3 Sekunden wird es nie
  const MAX_ZOMBIES = 8
  const SPAWN_ABSTAND = 28       // so weit weg tauchen Zombies auf (im Nebel)

  handy.zeigen(true)   // Joystick, Knöpfe und Fadenkreuz einblenden

  text(() => "❤️".repeat(playerHP) + "🖤".repeat(MAX_HP - playerHP), { x: 16, y: 12 })
  const rechts = text(() => "🧟 " + kills + "   ⏱ " + uhr(zeit), { x: WIDTH - 16, y: 12, align: "right" })
  const ansage = text("", { x: WIDTH / 2, y: HEIGHT / 2 - 60, size: 40, align: "center", color: "yellow", visible: false })

  function zeigeAnsage(inhalt, sekunden = 1.5) {
    ansage.content = inhalt
    ansage.visible = true
    after(sekunden, () => (ansage.visible = false))
  }
  after(0.5, () => zeigeAnsage("Überlebe!", 2))

  // --- Namensschilder ---
  let zombiesMitSchild = []

  // Baut ein schwebendes Schild mit dem Namen (Sprite mit eigenem Bild)
  function namensschild(name) {
    const leinwand = document.createElement("canvas")
    leinwand.width = 256
    leinwand.height = 64
    const stift = leinwand.getContext("2d")
    stift.fillStyle = "rgba(0, 0, 0, 0.55)"
    stift.beginPath()
    stift.roundRect(4, 4, 248, 56, 14)
    stift.fill()
    stift.font = "bold 36px system-ui, sans-serif"
    stift.textAlign = "center"
    stift.textBaseline = "middle"
    stift.fillStyle = "white"
    stift.fillText(name, 128, 34)

    const schild = sprite("🧟", { width: 1.6, height: 0.4, depth: 0.01 })
    // Emoji-Bild durch unser Namens-Bild ersetzen (eigenes Bild pro Zombie)
    const altesBild = schild._mat.map
    const bild = new altesBild.constructor(leinwand)
    bild.colorSpace = altesBild.colorSpace
    schild._mat.map = bild
    schild._mat.needsUpdate = true
    return schild
  }

  // --- Zombies spawnen irgendwo im Wald rund um dich ---
  function zombieSpawnen() {
    if (all("mob").length >= MAX_ZOMBIES) return
    for (let versuch = 0; versuch < 20; versuch++) {
      const winkel = random(0, Math.PI * 2)
      const abstand = SPAWN_ABSTAND + random(0, 8)
      const x = player.x + Math.cos(winkel) * abstand
      const z = player.z + Math.sin(winkel) * abstand
      if (Math.abs(x) > WELT - 4 || Math.abs(z) > WELT - 4) continue   // nicht außerhalb der Welt
      if (!platzFrei(x, z, 1)) continue                                // nicht in einem Baum

      const minuten = zeit / 60
      const zombie = model("modelle/zombie.glb", {
        height: 1.6, x, z,
        gravity: 25,
        tag: "mob",
        data: {
          leben: 2 + Math.min(2, Math.floor(minuten / 1.5)),   // mit der Zeit zäher (max. 4)
          tempo: 2.4 + Math.min(1.6, minuten * 0.4),           // und schneller
          takt: random(0, 10),                                 // damit nicht alle im Gleichschritt wanken
        },
      })
      zombie.data.name = randomItem(ZOMBIE_NAMEN)
      zombie.data.schild = namensschild(zombie.data.name)
      zombiesMitSchild.push(zombie)
      return
    }
  }

  player.onHit("mob", (mob) => {
    mob.destroy()
    playerHP--
    sound("sounds/schaden.mp3")   // Au!
    player.blink(1)
    camera.shake(0.2, 0.2)
    if (playerHP <= 0) go("gameover", { kills, zeit })
  })

  onUpdate((dt) => {
    zeit += dt
    if (camera.mode !== "first") camera.firstPerson(player)   // immer Ego-Perspektive

    // Handy-Joystick (handy.y = -1 heißt nach vorne)
    player.forward(-handy.y * 6 * dt)
    player.sideways(handy.x * 6 * dt)
    if (handy.springen) player.jump(8)
    rechts.x = WIDTH - 16              // falls das Handy gedreht wurde
    ansage.x = WIDTH / 2
    ansage.y = HEIGHT / 2 - 60

    if (key("w")) player.forward(6 * dt)
    if (key("s")) player.forward(-6 * dt)
    if (key("a")) player.sideways(-6 * dt)   // seitlich nach links
    if (key("d")) player.sideways(6 * dt)    // seitlich nach rechts
    if (keyPressed("space")) player.jump(8)
    cooldown -= dt
    if ((keyPressed("enter") || mouse.down || handy.schlagen) && cooldown <= 0) {
      zuschlagen()
      cooldown = COOLDOWN_ZEIT
    }

    // Spawn-Takt: wird mit der Zeit etwas schneller, aber nie unter SPAWN_ZEIT_MIN
    bisZumSpawn -= dt
    if (bisZumSpawn <= 0) {
      zombieSpawnen()
      bisZumSpawn = Math.max(SPAWN_ZEIT_MIN, SPAWN_ZEIT_START - zeit / 40)
    }

    for (const mob of all("mob")) {
      // zu weit weggelaufen? Dann verschwindet er (und taucht woanders neu auf)
      if (mob.distanceTo(player) > 60) {
        mob.destroy()
        continue
      }
      mob.lookAt(player)
      mob.moveTowards(player, mob.data.tempo)
      zombieAnimation(mob, dt)
    }

    schilderBewegen()
    schwertBewegen(dt)
  })

  // Färbt ein Modell kurz rot (color geht bei Modellen nicht)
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
      ding.inner.traverse((teil) => {
        if (teil.isMesh && teil.userData.eigenesMaterial) {
          teil.material.emissive.setHex(teil.userData.normalesLeuchten)
        }
      })
    })
  }

  // Schlurf-Animation: hin und her wanken, nach vorne gebeugt.
  // Nach einem Treffer kippt der Zombie kurz nach hinten.
  function zombieAnimation(mob, dt) {
    const schritt = time * mob.data.tempo * 2.2 + mob.data.takt
    mob.roll = Math.sin(schritt) * 12
    let vorbeugen = 10 + Math.sin(schritt * 2) * 4
    if (mob.data.getroffen > 0) {
      mob.data.getroffen -= dt
      vorbeugen = -25
    }
    mob.tilt = vorbeugen
  }

  // Schilder über den Köpfen halten, Schilder besiegter Zombies entfernen
  function schilderBewegen() {
    zombiesMitSchild = zombiesMitSchild.filter((mob) => {
      if (mob.destroyed) {
        mob.data.schild.destroy()
        return false
      }
      mob.data.schild.moveTo(mob.x, mob.y + mob.height + 0.2, mob.z)
      return true
    })
  }

  function zuschlagen() {
    schlagZeit = SCHLAG_DAUER
    schonGetroffen = []
    sound("click")
  }

  function zombieBesiegt(mob) {
    mob.destroy()
    sound("explosion")
    kills++
    // alle 10 Zombies gibt es ein Herz zurück
    if (kills % 10 === 0 && playerHP < MAX_HP) {
      playerHP++
      sound("powerup")
      zeigeAnsage("+1 ❤️")
    }
  }

  function schwertBewegen(dt) {
    // Schwert vor die Spielfigur setzen (rechts vorne)
    schwert.moveTo(player.x, player.centerY - 0.5, player.z)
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
        if (mob.distanceTo(schwert) < 1.6) {
          schonGetroffen.push(mob)
          mob.data.leben--
          mob.forward(-1.5)          // zurückstoßen
          mob.data.getroffen = 0.2   // kurz nach hinten kippen
          rotMachen(mob, 0.2)
          handy.treffer()            // Fadenkreuz blitzt rot
          sound("hit")
          camera.shake(0.1, 0.1)
          if (mob.data.leben <= 0) zombieBesiegt(mob)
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
scene("gameover", (ergebnis = { kills: 0, zeit: 0 }) => {
  handy.zeigen(false)
  handy.getippt          // alte Tipper vergessen

  let neuerRekord = false
  if (ergebnis.kills > load("rekord", 0)) {
    save("rekord", ergebnis.kills)
    save("rekordZeit", ergebnis.zeit)
    neuerRekord = true
  }

  text("GAME OVER", { x: WIDTH / 2, y: HEIGHT / 2 - 90, size: 52, align: "center", color: "red" })
  text("🧟 " + ergebnis.kills + " Zombies   ⏱ " + uhr(ergebnis.zeit),
    { x: WIDTH / 2, y: HEIGHT / 2 - 10, size: 26, align: "center" })
  if (neuerRekord) text("Neuer Rekord!", { x: WIDTH / 2, y: HEIGHT / 2 + 30, size: 22, align: "center", color: "yellow" })
  text(handy.aktiv ? "Tippen = Neustart" : "Enter = Neustart · M = Menü",
    { x: WIDTH / 2, y: HEIGHT / 2 + 80, size: 18, align: "center" })

  onKey("enter", () => go("game"))
  onKey("m", () => go("start"))
  let warten = 0.6       // kurz warten, damit ein letzter Schlag nicht sofort neu startet
  onUpdate((dt) => {
    warten -= dt
    if (handy.getippt && warten <= 0) go("game")
  })
})

go("start")
