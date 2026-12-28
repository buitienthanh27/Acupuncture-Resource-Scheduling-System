import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {launchBrowser} from './demo/browser.mjs'
import {startLocalWeb} from './web.mjs'

// Measure the JS files actually requested by a fresh browser, including modulepreload.
// gzip is an estimate per file, independent of transport compression in the demo.
const assets = process.env.CLINICFLOW_WEB_ASSETS ?? 'dist/web'
const baseline = process.argv.includes('--baseline')
const demo = await startLocalWeb({port:0})
let browser
try {
  browser = await launchBrowser()
  for (const username of ['reception','dispatch','doctor','tech','guide','records']) {
    const page = await browser.newPage()
    page.setDefaultTimeout(12000)
    const files = new Set()
    const errors = []
    page.on('pageerror',error=>errors.push(error.name))
    page.on('response',response=>{
      const url = new URL(response.url())
      if (url.origin !== demo.origin || !/^\/assets\/[\w.-]+\.js$/.test(url.pathname)) return
      if (!response.ok()) errors.push(response.status())
      files.add(url.pathname)
    })
    async function measure(stage) {
      let raw = 0, gzip = 0
      for (const file of files) {
        const body = await readFile(join(assets,file))
        raw += body.length
        gzip += gzipSync(body).length
      }
      assert.ok(raw>0)
      assert.deepEqual(errors,[])
      if (stage!=='login' || username==='reception') console.info(stage,{files:files.size,raw,gzip})
      if (baseline) return
      if (stage==='login') assert.ok(raw<500000,'Login JS including preload exceeds 500 kB')
      if (stage!=='reception') assert.ok(![...files].some(f=>f.startsWith('/assets/WebDesk-')))
      if (stage!=='dispatch') assert.ok(![...files].some(f=>f.startsWith('/assets/Dispatch-')))
      if (stage!=='doctor') assert.ok(![...files].some(f=>f.startsWith('/assets/Doctor-')))
    }
    await page.goto(demo.origin+'/login')
    await page.locator('[name=username]').fill(username)
    await page.locator('[name=password]').fill(demo.password)
    await measure('login')
    await page.getByRole('button',{name:'Đăng nhập',exact:true}).click()
    if (username==='doctor') await page.getByRole('button',{name:'Chọn Bàn khám'}).click()
    await page.waitForURL(demo.origin+'/worklist')
    await page.locator('h1').waitFor()
    if (username==='dispatch') await page.getByText('Phòng thủ thuật',{exact:true}).first().waitFor()
    if (username==='records') await page.getByText('Hồ sơ được giao',{exact:true}).first().waitFor()
    await measure(username)
    if (!baseline && username==='reception') {
      // Block both preload and import of the same file until the operator retries.
      const desk = [...files].find(file=>file.startsWith('/assets/WebDesk-'))
      assert.ok(desk)
      await page.route(demo.origin+desk,route=>route.abort('failed'))
      await page.reload()
      const alert = page.getByRole('alert').filter({hasText:'Chưa mở được vị trí'})
      await alert.waitFor()
      assert.equal(await page.getByRole('searchbox',{name:'Tìm bệnh nhân'}).count(),0)
      await page.unroute(demo.origin+desk)
      await alert.getByRole('button',{name:'Tải lại'}).click()
      await page.getByRole('searchbox',{name:'Tìm bệnh nhân'}).waitFor()
      assert.deepEqual(errors,[])
      console.info('Worklist chunk failure and manual recovery OK')
    }
    await page.close()
  }
} finally {
  try { await browser?.close() } finally { await demo.close() }
}
