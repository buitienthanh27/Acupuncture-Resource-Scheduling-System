// NFR-05: local web endpoints, no real data and no external traffic.
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
import {sandbox} from './database.mjs'
import {seedReportSample,reportReference,verifyReportRows} from './report-sample.mjs'
import {startLocalWeb} from '../web.mjs'
import { seedHandoffValues, verifyHandoffValues } from './handoff-values.mjs'

export async function deskLoad(backup,{reports=false,record}={}){
  let db
  const site=await startLocalWeb({port:0,dispatch:reports,createDb:async()=>{db=await sandbox();return db}})
  const sessions=new Set()
  async function login(username){
    const headers={Origin:site.origin,'Content-Type':'application/json',
      'X-ClinicFlow-Protocol':'1','X-ClinicFlow-Dataset':db.datasetId}
    const query=async(path,body,denied=false)=>{
      const res=await fetch(site.origin+'/api/v1/'+path,{headers,method:body?'POST':'GET',
        body:body&&JSON.stringify(body),signal:AbortSignal.timeout(15000),redirect:'error'})
      const json=await res.json()
      if(path.startsWith('reports/'))assert.match(res.headers.get('cache-control')??'',/no-store/)
      if (denied) {
        assert.equal(res.status, 403)
        assert.deepEqual(Object.keys(json).sort(), ['error', 'requestId'])
        assert.deepEqual(json.error, { code: 'FORBIDDEN', message: 'Chưa thể tạo báo cáo.', details: [] })
        return
      }
      assert.equal(res.status,200,path+' '+(json.error?.code??res.status))
      if(path==='auth/login'){
        headers.Cookie=res.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ')
        assert.ok(headers.Cookie&&json.csrfToken)
        sessions.add(headers.Cookie)
        headers['X-CSRF-Token']=json.csrfToken
      }
      return json
    }
    await query('auth/login',{username,password:site.password})
    return query
  }
  try{
    const workers=[]
    for(let n=0;n<20;n++){
      const role=n<4?'reception':n===4?'dispatch':n===5?'owner':['guide','tech2','records','doctor'][n%4]
      if(reports&&(n===6||n===7))workers.push({role:'reports',api:await login(n===6?'owner':'leader')})
      else workers.push({role,api:await login(role)})
    }
    assert.equal(sessions.size,20)
    let reference, handoffs, valuesPath, baseline
    if(reports){
      const {course,today}=await seedReportSample(db.pool)
      reference={...await reportReference(db.pool,course,today),course,today}
      // Keep the price-policy boundary on yesterday's ledger, separate from today's operational totals.
      handoffs = await seedHandoffValues(db)
      valuesPath = 'reports/services?' + new URLSearchParams({ from: handoffs.day, to: handoffs.day })
    }
    const owner=workers[5].api
    const {value:board}=await owner('dispatch/board')
    const pkg=(await db.pool.query("SELECT id FROM service_packages WHERE code='PKG_M'")).rows[0]
    const profile={mix:[{packageId:pkg.id,weight:1}],initialExamRatio:0.2}
    const snapshot=async()=>(await db.pool.query(`SELECT board_revision,config_version,
      (SELECT count(*) FROM treatment_sessions) AS sessions,(SELECT count(*) FROM resource_reservations) AS holds,
      (SELECT count(*) FROM treatment_orders) AS orders,(SELECT count(*) FROM visits) AS visits
      FROM clinic_operational_state WHERE id=1`)).rows
    const before=await snapshot()
    console.info('8.12 ·',reports?'reports + portal':'local portal',sessions.size,'sessions',board.visits.length,'board entries',board.beds.length,'resources')
    async function stage(label,repeat){
      const metrics={search:[],plan:[],forecast:[],list:[]}
      if(reports)Object.assign(metrics,{day:[],listExits:[],course:[],kpi:[],services:[],servicesDenied:[]})
      let round=0,peak=0
      const states=new Set(),totals=new Set()
      do{
        const results=await Promise.allSettled(workers.map(async({api,role},n)=>{
          const began=performance.now()
          if(role==='reports'){
            const {paths,source}=reference
            const timed=async(key,path,denied=false)=>{
              const start=performance.now()
              const data=await api(path, undefined, denied)
              metrics[key].push(performance.now()-start)
              return data
            }
            const day=await timed('day',paths.day)
            const list=await timed('listExits',paths.list)
            const detail=await timed('course',paths.detail)
            const kpi=await timed('kpi',paths.kpi)
            verifyReportRows({day,list,detail,kpi},source,{board:String(before[0].board_revision)})
            if (n === 6) {
              const { report, snapshotId } = await timed('services', valuesPath)
              verifyHandoffValues(handoffs, report)
              baseline ??= { report, snapshotId }
              assert.deepEqual({ report, snapshotId }, baseline)
            } else {
              await timed('servicesDenied', valuesPath, true)
            }
          }else if(role==='reception'){
            const term='BN-00'+(n+1)
            const found=await api('patients/lookup',{term})
            assert.equal(found.length,1)
            assert.equal(found[0].internalCode,term)
            metrics.search.push(performance.now()-began)
          }else if(role==='dispatch'){
            const {plan,visits}=await api('flow')
            assert.ok(plan&&visits.length)
            const proposed=[...plan.immediate,...plan.future]
            assert.ok(proposed.length||plan.skipped.length)
            assert.equal(new Set(proposed.map(p=>p.visit)).size,proposed.length)
            assert.ok(proposed.every(p=>p.release>p.start&&p.parts.length))
            metrics.plan.push(performance.now()-began)
          }else if(role==='owner'){
            const {value}=await api('dispatch/shift-capacity/evaluate',{profile})
            assert.equal(value.waiting,value.feasible+value.unserved+value.unknown)
            assert.equal(value.waiting,value.details.length)
            assert.ok(value.waiting>0)
            assert.deepEqual(value.profile,profile)
            assert.ok(value.additionalNew===null?value.status==='UNCERTAIN':Number.isInteger(value.additionalNew)&&value.additionalNew>=0)
            states.add(value.status)
            totals.add([value.waiting,value.feasible,value.unserved,value.unknown,value.additionalNew??'unknown'].join('/'))
            metrics.forecast.push(performance.now()-began)
          }else{
            const list=await api('worklist')
            assert.equal(list.position,role==='tech2'?'TECHNICIAN':role.toUpperCase())
            metrics.list.push(performance.now()-began)
          }
        }))
        const failed=results.filter(v=>v.status==='rejected')
        if(failed.length)throw failed[0].reason
        peak=Math.max(peak,process.memoryUsage.rss())
        if(!repeat(++round))break
        await delay(80)
      }while(true)
      const values=Object.entries(metrics).map(([k,v])=>{
        assert.ok(v.length>0,k)
        record?.((reports?'reports':'portal')+'/'+label+'/'+k,v)
        v.sort((a,b)=>a-b)
        return [k,{ok:v.length,p50:Math.round(v[Math.ceil(v.length/2)-1]),p95:Math.round(v[Math.ceil(.95*v.length)-1])}]
      })
      console.info('8.12 ·',reports?'reports-'+label:label,JSON.stringify({...Object.fromEntries(values),forecastStatus:[...states],totals:[...totals],errors:0,nodeRssMiB:Math.ceil(peak/2**20)}))
    }
    await stage('cold',()=>false)
    await stage('repeated',n=>n<10)
    if(backup){
      let pending=true
      const both=await Promise.allSettled([backup().finally(()=>{pending=false}),stage('backup',n=>pending&&n<40)])
      for(const r of both)if(r.status==='rejected')throw r.reason
      assert.equal(both[0].value.status,'CREATED')
    }
    assert.deepEqual(await snapshot(),before)
    if(reference)assert.deepEqual((await reportReference(db.pool,reference.course,reference.today)).source,reference.source)
    if (reports) {
      const { rows } = await db.pool.query('SELECT source_id,basis,allocation,revision FROM service_value_entries')
      const bySource = (items) => new Map(items.map((row) => [row.source_id, row]))
      assert.equal(rows.length, handoffs.rows.length)
      assert.deepEqual(bySource(rows), bySource(handoffs.rows))
      console.info('1.17 · seven handoffs unchanged under load, same snapshot and separate 403 responses')
    }
    console.info('8.12 · no writes to schedule, orders or holds OK')
  }finally{await site.close()}
}
