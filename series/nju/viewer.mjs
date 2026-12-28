import {standalone} from '../../tools/viewer-bundle.mjs';
// The original D print and the two-plate collection share the main viewer's controls.
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../../'+file,import.meta.url),'utf8').replaceAll('\r\n','\n').trim();

const selectors=`const logo=$('crest');
logo.setAttribute('viewBox','0 0 '+NJU_EMBLEM.width+' '+NJU_EMBLEM.height);
const platePaths=NJU_EMBLEM.layers;
const cutouts=['cedar','book','year'];
const relief=platePaths.filter(l=>cutouts.includes(l.name)).map(l=>l.path).join(' ');
logo.replaceChildren();
for(const {name,path,fill} of platePaths){
  if(cutouts.includes(name))continue;
  const item=document.createElementNS('http://www.w3.org/2000/svg','path');
  item.setAttribute('d',path+(name==='shield'?' '+relief:''));
  item.setAttribute('fill-rule',fill);
  item.setAttribute('fill','currentColor');item.setAttribute('stroke','none');
  logo.append(item);
}
const people=ROSTER.map(({name},i)=>{
  const b=document.createElement('button');
  b.setAttribute('aria-label',name);
  b.title=name+' · 左右键切换签名';
  b.innerHTML='<canvas width="400" height="204" aria-hidden="true"></canvas><span>签名</span>'+name.slice(-1);
  drawHand(b.querySelector('canvas'),i);
  b.onclick=()=>choose(i);
  $('strip').append(b);
  return b;
});
const scenes=document.querySelectorAll('[data-scene]');
function choose(i){
  id=(i+people.length)%people.length;
  people.forEach((b,j)=>b.setAttribute('aria-pressed',j===id));
  refresh();
}
function setScene(key){
  edition=EDITIONS[key];
  window.StickerArt=edition.art;
  document.documentElement.dataset.edition=key;
  scenes.forEach(b=>{
    const active=b.dataset.scene===key;
    b.setAttribute('aria-pressed',active);
    if(active)$('sceneName').textContent=b.textContent.trim();
  });
  choose(id);
}
for(const b of scenes)b.onclick=()=>setScene(b.dataset.scene);
setScene('crest');`;

const allPrints=`const group=collection=>ROSTER.flatMap((_,i)=>tiers.map((_,j)=>[i,j,collection]));
  const list=kind==='both'?[EDITIONS.crest,EDITIONS.nju].flatMap(group):
    kind==='set'?group(edition):kind==='four'`;

function controls(dual){
  const source=read('src/viewer/app.js');
  function part(from,to){
    const i=source.indexOf(from),j=source.indexOf(to,i+from.length);
    if(i<0||j<0)throw Error('Cannot locate viewer section '+from);
    return source.slice(i,j);
  }
  const save=part('let snapshot,','// Compare an operator')
    .replace(/const list=kind===[\s\S]*?kind==='four'/,dual?allPrints:"const list=kind==='four'")
    .replace("textContent=selectedName()+' · '",dual?"textContent=$('sceneName').textContent+' · '+selectedName()+' · '":"textContent=selectedName()+' · '");
  return `(() => {
'use strict';
const $=id=>document.getElementById(id);
${dual?'let edition=EDITIONS.crest,id=1;':'const edition=EDITIONS.nju,id=0;'}
window.StickerArt=edition.art;
const selectedName=()=>ROSTER[id].name;
${part('const tiers=', 'let edition,').replace(/let id=\d+,tier=/, 'let tier=')}
let signatureScale=1;
${part('const tick=', 'function createTile(')}
${part('const tabs=', 'function setupAutographs(')}
${part('function thumbnails(', 'function reveal(')}
${part('function finish(', 'function step(').replace('if(!on)reveal();','')}
function step(delta){${dual?'choose(id+delta)':'finish((tier+delta+tiers.length)%tiers.length)'}}
$('focusPrev').onclick=()=>step(-1);
$('focusNext').onclick=()=>step(1);
${part("document.addEventListener('keydown'",'function search(')}
${save}
function drawHand(canvas,i){
  const {w,h,d,rule}=INK[i],g=canvas.getContext('2d');
  const u=Math.min(392/w,196/h);
  g.resetTransform();
  g.clearRect(0,0,400,204);
  g.setTransform(u,0,0,u,200-w*u/2,102-h*u/2);
  g.fillStyle='#dfccff';
  g.fill(new Path2D(d),rule||'evenodd');
}
function refresh(){
  $('operator').textContent=selectedName();
  $('sticker').title=edition.slogan;
  drawHand($('hand'),id);
  thumbnails();
  finish(tier);
}
sizeInk(100);
${dual?selectors:'refresh();'}
})();`;
}

