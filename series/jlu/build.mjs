// Standalone export. Only B and F go into this edition.
import fs from 'node:fs';
import vm from 'node:vm';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {viewer} from './viewer.mjs';
import {personalFiles} from '../../tools/personal.mjs';
import {folderFor,save} from '../../tools/outputs.mjs';

process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
export const dual=process.argv[2]==='campus';
export const folder=folderFor(dual?'jlu-duo':'jlu');
export const read=file=>fs.readFileSync(file,'utf8').trim();
export const people=[['B','No1Ta'],['F','feng']];
const roster=people.map(([dir,name])=>({name,en:'Jilin University',layoutId:dir}));
const signatures=people.map(([dir])=>{
  const src=personalFiles(dir).root,scope={window:{}};
  vm.runInNewContext(read(src+'ink.js')+'\n'+read(src+'preset.js'),scope);
  return scope.window.INK[0];
});
export const artFor=dual=>[
  read('src/core/print.js'),
  'window.INK='+JSON.stringify(signatures)+';window.ROSTER='+JSON.stringify(roster)+';',
  ...['wordmark','lettering',...(dual?['campus-finish','palace','lakes','campus']:['finish','plate'])].map(file=>read('series/jlu/'+file+'.js')),
  read('src/core/material.js')
].join('\n');
export const artSource=artFor(dual);
export const html=(campus=dual)=>viewer(campus===dual?artSource:artFor(campus),campus);
export function build(dest=folder){
  const doc=html();
  new vm.Script(doc.split('<script>')[1].split('</script>')[0]);
  console.log(save(dest,'viewer.html',doc));
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))build();
