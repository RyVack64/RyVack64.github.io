// Ryvack64 · el más giga pro
// Sin dependencias. Todo se puede ajustar desde CONFIG.

const CONFIG = {
  // Enlaces de GitHub (repositorio de descargas y reporte de bugs).
  links: {
    github: 'https://github.com/RyVack64',
    launcher: 'https://github.com/RyVack64/R64-Warp-Zone/releases',
    roguelike: 'https://github.com/RyVack64/Mario-Roguelike-R64/releases',
    launcherAndroid: 'https://github.com/RyVack64/R64-Warp-Zone/releases',
    roguelikeAndroid: 'https://github.com/RyVack64/Mario-Roguelike-R64/releases',
    releases: 'https://github.com/RyVack64/R64-Warp-Zone/releases',
    issues: 'https://github.com/RyVack64/R64-Warp-Zone/issues/new/choose',
    issuesRoguelike: 'https://github.com/RyVack64/Mario-Roguelike-R64/issues/new/choose',
  },
  phrases: ['EL MÁS GIGA PRO', 'GAME DEVELOPER', 'CREO HERRAMIENTAS GAMING', 'JUEGOS INTERACTIVOS', 'TU CHAT CONTROLA EL JUEGO'],
  heroLines: ['¡GIGA PRO!', '¡A JUGAR!', 'LVL 64', '¡DALE AL GITHUB!', '¡CHAT, ACTIVAD!'],
}

const N64 = ['#e52521', '#43b047', '#fbd000', '#049cd8']
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (s, el = document) => el.querySelector(s)

// Enlaces
document.querySelectorAll('[data-link]').forEach((a) => { a.href = CONFIG.links[a.dataset.link] || CONFIG.links.github })
$('#year').textContent = new Date().getFullYear()

// Barra superior sólida al bajar
const nav = $('.nav')
const onScroll = () => nav.classList.toggle('solid', scrollY > 30)
addEventListener('scroll', onScroll, { passive: true }); onScroll()

