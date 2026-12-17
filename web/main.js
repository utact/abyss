import { resource } from './resources.js'
import { soundscape } from './sound.js'
import { diveAt, timeAt, eyeTime, crownTime, duration, elapsed, cueAt } from './voyage.js'
import { margins } from './margins.js'
import { photo } from './anatomy.js'
import { optics } from './optics.js'
import { visitors } from './visitors.js'
import { colonies } from './colonies.js'
import { terrain } from './terrain.js'
import { shoal } from './shoal.js'
import * as T from './three.module.min.js'
import { passage } from './passage.js'
import { water } from './water.js'
import data, { extra, stops, captions } from './species.js'
const specimens = data.concat(extra)
const ordered = stops.map((_, i) => i).sort((a, b) => stops[a] - stops[b])
const $ = (s) => document.querySelector(s)
export async function start(capture) {
  const sim = (await WebAssembly.instantiate(await (await fetch(resource('dive.wasm'))).arrayBuffer()))
    .instance.exports
  const renderer = new T.WebGLRenderer({ canvas: $('#sea'), antialias: false })
  const status = $('#status')
  let lost = false
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    lost = true
    status.hidden = false
    status.textContent = '그래픽 연결을 복구하는 중…'
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false
    last = performance.now()
    if (!capture) requestAnimationFrame(frame)
  })
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(39, 1, 0.1, 90)
  cam.position.z = 10
  const textures = Object.fromEntries(
    await Promise.all(
      [
        'whale.png',
        'rare.jpg',
        'fish.jpg',
        'mantles.jpg',
        'cucumber.jpg',
        'amphipod.jpg',
        'jellies.jpg',
        'visitors.jpg',
      ].map(async (name) => [name.split('.')[0], await photo(resource('assets/' + name))]),
    ),
  )
  const ocean = await water(scene, sim),
    school = shoal(scene, sim, textures.visitors),
    fauna = visitors(scene, textures),
    bloom = colonies(scene, textures.jellies),
    floor = await terrain(scene, sim)
  const key = new T.DirectionalLight(0xcfffff, 3.1)
  key.position.set(-3, 6, 3)
  const rim = new T.DirectionalLight(0x67dfff, 4)
  rim.position.set(1, 2, -3)
  scene.add(key, rim, new T.HemisphereLight(0x94eaff, 0x6286bd, 1.3))
  function resize() {
    renderer.setPixelRatio(
      Math.min(2.5, Math.max(1.28, devicePixelRatio), Math.sqrt(8294400 / (innerWidth * innerHeight))),
    )
    renderer.setSize(innerWidth, innerHeight)
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  const names = ['표해수층', '중심해수층', '점심해수층', '심해수층', '초심해수층']

  let pos = 0,
    target = 0,
    voyage = 0,
    t = 0,
    last = performance.now(),
    index = -1,
    auto = false,
    mouse = 0,
    my = 0,
    returning = false
  const borders = margins(cam),
    compose = optics(renderer),
    travel = passage(scene, cam, textures),
    dialog = $('dialog'),
    article = $('article')
  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
  const fmt = (x) => number.format(x)
  function setAuto(v) {
    auto = v
    const label = v || returning ? 'Ⅱ　정지' : pos > 8.99 ? '↑　수면으로' : '▷　자동 하강'
    if ($('#auto').title !== label) {
      $('#auto').title = label
      $('#auto').setAttribute('aria-label', label.slice(1).trim())
      $('#auto').innerHTML =
        '<svg viewBox="0 0 24 24"><path d="' +
        (v || returning
          ? 'M8 6v12m8-12v12'
          : pos > 8.99
            ? 'M12 20V4M5 11l7-7 7 7'
            : 'M7 4L20 12L7 20Z') +
        '"/></svg><span>' +
        label.slice(1).trim() +
        '</span>'
    }
    $('#auto').setAttribute('aria-pressed', v || returning)
  }
  function go(x) {
    returning = false
    setAuto(false)
    target = T.MathUtils.clamp(x, 0, data.length - 1)
  }
  function home() {
    go(0)
    returning = true
    setAuto(false)
  }
  function toggle() {
    if (returning || auto) go(pos)
    else if (pos > 8.99) home()
    else {
      target = pos
      setAuto(true)
    }
  }
  let observing = false,
    yaw = 0,
    pitch = 0,
    zoom = 1,
    drag = null
  function resetView() {
    yaw = 0
    pitch = 0
    zoom = 1
  }
  function leave() {
    if (!observing) return
    observing = false
    document.body.classList.remove('observing')
    $('aside').hidden = true
    drag = null
    resetView()
    $('#tag').focus({ preventScroll: true })
  }
  function magnify(x) {
    zoom = T.MathUtils.clamp(zoom + x, 0.6, 1.85)
  }
  $('#exit').onclick = leave
  $('#reset').onclick = resetView
  $('#minus').onclick = () => magnify(-0.18)
  $('#plus').onclick = () => magnify(0.18)
  const canvas = $('#sea')
  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (!dialog.open) e.preventDefault()
    },
    { passive: false },
  )
  let down
  canvas.onpointerdown = (e) => {
    if (document.body.classList.contains('cinema')) {
      document.body.classList.toggle('peek')
      return
    }
    if (!observing) {
      down = [e.clientX, e.clientY]
      return
    }
    canvas.setPointerCapture(e.pointerId)
    drag = [e.clientX, e.clientY]
  }
  canvas.onpointerup = (e) => {
    drag = null
    if (
      !observing &&
      !document.body.classList.contains('cinema') &&
      down &&
      Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7 &&
      travel.hit(e.clientX, e.clientY, index)
    )
      $('#tag').click()
    down = null
  }
  canvas.onpointercancel = () => {
    drag = null
    down = null
  }
  const portraits = specimens.map((_, i) => resource('atlas/' + i + '.jpg'))
  const ticks = data.map((d, i) => {
    const b = document.createElement('button')
    b.textContent = fmt(sim.depth(i))
    b.title = d[0] + ' · ' + b.textContent + ' m'
    b.setAttribute('aria-label', b.title)
    b.onclick = () => go(i)
    $('nav').append(b)
    return b
  })
  window.onwheel = (e) => {
    if (observing) {
      if (e.target === canvas) magnify(-e.deltaY * 0.001)
      return
    }
    if (!dialog.open) go((returning ? pos : target) + (e.deltaY * (e.deltaMode ? 15 : 1)) / 820)
  }
  let touch = 0
  window.ontouchstart = (e) => (touch = e.touches[0].clientY)
  window.ontouchmove = (e) => {
    if (!dialog.open && !observing) {
      const y = e.touches[0].clientY
      go((returning ? pos : target) + (touch - y) / Math.max(280, innerHeight * 0.65))
      touch = y
    }
  }
  window.onpointermove = (e) => {
    if (observing) {
      if (drag) {
        yaw += (e.clientX - drag[0]) * 0.009
        pitch = T.MathUtils.clamp(pitch + (e.clientY - drag[1]) * 0.009, -1.35, 1.35)
        drag = [e.clientX, e.clientY]
      }
      return
    }
    mouse = e.clientX / innerWidth - 0.5
    my = e.clientY / innerHeight - 0.5
    if (e.pointerType === 'mouse' && e.target === canvas)
      canvas.style.cursor = travel.hit(e.clientX, e.clientY, index) ? 'pointer' : ''
  }
  window.onkeydown = (e) => {
    if (dialog.open) return
    if (observing) {
      if (e.key === 'Escape') leave()
      if (e.key === 'ArrowLeft') yaw -= 0.16
      if (e.key === 'ArrowRight') yaw += 0.16
      if (e.key === 'ArrowUp') pitch = Math.max(-1.35, pitch - 0.16)
      if (e.key === 'ArrowDown') pitch = Math.min(1.35, pitch + 0.16)
      if (e.key.startsWith('Arrow')) e.preventDefault()
      return
    }
    if (e.key.toLowerCase() === 'h') cinema(!document.body.classList.contains('cinema'))
    if (e.key === 'Escape') cinema(false)
    const x = { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1, Home: -10, End: 10 }[e.key]
    if (x) {
      e.preventDefault()
      const next = (x > 0 ? ordered : ordered.slice().reverse()).find(
        (j) => x * (stops[j] - target) > 0.001,
      )
      go(Math.abs(x) === 10 || next === undefined ? (x > 0 ? 9 : 0) : stops[next])
    }
  }
  $('#auto').onclick = toggle

  function cinema(on) {
    document.body.classList.remove('peek')
    document.body.classList.toggle('cinema', on)
    $('#restore').hidden = !on
  }
  $('#cinema').onclick = () => cinema(true)
  $('#restore').onclick = () => cinema(false)
  const full = $('#full')
  full.hidden = !document.fullscreenEnabled
  document.addEventListener('fullscreenchange', () => {
    const active = Boolean(document.fullscreenElement)
    full.title = active ? '전체 화면 종료' : '전체 화면'
    full.setAttribute('aria-label', full.title)
    full
      .querySelector('path')
      .setAttribute(
        'd',
        active ? 'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6' : 'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
      )
  })
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      full.hidden = true
    }
  }
  $('#close').onclick = () => dialog.close()
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close()
  }
  $('#book').onclick = () => {
    go(pos)
    if (!article.children.length)
      ordered.forEach((i) => {
        const [name, latin, desc] = specimens[i]
        const card = document.createElement('button')
        const depth = fmt(sim.depth(stops[i]))
        card.innerHTML = `<img alt="" src="${portraits[i]}" width="2048" height="1152"><span class="entry"><span class="line"><b>${name}</b><small>${depth} m</small></span><i>${latin}</i><span class="note">${desc}</span></span>`
        card.setAttribute('aria-label', name + ' · ' + depth + ' m로 이동')
        card.onclick = () => {
          dialog.close()
          go(stops[i])
        }
        article.append(card)
      })
    const selected = article.children[ordered.indexOf(index)]
    for (const card of article.children) card.setAttribute('aria-current', card === selected)
    dialog.showModal()
    article.scrollTop = selected.offsetTop - article.offsetTop
  }
  $('#tag').onclick = () => {
    go(stops[index])
    const [name, latin, desc, url] = specimens[index]
    observing = true
    canvas.style.cursor = ''
    document.body.classList.add('observing')
    $('aside').hidden = false
    $('#exit').focus()
    $('#profile').innerHTML =
      '<small>' +
      fmt(sim.depth(stops[index])) +
      ' m · 관찰 지점</small><h2>' +
      name +
      '</h2>' +
      latin +
      '<div>' +
      desc +
      '</div><a href="' +
      url +
      '" target="_blank" rel="noopener">연구 자료 ↗</a>'
  }
  const mix = soundscape(['audio/music.m4a', 'audio/water.m4a', 'audio/calls.m4a'].map(resource))
  let dwell = 0
  function frame(now, sample) {
    if (lost) return
    const dt = sample?.step ?? Math.min(0.075, (now - last) / 1000)
    last = now
    t = sample ? now : t + dt
    if (returning && pos === 0) go(0)
    if (sample) {
      voyage = cueAt(t)
      pos = target = diveAt(voyage)
    }
    const wasBottom = pos > 8.99
    if (auto && !dialog.open) {
      voyage = cueAt(Math.min(elapsed(duration), elapsed(voyage) + dt))
      target = diveAt(voyage)
      if (voyage === duration) setAuto(false)
      pos = target
    } else if (pos === 0 && target === 0 && voyage < 6 && !dialog.open && !observing) {
      voyage = Math.min(6, voyage + dt)
    } else if (pos !== target) {
      const destination = (elapsed(timeAt(target)) - 6) / 19
      const head = sim.advance((elapsed(voyage) - 6) / 19, destination, dt)
      const settled = Math.abs(destination - head) < 0.0001
      voyage = cueAt(6 + 19 * (settled ? destination : head))
      pos = settled ? target : diveAt(voyage)
    }
    if (wasBottom !== pos > 8.99) setAuto(auto)
    const depth = sim.depth(pos),
      z = sim.zone(depth),
      station = Math.round(pos)
    const cut = elapsed(voyage)
    const insert = Math.abs(cut - eyeTime) < 7.8 ? 15 : Math.abs(cut - crownTime) < 7.55 ? 16 : null
    const candidate =
      insert ?? ordered.find((j) => j >= 10 && j < 15 && Math.abs(voyage - 6 - stops[j] * 12) < 1.9)
    const i = candidate ?? station
    mix(depth)
    if (i !== index || !ticks[station].classList.contains('active')) {
      if (i !== index) dwell = 0
      index = i
      setAuto(auto)
      ticks.forEach((b, j) => b.classList.toggle('active', station === j))
      $('#animal').textContent = specimens[i][0]
      $('#latin').textContent = specimens[i][1]
      $('#caption').textContent = captions[i]
    }
    const meter = fmt(depth)
    if ($('#meters').textContent !== meter) $('#meters').textContent = meter
    if ($('#zone').textContent !== names[z]) {
      $('#zone').textContent = names[z]
    }
    const view = travel.update(t, dt, pos, i, observing, zoom, yaw, pitch, mouse, my, voyage)
    const dark = T.MathUtils.smoothstep(pos, 1.1, 3.2)
    key.position.set(-3 + 1.38 * Math.sin(0.29 * t), 6 - 3.4 * dark, 3 + 1.1 * Math.cos(t * 0.23))
    key.intensity = 2.82 + 0.26 * Math.sin(t * 0.64)
    rim.intensity = 3.46 + 0.44 * Math.cos(t * 0.31)
    fauna(t, pos, cam.aspect, view.veil)
    bloom(t, pos, cam.aspect, view.veil)
    floor(pos, t, view.subject)
    school(t, pos, dt, view.veil)
    ocean(t, pos, cam.aspect, view.gazeX, view.gazeY)
    const delta =
        i >= 15
          ? Math.abs(cut - (i === 15 ? eyeTime : crownTime)) / 50
          : Math.abs(voyage - 6 - 12 * stops[i]) / 12,
      tag = $('#tag')
    const extraShot = i >= 10
    const nearby = delta < (extraShot ? 0.13 : 0.23) || pos === 9
    if (
      nearby &&
      !observing &&
      !dialog.open &&
      !document.body.classList.contains('cinema') &&
      (auto || Math.abs(target - pos) < 0.016)
    )
      dwell += dt
    tag.classList.toggle('explain', nearby && dwell > 0.67 && dwell < 6.9)
    const limit = extraShot
      ? 0.157
      : ordered.some((j) => j >= 10 && Math.abs(stops[j] - i) === 0.5)
        ? 0.335
        : 0.37
    document.body.classList.toggle('begun', pos > 0.025)

    const occlusion = 1 - T.MathUtils.smoothstep(Math.abs(voyage - 9.63), 0.6, 1.69)
    tag.style.opacity =
      i === 9 && pos === 9
        ? 1
        : (1 - occlusion) * (1 - T.MathUtils.smoothstep(delta, limit * 0.64, limit))
    tag.style.visibility = (occlusion > 0.98 || delta >= limit) && pos !== 9 ? 'hidden' : 'visible'
    const closePass = Math.max(
      1 - T.MathUtils.smoothstep(Math.abs(cut - eyeTime), 6, 9),
      1 - T.MathUtils.smoothstep(Math.abs(cut - crownTime), 5, 8),
      1 - T.MathUtils.smoothstep(Math.abs(voyage - 9.63), 1.16, 2.9),
      1 - T.MathUtils.smoothstep(Math.abs(voyage - 37.35), 1.18, 2.3),
    )
    borders.update(t, pos, Math.max(view.focus, closePass))
    if (sample) sample.offset(cam)
    compose(scene, cam, pos, t, borders.near, sample)
    if (sample) cam.clearViewOffset()
    $('#status').hidden = true
    if (!capture) requestAnimationFrame(frame)
  }
  if (capture) return capture(renderer, frame)
  requestAnimationFrame(frame)
}
