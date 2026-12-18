// Read a credential JSON from stdin in the authorized technician session.
import {join} from 'node:path'
import {loadStation,protect,atomic} from './station.mjs'
import {parseCredential} from './replicate.mjs'
import {folderId} from './paths.mjs'

async function configure(){
  if(process.argv.length!==2||process.stdin.isTTY)throw Error('Use redirected input from the secret store')
  const chunks=[]
  let size=0
  try{
    for await(const chunk of process.stdin){
      size+=chunk.length
      if(size>16384)throw Error('Input too large')
      chunks.push(chunk)
    }
    const bytes=Buffer.concat(chunks)
    try{
      const cfg=await loadStation()
      const file=parseCredential(JSON.parse(bytes.toString('utf8')))
      const dir=join(cfg.directory,'private')
      folderId(dir)
      await atomic(join(dir,'cloudinary.json'),{secret:protect(JSON.stringify(file),false,true)})
    }finally{bytes.fill(0)}
  }finally{for(const chunk of chunks)chunk.fill(0)}
}
configure().then(()=>console.log('Protected local Cloudinary configuration saved. Network access has not been verified.')).catch(()=>{
  console.error('Cannot apply Cloudinary configuration. Verify the local installation and input from the credential store.')
  process.exitCode=1
})
