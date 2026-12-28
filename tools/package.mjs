import {standalone} from './viewer-bundle.mjs';
import {resolve} from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {personalFiles} from './personal.mjs';
import {changes,save,unit} from './outputs.mjs';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const load = name => fs.readFileSync(name,'utf8').trim();
export function packagePage(id=null){
  const personal=id===null?null:personalFiles(id);
  let page=load('viewer.html');
  if(personal){
    id=personal.id;
    // Both editions use precisely the requested autograph in this standalone page.
    const stroke=fs.existsSync(personal.root+'pen.js')?'<script src="'+personal.root+'pen.js"></script>\n':'';
    page=page.replace('<html ', '<html data-personal ')
      .replaceAll('干员签名印花','专属签名印花'+(id?' · '+id:''))
      .replace('这位干员的四档印花','本期四档印花')
      .replace('data-kind="all">全部干员的当前材质','data-kind="both">两期全部印花')
      .replace('aria-label="上一位"','aria-label="上一款印花"')
      .replace('aria-label="下一位"','aria-label="下一款印花"')
      .replace('<script src="series/indigo/roster.js"></script>','<script src="'+personal.root+'ink.js"></script>')
      .replace('<script src="series/indigo/ink.js"></script>',stroke+'<script src="'+personal.root+'preset.js"></script>')
      .replace(/<script src="series\/re-ignition\/(roster|ink)\.js"><\/script>/g,'');
    if(/series\/[^"]+\/(ink|roster)\.js/.test(page)||!page.includes(personal.root+'preset.js'))
      throw Error('Personal viewer must only contain the selected signature');
  }
  return standalone(page,{project:personal?'personal-'+(id||'base'):'operators'});
}

export function operatorPage(key){
  if(!['re-ignition','indigo'].includes(key))throw Error('Unknown edition');
  return packagePage().replace('data-edition="re-ignition"','data-edition="'+key+'"')
    .replace('<title>重燃测试作战','<title>'+(key==='indigo'?'浸蓝测试作战':'重燃测试作战'));
}
function build(target,id=''){
  if(target==='personal'){
    const personal=personalFiles(id),html=packagePage(id);
    console.log(save(changes,personal.folder+'/viewer.html',html));
    return;
  }
  if(target&&!['re-ignition','indigo'].includes(target))throw Error('Unknown edition');
  for(const [key,code] of [['re-ignition','red'],['indigo','blue']]){
    if(target && target!==key)continue;
    console.log(save(changes,unit(code)+'/viewer.html',operatorPage(key)));
  }
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))build(...process.argv.slice(2));
