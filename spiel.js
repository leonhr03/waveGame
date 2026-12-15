game({ background: "skyblue", fog: 80 })

scene("game", () => {
  const GROESSE = 1.6     // wie viel größer die Arena ist (1 = Original)

  model("modelle/arena.glb", { scale: GROESSE, x: 0.985 * GROESSE, y: -0.03 * GROESSE, z: 0.275 * GROESSE })


  ground({ size: 30 * GROESSE, visible: false })

  const RADIUS = 10.4 * GROESSE
  const BLOCK = 2.8
  const ANZAHL = Math.round(32 * GROESSE)
  for (let i = 0; i < ANZAHL; i++) {
    const winkel = (i / ANZAHL) * Math.PI * 2
    cube({
      x: Math.cos(winkel) * (RADIUS + BLOCK / 2),
      z: Math.sin(winkel) * (RADIUS + BLOCK / 2),
      width: BLOCK, depth: BLOCK, height: 5 * GROESSE,
      solid: true,
      visible: false    
    })
  }

  let playerHP = 5
  let cooldown = 0          
  const COOLDOWN_ZEIT = 0.4
  const player = cube({ z: 5 * GROESSE, color: "orange", gravity: 20, tag: "player" })
  camera.firstPerson(player)
  const schwert = model("modelle/schwert.glb", { height: 0.9 })
  let schlagZeit = 0  
  const SCHLAG_DAUER = 0.25
  let schonGetroffen = []
  let death = 0
  

  text(() => "❤️".repeat(playerHP), { x: 16, y: 12 })
 
  const spawner = cone({ x: 0, z: -6 * GROESSE, size: 1.5, color: "purple", visible: false })

  // --- Wellen ---
  const WELLEN = 5          // nach so vielen Wellen hast du gewonnen
  let welle = 0
  let nochZuSpawnen = 0     // wie viele Zombies in dieser Welle noch kommen
  let pause = true          // true = gerade keine Welle (Ansage / Verschnaufpause)

  const welleText = text(() => "Welle " + welle + " / " + WELLEN, { x: WIDTH - 16, y: 12, align: "right" })
  handy.zeigen(true)   // Joystick, Knöpfe und Fadenkreuz einblenden
  const ansage = text("", { x: WIDTH / 2, y: HEIGHT / 2 - 60, size: 44, align: "center", color: "yellow", visible: false })

  function neueWelle() {
    welle++
    if (welle > WELLEN) {
      go("sieg")
      return
    }
    nochZuSpawnen = 3 + welle * 2          // Welle 1: 5, Welle 2: 7, ... Welle 5: 13
    ansage.content = "Welle " + welle
    ansage.visible = true
    sound("powerup")
    after(2, () => {
      ansage.visible = false
      pause = false
    })
  }

  function welleGeschafft() {
    pause = true
    if (playerHP < 5) playerHP++         // Belohnung: 1 Herz zurück
    ansage.content = "Welle geschafft!"
    ansage.visible = true
    sound("win")
    after(2.5, neueWelle)
  }

  after(1, neueWelle)

  // --- Namensschilder ---
  const NAMEN = [
    "Chaufer", "Ode", "Bösch"
  ]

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

  every(1, () => {
    if (pause || nochZuSpawnen <= 0) return
    if (all("mob").length >= 10) return

    const zombie = model("modelle/zombie.glb", {
      height: 1.6,
      x: spawner.x + random(-2, 2),
      z: spawner.z + random(-2, 2),
      gravity: 25,
      tag: "mob",
      data: {
        leben: 2 + Math.floor(welle / 2),  // Welle 1: 2, Welle 3: 3, Welle 5: 4
        tempo: 2.5 + welle * 0.3,          // spätere Zombies sind schneller
        takt: random(0, 10)                // damit nicht alle im Gleichschritt wanken
      }
    })
    zombie.data.name = randomItem(NAMEN)
    zombie.data.schild = namensschild(zombie.data.name)
    zombiesMitSchild.push(zombie)
    nochZuSpawnen--
  })

  player.onHit("mob", (mob) => {
    mob.destroy()
    playerHP--
    sound("hit")
    player.blink(1)
    if (playerHP <= 0) go("gameover")
  })

  onUpdate((dt) => {
    // Handy-Joystick (handy.y = -1 heißt nach vorne)
    player.forward(-handy.y * 6 * dt)
    player.sideways(handy.x * 6 * dt)
    if (handy.springen) player.jump(8)
    welleText.x = WIDTH - 16              // falls das Handy gedreht wurde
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

    for (const mob of all("mob")) {
      mob.lookAt(player)
      mob.moveTowards(player, mob.data.tempo)
      zombieAnimation(mob, dt)
    }

    schilderBewegen()

    schwertBewegen(dt)

    // alle Zombies der Welle besiegt?
    if (!pause && nochZuSpawnen === 0 && all("mob").length === 0) {
      welleGeschafft()
    }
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
          if (mob.data.leben <= 0) {
            mob.destroy()
            sound("explosion")
            death++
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



scene("gameover", () => {
  handy.zeigen(false)
  handy.getippt          // alte Tipper vergessen
  text("GAME OVER", { x: WIDTH / 2, y: HEIGHT / 2 - 40, size: 48, align: "center", color: "red" })
  text(handy.aktiv ? "Tippen = Neustart" : "Enter = Neustart", { x: WIDTH / 2, y: HEIGHT / 2 + 50, size: 18, align: "center" })

  onKey("enter", () => go("game"))
  let warten = 0.5       // kurz warten, damit ein letzter Schlag nicht sofort neu startet
  onUpdate((dt) => {
    warten -= dt
    if (handy.getippt && warten <= 0) go("game")
  })
})

scene("sieg", () => {
  handy.zeigen(false)
  handy.getippt          // alte Tipper vergessen
  text("Gewonnen", { x: WIDTH / 2, y: HEIGHT / 2 - 40, size: 48, align: "center", color: "red" })
  text(handy.aktiv ? "Tippen = Neustart" : "Enter = Neustart", { x: WIDTH / 2, y: HEIGHT / 2 + 50, size: 18, align: "center" })

  onKey("enter", () => go("game"))
  let warten = 0.5       // kurz warten, damit ein letzter Schlag nicht sofort neu startet
  onUpdate((dt) => {
    warten -= dt
    if (handy.getippt && warten <= 0) go("game")
  })
})

go("game")
