import {it,expect,vi} from 'vitest'
import {generateKeyPairSync,randomUUID} from 'node:crypto'
import {mkdtemp,writeFile,readFile,readdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Readable} from 'node:stream'
import type {Pool} from 'pg'
import {webDaily} from '../../src/backend/infrastructure/repositories/identity/web-daily.js'
import {sealArchive,verifyArchive} from '../../src/backend/infrastructure/repositories/identity/archive.js'

it('LAN-05-S6/S7 switches at 17:00 UTC, rejects unproven or broken generations and leaves pins and WAL alone',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'cf-web-daily-'))
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:3072})
  const publicPem=publicKey.export({type:'spki',format:'pem'}).toString()
  const secret=Buffer.from(privateKey.export({type:'pkcs8',format:'pem'}))
  const datasetId=randomUUID(),epoch=randomUUID()
  const release=vi.fn()
  let sourceOk=true
  const pool={connect:async()=>({on:vi.fn(),off:vi.fn(),release,
    query:async()=>({rows:[{acquired:true}],rowCount:sourceOk?1:0})})} as unknown as Pool
  const root=join(dir,'daily-'+epoch)
  const published=async()=>(await readdir(root)).filter(n=>/^20/.test(n)).sort()
  const job={target:dir,datasetId,epoch,requiredBytes:100,
    verify:(file:string)=>verifyArchive(file,datasetId,secret),
    async createVerifiedBase(stage:string){
      await sealArchive(Readable.from([Buffer.alloc(128)]),Promise.resolve(),stage,publicPem,datasetId,epoch,'CLINICFLOW-BASE-1')
    }}
  try{
    await writeFile(join(dir,'dataset.id'),datasetId)
    await writeFile(join(dir,'test.wal'),'keep')
    vi.useFakeTimers({toFake:['Date']})
    vi.setSystemTime(Date.parse('2030-01-01T16:59:59Z'))
    await expect(webDaily(pool,job)).resolves.toMatchObject({status:'CREATED',insufficient:true})
    const pin=join(root,'2030-01-01','PIN')
    await writeFile(pin,'keep')
    vi.setSystemTime(Date.parse('2030-01-01T17:00:00Z'))
    await expect(webDaily(pool,job)).resolves.toMatchObject({status:'CREATED',insufficient:false})
    const old=await published()
    expect(old).toEqual(['2030-01-01','2030-01-02'])
    vi.setSystemTime(Date.parse('2030-01-05T01:20:00Z'))
    await expect(webDaily(pool,{...job,verify:async file=>file.includes('.partial-')?
      {...await job.verify(file),id:randomUUID()}:job.verify(file)})).rejects.toThrow('INVALID_PROOF')
    await expect(webDaily(pool,{...job,createVerifiedBase:async folder=>{
      await job.createVerifiedBase(folder)
      sourceOk=false
    }})).rejects.toThrow('SOURCE_CHANGED')
    sourceOk=true
    expect(await published()).toEqual(old)
    await expect(webDaily(pool,job)).resolves.toMatchObject({status:'CREATED',keep:[{date:'2030-01-02'},{date:'2030-01-05'}]})
    expect(await published()).toEqual([...old,'2030-01-05'])
    const latest=join(root,'2030-01-05')
    const enc=(await readdir(latest)).find(n=>n.endsWith('.enc'))!
    await writeFile(join(latest,enc),Buffer.alloc(1))
    await expect(webDaily(pool,job)).rejects.toThrow('ARCHIVE_DAMAGED')
    expect(await published()).toEqual([...old,'2030-01-05'])
    expect(await readFile(pin,'utf8')).toBe('keep')
    expect(await readFile(join(dir,'test.wal'),'utf8')).toBe('keep')
    expect(release).toHaveBeenCalledTimes(6)
    expect(release).toHaveBeenCalledWith(true)
  }finally{
    vi.useRealTimers()
    secret.fill(0)
    await rm(dir,{recursive:true})
  }
},20000)