// ── Mundo de píxeles ────────────────────────────────────────────────
// Ryvack64 viene de un planeta de píxeles: cubos 3D de colores rebotan por detrás del contenido,
// desde "¿Quién chuchas soy?" hasta el final. El canvas solo ocupa la pantalla (sticky) y dibuja
// los cubos que caen dentro de ella; se pausa fuera de la zona o con la pestaña oculta.
;(function pixelWorld() {
  const world = $('.pixel-world'), canvas = $('#pixels')
  if (!world || !canvas) return
  const ctx = canvas.getContext('2d')
  const COLORS = ['#e52521', '#fbd000', '#43b047', '#049cd8']
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16)
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * k)))
    return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`
  }
  let W = 0, H = 0, dpr = 1, cubes = [], running = false, last = 0, inView = false

  function makeCubes() {
    const count = Math.round(Math.min(70, Math.max(18, (W * H) / 60000)))
    cubes = Array.from({ length: count }, () => {
      const depth = Math.random()                       // 0 = lejos, 1 = cerca
      const s = 8 + depth * 18                          // tamaño del cubo
      const speed = 12 + depth * 38                     // px por segundo
      const a = Math.random() * Math.PI * 2
      const col = COLORS[(Math.random() * COLORS.length) | 0]
      return { x: Math.random() * W, y: Math.random() * H, s, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        alpha: .22 + depth * .4, top: shade(col, 1.25), left: col, right: shade(col, .62) }
    }).sort((p, q) => p.s - q.s)                        // los lejanos se dibujan primero
  }

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2)
    const r = world.getBoundingClientRect()
    const oldW = W, oldH = H
    W = r.width; H = world.offsetHeight
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr)
    if (!cubes.length) makeCubes()
    else cubes.forEach((c) => { c.x *= W / (oldW || W); c.y *= H / (oldH || H) })
  }

  // Cubo isométrico: cara de arriba clara, izquierda en su color, derecha en sombra
  function drawCube(c, x, y) {
    const s = c.s, h = s * .5
    ctx.globalAlpha = c.alpha
    ctx.fillStyle = c.top
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + s, y); ctx.lineTo(x, y + h); ctx.lineTo(x - s, y); ctx.closePath(); ctx.fill()
    ctx.fillStyle = c.left
    ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h + s); ctx.lineTo(x - s, y + s); ctx.closePath(); ctx.fill()
    ctx.fillStyle = c.right
    ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h + s); ctx.lineTo(x + s, y + s); ctx.closePath(); ctx.fill()
  }

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now
    // posición del canvas (pegado a la pantalla) dentro del mundo
    const off = canvas.getBoundingClientRect().top - world.getBoundingClientRect().top
    const vh = innerHeight
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, innerWidth, vh)
    for (const c of cubes) {
      if (!reduced) {
        c.x += c.vx * dt; c.y += c.vy * dt
        const m = c.s
        if (c.x < m) { c.x = m; c.vx = Math.abs(c.vx) } else if (c.x > W - m) { c.x = W - m; c.vx = -Math.abs(c.vx) }
        if (c.y < m) { c.y = m; c.vy = Math.abs(c.vy) } else if (c.y > H - m * 2) { c.y = H - m * 2; c.vy = -Math.abs(c.vy) }
      }
      const y = c.y - off
      if (y > -40 && y < vh + 40) drawCube(c, c.x, y)
    }
    ctx.globalAlpha = 1
    if (running) requestAnimationFrame(frame)
  }

  function start() { if (running || reduced) return; running = true; last = performance.now(); requestAnimationFrame(frame) }
  function stop() { running = false }
  const update = () => { (inView && !document.hidden) ? start() : stop() }

  resize()
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; update(); if (reduced && inView) frame(performance.now()) }).observe(world)
  document.addEventListener('visibilitychange', update)
  addEventListener('resize', () => { resize(); if (!running) frame(performance.now()) })
  if (reduced) addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true })
  new ResizeObserver(() => { const h = world.offsetHeight; if (Math.abs(h - H) > 2) resize() }).observe(world)
})()

// Sonidos 8-bit generados (sin archivos)
let audio = null
function beep(notes, type = 'square', vol = 0.06) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)()
    let t = audio.currentTime
    for (const [f, d] of notes) {
      const o = audio.createOscillator(); const g = audio.createGain()
      o.type = type; o.frequency.setValueAtTime(f, t)
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d)
      t += d * 0.85
    }
  } catch { /* sin audio */ }
}
const coin = () => beep([[988, 0.07], [1319, 0.28]])
const fail = () => beep([[196, 0.14], [147, 0.14], [110, 0.42]], 'sawtooth', 0.07)
const powerup = () => beep([[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.08], [1319, 0.08], [1568, 0.2]], 'square', 0.05)

// Frases que se escriben solas
;(function typer() {
  const el = $('#typed')
  if (reduced) return
  let i = 0, j = CONFIG.phrases[0].length, del = true
  setTimeout(function tick() {
    const p = CONFIG.phrases[i]
    j += del ? -1 : 1
    el.textContent = p.slice(0, j)
    let wait = del ? 35 : 75
    if (!del && j === p.length) { del = true; wait = 2200 }
    else if (del && j === 0) { del = false; i = (i + 1) % CONFIG.phrases.length; wait = 300 }
    setTimeout(tick, wait)
  }, 2600)
})()

// Lluvia de píxeles con los colores N64
;(function rain() {
  if (reduced) return
  const box = $('.glyph-rain')
  for (let k = 0; k < 16; k++) {
    const i = document.createElement('i')
    i.style.left = `${Math.random() * 100}%`
    i.style.setProperty('--s', `${6 + Math.random() * 10}px`)
    i.style.setProperty('--c', N64[k % 4])
    i.style.setProperty('--d', `${10 + Math.random() * 14}s`)
    i.style.setProperty('--delay', `${-Math.random() * 20}s`)
    i.style.setProperty('--o', (0.15 + Math.random() * 0.3).toFixed(2))
    i.style.setProperty('--r', `${(Math.random() - 0.5) * 240}deg`)
    box.appendChild(i)
  }
})()

// Fondo con paralaje suave
;(function parallax() {
  if (reduced || matchMedia('(pointer: coarse)').matches) return
  const bg = $('.hero-bg')
  addEventListener('pointermove', (e) => {
    const x = (e.clientX / innerWidth - 0.5) * -24
    const y = (e.clientY / innerHeight - 0.5) * -16
    bg.style.setProperty('--px', `${x}px`); bg.style.setProperty('--py', `${y}px`)
  }, { passive: true })
})()

// Ryvack habla al tocarlo
;(function hero() {
  const ry = $('#hero-ry'), bubble = $('#hero-bubble')
  let n = 0, timer
  ry.addEventListener('click', () => {
    bubble.textContent = CONFIG.heroLines[n++ % CONFIG.heroLines.length]
    bubble.classList.add('show'); coin()
    ry.classList.remove('punch'); void ry.offsetWidth; ry.classList.add('punch')
    clearTimeout(timer); timer = setTimeout(() => bubble.classList.remove('show'), 1600)
  })
  setTimeout(() => { bubble.classList.add('show'); setTimeout(() => bubble.classList.remove('show'), 2200) }, 1400)
})()

// ── Tutoriales ───────────────────────────────────────────────────────
const svgIcon = (id) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true')
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use')
  u.setAttribute('href', `icons.svg#${id}`); s.appendChild(u)
  return s
}

