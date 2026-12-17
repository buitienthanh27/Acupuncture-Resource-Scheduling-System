import { fromBufferPromise } from 'yauzl'
import { SaxesParser } from 'saxes'
import { readFile } from 'node:fs/promises'
import { posix } from 'node:path'
import { crc32 } from 'node:zlib'
import { DomainError } from '../../../shared/domain/exceptions/domain-error.js'
import { historyColumns, type SheetRow } from '../domain/services/history-import.js'

export const historyTemplate=()=>readFile('Docs/requirements/templates/ClinicFlow-History-v1.xlsx')
const invalid=():never=>{throw new DomainError('INVALID_WORKBOOK')}
const decode=new TextDecoder('utf-8',{fatal:true})
async function archive(input:Buffer){
  if(input.length>10*1024*1024) invalid()
  const zip=await fromBufferPromise(input,{lazyEntries:true,autoClose:false,strictFileNames:true})
  const files=new Map<string,string>()
  let size=0
  try{
    if(zip.entryCount>256) invalid()
    for await(const entry of zip.eachEntry()){
      const name=entry.fileName
      size+=entry.uncompressedSize
      if(size>48*1024*1024||entry.isEncrypted()||/vbaProject|externalLinks|embeddings|connections\.xml/i.test(name)) invalid()
      if(!/^xl\/(?:workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(name)&&!name.endsWith('.rels')) continue
      if(files.has(name)) invalid()
      const stream=await zip.openReadStreamPromise(entry)
      const parts:Buffer[]=[]
      for await(const chunk of stream) parts.push(chunk as Buffer)
      const bytes=Buffer.concat(parts)
      if(bytes.length!==entry.uncompressedSize||crc32(bytes)!==entry.crc32) invalid()
      const xml=decode.decode(bytes)
      if(name.endsWith('.rels')) parse(xml,(tag,attr)=>{if(tag==='Relationship'&&attr.TargetMode?.toLowerCase()==='external') invalid()})
      files.set(name,xml)
    }
    return files
  }finally{zip.close()}
}
function parse(xml:string,open:(tag:string,attr:Record<string,string>)=>void,
  value?:(s:string)=>void,close?:(tag:string)=>void){
  const p=new SaxesParser()
  const local=(s:string)=>s.split(':').at(-1)!
  p.on('doctype',invalid)
  p.on('opentag',t=>open(local(t.name),t.attributes))
  p.on('text',s=>value?.(s))
  p.on('cdata',s=>value?.(s))
  p.on('closetag',t=>close?.(local(t.name)))
  p.write(xml).close()
}
function strings(xml?:string){
  const result:string[]=[]
  let word='',text=false
  if(xml) parse(xml,t=>{if(t==='si')word='';if(t==='t')text=true},
    s=>{if(text)word+=s},t=>{if(t==='t')text=false;if(t==='si')result.push(word)})
  return result
}
function sheet(xml:string,shared:string[]){
  const rows:SheetRow[]=[]
  let line=0,col=-1,kind='',val='',inside=false,header=false,formula=false
  let cells:(string|number)[]=[]
  parse(xml,(tag,attr)=>{
    if(tag==='row'){
      const n=Number(attr.r)
      if(!Number.isSafeInteger(n)||n<=line||n>1048576) invalid()
      line=n;cells=[];formula=false
    }
    if(tag==='c'){
      const ref=/^([A-Z]+)(\d+)$/.exec(attr.r??'')
      if(!ref||Number(ref[2])!==line) return invalid()
      col=ref[1]!.length===1?ref[1]!.charCodeAt(0)-65:26
      if(cells[col]!==undefined) invalid()
      kind=attr.t??'n';val=''
    }
    if(tag==='f'&&line>=6) formula=true
    if(tag==='v'||tag==='t') inside=true
  },s=>{if(inside)val+=s},tag=>{
    if(tag==='v'||tag==='t')inside=false
    if(tag==='c'&&line>=6){
      if(val.length>5000) invalid()
      let parsed:string|number=val.trim()
      if(kind==='s') parsed=shared[Number(val)]??invalid()
      else if(kind==='n'&&val.trim()) parsed=Number(val)
      else if(!['n','inlineStr','str','d'].includes(kind)&&val)formula=true
      if(col>=16&&parsed!=='')invalid()
      cells[col]=typeof parsed==='string'?parsed.trim():parsed
    }
    if(tag==='row'&&line===6){
      header=!formula&&historyColumns.every((v,i)=>cells[i]===v)
    }
    if(tag==='row'&&line>=7&&(formula||cells.some(c=>c!==''))){
      rows.push({line,cells:Array.from({length:16},(_,i)=>cells[i]??''),formula})
    }
  })
  if(!header) invalid()
  return rows
}
export async function readHistoryWorkbook(input:Buffer){
  try{
    const files=await archive(input)
    let relation=''
    parse(files.get('xl/workbook.xml')??invalid(),(t,a)=>{
      if(t==='workbookPr'&&['1','true'].includes(a.date1904??'')) invalid()
      if(t==='sheet'&&a.name==='Lịch sử'){
        if(relation)invalid()
        relation=a['r:id']??invalid()
      }
    })
    let path=''
    parse(files.get('xl/_rels/workbook.xml.rels')??invalid(),(t,a)=>{
      if(t==='Relationship'&&a.Id===relation&&a.Target){
        path=posix.resolve('/xl',a.Target).slice(1)
      }
    })
    if(!relation||!path.startsWith('xl/worksheets/')) invalid()
    return sheet(files.get(path)??invalid(),strings(files.get('xl/sharedStrings.xml')))
  }catch{ return invalid() }
}
