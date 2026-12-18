// Loopback-only HTTP fixture. It never calls a public Cloudinary endpoint.
import {createServer} from 'node:http'
import {createHash,randomUUID} from 'node:crypto'
import {cloudinary} from './cloudinary.mjs'

export async function startCloudinaryTestServer(){
  const cfg={cloudName:'fixture-cloud',assetFolder:'clinicflow-test',apiKey:'12345678',apiSecret:randomUUID()}
  const assets=new Map()
  let lost=false,created=0
  const server=createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://127.0.0.1')
      const route=url.pathname.match(/^\/v1_1\/fixture-cloud\/raw\/(upload|download)$/)?.[1]
      if(!route){res.writeHead(404).end();return}
      const fields=route==='upload'?new Map(await new Request(url,{method:'POST',headers:req.headers,body:req,duplex:'half'}).formData()):url.searchParams
      const raw=[...fields].filter(([key])=>!['file','api_key','signature'].includes(key))
        .sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v)
      const signature=createHash('sha256').update(raw.join('&')+cfg.apiSecret).digest('hex')
      if(fields.get('api_key')!==cfg.apiKey||fields.get('signature')!==signature||fields.get('type')!=='authenticated'){
        res.writeHead(403).end();return
      }
      const id=fields.get('public_id')
      if(route==='upload'){
        if(fields.get('asset_folder')!==cfg.assetFolder||fields.get('overwrite')!=='false'){res.writeHead(403).end();return}
        if(assets.has(id)){res.writeHead(409).end();return}
        const bytes=Buffer.from(await fields.get('file').arrayBuffer())
        if(bytes.length>5_000_000){res.writeHead(413).end();return}
        assets.set(id,bytes);created++
        if(!lost){lost=true;res.destroy();return}
        res.writeHead(200).end('{}')
      }else{
        if(fields.get('format')!==id.split('.').at(-1)){res.writeHead(400).end();return}
        const found=assets.get(id)
        if(!found){res.writeHead(404).end();return}
        res.writeHead(200,{'Content-Length':found.length}).end(found)
      }
    }catch{res.writeHead(500).end()}
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const mock=(url,init)=>fetch(url.replace('https://api.cloudinary.com','http://127.0.0.1:'+server.address().port),init)
  const client=cloudinary(cfg,mock)
  return {cfg,assets,mock,client,get created(){return created},get lost(){return lost},close:()=>server.close()}
}
