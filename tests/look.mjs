import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('console', (msg) => console.log(msg.type(), msg.text().slice(0, 310)))
page.on('pageerror', (err) => console.log('error', err.message.slice(0, 500)))
page.on('requestfailed', (r) => console.log('failed', r.url()))
await page.goto(process.env.BASE || 'http://127.0.0.1:4173/')
await page.waitForSelector('.ready', { timeout: 15000 }).catch(() => {})
await page.waitForTimeout(1000)
console.log((await page.locator('body').innerText()).slice(-600))
for (const [width, height] of [
  [1440, 900],
  [1280, 720],
]) {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(400)
  await page.screenshot({ path: '.shots/' + width + '.png' })
}
if (await page.locator('.ready').count()) {
  await page.getByTitle('Run code', { exact: true }).click()
  await page.waitForTimeout(1500)
  console.log((await page.locator('body').innerText()).slice(-700))
  await page.screenshot({ path: '.shots/first.png' })
}
await browser.close()
