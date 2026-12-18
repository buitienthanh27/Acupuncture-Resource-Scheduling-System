// Adapted from Smart Weighbridge 4b2c2e4, desktop/maintenance/{pairs,index}.mjs.
// ClinicFlow stores encrypted PostgreSQL generations. Never apply SQLite pair deletion here.
import {createHash,randomUUID} from 'node:crypto'
import {join,isAbsolute,resolve,relative,sep} from 'node:path'
import {lstatSync,realpathSync,createReadStream} from 'node:fs'
import {open,readFile,unlink} from 'node:fs/promises'
export const fingerprint = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function ensure(ok) { if(!ok) throw Error('BACKUP_DESTINATION'); }
function inside(parent,path) {
  const r=relative(parent,path);
  return !isAbsolute(r) && r!=='..' && !r.startsWith('..'+sep);
}
export function separate(a,b) {if(inside(a,b)||inside(b,a))throw Error('OVERLAPPING_PATHS');}
function normalized(path) {return process.platform==='win32'?path.toLowerCase():path;}
export function folderId(path,expectedPath=path) {
  ensure(isAbsolute(path) && (process.platform!=='win32' || /^[a-z]:\\/i.test(path)));
  const stat=lstatSync(path,{bigint:true});
  ensure(stat.isDirectory() && !stat.isSymbolicLink() && normalized(realpathSync.native(path))===normalized(resolve(path)));
  return fingerprint([normalized(resolve(expectedPath)),String(stat.dev),String(stat.ino),String(stat.birthtimeNs)]);
}
export function guard(folder) { ensure(folder.key===folderId(folder.path)); }
export async function probe(folder) {
  guard(folder);
  const id=randomUUID(), file=join(folder.path,'.clinicflow-'+id+'.tmp');
  const h=await open(file,'wx+');
  try {
    await h.writeFile(id);
    await h.sync();
    ensure(await readFile(file,'utf8')===id);
  } finally {
    const s=await h.stat({bigint:true});
    await h.close();
    guard(folder);
    ensure(lstatSync(file,{bigint:true}).ino===s.ino);
    await unlink(file);
  }
}
export function stamp(path) {
  const s=lstatSync(path,{bigint:true});
  ensure(s.isFile() && s.nlink===1n);
  return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join('/');
}
export async function digest(path) {
  const hash = createHash('sha256');
  for await (const part of createReadStream(path)) hash.update(part);
  return hash.digest('hex');
}
