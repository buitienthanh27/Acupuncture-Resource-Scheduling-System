import {generateKeyPairSync,randomUUID} from 'node:crypto'
import {join,resolve} from 'node:path'
import {mkdtemp,mkdir,rename,readFile,writeFile,readdir,access} from 'node:fs/promises'
import {Readable} from 'node:stream'
import assert from 'node:assert/strict'
import {cloudinary} from './cloudinary.mjs'
import {startCloudinaryTestServer} from './cloudinary-test-server.mjs'

const lab=await startCloudinaryTestServer()
const {cfg,assets,mock,client}=lab
import {syncArchive,recoverCloudArchive} from './replicate.mjs'
import {sealArchive,openDrillArchive} from '../../dist/backend/infrastructure/repositories/identity/archive.js'

const folder=await mkdtemp(join(resolve('tmp'),'cloudinary-transfer-'))
const datasetId=randomUUID(),epoch=randomUUID(),target=join(folder,'source')
const input={datasetId,epoch,target,directory:folder}
const pair=generateKeyPairSync('rsa',{modulusLength:3072})
const key=Buffer.from(pair.privateKey.export({type:'pkcs8',format:'pem'}))
const pem=pair.publicKey.export({type:'spki',format:'pem'})
try{
  await mkdir(target);await mkdir(join(folder,'output'));await mkdir(join(folder,'bad'))
  await writeFile(join(target,'dataset.id'),datasetId)
  const at=Date.now()-600000
  const base=Buffer.alloc(10_200_000,196)
  await sealArchive(Readable.from([base]),Promise.resolve(),target,pem,datasetId,epoch,'CLINICFLOW-BASE-1')
  await sealArchive(Readable.from([Buffer.from('WAL_TEST')]),Promise.resolve(),target,pem,datasetId,epoch,
    'CLINICFLOW-WAL-1','000000010000000000000001',at)
  await assert.rejects(syncArchive(input,epoch,cloudinary({...cfg,assetFolder:'denied'},mock)))
  assert.equal((await readFile(join(folder,'replication.json'),'utf8')).includes('"failed":true'),true)
  const report=await syncArchive(input,epoch,client)
  assert.equal(report.walAt,at)
  assert.equal(report.uploaded.length,1)
  assert.ok(lab.lost)
  const count=lab.created
  assert.equal(count,8) // Three base parts, one WAL part and two metadata files per archive.
  const receipts=join(folder,'cloudinary-receipts',epoch)
  for(const file of await readdir(receipts))await rename(join(receipts,file),join(folder,file))
  await syncArchive(input,epoch,client)
  assert.equal(lab.created,count)
  const names=(await readdir(target)).filter(f=>f.endsWith('.json'))
  await rename(target,join(folder,'disconnected'))
  for(const file of names){
    const id=file.slice(0,-5)
    const options={datasetId,epoch,id}
    const path=await recoverCloudArchive(client,options,join(folder,'output'))
    const format=JSON.parse(await readFile(path,'utf8')).format
    const bytes=await openDrillArchive(path,datasetId,key,format)
    assert.deepEqual(bytes,format==='CLINICFLOW-BASE-1'?base:Buffer.from('WAL_TEST'))
    const part=[...assets.keys()].find(k=>k.endsWith(id+'-000000.enc'))
    assets.get(part)[0]^=0xff
    await assert.rejects(recoverCloudArchive(client,options,join(folder,'bad')),/PART_CHECKSUM/)
    await assert.rejects(access(join(folder,'bad',file)))
  }
  console.log('PASS Cloudinary authenticated raw parts, signed requests, wrong folder, lost reply, replays, remote-only reconstruction and checksum. Loopback only.')
}finally{key.fill(0);lab.close()}
