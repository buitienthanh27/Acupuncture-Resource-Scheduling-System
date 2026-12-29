import {lstat,realpath} from 'node:fs/promises'
import {dirname,isAbsolute,join,relative,sep} from 'node:path'

const within=(parent,child)=>{
  const rel=relative(parent,child)
  return !isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep)
}
async function regular(file,privateFile=false){
  const info=await lstat(file)
  if(!info.isFile()||(process.platform!=='win32'&&(info.mode&(privateFile?0o077:0o022))))throw Error('UNSAFE_FILE')
}
async function isolatedDirectory(folder){
  const info=await lstat(folder)
  if(!info.isDirectory()||(process.platform!=='win32'&&(info.mode&0o077)))throw Error('UNSAFE_DIRECTORY')
  const resolved=await realpath(folder)
  // A base written below PGDATA can recursively include itself, keys or other generations.
  for(let at=resolved;;at=dirname(at)){
    const marker=await lstat(join(at,'PG_VERSION')).catch(error=>{
      if(error.code!=='ENOENT')throw error
    })
    if(marker)throw Error('UNSAFE_DIRECTORY')
    if(dirname(at)===at)break
  }
  return resolved
}

export {within,regular,isolatedDirectory}
