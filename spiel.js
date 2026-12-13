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

  text(() => "Welle " + welle + " / " + WELLEN, { x: WIDTH - 16, y: 12, align: "right" })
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

  every(1, () => {
    if (pause || nochZuSpawnen <= 0) return
    if (all("mob").length >= 10) return

    model("modelle/zombie.glb", {
      height: 1.6,
      x: spawner.x + random(-2, 2),
      z: spawner.z + random(-2, 2),
      gravity: 25,
      tag: "mob",
      data: {
        leben: 2 + Math.floor(welle / 2),  // Welle 1: 2, Welle 3: 3, Welle 5: 4
        tempo: 2.5 + welle * 0.3           // spätere Zombies sind schneller
      }
    })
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
    if (key("w")) player.forward(6 * dt)
    if (key("s")) player.forward(-6 * dt)
    if (key("a")) player.turn += 120 * dt
    if (key("d")) player.turn -= 120 * dt
    if (keyPressed("space")) player.jump(8)
    cooldown -= dt
    if ((keyPressed("enter") || mouse.down) && cooldown <= 0) {
      zuschlagen()
      cooldown = COOLDOWN_ZEIT
    }

    for (const mob of all("mob")) {
      mob.lookAt(player)
      mob.moveTowards(player, mob.data.tempo)
    }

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
      schwert.roll = 60 - t * 140   // schwingt von rechts nach links
      schwert.tilt = -40

      for (const mob of all("mob")) {
        if (schonGetroffen.includes(mob)) continue
        if (mob.distanceTo(schwert) < 1.6) {
          schonGetroffen.push(mob)
          mob.data.leben--
          mob.forward(-1.5)          // zurückstoßen
          rotMachen(mob, 0.2)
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
  text("GAME OVER", { x: WIDTH / 2, y: HEIGHT / 2 - 40, size: 48, align: "center", color: "red" })
  text("Enter = Neustart", { x: WIDTH / 2, y: HEIGHT / 2 + 50, size: 18, align: "center" })

  onKey("enter", () => go("game"))
})

scene("sieg", () => {
  text("Gewonnen", { x: WIDTH / 2, y: HEIGHT / 2 - 40, size: 48, align: "center", color: "red" })
  text("Enter = Neustart", { x: WIDTH / 2, y: HEIGHT / 2 + 50, size: 18, align: "center" })

  onKey("enter", () => go("game"))
})

go("game")
