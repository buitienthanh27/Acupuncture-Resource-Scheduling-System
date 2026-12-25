import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

export const headed = process.argv.includes('--headed')

export async function launchBrowser() {
  const executablePath = [
    process.env.CLINICFLOW_BROWSER,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ].find(file => file && existsSync(file))
  if (!executablePath) throw new Error('Cần Chrome hoặc Edge, có thể đặt CLINICFLOW_BROWSER')
  const browser = await chromium.launch({ executablePath, headless: !headed, slowMo: headed ? 160 : 0 })
  console.info('OC-07 · Chromium ' + browser.version() + (headed ? ' · Có cửa sổ' : ''))
  return browser
}

export function showStation(page) {
  return headed ? page.bringToFront() : Promise.resolve()
}
