import { existsSync } from 'node:fs'
import { chromium, devices, webkit } from 'playwright-core'

export const headed = process.argv.includes('--headed')

export async function launchBrowser() {
  const executablePath = [
    process.env.CLINICFLOW_BROWSER,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ].find((file) => file && existsSync(file))
  if (!executablePath) throw new Error('Cần Chrome hoặc Edge, có thể đặt CLINICFLOW_BROWSER')
  const browser = await chromium.launch({ executablePath, headless: !headed, slowMo: headed ? 160 : 0 })
  console.info('OC-07 · Chromium ' + browser.version() + (headed ? ' · Có cửa sổ' : ''))
  return browser
}

export function showStation(page) {
  return headed ? page.bringToFront() : Promise.resolve()
}

// In a paired device run capture each station at its actual viewport.
export function captureSizes(viewport, mobile) {
  if (mobile) return [[viewport.width, viewport.height]]
  return [
    [1440, 900],
    [1024, 768],
    [390, 844],
    [320, 680]
  ]
}

// Keep the desktop station on Chrome and emulate only the designated phone.
export async function mobileStation(desktop) {
  const flag = process.argv.find((arg) => arg.startsWith('--mobile='))
  if (!flag) return
  const model = flag === '--mobile=ios' ? 'iPhone 15' : flag === '--mobile=android' ? 'Pixel 7' : null
  if (!model) throw Error('Chọn --mobile=android hoặc --mobile=ios')
  const { defaultBrowserType, ...options } = devices[model]
  const browser = defaultBrowserType === 'webkit' ? await webkit.launch({ headless: !headed }) : desktop
  console.info('Mô phỏng', model, defaultBrowserType, browser.version(), options.viewport)
  return { browser, options, close: () => (browser !== desktop ? browser.close() : undefined) }
}
