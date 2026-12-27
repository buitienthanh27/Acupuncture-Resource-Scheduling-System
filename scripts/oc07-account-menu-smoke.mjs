import assert from 'node:assert/strict'
import {startLocalWeb} from './web.mjs'
import {launchBrowser,showStation} from './demo/browser.mjs'
import {sandbox} from './demo/database.mjs'

const demo=await startLocalWeb({port:0,createDb:()=>sandbox()})
const positions=[
  ['reception','RECEPTION'],['dispatch','DISPATCH'],['guide','GUIDE'],
  ['tech','TECHNICIAN'],['doctor','DOCTOR'],['records','RECORDS'],
]
const sizes=[[1440,900],[1024,768],[390,844],[320,680]]
const errors=[]
let browser
try{
  browser=await launchBrowser()
  for(const [username,position] of positions){
    const context=await browser.newContext({baseURL:demo.origin,hasTouch:true})
    try{
      const page=await context.newPage()
      await showStation(page)
      page.setDefaultTimeout(12000)
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto('/login')
      await page.locator('[name=username]').fill(username)
      await page.locator('[name=password]').fill(demo.password)
      await page.getByRole('button',{name:'Đăng nhập',exact:true}).click()
      if(position==='DOCTOR')await page.getByRole('button',{name:'Chọn Bàn khám'}).click()
      const account=page.getByRole('button',{name:/Menu tài khoản/})
      const exit=page.getByRole('banner').getByRole('button',{name:'Đăng xuất',exact:true})
      const menu=page.getByRole('menu')
      await account.waitFor()
      const user=await (await context.request.get('/api/v1/auth/me')).json()
      assert.equal(user.position,position)
      assert.equal(await page.getByRole('link',{name:user.displayName,exact:true}).count(),0)
      await page.evaluate(()=>document.fonts.ready.then(()=>undefined))
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height})
        await page.emulateMedia({reducedMotion:width===320?'reduce':'no-preference'})
        for(const control of [account,exit]){
          const rect=await control.boundingBox()
          assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=width+1&&rect.height>=44&&rect.width>=44,
            position+' '+width+' '+JSON.stringify(rect))
        }
        if(width<600)await account.tap()
        else await account.press('Enter')
        await menu.waitFor()
        assert.equal(new URL(page.url()).pathname,'/worklist')
        await menu.getByRole('menuitem',{name:'Đổi mật khẩu'}).waitFor()
        assert.equal(await menu.getByRole('menuitem',{name:'Đăng xuất'}).count(),0)
        assert.equal(await menu.getByRole('menuitem',{name:/Chuyển sang/}).count(),user.positions.filter(p=>p!==position).length)
        assert.equal(await menu.getByRole('menuitem',{name:'Nhập lịch sử'}).count(),
          ['RECEPTION','DOCTOR','RECORDS'].includes(position)&&
          (user.workbook?.includes('HISTORY_TEMPLATE')||user.workbook?.includes('HISTORY_PREVIEW')&&user.workbook?.includes('HISTORY_UPLOAD'))?1:0)
        await menu.evaluate(async node=>{
          await Promise.allSettled(node.getAnimations().map(a=>a.finished))
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        })
        const rect=await menu.boundingBox()
        assert.ok(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
        if(process.env.CLINICFLOW_SHOTS)await page.screenshot({animations:'disabled',
          path:process.env.CLINICFLOW_SHOTS+'/'+username+width+'.png'})
        if(width===390)await page.touchscreen.tap(16,28)
        else{
          await page.keyboard.press('ArrowDown')
          assert.ok(await menu.evaluate(el=>el.contains(document.activeElement)))
          await page.keyboard.press('Escape')
        }
        await menu.waitFor({state:'hidden'})
        if(width!==390){
          // Radix restores focus after the closing menu unmounts, in a later task.
          await account.and(page.locator(':focus')).waitFor({state:'visible',timeout:1000})
          assert.ok(await account.evaluate(el=>el===document.activeElement))
        }
      }
      await exit.tap()
      const prompt=page.getByRole('alertdialog')
      await prompt.getByRole('button',{name:'Ở lại'}).tap()
      assert.equal(await page.getByRole('alertdialog').count(),0)
      assert.equal((await context.request.get('/api/v1/auth/me')).status(),200)
      console.info(position+' · Tên, quyền, bàn phím, chạm, hủy đăng xuất · '+sizes.length+' kích thước OK')
    }finally{await context.close()}
  }
  assert.deepEqual(errors,[])
}finally{
  try{await browser?.close()}finally{await demo.close()}
}