const tutorials = {}
document.querySelectorAll('[data-tut]').forEach((root) => {
  const pages = [...root.querySelectorAll('.tut-page')]
  const steps = [...root.querySelectorAll('.tut-steps li')]
  const bar = root.querySelector('.progress i')
  const count = root.querySelector('.count')
  const prev = root.querySelector('[data-prev]'), next = root.querySelector('[data-next]')
  let at = 0
  function go(n, focus) {
    at = Math.max(0, Math.min(pages.length - 1, n))
    pages.forEach((p, k) => { p.hidden = k !== at })
    steps.forEach((s, k) => { s.classList.toggle('on', k === at); s.classList.toggle('done', k < at) })
    bar.style.width = `${((at + 1) / pages.length) * 100}%`
    count.textContent = `${at + 1}/${pages.length}`
    prev.disabled = at === 0
    next.replaceChildren(document.createTextNode(at === pages.length - 1 ? '¡Listo! ' : 'Siguiente '), svgIcon(at === pages.length - 1 ? 'check' : 'next'))
    if (focus) pages[at].querySelector('h3').scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
  }
  steps.forEach((s, k) => s.querySelector('button').addEventListener('click', () => { go(k); coin() }))
  prev.addEventListener('click', () => go(at - 1, true))
  next.addEventListener('click', () => {
    if (at === pages.length - 1) { powerup(); go(0, true); return }
    go(at + 1, true); coin()
  })
  root.addEventListener('keydown', (e) => {
    if (e.target.closest('[data-keys]')) return
    if (e.key === 'ArrowRight') go(at + 1)
    if (e.key === 'ArrowLeft') go(at - 1)
  })
  go(0)
  tutorials[root.id] = go
})

// Pestañas (y botones "Tutorial" de los proyectos)
const tabs = [...document.querySelectorAll('.tab')]
function selectTab(tab) {
  tabs.forEach((t) => {
    const on = t === tab
    t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on
  })
}
tabs.forEach((t, k) => {
  t.addEventListener('click', () => { selectTab(t); coin() })
  t.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const n = tabs[(k + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]
    selectTab(n); n.focus()
  })
})
document.querySelectorAll('[data-tutorial]').forEach((a) => a.addEventListener('click', () => {
  selectTab($({ game: '#tab-game', android: '#tab-android' }[a.dataset.tutorial] || '#tab-launcher'))
}))

// Aviso de Windows simulado
document.querySelectorAll('[data-smartscreen]').forEach((box) => {
  const more = box.querySelector('.ss-more'), run = box.querySelector('.ss-run')
  more.addEventListener('click', () => { box.querySelector('.ss-app').hidden = false; run.hidden = false; more.hidden = true; run.focus() })
  run.addEventListener('click', () => { box.querySelector('.ss-ok').hidden = false; run.disabled = true; powerup() })
  box.querySelector('.ss-no').addEventListener('click', () => {
    box.querySelector('.ss-body').textContent = '¡Así no se instala! Pulsa "Más información" y luego "Ejecutar de todas formas".'
    fail()
    box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake')
  })
})

