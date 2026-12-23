import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {startLocalWeb} from './web.mjs'

const executablePath=[process.env.CLINICFLOW_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(x=>x&&existsSync(x))
const demo=await startLocalWeb({port:0})
let browser
try{
  browser=await chromium.launch({executablePath,headless:true})
  const page=await browser.newPage({baseURL:demo.origin,viewport:{width:1440,height:900}})
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const button=(name,root=page)=>root.getByRole('button',{name,exact:true})
  const dialog=page.getByRole('dialog')
  const shot=async name=>{
    if(process.env.CLINICFLOW_SCREEN_DIR)await page.screenshot({path:process.env.CLINICFLOW_SCREEN_DIR+'/'+name+'.png',animations:'disabled'})
  }
  const sizes=[[1440,900],[1024,768],[768,1024],[390,844],[320,700]]
  const size=async ([width,height])=>{
    await page.setViewportSize({width,height})
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))})
  }
  await page.goto('/catalog/conditions')
  await page.locator('[name=username]').fill('owner')
  await page.locator('[name=password]').fill(demo.password)
  await button('Đăng nhập').click()
  await button('Thêm nhóm bệnh').waitFor()
  const pages=[
    ['/catalog/conditions','conditions','Bệnh và mẫu liệu trình'],
    ['/catalog','procedures','Thủ thuật'],
    ['/catalog/packages','packages','Gói điều trị'],
    ['/catalog/diagnosis-codes','diagnosis','Mã bệnh'],
    ['/catalog/policies','policies','Chính sách điều trị'],
    ['/catalog/preferences','preferences','Tùy chọn điều phối'],
    ['/resources/rooms','rooms','Phòng'],
    ['/resources/staff','staff','Nhân viên'],
    ['/resources','beds','Giường và máy'],
  ]
  for(const [url,key,title] of pages){
    await size(sizes[0])
    await page.goto(url)
    await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor()
    if(key==='beds')await button('Thêm trạm').waitFor()
    if(key==='conditions')await page.getByRole('button',{name:/^Cổ /}).click()
    for(const viewport of sizes){
      await size(viewport)
      const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('main,main section,main fieldset,main [role=region],main [role=tabpanel]:not([hidden])')]
        .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.tagName,el.className,el.clientWidth,el.scrollWidth]))
      if(overflow.length)errors.push([key,viewport[0],overflow])
      if(viewport[0]<=390){
        const cramped=await page.locator('main tbody tr td:first-child button').evaluateAll(nodes=>nodes.some(b=>b.clientWidth<128))
        if(cramped)errors.push([key,viewport[0],'name column too narrow'])
      }
      if(viewport[0]===1440||key==='conditions'||viewport[0]===390)await shot('catalog-'+key+'-'+viewport[0])
    }
    await size(sizes[0])
    if(key==='beds'){
      await button('Bảng').click()
      const grid=page.getByRole('region',{name:'Danh sách trạm'})
      await grid.waitFor()
      for(const name of ['Danh sách trạm','Danh sách máy']){
        if(name==='Danh sách máy')await page.getByRole('button',{name:/^Máy/}).first().click()
        const list=page.getByRole('region',{name})
        for(const viewport of sizes){
          await size(viewport)
          if(!await list.evaluate(el=>el.scrollWidth<=el.clientWidth+1))errors.push([name,viewport[0],'table overflow'])
          if(viewport[0]===390)await shot(name.endsWith('máy')?'machines-mobile':'stations-mobile')
        }
      }
    }
    if(key==='conditions'){
      const list=page.getByRole('tablist',{name:'Nội dung nhóm'})
      const fixed=await list.boundingBox()
      const selected=page.getByRole('button',{name:/^Cổ /})
      const item=await selected.boundingBox()
      for(const name of ['Mẫu liệu trình','Quy tắc kết hợp','Bệnh chi tiết']){
        await page.getByRole('tab',{name}).click()
        await page.getByRole('tabpanel',{name}).waitFor()
        assert.deepEqual(await list.boundingBox(),fixed,'tab strip moved')
        assert.deepEqual(await selected.boundingBox(),item,'group list moved')
      }
      await button('Thao tác nhóm').click()
      await page.getByRole('menuitem',{name:'Sửa nhóm'}).waitFor()
      await shot('catalog-actions')
      await page.keyboard.press('Escape')
      await page.getByRole('menu').waitFor({state:'hidden'})
      await page.getByLabel('Lọc trạng thái nhóm').selectOption('inactive')
      assert.equal(await page.getByRole('button',{name:/^Cổ /}).count(),0)
    }
    if(['procedures','packages','diagnosis','policies','staff'].includes(key)){
      const row=page.locator('main tbody tr td:first-child button').first()
      await row.waitFor()
      await row.click()
      await dialog.waitFor()
      await shot('catalog-'+key+'-drawer')
      for(const viewport of sizes){
        await size(viewport)
        if(!await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.querySelector('fieldset').scrollWidth<=d.querySelector('fieldset').clientWidth+1))errors.push([key,'drawer',viewport[0]])
      }
      await page.keyboard.press('Escape')
      await dialog.waitFor({state:'hidden'})
    }
    console.info(key,'5 widths')
  }
  await size(sizes[0])
  await page.goto('/catalog/diagnosis-codes')
  await button('Thêm mã bệnh').click()
  await dialog.getByLabel('Mã bệnh',{exact:true}).fill('TEST-UX')
  await dialog.getByLabel('Tên hiển thị').fill('Mã kiểm tra')
  await dialog.getByLabel('Lý do').fill('Kiểm thử tạo bản nháp')
  await button('Lưu bản nháp',dialog).click()
  const action=button('Thao tác TEST-UX v1')
  await action.waitFor()
  await page.getByRole('searchbox').fill('ma kiem tra')
  await action.click()
  await page.getByRole('menuitem',{name:'Ngừng dùng'}).click()
  await dialog.getByLabel('Lý do').fill('Kiểm thử ngừng bản nháp')
  await button('Ngừng bản nháp',dialog).click()
  await button('Ngừng bản nháp',page.getByRole('alertdialog')).click()
  await page.getByRole('row').filter({hasText:'TEST-UX'}).getByText('Đã ngừng').waitFor()
  await page.getByRole('searchbox').fill('khongtimthay')
  await button('Xóa bộ lọc').click()
  assert.equal(await page.getByRole('searchbox').inputValue(),'')
  let release
  const gate=new Promise(resolve=>{release=resolve})
  await page.route('**/api/v1/catalog/conditions',async route=>{await gate;await route.abort()})
  await page.goto('/catalog/conditions')
  await page.getByRole('status').filter({hasText:'Đang tải dữ liệu'}).waitFor()
  release()
  await button('Thử lại').waitFor()
  await page.unroute('**/api/v1/catalog/conditions')
  await button('Thử lại').click()
  await button('Thêm nhóm bệnh').waitFor()
  await page.getByRole('button',{name:/^Chân /}).click()
  await button('Thao tác nhóm').focus()
  await page.keyboard.press('Enter')
  await page.getByRole('menuitem',{name:'Ngừng dùng nhóm'}).click()
  await button('Ngừng dùng nhóm',dialog).click()
  await button('Ngừng dùng nhóm',page.getByRole('alertdialog')).click()
  const filter=page.getByLabel('Lọc trạng thái nhóm')
  await filter.selectOption('inactive')
  await page.getByRole('button',{name:/^Chân .*Đã ngừng/}).waitFor()
  assert.equal(await button('Thêm bệnh chi tiết').count(),0)
  await button('Thao tác nhóm').click()
  await page.getByRole('menuitem',{name:'Dùng lại nhóm'}).click()
  await button('Dùng lại nhóm',dialog).click()
  await page.getByText('Không có nhóm phù hợp.').waitFor()
  await button('Xóa bộ lọc').click()
  await button('Thêm bệnh chi tiết').waitFor()
  const touch=await browser.newPage({baseURL:demo.origin,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
  await touch.goto('/catalog/conditions')
  await touch.locator('[name=username]').fill('leader')
  await touch.locator('[name=password]').fill(demo.password)
  await button('Đăng nhập',touch).tap()
  await touch.getByRole('tab',{name:'Quy tắc kết hợp'}).tap()
  await touch.getByRole('tab',{name:'Quy tắc kết hợp',selected:true}).waitFor()
  assert.equal(await touch.getByRole('tabpanel').evaluate(el=>el.getAnimations().length),0)
  for(const action of ['Thao tác nhóm','Thêm nhóm bệnh','Thêm cặp chồng pha'])assert.equal(await button(action,touch).count(),0)
  await touch.goto('/catalog')
  await touch.locator('main tbody td:first-child button').first().tap()
  await touch.getByRole('dialog').waitFor()
  assert.equal(await button('Chỉnh sửa',touch).count(),0)
  await touch.close()
  assert.deepEqual(errors,[])
  console.info('Draft, retirement, retry, filters, reactivation, read-only touch and layout OK')
}finally{
  await browser?.close()
  await demo.close()
}
