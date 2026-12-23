import {execFile} from 'node:child_process'
import {lstat,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {promisify} from 'node:util'
import {atomic,read,system} from './station.mjs'

const run=promisify(execFile)
export function maintenanceFile(directory){
  return join(directory,'private','admin','maintenance.json')
}

export async function initializePrivate(directory){
  const parent=join(directory,'private')
  const existing=await lstat(parent).catch(error=>{
    if(error.code!=='ENOENT')throw error
  })
  if(existing&&(!existing.isDirectory()||existing.isSymbolicLink()))throw Error('PRIVATE_ACCESS_INVALID')
  const admin=join(parent,'admin')
  const existingAdmin=await lstat(admin).catch(error=>{
    if(error.code!=='ENOENT')throw error
  })
  if(existingAdmin&&(!existingAdmin.isDirectory()||existingAdmin.isSymbolicLink()))throw Error('PRIVATE_ACCESS_INVALID')
  await mkdir(admin,{recursive:true})
}

function restrict(directory){
  return run(system('WindowsPowerShell/v1.0/powershell.exe'),[
    '-NoProfile','-NonInteractive','-File',join(import.meta.dirname,'private-access.ps1'),'-Profile',directory
  ],{windowsHide:true,timeout:120000})
}

export async function securePrivate(directory,{migrate=false}={}){
  await initializePrivate(directory)
  await restrict(directory)
  if(!migrate)return
  const task=join(directory,'private','task.json')
  const previous=await read(task)
  if(previous.maintenance===undefined)return
  if(typeof previous.maintenance!=='string'||typeof previous.secret!=='string')throw Error('PRIVATE_ACCESS_INVALID')
  const file=maintenanceFile(directory)
  const saved=await read(file).catch(error=>{if(error.code!=='ENOENT')throw error})
  if(saved&&saved.maintenance!==previous.maintenance)throw Error('PRIVATE_ACCESS_INVALID')
  if(!saved)await atomic(file,{maintenance:previous.maintenance})
  await atomic(task,{secret:previous.secret})
  await restrict(directory)
}
