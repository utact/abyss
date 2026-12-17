export function soundscape(urls) {
  const button = document.querySelector('#sound'),
    panel = document.querySelector('#mixer')
  const toggle = panel.querySelector('#mute'),
    sliders = [...panel.querySelectorAll('input')]
  let context,
    master,
    water,
    channels,
    enabled = false,
    epoch = 0,
    depth = 0,
    timer
  function ramp(param, value, time = 0.12) {
    param.setTargetAtTime(value, context.currentTime, time)
  }
  function balance() {
    if (!context) return
    const d = Math.sqrt(depth / 10935)
    const levels = [3.7, 2.7 - 1.4 * d, 3.3 * Math.exp(-depth / 3800)]
    channels.forEach(({ gain }, i) => ramp(gain.gain, (levels[i] * sliders[i].valueAsNumber) / 100))
    ramp(water.frequency, 2500 - 2180 * d, 0.4)
  }
  function init() {
    context = new AudioContext()
    master = context.createGain()
    master.gain.value = 0
    master.connect(context.destination)
    water = context.createBiquadFilter()
    water.Q.value = -3
    water.connect(master)
    channels = urls.map((url, i) => {
      const track = new Audio(url),
        gain = context.createGain()
      track.loop = true
      context
        .createMediaElementSource(track)
        .connect(gain)
        .connect(i === 1 ? water : master)
      return { track, gain }
    })
    balance()
  }
  async function play(on) {
    const id = ++epoch
    clearTimeout(timer)
    enabled = on
    button.setAttribute('aria-pressed', on)
    toggle.textContent = on ? '전체 끄기' : '전체 켜기'
    try {
      if (!context) init()
      if (on) {
        await Promise.all([context.resume(), ...channels.map(({ track }) => track.play())])
        if (id === epoch) ramp(master.gain, 1, 0.38)
      } else {
        ramp(master.gain, 0, 0.045)
        timer = setTimeout(() => {
          channels.forEach(({ track }) => track.pause())
          context.suspend()
        }, 300)
      }
    } catch {
      if (id !== epoch) return
      channels?.forEach(({ track }) => track.pause())
      enabled = false
      button.setAttribute('aria-pressed', false)
      toggle.textContent = '재생 재시도'
    }
  }
  function show(open) {
    panel.hidden = !open
    button.setAttribute('aria-expanded', open)
  }
  button.onclick = () => {
    if (panel.hidden && !enabled) play(true)
    show(panel.hidden)
  }
  toggle.onclick = () => play(!enabled)
  sliders.forEach((s) => (s.oninput = balance))
  document.addEventListener('pointerdown', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) show(false)
  })
  document.addEventListener('keydown', (e) => {
    if (!panel.hidden && ['Escape', 'h', 'H'].includes(e.key)) {
      show(false)
      button.focus()
    }
  })
  for (const name of ['wheel', 'touchmove', 'keydown'])
    panel.addEventListener(name, (e) => {
      if (!['Escape', 'h', 'H'].includes(e.key)) e.stopPropagation()
    })
  return (meters) => {
    if (Math.abs(depth - meters) < 5) return
    depth = meters
    if (enabled) balance()
  }
}