const brand=`<div class="brand">
    <svg id="crest" viewBox="0 0 44 48" aria-hidden="true">
      <path d="M3 6Q22 -2 41 6V22Q41 36 22 46Q3 36 3 22Z" stroke-width="2"/>
      <path d="M22 7L24 12L29 14L24 16L22 21L20 16L15 14L20 12Z" fill="currentColor" stroke="none"/>
      <path d="M8 17Q15 22 22 22T36 17L32 24Q22 27 12 24Z" fill="currentColor" stroke="none"/>
      <path d="M14 25V31M19 26V32M25 26V32M30 25V31M11 32Q17 32 22 35Q27 32 33 32M16 36L22 39L28 36" />
    </svg>
    <b>南京大学<small>NANJING UNIVERSITY</small></b><i></i><span>个人签名印花</span>
  </div>
  <div class="actions">`;

const heading=`<div class="who">
        <div class="collection">
          <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M10 0Q11 9 20 10Q11 11 10 20Q9 11 0 10Q9 9 10 0" fill="currentColor" stroke="none"/></svg>
          紫金星阙<span>/</span>NJU 1902
        </div>
        <h1 id="operator"></h1>
        <canvas id="hand" width="400" height="204" aria-hidden="true"></canvas>
      </div>
      `;

const scenes=`<nav id="scenes" aria-label="切换版式">
        <button data-scene="crest" aria-pressed="true">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4Q12 1 21 4V10Q21 18 12 22Q3 18 3 10Z M12 6V18 M8 11L12 7L16 11M7 15L12 10L17 15"/></svg>校徽版
        </button>
        <button data-scene="nju" aria-pressed="false">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 21H22M5 21V13H19V21M12 13V21M2 10Q7 11 12 7Q17 11 22 10L19 13H5Z M12 1V5M10 3H14"/></svg>紫金星阙
        </button>
      </nav>
      `;
const bundles=`<button data-kind="set">当前版式 · D 和 H <small>8 张 · ZIP</small><svg><use href="#save"/></svg></button>
    <button data-kind="both">两种版式 · D 和 H <small>16 张 · ZIP</small><svg><use href="#save"/></svg></button>`;

// The astronomical grid lives behind the canvas and stays out of exported PNGs.
function sky(){
  const stars=Array.from({length:100},(_,i)=>{
    const x=(i*97+41)%1000,y=(i*i*23+113*i+77)%760;
    return i%11===0?`<path transform="translate(${x} ${y})" d="M0 -5V5M-4 0H4"/>`:
      `<circle cx="${x}" cy="${y}" r="${i%5?.6:1.4}" fill="currentColor" stroke="none"/>`;
  });
  return `<g transform="rotate(-26 500 380)" opacity=".32">
    <ellipse cx="500" cy="380" rx="695" ry="255"/>
    <ellipse cx="500" cy="380" rx="695" ry="264" stroke-dasharray="1 9" stroke-width="4"/>
    <ellipse cx="500" cy="380" rx="655" ry="355"/>
    <circle cx="500" cy="380" r="411"/><circle cx="500" cy="380" r="424"/>
  </g>`+stars.join('');
}

export function viewer(artSource,dual=false){
  const styles=read('series/nju/viewer.css').split('/* Two plates */');
  const top=dual?brand.replace('<div class="actions">','<nav id="strip" aria-label="切换签名"></nav>\n  <div class="actions">'):brand;
  const panel=dual?scenes+heading.replace('紫金星阙','<b id="sceneName"></b>'):heading;
  const title=dual?'南京大学 · 校徽版与紫金星阙 · 签名 D 和 H':'南京大学 · 紫金星阙 · 签名 D';
  const page=read('viewer.html')
    .replace('data-edition="re-ignition"',dual?'data-edition="crest" data-pair':'data-edition="nju"')
    .replace(/<title>.*<\/title>/,'<title>'+title+'</title>')
    .replace(/<div class="brand">[\s\S]*?(?=<button class="primary" id="export")/,top)
    .replace('aria-hidden="true"></svg>',()=> 'aria-hidden="true">'+sky()+'</svg>')
    .replace('上一位',dual?'上一个签名':'上一种材质').replace('下一位',dual?'下一个签名':'下一种材质')
    .replace(/<div class="who"[\s\S]*?(?=<div class="finishes">)/,panel)
    .replace(/<footer[\s\S]*?(?=<dialog id="out")/,'')
    .replace('value="2048"','value="2048" selected')
    .replace('这位干员的四档印花',dual?'当前签名 · 四档':'保存全部四档')
    .replace(/<button data-kind="all".*<\/button>/,dual?bundles:'');
  const html=standalone(page,{project:dual?'nju-pair':'nju',art:artSource,controls:controls(dual),
    css:dual?styles.join(''):styles[0].trim()});
  const markup=html.split('<script>')[0];
  if(!markup.includes('id="hand"')||markup.includes('<script src=')||markup.includes('干员')||markup.includes('data-kind="all"'))
    throw Error('Unexpected NJU viewer template');
  return html;
}
