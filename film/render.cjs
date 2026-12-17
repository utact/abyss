const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { spawn, execFileSync } = require('node:child_process')
const { once } = require('node:events')
const { chromium } = require('playwright')
const folder = path.resolve(process.argv[2] || 'film-build')
const frames = Number(process.argv[3] || 10800)
if (!Number.isInteger(frames) || frames < 1 || frames > 10800) throw Error('Invalid frame count')
const fps = 60
const samples = 32
process.chdir(path.join(__dirname, '..'))
fs.mkdirSync(folder, { recursive: true })
const capture = path.join(folder, 'capture.html')
async function render() {
  execFileSync('python3', ['pack.py', '--film', capture])
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
  })
  const errors = []
  let encoder
  try {
    const page = await browser.newPage({ viewport: { width: 3840, height: 2160 }, offline: true })
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 280)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 280))
    })
    await page.goto(pathToFileURL(capture).href)
    await page.waitForFunction(() => typeof window.exposure === 'function', null, { timeout: 30000 })
    encoder = spawn(
      process.env.FFMPEG || 'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-vcodec',
        'png',
        '-i',
        '-',
        '-an',
        '-vf',
        'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-colorspace',
        'bt709',
        '-c:v',
        'libx264',
        '-crf',
        '16',
        '-threads',
        '4',
        '-preset',
        'fast',
        '-g',
        '120',
        path.join(folder, 'clip0.mp4'),
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    const closed = once(encoder, 'exit')
    for (let i = 0; i < frames; i++) {
      const data = await page.evaluate(
        ({ sec, fps, samples }) => {
          window.exposure(sec, fps, samples)
          return document.querySelector('canvas').toDataURL('image/png').split(',')[1]
        },
        { sec: i / fps, fps, samples },
      )
      if (errors.length) throw Error(errors[0])
      if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await once(encoder.stdin, 'drain')
      if (i % 60 === 0) console.log(i, frames)
    }
    encoder.stdin.end()
    const [code] = await closed
    if (code) throw Error('Encoding failed ' + code)
  } finally {
    if (encoder && encoder.exitCode === null) encoder.kill()
    await browser.close()
    fs.unlinkSync(capture)
  }
}
render().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
