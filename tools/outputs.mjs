// All production inputs are read-only. Builders share a batch of individually addressable changes.
import fs from 'node:fs';
import {join,relative,resolve,isAbsolute,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

export const root=fs.realpathSync(fileURLToPath(new URL('..',import.meta.url)));
const json=file=>JSON.parse(fs.readFileSync(join(root,file),'utf8'));
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const reserved=/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;
function validate(value){
  if(!slug.test(value)||reserved.test(value)||value.length>40)throw Error('Invalid batch ID: '+value);
  return value;
}
export const batch=validate(process.env.STICKER_BATCH||'local');
export const plan=json('config/release-plan.json');
if(plan.schemaVersion!==1)throw Error('Unrecognized release plan');
const subjects=json('config/signatures.json');
export function subject(id){
  const row=subjects.find(p=>p.source===id);
  if(!row)throw Error('Unregistered signature: '+id);
  return row.id;
}
export function unit(code){
  if(!Object.hasOwn(plan.units,code))throw Error('Unknown release unit: '+code);
  return plan.units[code];
}
const builds=join(root,'builds');
function safePath(path){
  const full=resolve(path),name=relative(builds,full);
  if(isAbsolute(name)||!name||name.startsWith('..'))throw Error('Output must be inside builds/: '+full);
  const parts=name.split(sep);
  validate(parts[0]);
  if(parts.length<2||parts.some(p=>reserved.test(p)||!/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+)?$/.test(p)))
    throw Error('Use an English batch path under builds/: '+name);
  if(['releases','generated'].includes(parts[1])||fs.existsSync(join(builds,parts[0],'releases')))
    throw Error('Sealed batch. Choose a new STICKER_BATCH.');
  for(let path=join(builds,name);path!==root;path=dirname(path)){
    let stat;
    try{stat=fs.lstatSync(path);}catch(e){if(e.code==='ENOENT')continue;throw e;}
    if(stat.isSymbolicLink()||stat.nlink>1&&stat.isFile()||fs.realpathSync(path)!==path)
      throw Error('Unsafe linked output: '+path);
  }
  return full;
}
export const changes=join(builds,batch,'changes');
export const previews=join(builds,batch,'proofs');
export const folderFor=code=>join(changes,unit(code));
export function save(base,file,content){
  const out=safePath(join(base,file));
  fs.mkdirSync(dirname(out),{recursive:true});
  fs.writeFileSync(out,content);
  return out;
}
export function output(path){
  return safePath(path);
}
// A collection can point at a personal unit's print. Keep an existing owner render even
// when the collection's GPU pass produces slightly different edge pixels.
export function saveCollection(base,file,bytes){
  const row=assets().get(file);
  if(!row)throw Error('Unknown collection asset: '+file);
  const path=output(join(base,file));
  if(row.role==='print'&&row.code!=='multi'&&row.code!=='falcons'&&row.code!=='faze'&&row.code!=='gold'
    &&fs.existsSync(path)){
    if(sha(fs.readFileSync(path))!==sha(bytes))console.log('Reusing staged personal print:',file);
    return path;
  }
  return save(base,file,bytes);
}
export function pack(base,...names){
  execFileSync(process.env.PYTHON||'python',['-B','-X','utf8','tools/releases.py','pack',output(base),...names],
    {cwd:root,stdio:'inherit',windowsHide:true});
}

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const official=join(root,'releases');
let inventory;
const combinations=new Map();
export function assets(){
  if(inventory)return inventory;
  const lock=json('config/release-lock.json');
  function checked(file,hash){
    const data=fs.readFileSync(join(official,file));
    if(sha(data)!==hash)throw Error('Checksum mismatch: '+file);
    return JSON.parse(data);
  }
  const tree=checked('manifest.json',lock.manifestSha256);
  if(tree.schemaVersion!==1||tree.status!=='released'||tree.releaseId!==lock.releaseId)throw Error('Wrong release');
  const entries=new Map();
  for(const [code,folder] of Object.entries(plan.units)){
    const branch=tree.units.find(u=>u.path===folder+'/manifest.json');
    if(!branch)throw Error('Missing Manifest: '+folder);
    const doc=checked(branch.path,branch.sha256);
    if(doc.id!==branch.id||doc.status!==tree.status||doc.releaseId!==tree.releaseId)throw Error('Mixed releases');
    for(const row of doc.prints){
      const key=[code,row.scene,row.subjectId,row.finish].join('/');
      if(combinations.has(key))throw Error('Duplicate print combination: '+key);
      combinations.set(key,row.assetId);
    }
    for(const a of doc.assets){
      const full=folder+'/'+a.path;
      if(entries.has(full))throw Error('Ambiguous path: '+full);
      entries.set(full,{...a,full,code});
    }
  }
  inventory=entries;
  return entries;
}
export function asset(code,file){
  const row=assets().get(unit(code)+'/'+file);
  if(!row)throw Error('Not in Manifest: '+code+' / '+file);
  return row;
}
export function released(row){
  const path=join(official,row.full);
  const bytes=fs.readFileSync(path);
  if(bytes.length!==row.bytes||sha(bytes)!==row.sha256)throw Error('Released file has changed: '+row.full);
  return bytes;
}
export function print(code,scene,id,finish){
  const entries=assets();
  const key=combinations.get([code,scene,id,finish].join('/'));
  const rows=[...entries.values()].filter(a=>a.id===key&&a.role==='print'&&a.scene===scene&&
    a.subjectId===id&&a.finish===finish);
  if(rows.length!==1)throw Error('Invalid print selection: '+[code,scene,id,finish].join('/'));
  return rows[0].full;
}
