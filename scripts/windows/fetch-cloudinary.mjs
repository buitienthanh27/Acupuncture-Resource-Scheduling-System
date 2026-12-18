// For the technician on an isolated recovery machine. Outputs only encrypted archives.
import {z} from 'zod'
import {local,empty,distinct,root,read} from './station.mjs'
import {cloudinary} from './cloudinary.mjs'
import {recoverCloudArchive,parseCredential} from './replicate.mjs'
const location=z.strictObject({
  destination:z.string(),datasetId:z.uuid(),epoch:z.uuid(),ids:z.array(z.uuid()).nonempty()
})
async function fetchArchives(){
  const {destination,datasetId,epoch,ids}=location.parse(await read(process.argv[2]))
  const dir=await local(destination)
  distinct([await local(root),dir])
  await empty(dir)
  const chunks=[]
  let size=0
  try{
    for await(const chunk of process.stdin){
      size+=chunk.length
      if(size>16384)throw Error('Credential input too large')
      chunks.push(chunk)
    }
    const bytes=Buffer.concat(chunks)
    try{
      const cloud=cloudinary(parseCredential(JSON.parse(bytes.toString('utf8'))).config)
      for(const id of new Set(ids))await recoverCloudArchive(cloud,{datasetId,epoch,id},dir)
    }finally{bytes.fill(0)}
  }finally{for(const chunk of chunks)chunk.fill(0)}
}
if(process.stdin.isTTY){console.error('Provide the authorized credential through redirected input.');process.exitCode=1}
else await fetchArchives().then(()=>console.log('Encrypted archives downloaded and verified. The Owner key is still required.')).catch(()=>{
  console.error('Archive transfer stopped. Verify the Cloudinary access, dataset and destination.')
  process.exitCode=1
})
