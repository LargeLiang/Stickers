import {readdirSync,readFileSync} from 'node:fs';

// Keep existing IDs in links and browser storage, even for a normalized source tree.
const directories=new Map();
const registered=JSON.parse(readFileSync(new URL('../config/signatures.json',import.meta.url),'utf8'));
for(const entry of readdirSync(new URL('../signatures/',import.meta.url),{withFileTypes:true})){
  if(!entry.isDirectory())continue;
  const key=entry.name.toLowerCase();
  if(directories.has(key))throw Error('Ambiguous signature directory '+entry.name);
  directories.set(key,entry.name);
}
export function personalFiles(id=''){
  if(id && !/^[A-Za-z][A-Za-z0-9]*$/.test(id))throw Error('Use an alphanumeric signature ID, for example A.');
  const dir=directories.get(id.toLowerCase())??id.toLowerCase();
  const stable=registered.find(p=>p.source.toLowerCase()===dir)?.source??id;
  if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(dir))throw Error('Reserved signature name');
  return {root:id?'signatures/'+dir+'/':'signatures/',id:stable,
    folder:'personal/'+(dir==='l4rge'?dir:'signature-'+(dir||'original'))};
}
