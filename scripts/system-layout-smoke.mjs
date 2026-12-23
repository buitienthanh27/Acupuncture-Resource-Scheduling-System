import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { startLocalWeb } from './web.mjs'

const executablePath = [
  process.env.CLINICFLOW_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(file => file && existsSync(file))
if (!executablePath) throw new Error('Cần Chrome hoặc Edge, có thể đặt CLINICFLOW_BROWSER')
const demo = await startLocalWeb({port:Number(process.env.CLINICFLOW_SMOKE_PORT??0)})
let browser
const failures=[]
const origin=demo.origin
try{
  browser=await chromium.launch({executablePath,headless:true})
  async function screen(width=1440,height=900){
    const context=await browser.newContext({baseURL:origin,viewport:{width,height}})
    const page=await context.newPage()
    page.setDefaultTimeout(6500)
    page.on('pageerror',e=>failures.push(e.message))
    page.on('response',r=>{if(r.status()>=500)failures.push(r.status()+' '+new URL(r.url()).pathname)})
    return page
  }
  async function login(page,name,password=demo.password,path='/login'){
    await page.goto(path)
    await page.locator('[name=username]').fill(name)
    await page.locator('[name=password]').fill(password)
    await page.getByRole('button',{name:'Đăng nhập',exact:true}).click()
  }
  const page=await screen(1440,900)
  const views=[]
  const sizes=[[320,568],[360,740],[390,844],[430,932],[460,800],[461,800],[568,320],[640,360],[760,680],[761,680],[768,1024],[820,1180],[844,390],[920,600],[921,600],[1024,768],[1239,800],[1240,800],[1280,720],[1440,900],[1920,1080]]
  const check=async (label,images=false)=>{
    views.push(label)
    const issues=[]
    for(const [w,h] of sizes){
      await page.setViewportSize({width:w,height:h})
      await page.evaluate(()=>document.fonts.ready)
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      const problems=await page.evaluate(()=>{
        const visible=[...document.querySelectorAll('main,main form,main nav,main header,main footer,table,form,dialog[open],dialog header,dialog footer,section,fieldset,aside,button,select,[tabindex="0"]')]
          .filter(el=>el.clientWidth>0&&el.getBoundingClientRect().height>0)
        const problems=visible.filter(el=>el.scrollWidth>el.clientWidth+2&&el.tagName!=='SELECT')
          .map(el=>el.localName+'.'+el.className.slice(0,12)+'+'+(el.scrollWidth-el.clientWidth))
        if(document.documentElement.scrollWidth>innerWidth)problems.push('document')
        for(const b of document.querySelectorAll('dialog[open] footer button,dialog[open] header button')){
          const r=b.getBoundingClientRect()
          if(r.height&&(r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1))problems.push('overlay controls')
        }
        return [...new Set(problems)]
      })
      if(problems.length)issues.push(w+' '+problems.join(','))
      if(images&&process.env.CLINICFLOW_SCREEN_DIR&&[390,768,844,1440].includes(w)) {
        await page.waitForTimeout(230)
        await page.screenshot({path:process.env.CLINICFLOW_SCREEN_DIR+'/sys-'+label+'-'+w+'.png'})
      }
    }
    if(issues.length)failures.push(label+' '+issues.join(' / '))
    console.info(label, issues.length?issues.slice(0,2):'OK')
  }
  const hit=name=>page.getByRole('button',{name,exact:true}).click()
  await page.goto('/login')
  await page.locator('[name=username]').waitFor()
  await check('login',true)
  await login(page,'owner',demo.password,'/users')
  await page.getByRole('button',{name:'Chi tiết doctor',exact:true}).waitFor()
  await check('accounts',true)
  await hit('Thêm tài khoản')
  const dialog=page.getByRole('dialog')
  await dialog.locator('[name=username]').fill('sample')
  await dialog.getByLabel('Bác sĩ',{exact:true}).check()
  await page.waitForTimeout(320)
  await check('account-drawer',true)
  await page.keyboard.press('Escape')
  await page.getByRole('alertdialog').waitFor()
  await page.waitForTimeout(250)
  await check('discard',true)
  await hit('Bỏ thay đổi')
  await hit('Thêm tài khoản')
  await dialog.locator('[name=username]').fill('responsive.test')
  await dialog.locator('[name=displayName]').fill('Nhân viên phụ trách tiếp nhận tại quầy dành cho bệnh nhân mới')
  await dialog.getByLabel('Tiếp nhận',{exact:true}).check()
  await hit('Tạo tài khoản')
  await dialog.getByRole('button',{name:'Hiện mật khẩu'}).waitFor()
  await check('temporary')
  await dialog.getByRole('checkbox').check()
  await dialog.getByRole('button',{name:'Đóng',exact:true}).click()
  await page.goto('/role-templates')
  await hit('Tạo mẫu mới')
  await dialog.getByLabel('Tên mẫu').fill('Nhóm tiếp nhận')
  await dialog.getByLabel('Xem chi tiết được giao').check()
  await page.waitForTimeout(300)
  await check('template',true)
  await hit('Tạo mẫu')
  await page.getByText('Đã tạo mẫu phân quyền.').waitFor()
  await check('templates',true)
  await page.goto('/settings')
  await page.getByRole('switch').first().waitFor()
  await check('settings',true)
  await hit('Lịch làm việc và ngày nghỉ')
  await check('calendar',true)
  await hit('Thêm ngày')
  await dialog.getByRole('combobox').selectOption('custom')
  await page.waitForTimeout(300)
  await check('shifts',true)
  await page.keyboard.press('Escape')
  await hit('Bỏ thay đổi')
  await hit('Kỳ xuất hồ sơ')
  await hit('Chỉnh kỳ xuất')
  await page.waitForTimeout(300)
  await check('period',true)
  await page.goto('/sessions')
  await page.getByText('Phiên này').waitFor()
  await check('sessions',true)
  await page.goto('/audit')
  await page.getByRole('row').nth(1).waitFor()
  await check('audit',true)
  await page.getByRole('row').filter({hasText:'Tạo mẫu vai trò'}).first().getByRole('button').click()
  await page.waitForTimeout(300)
  await check('audit-detail',true)
  await page.goto('/change-password')
  await page.locator('[name=current]').waitFor()
  await check('password',true)
  await login(page,'doctor')
  await page.getByRole('heading',{name:'Chọn vị trí làm việc'}).waitFor()
  await check('positions',true)
  await hit('Chọn Bàn khám')
  await page.getByRole('heading',{name:'Bàn khám',exact:true}).waitFor()
  await check('worklist',true)
  await hit('Đăng xuất')
  await page.getByRole('alertdialog').waitFor()
  await check('logout',true)
  const mobile=await browser.newContext({baseURL:origin,isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  const phone=await mobile.newPage()
  phone.setDefaultTimeout(6500)
  phone.on('pageerror',e=>failures.push(e.message))
  await login(phone,'owner',demo.password,'/users')
  const tap=name=>phone.getByRole('button',{name,exact:true}).tap()
  await tap('Mở menu')
  await phone.getByRole('dialog',{name:'Điều hướng mở rộng'}).waitFor()
  await phone.touchscreen.tap(374,300)
  await phone.getByRole('dialog').waitFor({state:'hidden'})
  await phone.getByLabel('Tài khoản người trực').tap()
  await phone.getByRole('link',{name:'Đổi mật khẩu'}).waitFor()
  await phone.touchscreen.tap(10,273)
  await phone.getByLabel('Trang hệ thống').selectOption('/settings')
  await phone.getByLabel('Mục cấu hình').selectOption({label:'Lịch làm việc và ngày nghỉ'})
  await tap('Thêm ngày')
  const drawer=phone.getByRole('dialog')
  await drawer.getByRole('combobox').selectOption('custom')
  await phone.setViewportSize({width:844,height:390})
  await drawer.getByRole('button',{name:'Đóng',exact:true}).first().tap()
  await tap('Tiếp tục nhập')
  assert.equal(await drawer.getByRole('combobox').inputValue(),'custom')
  await phone.setViewportSize({width:320,height:568})
  await drawer.getByRole('button',{name:'Đóng',exact:true}).first().tap()
  await tap('Bỏ thay đổi')
  await drawer.waitFor({state:'hidden'})
  await phone.getByLabel('Trang hệ thống').selectOption('/audit')
  await phone.getByRole('button',{name:/Bộ lọc/}).tap()
  await phone.getByLabel('Từ ngày').waitFor()
  await tap('Lọc')
  assert.ok(await phone.getByLabel('Từ ngày').isHidden())
  await phone.getByRole('row').nth(1).waitFor()
  await mobile.close()
  console.info('Touch navigation, overlay, account menu, rotation and discard OK')
  assert.deepEqual(failures,[])
  console.info(views.length+' views × '+sizes.length+' viewports OK')
}finally{
  await browser?.close()
  await demo.close()
}
