import {randomUUID} from 'node:crypto'
import {Pool} from 'pg'
import express from 'express'
import request from 'supertest'
import {PgUnitOfWork} from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import {protectedApi} from '../../dist/backend/bootstrap/container.js'
import {startHost} from '../../dist/backend/bootstrap/startup.js'
import {historyLine,workbook} from '../../tests/history-fixture.ts'
import {sandbox} from './database.mjs'

const key=process.env.CLINICFLOW_LAUNCH_KEY
if(!process.send||!key||!process.env.CLINICFLOW_NODE_BINARY)throw new Error('Run npm run demo')
const db=await sandbox()
const {datasetId,epoch,restricted,pool}=db
const installation={
  async inspect(){return {binding:'established',recovery:false,autoResumeRequired:false}},
  async requireAutoConfirmation(){},enableAutoEvaluation(){}
}
const bindings={datasetId,attemptsPerMinute:90,failureLimit:4,cooldownMs:60000,async handover(){return null},
  revokeStreams(){},publish(){},notifyFailure(){console.warn('Demo update failed')}}
const users=[
  ['owner','Chủ phòng khám','OWNER'],['leader','Điều phối viên','TEAM_LEAD'],['admin','Quản trị viên','ADMIN']
]

// Bootstrap via a non-listening test API on the isolated dataset. The visible app
// uses the normal HTTPS host with handover disabled, normal role checks and real sessions.
async function seed(){
  const runtime=new Pool(restricted.db)
  const origin='https://127.0.0.1:4100'
  let init=true
  const local=protectedApi(new PgUnitOfWork(runtime),{...installation,async inspect(){
    return {binding:init?'handover':'established',recovery:false,autoResumeRequired:false}
  }},{...bindings,origin,async handover(){return init?datasetId:null}})
  const api=request(express().use('/api/v1',local.router))
  const post=(path,headers={})=>api.post('/api/v1/'+path).set('Origin',origin).set(headers)
  const accounts=[]
  async function login(username,password){
    const res=await post('auth/login').send({username,password}).expect(200)
    return {Cookie:res.get('Set-Cookie')[0].split(';')[0],'X-CSRF-Token':res.body.csrfToken}
  }
  try{
    for(const [username,displayName,role] of users){
      const password=randomUUID()
      if(init){
        await post('auth/owner/initialize').send({username,displayName,password}).expect(200)
        init=false
      }else{
        const res=await post('users',accounts[0]).send({username,displayName,employeeId:null,roles:[role]}).expect(200)
        const current=res.body.temporaryPassword
        await post('auth/change-password',await login(username,current)).send({current,password}).expect(204)
      }
      accounts.push(await login(username,password))
    }
    const now=Date.now()
    const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(now)
    const windowKey=date+'/DEMO'
    const operator=(await pool.query("SELECT id FROM users WHERE username='owner'")).rows[0].id
    await pool.query(`UPDATE clinic_operational_state SET active_window_key=$1,active_window_snapshot=$2,
      intake_gate_status='OPEN' WHERE id=1`,[windowKey,{key:windowKey,start:now-1800000,end:now+5400000,
      cutoff:now+4200000,calendarVersion:1,openedAt:now-900000,openedBy:operator}])
    await pool.query(`
      UPDATE procedures SET status='ACTIVE';
      UPDATE procedure_versions SET status='ACTIVE',approved_at=now(),approved_by_user_id=(SELECT id FROM users WHERE username='admin');
      UPDATE service_packages SET status='ACTIVE',default_sessions=10,approved_at=now(),approved_by_user_id=(SELECT id FROM users WHERE username='admin');
      INSERT INTO diagnosis_codes(id,code,display_name,status,approved_by_user_id,approved_at)
        SELECT uuidv4(),'DEMO-01','Mã minh họa','ACTIVE',id,now() FROM users WHERE username='admin';
      UPDATE scheduling_policies SET is_active=true,approved_at=now(),search_budget_ms=2000,approved_by_user_id=(SELECT id FROM users WHERE username='admin');
      UPDATE employees SET duty_status='ON_DUTY',max_concurrent_monitored_beds=2,
        monitor_limit_approved_at=now(),monitor_limit_approved_by=(SELECT id FROM users WHERE username='admin'),
        full_name=CASE code WHEN 'TEST-1' THEN 'Minh Mẫu' WHEN 'TEST-2' THEN 'Lan Mẫu' ELSE 'Hà Mẫu' END;
      INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_direct,can_perform_setup,
        can_monitor,can_perform_closeout,approved_by_user_id,approved_at)
        SELECT e.id,p.id,true,true,true,true,(SELECT id FROM users WHERE username='admin'),now()
        FROM employees e CROSS JOIN procedures p WHERE e.code IN ('TEST-1','TEST-2');
    `)
    const employeeId=(await runtime.query('SELECT id FROM employees WHERE can_examine')).rows[0].id
    const config=(await runtime.query('SELECT config_version FROM clinic_operational_state')).rows[0].config_version
    const submit=(path,actor,data)=>post(path,accounts[actor]).set('Idempotency-Key',randomUUID()).send({
      expectedConfigVersion:config,expectedRecoveryEpoch:epoch,reason:'Dữ liệu demo',data}).expect(200)
    for(const [code,name,pkg] of [['BN-001','An Mẫu','PKG_E'],['BN-002','Bình Mẫu','PKG_M'],
      ['BN-003','Chi Mẫu','PKG_EC'],['BN-004','Dũng Mẫu',null]]){
      const patientId=randomUUID()
      await runtime.query('INSERT INTO patients(id,internal_code,display_name) VALUES($1,$2,$3)',[patientId,code,name])
      const admission=await submit('intake/check-in',1,{patientId,patientVersion:1,present:true,windowKey,
        courseId:null,courseVersion:null,external:!!pkg})
      if(!pkg)continue
      const {visitId,courseId}=admission.body.value
      const path='visits/'+visitId+'/'
      const options=(await api.get('/api/v1/'+path+'order-options').set(accounts[1]).query({patientId}).expect(200)).body.value
      const packageId=(await runtime.query('SELECT id FROM service_packages WHERE code=$1',[pkg])).rows[0].id
      await submit(path+'confirm-order',1,{patientId,courseId,courseVersion:1,version:1,historyRevision:options.historyRevision,
        employeeId,diagnosisId:options.diagnoses[0].id,packageId,total:10,clinicalReason:'Minh họa',source:'DEMO',
        externalVerified:true,allowReorder:false,review:null})
    }
    // One returning patient with verified history and no current visit.
    const row=historyLine('BN-005')
    row[2]='Hà Mẫu'
    row[14]='DEMO-01'
    const file=workbook([row]).toString('base64')
    async function history(action,decisions){
      const result=await post('intake/history/'+action,accounts[1]).set('Idempotency-Key',randomUUID())
        .send({file,...(decisions&&{decisions,expectedConfigVersion:config,expectedRecoveryEpoch:epoch,reason:'Đối chiếu dữ liệu demo'})})
        .expect(200)
      return result.body
    }
    const preview=await history('preview')
    const choice=({token,group})=>({token,group,acknowledgeOverrun:false})
    const mapping={employeeId,steps:[],data:[{id:preview.packages.find(p=>p.code==='PKG_M').id,row:0,status:'ACTIVE',courseId:null}]}
    const verified=await history('verify',[{...choice(preview.groups[0]),mapping}])
    if(verified.results[0]?.status!=='VERIFIED')throw Error('Demo history verification failed')
    const ready=await history('preview')
    const saved=await history('confirm',[choice(ready.groups[0])])
    if(saved.results[0]?.status!=='IMPORTED')throw Error('Demo history import failed')
    return accounts.map((a,i)=>({label:users[i][1],role:users[i][2],cookie:a.Cookie.slice(a.Cookie.indexOf('=')+1)}))
  }finally{local.events.close();await local.loop.stop();await runtime.end()}
}

let host,closing
function stop(){
  return closing??=(async()=>{
    await host?.close()
    await db.close()
    if(process.connected)process.disconnect()
  })()
}
try{
  const sessions=await seed()
  if(process.env.CLINICFLOW_STATION_CHECK==='1'){
    const {stationFixture}=await import('./station-fixture.mjs')
    stationFixture(pool)
  }
  host=await startHost(restricted,{key,unclean:false},{installation,bindings})
  process.once('disconnect',stop)
  process.once('SIGTERM',stop)
  process.on('message',message=>{
    if(message==='stop')void stop()
    if(message==='demo-sessions'&&sessions.length)process.send({sessions:sessions.splice(0)})
  })
  if(process.connected)process.send({port:host.port,fingerprint:host.fingerprint})
  else await stop()
}catch(err){
  console.error('Demo setup failed',err.code??err.message)
  await stop()
  process.exitCode=1
}
