const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

async function check(url) {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({
      viewport: { width: 1024, height: 640 },
      offline: url.protocol === 'file:',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    await page.goto(url.href)
    await page.locator('#status').waitFor({ state: 'hidden' })
    await page.locator('#book').click()
    const cards = page.locator('article button')
    await page
      .locator('article img')
      .evaluateAll((images) => Promise.all(images.map((img) => img.decode())))
    const target = cards.filter({ hasText: 'Vampyroteuthis' })
    await target.click()
    const reach = (depth) =>
      page.waitForFunction((value) => document.querySelector('#meters').textContent === value, depth)
    await reach('780')
    await page.locator('#tag').click()
    assert.equal(await page.locator('#profile h2').textContent(), '흡혈오징어')
    await page.keyboard.press('ArrowLeft')
    await page.locator('#plus').click()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.locator('#reset').click()
    await page.keyboard.press('Escape')
    await page.locator('aside').waitFor({ state: 'hidden' })
    await page.mouse.move(200, 300)
    await page.mouse.wheel(0, 410)
    await reach('1,115')
    await page.keyboard.press('End')
    await reach('10,935')
    await page.locator('#auto').click()
    await reach('0')
    assert.deepEqual(errors, [])
    console.log('Atlas, inspection, viewport change, descent and return passed.')
  } finally {
    await browser.close()
  }
}

const input = process.argv[2] || 'ABYSS.html'
check(/^https?:/.test(input) ? new URL(input) : pathToFileURL(input)).catch((error) => {
  console.error(error)
  process.exitCode = 1
})