// Teclado: se ilumina con las teclas reales
;(function keys() {
  const box = $('[data-keys]'); if (!box) return
  const out = $('[data-keyout]')
  const what = {
    ArrowLeft: 'MOVERSE A LA IZQUIERDA', ArrowRight: 'MOVERSE A LA DERECHA', ArrowUp: 'SUBIR / ENTRAR EN PUERTAS',
    ArrowDown: 'AGACHARSE', Shift: 'SALTAR', Control: 'CORRER / DISPARAR', ' ': 'ESPECIAL', Backspace: 'USAR LA RESERVA', Enter: 'PAUSA',
  }
  const find = (k) => box.querySelector(`[data-k="${k === 'Spacebar' ? ' ' : k}"]`)
  function press(k) {
    const el = find(k); if (!el) return false
    el.classList.add('on'); out.textContent = what[k]
    setTimeout(() => el.classList.remove('on'), 160)
    return true
  }
  addEventListener('keydown', (e) => {
    const page = box.closest('.tut-page')
    if (page.hidden || page.closest('.tut').hidden) return
    if (press(e.key)) e.preventDefault()
  })
  box.querySelectorAll('.key').forEach((b) => b.addEventListener('click', () => { press(b.dataset.k); coin() }))
})()

// Salud estilo N64
;(function hp() {
  const box = $('[data-hp]'); if (!box) return
  const hearts = box.querySelector('.hearts'), msg = box.querySelector('[data-hpmsg]')
  const icons = Array.from({ length: 4 }, () => hearts.appendChild(svgIcon('heart-full')))
  let hp = 4
  function draw(pop) {
    icons.forEach((ic, k) => { ic.classList.toggle('off', k >= hp); ic.classList.remove('pop') })
    if (pop != null) { void icons[pop].getBoundingClientRect(); icons[pop].classList.add('pop') }
    msg.textContent = hp ? `SALUD ${hp}/4` : '¡DE VUELTA AL NIVEL 1!'
  }
  box.querySelector('[data-hit]').addEventListener('click', () => {
    if (!hp) { hp = 4; draw(); return }
    hp--; beep([[220, 0.12], [150, 0.2]], 'square', 0.05)
    hearts.classList.remove('shake'); void hearts.offsetWidth; hearts.classList.add('shake')
    draw(hp)
    if (!hp) setTimeout(() => { hp = 4; draw() }, 1800)
  })
  box.querySelector('[data-heal]').addEventListener('click', () => {
    if (hp && hp < 4) { hp++; powerup(); draw(hp - 1) }
  })
  draw()
})()

// Regalos de viewers -> cosas en la partida
;(function gifts() {
  const box = $('[data-gifts]'); if (!box) return
  const arena = $('[data-arena]')
  let slot = 0
  box.querySelectorAll('button').forEach((b) => {
    b.prepend(svgIcon('gift'))
    b.addEventListener('click', () => {
      arena.querySelector('p')?.remove()
      const s = document.createElement('div')
      s.className = 'spawn'
      s.style.left = `${6 + (slot++ % 5) * 19}%`
      const img = document.createElement('img')
      img.src = `img/game/${b.dataset.a}.webp`; img.alt = ''
      const name = document.createElement('span')
      name.textContent = b.dataset.n
      s.append(name, img)
      arena.appendChild(s); coin()
      setTimeout(() => s.classList.add('go'), 2200)
      setTimeout(() => s.remove(), 2800)
    })
  })
})()

// Aparecer al hacer scroll y barras de habilidades
;(function reveal() {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      e.target.classList.add('in')
      e.target.querySelector('.stats')?.classList.add('on')
      io.unobserve(e.target)
    }
  }, { threshold: 0.18 })
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
})()

// Código Konami: ↑ ↑ ↓ ↓ ← → ← → B A  →  modo giga pro
;(function konami() {
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
  let pos = 0
  addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
    pos = k === code[pos] ? pos + 1 : (k === code[0] ? 1 : 0)
    if (pos < code.length) return
    pos = 0
    const on = document.body.classList.toggle('giga-on')
    const g = $('#giga')
    g.querySelector('p').textContent = on ? 'MODO GIGA PRO ACTIVADO' : 'MODO GIGA PRO DESACTIVADO'
    g.hidden = false; powerup()
    setTimeout(() => { g.hidden = true }, 2000)
    if (on && !reduced) {
      for (let n = 0; n < 40; n++) {
        const c = document.createElement('i')
        c.className = 'confetti'
        c.style.left = `${Math.random() * 100}vw`
        c.style.setProperty('--c', N64[n % 4])
        c.style.animationDelay = `${Math.random() * 0.8}s`
        c.style.setProperty('--r', `${(Math.random() - 0.5) * 720}deg`)
        document.body.appendChild(c)
        setTimeout(() => c.remove(), 3600)
      }
    }
  })
})()
