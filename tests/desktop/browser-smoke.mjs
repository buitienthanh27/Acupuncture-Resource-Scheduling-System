import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import { startHost } from '../../dist/backend/bootstrap/startup.js'
import { settings } from '../../dist/backend/config/settings.js'

const browser = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find((file) => existsSync(file))
if (!browser) throw new Error('Not Run: local Chrome or Edge required')
const content = readdirSync('dist/frontend/assets')
  .filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(path.join('dist/frontend/assets', f), 'utf8'))
  .join('')
if (
  [
    'CLINICFLOW_DB_',
    'postgres://',
    'postgresql://',
    '127.0.0.1:3210',
    'cf-bundle-test-only',
    process.env.CLINICFLOW_DB_PASSWORD
  ].some((value) => value && content.includes(value))
) {
  throw new Error('Private configuration or dev endpoint in browser assets')
}
if (!content.includes('/health/live')) throw new Error('Missing health client')
console.info('PASS bundle scan')

async function checkStates(page, origin, width, height) {
  await page.setViewportSize({ width, height })
  const failures = []
  const calls = []
  const first = Promise.withResolvers()
  const retry = Promise.withResolvers()
  const unexpected = []
  page.on('pageerror', (error) => failures.push(error.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) {
      unexpected.push(url.hostname)
      return route.abort()
    }
    if (url.pathname !== '/health/live') return route.continue()
    calls.push(url.pathname)
    if (calls.length === 1) return first.resolve(route)
    if (calls.length === 2) return retry.resolve(route)
    return route.continue()
  })
  const button = page.getByRole('button')
  const heading = page.getByRole('heading')
  let anchor
  async function verify(state, title) {
    await page.locator('main[data-connection="' + state + '"]').waitFor()
    assert.equal(await heading.textContent(), title)
    await page.evaluate(() => document.fonts.ready.then(() => true))
    assert.equal(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= window.innerWidth &&
          document.documentElement.scrollHeight <= window.innerHeight
      ),
      true
    )
    const bounds = await heading.boundingBox()
    anchor ??= bounds
    assert.deepEqual(bounds, anchor)
    if (process.argv.includes('--screenshots')) {
      await page.screenshot({ path: 'tmp/connection/' + width + '-' + state + '.png' })
    }
  }
  await page.goto(origin)
  await verify('checking', 'Đang kết nối')
  assert.equal(await button.count(), 0)
  assert.equal(
    await page.evaluate(() =>
      [...document.fonts].some((font) => font.family.includes('Be Vietnam Pro') && font.status === 'loaded')
    ),
    true
  )
  assert.equal(await page.evaluate(() => document.querySelector('header img').naturalWidth > 0), true)
  await (await first.promise).abort()
  await verify('unavailable', 'Chưa thể kết nối')
  const buttonBounds = await button.boundingBox()
  assert.ok(buttonBounds.height >= 48)
  await page.keyboard.press('Tab')
  assert.equal(
    await button.evaluate((el) => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'),
    true
  )
  await page.keyboard.press('Enter')
  await verify('retrying', 'Đang kết nối lại')
  assert.equal(await button.isDisabled(), true)
  assert.deepEqual(await button.boundingBox(), buttonBounds)
  await page.keyboard.press('Space')
  if (width === 1024) assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
  await (await retry.promise).fulfill({ status: 503, body: 'PRIVATE_TEST_DETAIL' })
  // Substring matching also finds the busy label “Đang thử lại”.
  await page.getByRole('button', { name: 'Thử lại', exact: true }).waitFor()
  assert.equal(await button.isEnabled(), true)
  assert.equal(await button.evaluate((el) => el === document.activeElement), true)
  assert.doesNotMatch(await page.locator('body').innerText(), /PRIVATE_TEST_DETAIL|127\.0\.0\.1/)
  await page.keyboard.press('Space')
  await verify('connected', 'Đã kết nối')
  assert.equal(await button.count(), 0)
  assert.equal(calls.length, 3)
  assert.deepEqual(unexpected, [])
  assert.deepEqual(failures, [])
  console.info('PASS four states, keyboard retry, layout and local resources at ' + width + 'x' + height)
}

const config = settings(process.env)
const host = await startHost(config)
let vite, chrome
try {
  vite = await createServer({ root: path.resolve('src/frontend'), server: { host: '127.0.0.1', strictPort: true } })
  await vite.listen()
  chrome = await chromium.launch({
    executablePath: browser,
    headless: true,
    env: Object.fromEntries(
      Object.entries(process.env).filter(([key]) =>
        /^(SystemRoot|WINDIR|TEMP|TMP|LOCALAPPDATA|APPDATA|USERPROFILE|PATH)$/i.test(key)
      )
    )
  })
  console.info('Browser ' + chrome.version())
  const origin = 'http://127.0.0.1:' + host.port
  for (const url of [config.spaOrigin, origin]) {
    const page = await chrome.newPage()
    await page.goto(url)
    await page.getByRole('heading', { name: 'Đã kết nối' }).waitFor({ timeout: 7000 })
    await page.close()
    console.info('PASS browser health for ' + url)
  }
  for (const [width, height] of [
    [1440, 900],
    [1024, 768]
  ]) {
    const page = await chrome.newPage({ reducedMotion: width === 1024 ? 'reduce' : 'no-preference' })
    page.setDefaultTimeout(7000)
    await checkStates(page, origin, width, height)
    await page.close()
  }
} finally {
  await chrome?.close()
  await vite?.close()
  await host.close()
}
