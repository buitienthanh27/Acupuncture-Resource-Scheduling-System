import {createHash} from 'node:crypto'
import {z} from 'zod'

export const cloudConfig=z.strictObject({
  cloudName:z.string().regex(/^[a-z0-9][a-z0-9_-]{1,70}$/),
  assetFolder:z.string().regex(/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/),
  apiKey:z.string().regex(/^\d+$/),
  apiSecret:z.string().min(10),
})
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex')
export const sign=(fields,secret)=>sha256(Buffer.from(Object.keys(fields).sort().map(k=>k+'='+fields[k]).join('&')+secret))

export function cloudinary(cfg,fetcher=fetch){
  const origin='https://api.cloudinary.com/v1_1/'+cfg.cloudName+'/raw/'
  function auth(fields){
    const data={...fields,timestamp:String(Math.floor(Date.now()/1000))}
    return {...data,api_key:cfg.apiKey,signature:sign(data,cfg.apiSecret)}
  }
  async function get(id,maximum){
    const format=id.split('.').at(-1)
    if(!['enc','json'].includes(format))throw Error('CLOUDINARY_FORMAT')
    const fields=auth({public_id:id,format,type:'authenticated',expires_at:String(Math.floor(Date.now()/1000)+300)})
    const response=await fetcher(origin+'download?'+new URLSearchParams(fields),{
      redirect:'error',signal:AbortSignal.timeout(60000)
    })
    if(!response.ok||!response.body)throw Error('CLOUDINARY_DOWNLOAD')
    const chunks=[]
    let length=0
    const reader=response.body.getReader()
    try{
      for(;;){
        const {value,done}=await reader.read()
        if(done)break
        length+=value.length
        if(length>maximum)throw Error('REMOTE_SIZE')
        chunks.push(value)
      }
      return Buffer.concat(chunks,length)
    }finally{await reader.cancel().catch(()=>{})}
  }
  return {
    namespace:cfg.cloudName+'/'+cfg.assetFolder,
    async put(id,bytes){
      const fields=auth({asset_folder:cfg.assetFolder,public_id:id,type:'authenticated',overwrite:'false'})
      const form=new FormData()
      for(const [key,value] of Object.entries(fields))form.set(key,value)
      form.set('file',new Blob([bytes],{type:'application/octet-stream'}),id.split('/').at(-1))
      // A timeout or conflict is harmless only if an authenticated read returns the expected bytes.
      try{
        const res=await fetcher(origin+'upload',{method:'POST',body:form,redirect:'error',signal:AbortSignal.timeout(60000)})
        await res.body?.cancel()
      }catch{/* Verify whether the write committed. */}
      const fetched=await get(id,bytes.length)
      if(fetched.length!==bytes.length||sha256(fetched)!==sha256(bytes))throw Error('REMOTE_CHECKSUM')
    },
    get
  }
}
