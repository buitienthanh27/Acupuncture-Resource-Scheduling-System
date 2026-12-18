// The native release drill calls this only with fresh synthetic archive directories.
import assert from 'node:assert/strict'
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {startCloudinaryTestServer} from './cloudinary-test-server.mjs'

export async function readLiveCloudCredential(){
  if(process.stdin.isTTY)throw Error('Use redirected input from an approved test secret store')
  const chunks=[]
  let size=0
  try{
    for await(const chunk of process.stdin){
      size+=chunk.length
      if(size>16384)throw Error('Cloud acceptance input is limited to 16 KiB')
      chunks.push(chunk)
    }
    const input=Buffer.concat(chunks)
    try{
      const {fixtureOnly,...value}=JSON.parse(input.toString('utf8'))
      if(fixtureOnly!==true)throw Error()
      return value
    }catch{throw Error('Cloud acceptance requires a test credential with fixtureOnly=true')}
    finally{input.fill(0)}
  }finally{for(const chunk of chunks)chunk.fill(0)}
}

export async function verifyCloudPitrTransport({load,cfg,entries,fixture,credentials}){
  const {syncArchive,recoverCloudArchive,parseCredential}=await load('replicate')
  const {cloudinary}=await load('cloudinary')
  const {inspectArchive}=await import('../../dist/backend/infrastructure/repositories/identity/archive.js')
  const live=Boolean(credentials)
  let dropped=false,uploads=0
  const lab=live?null:await startCloudinaryTestServer()
  let testConfig
  if(live){
    try{testConfig=parseCredential(credentials).config}catch{throw Error('Invalid scoped Cloudinary test credential')}
  }
  const remote=live?cloudinary(testConfig, async (url,options)=>{
    const uploading=options.method==='POST'
    if(uploading)uploads++
    const response=await fetch(url,options)
    if(uploading&&!dropped&&response.ok){
      dropped=true
      await response.body?.cancel()
      throw Error('Simulated loss of the acknowledged fixture write')
    }
    return response
  }):lab.client
  const [base]=entries.filter(b=>b.format==='CLINICFLOW-BASE-1')
  const epoch=base.epoch
  assert.ok(entries.every(x=>x.datasetId===cfg.datasetId&&x.epoch===epoch))
  const proof={provider:live?'Cloudinary':'Cloudinary loopback',datasetId:cfg.datasetId,epoch,startedAt:Date.now(),phase:'TRANSFER'}
  const evidence=join(fixture,'cloud-pitr-proof.json')
  const downloaded=join(fixture,'cloud-download')
  const detached=join(fixture,'archive-offline')
  await mkdir(downloaded)
  try{
    const report=await syncArchive(cfg,epoch,remote)
    assert.equal(report.failed,false)
    assert.ok(report.walAt)
    assert.deepEqual(new Set(report.uploaded),new Set(entries.filter(x=>x.format==='CLINICFLOW-BASE-1').map(x=>x.id)))
    const firstCount=live?uploads:lab.created
    assert.ok(firstCount>0)
    assert.ok(live?dropped:lab.lost)
    await syncArchive(cfg,epoch,remote)
    assert.equal(live?uploads:lab.created,firstCount,'Repeat must use confirmed receipts')
    proof.downloadStartedAt=Date.now()
    await rename(cfg.target,detached)
    try{
      for(const expected of entries){
        const file=await recoverCloudArchive(remote,{datasetId:cfg.datasetId,epoch,id:expected.id},downloaded)
        assert.equal((await inspectArchive(file,cfg.datasetId)).m.sha256,expected.sha256)
        assert.deepEqual(await readFile(file),await readFile(join(detached,expected.id+'.json')))
      }
    }finally{await rename(detached,cfg.target)}
    Object.assign(proof,{phase:'VERIFIED_DOWNLOAD',partsOrUploadRequests:firstCount,recoverySources:entries.length,
      downloadedBytes:entries.reduce((sum,item)=>sum+item.size,0),walAt:report.walAt,
      elapsedMs:Date.now()-proof.startedAt,manifestReadbackAt:Date.now()})
    await writeFile(evidence,JSON.stringify(proof,null,2),{flag:'wx'})
    return {downloaded,evidence,proof}
  }catch(error){
    Object.assign(proof,{phase:'FAILED',failedAt:Date.now()})
    await writeFile(evidence,JSON.stringify(proof,null,2),{flag:'wx'}).catch(()=>{})
    throw error
  }finally{lab?.close()}
}
