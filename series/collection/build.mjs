import {standalone} from '../../tools/viewer-bundle.mjs';
import {personalFiles} from '../../tools/personal.mjs';
import {folderFor,save} from '../../tools/outputs.mjs';
// Pack the personal series without embedding either operator list or any photos.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import vm from 'node:vm';

process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
export const folder=folderFor('multi');
export const load=f=>fs.readFileSync(f,'utf8').replaceAll('\r\n','\n').trim();
export const members=[
  ['L4rGE','L4rGE','连锋'],
  ['C','3kcat','签名 C'],
  ['D','签名 D','Autograph D'],
  ['E','Reverser','签名 E'],
  ['','三千猫','三千猫'],
  ['A','签名 A','Autograph A'],
  ['B','签名 B','Autograph B']
];
export const ccExtras=[['F','feng','签名 F'],['G','apostata','签名 G'],['H','签名 H','Autograph H']];
// New two-row prints do not extend either Cologne roster or the gold archive.
export const doubleExtras=[...ccExtras,['A1gae','A1gae','A1gae']];
export const fazeFolder=folderFor('faze');
export const fazeMembers=[...members,...ccExtras].map(([file,name,en])=>[file,name,en,'faze']);
export const fazeTeam=[[null,'FaZe Clan','战队徽标','faze-team']];
export function composeArt(list,withCologne=true){
  const ink=[],roster=[];
  const faze=list.some(item=>item[3]?.startsWith('faze'))?JSON.parse(load('series/collection/faze.json')):null;
  for(const [file,name,en,team='falcons'] of list){
    if(team==='faze-team'){
      ink.push(faze);roster.push({name,en,team,layoutId:file||team});
      continue;
    }
    const dir=personalFiles(file).root;
    const scope={};scope.window=scope;
    const sources=['ink.js',...(file==='L4rGE'?['pen.js']:[]),'preset.js'];
    vm.runInNewContext(sources.map(f=>load(dir+f)).join('\n'),scope);
    ink.push(scope.INK[0]);
    roster.push({name,en,team,layoutId:file||team});
  }
  const entries='window.INK='+JSON.stringify(ink)+';window.ROSTER='+JSON.stringify(roster)+';'+
    (faze?'window.FAZE_INK='+JSON.stringify(faze)+';':'');
  const clubs=withCologne?['series/collection/teams.js','series/collection/cologne.js',
    'series/collection/cologne-gl.js','series/collection/cologne-cpu.js']:[];
  const editions=faze&&withCologne?['window.EDITIONS={};']:
    ['series/indigo/art.js','series/re-ignition/mark.js','series/re-ignition/art.js'].map(load);
  return [load('src/core/print.js'),entries,...editions,...clubs.map(load),load('src/core/material.js')].join('\n');
}
export const artSource=composeArt(members);
export function collectionPage(faze=false){
  const list=faze?[...fazeMembers,...fazeTeam]:members;
  const source=faze?composeArt(list):artSource;
  const css=['series/collection/collection.css',...(faze?['series/collection/faze.css']:[])];
  let page=load('viewer.html')
    .replace('data-edition="re-ignition"','data-collection data-edition="cologne"')
    .replace('重燃测试作战 · 危机合约干员签名印花','2026 科隆 Major · 个人签名印花')
    .replace('<b>危机合约<small>CONTINGENCY CONTRACT</small></b><i></i><span>干员签名印花</span>',
      '<b>签名印花<small>AUTOGRAPHS</small></b><i></i><span>个人收藏</span>')
    .replace('切换作战系列','切换印花系列')
    .replace('<button data-set="re-ignition"', '<button data-set="cologne" title="IEM Cologne Major 2026"><b>2026</b>科隆</button>\n    <button data-set="re-ignition"')
    .replaceAll('干员图鉴','签名册').replaceAll('干员','签名')
    .replace('搜索签名中文名或英文名','搜索名称或编号')
    .replace('<div id="english"></div>',`<div id="english"><button id="editName" title="修改显示名">
      <svg viewBox="0 0 24 24"><path d="m4 16 12-12 4 4-12 12H4Zm9-9 4 4"/></svg>修改显示名</button></div>`)
    .replace('<div id="status"',`<dialog id="rename" aria-labelledby="nameTitle">
      <div class="dlgHead"><h2 id="nameTitle">修改显示名</h2><button title="关闭" aria-label="关闭" class="dismiss"><svg><use href="#close"/></svg></button></div>
      <form id="editForm">
        <input type="text" id="nickname" maxlength="20" aria-label="签名显示名" required autocomplete="off">
        <p>改名只影响本机显示。导出文件名保留签名编号，可附加英文或数字昵称。</p>
        <div><button type="button" id="restoreName">恢复原名</button><button type="submit" class="primary">保存</button></div>
      </form>
    </dialog>
    <div id="status"`)
    .replace('这位签名的四档印花','当前签名的四档印花')
    .replace('全部签名的当前材质','本系列全部签名 · 当前材质')
    .replace('  </div>\n  <div id="working"',`    <button data-kind="set">本系列全部签名 · 四档 <small>${list.length*4} 张 · ZIP</small><svg><use href="#save"/></svg></button>
    <button data-kind="both">当前签名 · 三个系列 <small>12 张 · ZIP</small><svg><use href="#save"/></svg></button>
  </div>
  <div id="working"`);
  if(faze){
    page=page.replace('2026 科隆 Major · 个人签名印花','FaZe Clan · 科隆 2026 同人印花')
      .replace('签名印花<small>AUTOGRAPHS</small></b><i></i><span>个人收藏','FaZe Clan<small>COLOGNE 2026</small></b><i></i><span>同人印花')
      .replace(/<nav id="editions"[\s\S]+?<\/nav>/,`<nav id="editions" aria-label="切换战队或个人印花">
    <button id="teamPrint">战队印花</button>
    <button id="signedPrint">个人签名</button>
  </nav>`)
      .replace(/\n    <button data-kind="both".+?<\/button>/,'')
      .replaceAll('签名册','印花册').replaceAll('本系列全部签名','全部印花')
      .replace('当前签名的四档印花','当前款式 · 四档')
      .replace('切换签名','切换印花').replace('上一位签名','上一款印花').replace('下一位签名','下一款印花')
      .replace('未找到匹配的签名','未找到匹配的印花').replace('搜索签名','搜索印花');
  }
  if(!page.includes('data-kind="set"'))throw Error('Missing export UI');
  return standalone(page,{project:faze?'faze':'falcons',art:source,css:css.map(load).join('\n')});
}
export function buildPage(faze=false,out=faze?fazeFolder:folder){
  const page=collectionPage(faze);
  console.log(save(out,'viewer.html',page));
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.argv[2]&&process.argv[2]!=='faze')throw Error('Unknown collection');
  buildPage(process.argv[2]==='faze');
}
