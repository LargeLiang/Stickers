// The original one-person page and the D/H collection are separate builds.
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script,runInNewContext} from 'node:vm';
import {viewer} from './viewer.mjs';
import {personalFiles} from '../../tools/personal.mjs';
import {folderFor,save} from '../../tools/outputs.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
export const pair=process.argv[2]==='pair';
export const folder=folderFor(pair?'nju-pair':'nju');
export const read=file=>readFileSync(join(root,file),'utf8').trim();
function signatures(pair){
  const ids=pair?['D','H']:['D'];
  const data=ids.map(id=>{
    const scope={window:{}},source=personalFiles(id).root;
    runInNewContext(read(source+'ink.js')+'\n'+read(source+'preset.js'),scope);
    return scope.window.INK[0];
  });
  const people=ids.map(id=>({name:'签名 '+id,en:'Nanjing University',layoutId:id}));
  return 'window.INK='+JSON.stringify(data)+';window.ROSTER='+JSON.stringify(people)+';';
}
export const artFor=pair=>[
  read('src/core/print.js'),signatures(pair),
  ...['wordmark','bixie','finish','plate',...(pair?['emblem','crest']:[])].map(f=>read('series/nju/'+f+'.js')),
  read('src/core/material.js')
].join('\n');
export const artSource=artFor(pair);
export const pageHtml=(dual=pair)=>viewer(dual===pair?artSource:artFor(dual),dual);
export function build(dest=folder){
  const html=pageHtml();
  new Script(html.split('<script>')[1].split('</script>')[0]);
  console.log(save(dest,'viewer.html',html));
  return html;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))build();
