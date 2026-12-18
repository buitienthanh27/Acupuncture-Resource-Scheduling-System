import {app,Tray} from 'electron'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {reminderText} from '../../dist/desktop/tray.js'

export async function verifyStation({win,host,exit,restore,open,waitForText}){
  assert.equal(app.isPackaged,true)
  console.info('PASS packaged',process.platform,process.arch,process.versions.electron)
  const web=win.webContents
  const run=code=>web.executeJavaScript(code)
  async function poll(check,label){
    for(let n=0;n<100;n++){
      if(await check())return
      await delay(100)
    }
    throw Error('Timeout: '+label)
  }
  async function fixture(command,count){
    const stop=AbortSignal.timeout(5000)
    host.child.send(command)
    for(;;){
      const [msg]=await once(host.child,'message',{signal:stop})
      if(msg.command===command){assert.equal(msg.count,count);return}
    }
  }
  async function hide(){
    const hidden=once(win,'hide',{signal:AbortSignal.timeout(5000)})
    win.close()
    await hidden
    assert.equal(win.isVisible(),false)
  }
  const board=()=>run("fetch('/api/v1/dispatch/board').then(r=>r.json()).then(r=>r.value)")
  async function write(b,path,data,method='POST'){
    const result=await run(`(async()=>{
      const user=await (await fetch('/api/v1/auth/me')).json()
      const response=await fetch('/api/v1/'+${JSON.stringify(path)},{
        method:'${method}',headers:{'Content-Type':'application/json','X-CSRF-Token':user.csrfToken,'Idempotency-Key':crypto.randomUUID()},
        body:JSON.stringify(${JSON.stringify({expectedConfigVersion:b.configVersion,expectedRecoveryEpoch:b.recoveryEpoch,reason:'Test',data})})})
      const payload=await response.json()
      return response.ok?'OK':payload.error?.code||response.status
    })()`)
    assert.equal(result,'OK',path+' '+result)
  }
  const mode=(b,next)=>write(b,'dispatch/mode',{revision:b.revision,windowKey:b.windowKey,mode:next},'PATCH')
  const balloons=[]
  const display=Tray.prototype.displayBalloon
  Tray.prototype.displayBalloon=function(options){balloons.push({...options});return display.call(this,options)}
  win.show()
  for(const [width,height] of [[1024,768],[1440,900]]){
    win.setContentSize(width,height)
    await poll(()=>run('innerWidth==='+width+'&&innerHeight==='+height),'window dimensions')
    const checks=await run(`(async()=>{
      await document.fonts.ready
      const beds=[...document.querySelectorAll('main button')].filter(b=>/^G0/.test(b.innerText))
      const b=beds[0]
      b.focus()
      return [document.activeElement===b,b.matches(':focus'),beds.every(b=>b.offsetHeight>=48),
        document.documentElement.scrollWidth<=innerWidth,!document.querySelector('audio,video')]
    })()`)
    assert.ok(checks.every(Boolean),JSON.stringify(checks))
    assert.deepEqual(await run(readFileSync(new URL('board-audit.js',import.meta.url),'utf8')),[])
    console.info('PASS workstation layout, focus, silent, station targets',width,height)
  }
  const before=await board()
  assert.equal(before.active.length,0)
  await hide()
  await exit(false)
  assert.equal(host.child.exitCode,null)
  await mode(before,'AUTO_ASSIGN')
  await poll(async()=> (await board()).active.length===2,'Auto while hidden')
  await restore()
  await waitForText('Đã giữ 2')
  const assigned=await board()
  assert.equal(assigned.actorId,before.actorId)
  assert.ok(assigned.active.every(a=>a.status==='RESERVED'&&a.source==='AUTO_ASSIGN'))
  console.info('PASS hide, cancel exit, Auto while hidden, restore same login without starting care')
  for(const a of assigned.active){
    const step=a.steps[0]
    await write(assigned,'sessions/'+a.id+'/steps/'+step.id+'/start',{
      expectedSessionVersion:a.version,bedId:a.bed,visitId:a.visit,employeeId:step.employee})
  }
  await hide()
  await fixture('deadlines',2)
  await mode(await board(),'RECOMMEND_ONLY')
  await poll(()=>balloons.length>0,'Windows balloon')
  assert.deepEqual(balloons,[{title:'ClinicFlow',content:reminderText,noSound:true,respectQuietTime:true}])
  assert.equal(win.isVisible(),false)
  await restore()
  await waitForText('Nhắc việc 2')
  console.info('PASS two deadlines, one generic silent Windows notification, individual reminders')
  for(const n of [2,1]){
    const b=await board()
    const due=b.active.filter(a=>a.steps[0].reminder)
    assert.equal(due.length,n)
    const a=due[0],step=a.steps[0]
    await write(b,'sessions/'+a.id+'/steps/'+step.id+'/ack-overdue',{
      expectedSessionVersion:a.version,bedId:a.bed,visitId:a.visit,alarmId:step.reminder.id})
    if(n===2)await open(2)
    await waitForText('Nhắc việc '+(n-1))
  }
  assert.ok((await board()).active.every(a=>a.status==='IN_PROGRESS'&&a.steps[0].acknowledged))
  for(const [index,type] of [[1,'idle'],[2,'absolute']]){
    await open(index)
    await waitForText('An Mẫu')
    await hide()
    await fixture(type,1)
    await restore()
    await waitForText('Cần đăng nhập lại')
    assert.equal(await run("document.body.innerText.includes('BN-00')"),false)
    assert.equal(await run("fetch('/api/v1/dispatch/board').then(r=>r.status)"),401)
    console.info('PASS expired, patient details hidden',type)
  }
  await open(0)
  await waitForText('Nhắc việc 0')
  assert.equal((await board()).active.length,2)
  console.info('PASS role switch, two acknowledgments, preserved work, exit requested')
}
