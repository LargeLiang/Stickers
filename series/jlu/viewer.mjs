import {standalone} from '../../tools/viewer-bundle.mjs';
// Package only the two local signatures, the JLU artwork and the shared viewer.
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(path,'utf8').replaceAll('\r\n','\n').trim();

const sceneButtons=`<nav id="scenes" aria-label="切换校园景色">
        <button data-scene="palace" aria-pressed="true">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 20h20M4 17V9h16v8M9 17v-5h6v5M2 9l5-3h10l5 3M8 6l4-3 4 3M6.5 13v2m11-2v2"/></svg>地质宫
        </button>
        <button data-scene="lakes" aria-pressed="false">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 13h20M6 13a6 6 0 0 1 12 0M3 17q2 2 6 0t6 0 6 0M12 4V2M3 7l1.5 1M21 7l-1.5 1"/></svg>清晏双湖
        </button>
      </nav>`;

// Both editions use the same two signed contours, so only the plate changes.
const scenes=`const scenes=document.querySelectorAll('[data-scene]');
    function setScene(key){
      edition=EDITIONS[key];
      window.StickerArt=edition.art;
      scenes.forEach(button=>button.setAttribute('aria-pressed',button.dataset.scene===key));
      if(tiles)choose(id);
    }
    for(const button of scenes)button.onclick=()=>setScene(button.dataset.scene);
    setScene('palace');`;
const caption=`const lakes=edition===EDITIONS.lakes;
      $('sceneName').textContent=lakes?'清晏双湖':'地质宫';
      $('sceneDetail').textContent=lakes?(selectedName()==='No1Ta'?'晏湖朝日':'清湖月夜'):'JLU 1946';
      $('sticker').title=$('sceneName').textContent+' · '+$('sceneDetail').textContent;`;

function controls(dual){
  // Keep the same lighting, pointer controls, keyboard shortcuts and export
  // queue as the other collections. The two signatures fit in the header.
  const source=read('src/viewer/app.js');
  const block=(start,end)=>{
    const i=source.indexOf(start),j=source.indexOf(end,i+start.length);
    if(i<0||j<0)throw Error('Missing viewer section '+start);
    return source.slice(i,j);
  };
  const controls=block('const tiers=', 'function setupAutographs(')
    .replace(/const other=b\.cloneNode[\s\S]*?return \[b,other\];/, 'return b;')
    .replace('b.title=o.name+\' / \'+o.en;', 'b.title=o.name;')
    .replace('personal?22:213','213');
  const effects=block('function thumbnails(', 'function step(')
    .replace(/function reveal\(\)[\s\S]*?function finish\(/,'function finish(')
    .replace('if(!on)reveal();','');
  const exportControls=block('let snapshot,','// Compare an operator')
    .replace(/kind==='both'\?series\.flatMap[^\n]+/,'');
  return `(() => {
    'use strict';
    const $=id=>document.getElementById(id),pad=i=>String(i).padStart(2,'0');
    ${controls}
    function selectedName(){return ROSTER[id].name}
    function choose(i){
      id=(i+ROSTER.length)%ROSTER.length;
      $('operator').textContent=selectedName();${dual?'\n      '+caption:''}
      $('serial').innerHTML='<b>'+pad(id+1)+'</b> / '+pad(ROSTER.length);
      tiles.forEach((button,j)=>button.setAttribute('aria-pressed',j===id));
      thumbnails();
      finish(tier);
    }
    ${effects}
    function step(delta){choose(id+delta)}
    $('focusPrev').onclick=()=>step(-1);
    $('focusNext').onclick=()=>step(1);
    ${block("document.addEventListener('keydown'",'function search(')}
    ${exportControls}
    ${dual?scenes:`edition=EDITIONS.jlu;
    window.StickerArt=edition.art;`}
    const crest=$('crest').getContext('2d');
    crest.setTransform(.37,0,0,.37,74,2.4);
    crest.fillStyle='#9fddff';
    crest.fill(StickerArt.emblem);
    $('sticker').title=edition.slogan;
    tiles=ROSTER.map(createTile);
    sizeInk(100);
    choose(Math.max(0,ROSTER.findIndex(o=>o.name===edition.first)));
  })();`;
}

export function viewer(artSource,dual=false){
  const waves=Array.from({length:18},(_,i)=>
    `<path d="M-50 ${491+14*i} C257 ${560+18*i} 685 ${375+6*i} 1050 ${190+25*i}"/>`).join('');
  const styles=read('series/jlu/viewer.css').split('/* Campus pair */');
  const title=dual?'吉林大学 · 校园双景签名印花':'清湖飞羽 · 吉林大学个人签名印花';
  const heading=dual?'<b id="sceneName"></b><span>/</span><b id="sceneDetail"></b>':'清湖飞羽<span>/</span>JLU 1946';
  const page=read('viewer.html')
    .replace('data-edition="re-ignition"','data-edition="jlu"')
    .replace(/<title>.*<\/title>/,'<title>'+title+'</title>')
    .replace(/<b>危机合约[\s\S]*?(?=<button class="primary" id="export")/,`<b>吉林大学<small>JILIN UNIVERSITY</small></b><i></i><span>个人签名印花</span></div>
  <nav id="strip" aria-label="切换签名"></nav>
  <div class="actions">`)
    .replace('aria-hidden="true"></svg>', 'aria-hidden="true">'+waves+'</svg>')
    .replace('个人签名印花</span>',dual?'校园双景签名印花</span>':'个人签名印花</span>')
    .replace('<div class="panel">','<div class="panel">'+(dual?'\n      '+sceneButtons:''))
    .replace('<div class="collection"></div>','<div class="collection"><i></i>'+heading+'</div>')
    .replace('<div id="operation"></div>','')
    .replace('<div id="english"></div>','')
    .replace(/<footer[\s\S]*?(?=<dialog id="out")/,'')
    .replace('value="2048"','value="2048" selected')
    .replace('这位干员的四档印花','当前签名 · 四档')
    .replace(/<button data-kind="all".*<\/button>/,`<button data-kind="all">两人 · 当前材质 <small>2 张 · ZIP</small><svg><use href="#save"/></svg></button>
    <button data-kind="set">两人 · 全部四档 <small>8 张 · ZIP</small><svg><use href="#save"/></svg></button>`);
  const html=standalone(page,{project:dual?'jlu-duo':'jlu',art:artSource,controls:controls(dual),
    css:dual?styles.join(''):styles[0].trim()});
  if(!page.includes('data-kind="set"')||!page.includes('id="strip"')||html.includes('<script src='))
    throw Error('JLU viewer packaging failed');
  return html;
}
