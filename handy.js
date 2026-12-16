// handy.js – Handy-Steuerung und Fadenkreuz
//
// Links:  virtueller Joystick (Daumen hinlegen und ziehen) = laufen
// Rechts: wischen = umsehen, kurz tippen = schlagen
// Knöpfe: ⚔️ = schlagen (gedrückt halten = immer weiter schlagen, dabei kann man auch wischen), ⤒ = springen,
//         🏃 = sprinten an/aus (geht von selbst aus, wenn du den Joystick loslässt)
//
// In spiel.js benutzt du:
//   handy.x, handy.y     Joystick: -1 … 1 (y = -1 heißt nach vorne)
//   handy.schlagen       true, solange geschlagen werden soll
//   handy.springen       true, wenn gerade der Sprung-Knopf gedrückt wurde
//   handy.sprinten       true, solange Sprinten eingeschaltet ist
//   handy.getippt        true, wenn irgendwo hingetippt wurde (z. B. für Neustart)
//   handy.treffer()      Fadenkreuz blitzt kurz rot auf
//   handy.zeigen(true)   Steuerung + Fadenkreuz ein- oder ausblenden
(() => {
  let istHandy = matchMedia("(pointer: coarse)").matches
  const BLICK_TEMPO = 0.3   // Grad pro Pixel beim Wischen

  // --- Handys: Grafik nicht zu fein rechnen (spart Akku und ruckelt weniger) ---
  if (istHandy) {
    const echt = window.devicePixelRatio || 1
    try {
      Object.defineProperty(window, "devicePixelRatio", { get: () => Math.min(echt, 2), configurable: true })
    } catch (e) {}
  }

  // --- Das Spiel füllt den ganzen Bildschirm (die kürzere Seite ist immer 450) ---
  const echtesGame = window.game
  let spielOptionen = null
  function groesse() {
    const b = innerWidth, h = innerHeight
    return b >= h
      ? { width: Math.round(450 * b / h), height: 450 }
      : { width: 450, height: Math.round(450 * h / b) }
  }
  window.game = (optionen = {}) => {
    spielOptionen = optionen
    echtesGame({ ...optionen, ...groesse() })
    document.body.style.height = "100dvh"
  }
  addEventListener("resize", () => { if (spielOptionen) window.game(spielOptionen) })

  // --- Aussehen ---
  const css = document.createElement("style")
  css.textContent = `
    #fadenkreuz { position: fixed; left: 50%; top: 50%; width: 26px; height: 26px; margin: -13px 0 0 -13px;
      pointer-events: none; z-index: 10; transition: transform .1s }
    #fadenkreuz::before, #fadenkreuz::after { content: ""; position: absolute; background: white;
      box-shadow: 0 0 2px #000, 0 0 2px #000; border-radius: 1px }
    #fadenkreuz::before { left: 12px; top: 0; width: 2px; height: 26px }
    #fadenkreuz::after  { left: 0; top: 12px; width: 26px; height: 2px }
    #fadenkreuz.treffer { transform: rotate(45deg) scale(1.3) }
    #fadenkreuz.treffer::before, #fadenkreuz.treffer::after { background: #ff3b30 }

    #handy { position: fixed; inset: 0; z-index: 20; touch-action: none; user-select: none;
      -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent }
    #handy .stick { position: absolute; width: 130px; height: 130px; margin: -65px 0 0 -65px; border-radius: 50%;
      background: rgba(255,255,255,.12); border: 2px solid rgba(255,255,255,.35); pointer-events: none }
    #handy .knubbel { position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px 0 0 -28px;
      border-radius: 50%; background: rgba(255,255,255,.55); box-shadow: 0 2px 8px rgba(0,0,0,.4) }
    #handy .knopf { position: absolute; border-radius: 50%; display: flex; align-items: center; justify-content: center;
      background: rgba(0,0,0,.3); border: 2px solid rgba(255,255,255,.5); color: white;
      font: bold 30px system-ui, sans-serif; text-shadow: 0 1px 3px #000 }
    #handy .knopf.an { background: rgba(255,255,255,.4); transform: scale(.92) }
    #handy .schlag { width: 96px; height: 96px; font-size: 44px;
      right: calc(28px + env(safe-area-inset-right)); bottom: calc(36px + env(safe-area-inset-bottom)) }
    #handy .sprung { width: 66px; height: 66px;
      right: calc(136px + env(safe-area-inset-right)); bottom: calc(26px + env(safe-area-inset-bottom)) }
    #handy .sprint { width: 60px; height: 60px; font-size: 28px;
      right: calc(140px + env(safe-area-inset-right)); bottom: calc(122px + env(safe-area-inset-bottom)) }
    #handy .sprint.an { background: rgba(255,200,0,.55); transform: none }
    @media (orientation: portrait) {   /* hochkant: Knöpfe über den Schlag-Knopf, weg vom Joystick */
      #handy .sprung { right: calc(43px + env(safe-area-inset-right)); bottom: calc(150px + env(safe-area-inset-bottom)) }
      #handy .sprint { right: calc(46px + env(safe-area-inset-right)); bottom: calc(242px + env(safe-area-inset-bottom)) }
    }
    #handy.aus .stick, #handy.aus .knopf { display: none }
    #drehen { position: fixed; left: 0; right: 0; top: calc(8px + env(safe-area-inset-top)); z-index: 30; text-align: center;
      font: 600 14px system-ui, sans-serif; color: white; text-shadow: 0 1px 3px #000; pointer-events: none; display: none }
    @media (orientation: portrait) { #drehen.handy { display: block } }
  `
  document.head.appendChild(css)

  const fadenkreuz = document.createElement("div")
  fadenkreuz.id = "fadenkreuz"

  // --- Zustand, den spiel.js abfragt ---
  let schlagHalten = false
  let schlagGemerkt = false     // kurzer Tipper, falls er zwischen zwei Bildern passiert
  let sprungGemerkt = false
  let sprintAn = false
  let tippGemerkt = false
  let trefferTimer = null

  const handy = {
    get aktiv() { return istHandy },
    x: 0,
    y: 0,
    get schlagen() { const s = schlagHalten || schlagGemerkt; schlagGemerkt = false; return s },
    get springen() { const s = sprungGemerkt; sprungGemerkt = false; return s },
    get sprinten() { return sprintAn },
    get getippt() { const s = tippGemerkt; tippGemerkt = false; return s },
    treffer() {
      fadenkreuz.classList.add("treffer")
      clearTimeout(trefferTimer)
      trefferTimer = setTimeout(() => fadenkreuz.classList.remove("treffer"), 120)
    },
    zeigen(an) {
      fadenkreuz.style.display = an ? "" : "none"
      ebene.classList.toggle("aus", !an)
      if (!an) { handy.x = 0; handy.y = 0; schlagHalten = false; stickLoslassen() }
    },
  }
  window.handy = handy

  // --- Touch-Ebene (nur auf Handys / Tablets) ---
  const ebene = document.createElement("div")
  ebene.id = "handy"
  ebene.innerHTML = `
    <div class="stick"><div class="knubbel"></div></div>
    <div class="knopf sprint">🏃</div>
    <div class="knopf sprung">⤒</div>
    <div class="knopf schlag">⚔️</div>`
  const stick = ebene.querySelector(".stick")
  const knubbel = ebene.querySelector(".knubbel")
  const schlagKnopf = ebene.querySelector(".schlag")
  const sprungKnopf = ebene.querySelector(".sprung")
  const sprintKnopf = ebene.querySelector(".sprint")
  function sprintSetzen(an) {
    sprintAn = an
    sprintKnopf.classList.toggle("an", an)
  }
  const hinweis = document.createElement("div")
  hinweis.id = "drehen"
  hinweis.textContent = "🔄 Handy quer halten – so spielt es sich besser"

  const STICK_RADIUS = 55
  let stickFinger = null, stickStart = null
  const blickFinger = new Map()   // Finger-ID → { x, y, zeit, weg, schlag }
  let schlagFinger = null

  function stickRuhe() {
    stick.style.left = `calc(110px + env(safe-area-inset-left))`
    stick.style.top = `calc(100% - 110px - env(safe-area-inset-bottom))`
    knubbel.style.transform = ""
  }
  function stickLoslassen() {
    stickFinger = null
    handy.x = 0
    handy.y = 0
    sprintSetzen(false)   // Joystick losgelassen = Sprint aus
    stickRuhe()
  }

  function blicken(dx, dy) {
    const ich = camera.target
    if (camera.mode !== "first" || !ich || ich.destroyed) return
    ich.turn -= dx * BLICK_TEMPO
    camera.pitch = Math.max(-80, Math.min(80, camera.pitch - dy * BLICK_TEMPO))
  }

  function auf(knopf, t) {
    const r = knopf.getBoundingClientRect()
    const rand = 14   // etwas großzügiger als der sichtbare Knopf
    return t.clientX > r.left - rand && t.clientX < r.right + rand && t.clientY > r.top - rand && t.clientY < r.bottom + rand
  }

  // Räumt Finger auf, die gar nicht mehr auf dem Bildschirm liegen.
  // (Manchmal verschluckt das Handy das Loslassen, z. B. wenn ein zweiter Finger dazukommt –
  //  dann würde der Joystick sonst "festhängen" und man könnte nicht mehr laufen.)
  function aufraeumen(e) {
    const liegen = new Set([...e.touches].map((t) => t.identifier))
    if (stickFinger !== null && !liegen.has(stickFinger)) stickLoslassen()
    if (schlagFinger !== null && !liegen.has(schlagFinger)) {
      schlagFinger = null
      schlagHalten = false
      schlagKnopf.classList.remove("an")
    }
    for (const id of [...blickFinger.keys()]) if (!liegen.has(id)) blickFinger.delete(id)
  }

  let tonFrei = false
  function start(e) {
    e.preventDefault()
    aufraeumen(e)
    for (const t of e.changedTouches) {
      tippGemerkt = true
      const aus = ebene.classList.contains("aus")
      if (!aus && auf(sprintKnopf, t)) {
        sprintSetzen(!sprintAn)
      } else if (!aus && auf(sprungKnopf, t)) {
        sprungGemerkt = true
        sprungKnopf.classList.add("an")
        setTimeout(() => sprungKnopf.classList.remove("an"), 120)
      } else if (!aus && auf(schlagKnopf, t)) {
        schlagHalten = true
        schlagGemerkt = true
        schlagFinger = t.identifier
        schlagKnopf.classList.add("an")
        blickFinger.set(t.identifier, { x: t.clientX, y: t.clientY, zeit: 0, weg: 0, schlag: true })
      } else if (!aus && t.clientX < innerWidth / 2 && stickFinger === null) {
        stickFinger = t.identifier
        stickStart = { x: t.clientX, y: t.clientY }
        stick.style.left = t.clientX + "px"
        stick.style.top = t.clientY + "px"
      } else {
        blickFinger.set(t.identifier, { x: t.clientX, y: t.clientY, zeit: performance.now(), weg: 0, schlag: false })
      }
    }
  }

  function bewegen(e) {
    e.preventDefault()
    aufraeumen(e)
    for (const t of e.changedTouches) {
      if (t.identifier === stickFinger) {
        let dx = t.clientX - stickStart.x
        let dy = t.clientY - stickStart.y
        const laenge = Math.hypot(dx, dy)
        if (laenge > STICK_RADIUS) { dx *= STICK_RADIUS / laenge; dy *= STICK_RADIUS / laenge }
        knubbel.style.transform = `translate(${dx}px, ${dy}px)`
        const staerke = Math.min(1, laenge / STICK_RADIUS)
        const tot = 0.15  // kleine Bewegungen ignorieren
        const f = staerke < tot ? 0 : (staerke - tot) / (1 - tot) / (Math.hypot(dx, dy) / STICK_RADIUS || 1)
        handy.x = (dx / STICK_RADIUS) * f
        handy.y = (dy / STICK_RADIUS) * f
      } else if (blickFinger.has(t.identifier)) {
        const b = blickFinger.get(t.identifier)
        const dx = t.clientX - b.x, dy = t.clientY - b.y
        b.weg += Math.abs(dx) + Math.abs(dy)
        b.x = t.clientX
        b.y = t.clientY
        blicken(dx, dy)
      }
    }
  }

  function ende(e) {
    e.preventDefault()
    if (!tonFrei) {              // Ton auf dem iPhone freischalten (geht erst beim Loslassen)
      tonFrei = true
      try { sound("click", 0.001) } catch (x) {}
    }
    for (const t of e.changedTouches) {
      if (t.identifier === stickFinger) stickLoslassen()
      if (t.identifier === schlagFinger) {
        schlagFinger = null
        schlagHalten = false
        schlagKnopf.classList.remove("an")
      }
      const b = blickFinger.get(t.identifier)
      if (b) {
        // kurz getippt statt gewischt = schlagen
        if (!b.schlag && !ebene.classList.contains("aus") && b.weg < 12 && performance.now() - b.zeit < 250) {
          schlagGemerkt = true
        }
        blickFinger.delete(t.identifier)
      }
    }
    aufraeumen(e)
  }

  function einschalten() {
    if (ebene.isConnected) return
    istHandy = true
    document.body.append(ebene)
    hinweis.classList.add("handy")
    stickRuhe()
    // Vollbild (geht auf Android, iPhone ignoriert es)
    ebene.addEventListener("touchend", () => {
      document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {})
    }, { once: true })
  }

  ebene.addEventListener("touchstart", start, { passive: false })
  ebene.addEventListener("touchmove", bewegen, { passive: false })
  ebene.addEventListener("touchend", ende, { passive: false })
  ebene.addEventListener("touchcancel", ende, { passive: false })
  document.addEventListener("gesturestart", (e) => e.preventDefault())   // kein Zoomen auf dem iPhone

  addEventListener("DOMContentLoaded", () => {
    document.body.append(fadenkreuz, hinweis)
    if (istHandy) einschalten()
  })
  // Falls das Gerät nicht als Handy erkannt wurde, aber jemand den Bildschirm berührt
  addEventListener("touchstart", () => einschalten(), { once: true, passive: true })
})()
