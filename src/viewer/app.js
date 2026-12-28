(() => {
'use strict';
const $=id=>document.getElementById(id), pad=i=>String(i).padStart(2,'0');
const personal=document.documentElement.hasAttribute('data-personal');
const anthology=document.documentElement.hasAttribute('data-collection');
const series=Array.from(document.querySelectorAll('[data-set]'),b=>b.dataset.set);
const teamPrint=$('teamPrint'),signedPrint=$('signedPrint');
let lastSigned=0;
const storageKey='autograph-collection.names.v1';
const validName=s=>typeof s==='string'&&s.length<=20&&!!s.trim()&&!/[<>:"/\\|?*\x00-\x1f]/.test(s)&&!/[. ]$/.test(s);
if(anthology){
  let names;
  try{names=JSON.parse(localStorage.getItem(storageKey))}catch{}
  ROSTER.forEach(o=>{
    o.original=o.name;
    if(validName(names?.[o.original]))o.name=names[o.original];
  });
}
const tiers=[
  {name:'普通',en:'PAPER',color:'#647dfd'},
  {name:'闪亮',en:'GLITTER',color:'#a075ff'},
  {name:'全息',en:'HOLO',color:'#ed5cda'},
  {name:'金色',en:'GOLD',color:'#f8c75e'}
];
const main=new StickerRenderer($('sticker'));
const sheet=new StickerRenderer(document.createElement('canvas'));
const painter=new StickerRenderer(document.createElement('canvas'));
const model=document.querySelector('.model'), stage=$('stage'), platform=$('platform');
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
let id=1,tier=2,rx=0,ry=0,azimuth=0,spin=false,flat=false,drag=null,frame=null,spinTime=0,offset=[0,0];
let edition,tiles,autographs=[],signatureScale=1;
const visible=[];

// Signed proof for each operator in the strip and the searchable gallery.
function signature(i){
  const a=INK[i], c=document.createElement('canvas');
  c.width=426;c.height=168;
  const g=c.getContext('2d'),u=Math.min(397/a.w,146/a.h);
  g.setTransform(u,0,0,u,personal?22:213-a.w*u/2,84-a.h*u/2);
  g.lineWidth=1.85/u;g.lineJoin='round';g.strokeStyle=g.fillStyle='#fff';
  g.fill(StickerArt.shapes[i],a.rule||'evenodd');g.stroke(StickerArt.shapes[i]);
  return c;
}
const tick='<span class="tag"><svg><use href="#check"/></svg></span>';
function createTile(o,i){
  const b=document.createElement('button');b.className='tile';b.title=o.name+' / '+o.en;
  b.innerHTML='<span></span>'+tick;
  b.firstChild.textContent=o.name;
  b.prepend(signature(i));
  b.onclick=()=>choose(i);
  $('strip').append(b);
  const other=b.cloneNode(true);
  other.querySelector('canvas').getContext('2d').drawImage(b.querySelector('canvas'),0,0);
  other.onclick=()=>{$('library').close();choose(i)};
  $('gallery').append(other);
  return [b,other];
}
const tabs=tiers.map((t,i)=>{
  const b=document.createElement('button');b.className='swatch';
  b.style.setProperty('--tier',t.color);
  b.innerHTML='<canvas width="224" height="224"></canvas><span>'+t.name+'</span>'+tick;
  b.title=(i+1)+' · '+t.en;b.onclick=()=>finish(i);$('swatches').append(b);
  return b;
});
function setupAutographs(){
  const holder=$('english');
  autographs=[];
  if(ROSTER.length<2)return;
  const group=document.createElement('div');
  group.className='autographs';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','签名字形');
  autographs=ROSTER.map((o,i)=>{
    const b=document.createElement('button');
    b.dataset.autograph=i;b.textContent=o.style;b.title=o.name;
    b.onclick=()=>choose(i);
    return b;
  });
  group.append(...autographs);
  holder.replaceChildren(group);
}
function selectedName(){
  if(anthology)return edition.name+' · '+ROSTER[id].name;
  if(!personal)return ROSTER[id].name;
  return autographs.length?edition.name+' · '+ROSTER[id].name:edition.name;
}
function choose(i,first=false){
  id=(i+ROSTER.length)%ROSTER.length;
  const info=ROSTER[id];
  if(personal){
    $('operator').setAttribute('aria-label',info.name);
    $('operator').replaceChildren(signature(id));
  }else $('operator').textContent=info.name;
  if(autographs.length)autographs.forEach((b,j)=>b.setAttribute('aria-pressed',j===id));
  else if(!anthology) $('english').textContent=info.en;
  if(edition.art.cologne){
    const club=edition.art.teamFor(id);
    document.querySelector('.collection').innerHTML='<i></i>'+club.zh+'<span>/</span>'+club.name.toUpperCase();
    document.documentElement.style.setProperty('--accent',club.accent);
    crest.clearRect(-210,-40,420,440);crest.fillStyle=club.accent;crest.fill(club.emblem);
    if(teamPrint){
      const team=!!club.teamOnly;
      if(!team)lastSigned=id;
      document.documentElement.toggleAttribute('data-team-only',team);
      teamPrint.setAttribute('aria-pressed',team);
      signedPrint.setAttribute('aria-pressed',!team);
    }
  }
  $('serial').innerHTML='<b>'+pad(id+1)+'</b> / '+ROSTER.length;
  tiles.forEach((pair,j)=>pair.forEach(b=>b.setAttribute('aria-pressed',j===id)));
  if(!first)reveal();
  thumbnails();
  finish(tier);
}
function thumbnails(){
  const placement=syncLayout();
  tabs.forEach((b,i)=>{
    const c=b.querySelector('canvas'),g=c.getContext('2d');
    g.clearRect(0,0,c.width,c.height);
    g.drawImage(sheet.render(384,id,i,0,0,placement.scale,edition.art,outdoor,placement),0,0,c.width,c.height);
  });
}
function reveal(){
  if(personal)return;
  const strip=$('strip'), button=tiles[id][0];
  const pos=button.getBoundingClientRect().left-strip.getBoundingClientRect().left;
  if(strip.clientWidth && (pos<0||pos+button.offsetWidth>strip.clientWidth)){
    strip.scrollBy({left:pos+button.offsetWidth/2-strip.clientWidth/2,behavior:'smooth'});
  }
}
function finish(i){
  tier=i;
  $('goldLight').hidden=tier!==3;
  $('finishTitle').textContent=tiers[tier].en;
  $('finishTitle').style.color=tiers[tier].color;
  tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===tier));
  $('focusTitle').textContent=selectedName()+'　/　'+tiers[tier].name;
  $('sticker').setAttribute('aria-label',ROSTER[id].name+' · '+tiers[tier].name+'印花');
  request();
}
// The campus builders include this entire section, including layout and pointer controls.
const project=document.documentElement.dataset.project;
const sceneKeys=new Map(Object.entries(EDITIONS).map(([key,value])=>[value,key]));
const subjectId=o=>o.layoutId??o.style??o.original??o.en??o.name;
function layoutKey(collection,i){
  return StickerPresets.keyOf(project,sceneKeys.get(collection),subjectId(collection.roster[i]));
}
function teamOnly(collection,i){
  return !!(collection.art.cologne && collection.art.teamFor(i).teamOnly);
}
let sharedSize=1,previousView,layoutDirty=false,subjectKey;
function layoutContext(){
  return {key:layoutKey(edition,id),scale:sharedSize,disabled:teamOnly(edition,id),
    art:edition.art,id,title:edition.name+' · '+edition.roster[id].name};
}
const layout=SignatureLayout.create({
  getContext:layoutContext,notify:message,
  onChange(){
    sizeInk(Math.round(placementFor(edition,id).scale*100));
    layoutDirty=true;request();
  },
  onMode(active){
    drag=null;
    stage.classList.toggle('editing',active);
    platform.setAttribute('aria-label',active?'拖动签名，方向键微调，Shift 加方向键移动十个单位':'拖动旋转印花，方向键调整角度，回车复位');
    if(active){
      previousView={flat,rx,ry,spin};
      mode(true);
      document.querySelector('.footnote use').setAttribute('href','#move');
      $('hint').textContent='拖动签名 · 方向键微调 · Shift 加速';
    }else{
      mode(previousView.flat);
      rx=previousView.rx;ry=previousView.ry;
      setSpin(previousView.spin);
    }
  }
});
function placementFor(collection,i,snapshot){
  const key=layoutKey(collection,i);
  if(teamOnly(collection,i))return StickerPresets.initial;
  if(snapshot?.layouts.has(key))return snapshot.layouts(key);
  if(!snapshot && layout.has(key))return layout.get(key);
  return {...StickerPresets.initial,scale:snapshot?.sharedSize??sharedSize};
}
function syncLayout(){
  const {key,disabled}=layoutContext();
  if(subjectKey!==key){drag=null;layout.end();}
  subjectKey=key;
  layout.update();
  const value=placementFor(edition,id);
  if(value.scale!==signatureScale)sizeInk(Math.round(value.scale*100));
  return value;
}
function nudge(e){
  if(!layout.active||!e.key.startsWith('Arrow'))return false;
  e.preventDefault();e.stopPropagation();
  const {x,y}=placementFor(edition,id),step=e.shiftKey?10:1;
  layout.set(x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),
             y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
  return true;
}
window.addEventListener('DOMContentLoaded',()=>{
  const [route,query]=location.hash.split('?');
  if(!route.split(/[#/]/).includes('edit'))return;
  const options=new URLSearchParams(query);
  const scene=options.get('scene');
  if(scene && sceneKeys.get(edition)!==scene){
    const button=[...document.querySelectorAll('[data-set],[data-scene]')].find(
      b=>b.dataset.set===scene||b.dataset.scene===scene);
    button?.click();
  }
  if(teamOnly(edition,id))$('signedPrint')?.click();
  const choice=edition.roster.findIndex(o=>subjectId(o)===options.get('who'));
  if(choice>=0 && choice!==id && !teamOnly(edition,choice))choose(choice);
  if(!layout.active)$('layoutToggle').click();
  if(options.has('draft') && choice===id && sceneKeys.get(edition)===scene){
    layout.receive(options.get('draft'));
    options.delete('draft');
    // Do not reapply a draft on refresh after the user has saved a later edit.
    try{history.replaceState(null,'',route+'?'+options);}catch{}
  }
});
function request(){if(frame===null)frame=requestAnimationFrame(render)}
function lighting(){
  return [rx+14*Math.sin(azimuth*.019),ry+azimuth*.68];
}
let outdoor=false;
function setEnvironment(day){
  outdoor=day;
  $('studioGold').setAttribute('aria-pressed',!day);
  $('dayGold').setAttribute('aria-pressed',day);
  thumbnails();request();
}
$('studioGold').onclick=()=>setEnvironment(false);
$('dayGold').onclick=()=>setEnvironment(true);
function render(time){
  frame=null;
  if(layoutDirty){layoutDirty=false;thumbnails()}
  if(spin){
    const s=(time-spinTime)/1000;
    const blend=Math.min(1,s*2.2);
    rx=offset[0]*(1-blend)+16*Math.sin(s*1.31)*blend;
    ry=offset[1]*(1-blend)+28*Math.sin(s*.89)*blend;
    request();
  }
  const res=clamp(Math.ceil(model.offsetWidth*(devicePixelRatio+0.7)/128)*128,768,2048);
  const placement=placementFor(edition,id);
  main.render(res,id,tier,...lighting(),placement.scale,edition.art,outdoor,placement);
  model.style.transform='rotateX('+rx+'deg) rotateY('+ry+'deg)';
}
new ResizeObserver(request).observe(platform);
function setSpin(on){
  spin=on;
  $('auto').setAttribute('aria-checked',spin);
  spinTime=performance.now();offset=[rx,ry];request();
}
function light(n){
  azimuth=n;
  $('angle').value=n;
  $('angle').style.setProperty('--value',((n+90)/1.8)+'%');
  $('degrees').textContent=n+'°';request();
}
function sizeInk(percent){
  signatureScale=percent/100;
  $('signatureSize').value=percent;
  $('sizeValue').textContent=percent+'%';
  $('signatureSize').style.setProperty('--value',((percent-75)/.4)+'%');
  request();
}
function reset(all=false){
  drag=null;setSpin(false);rx=ry=0;
  if(all){
    sharedSize=1;
    // The view reset has never been a position reset. Keep local pen offsets.
    if(layout.active)previousView={flat:previousView.flat,rx:0,ry:0,spin:false};
    if(layout.has(layoutKey(edition,id)))layout.setScale(1);
    light(0);sizeInk(Math.round(placementFor(edition,id).scale*100));setEnvironment(false);
  }
  request();
}
function mode(planar){
  flat=planar;stage.classList.toggle('planar',flat);
  $('three').setAttribute('aria-pressed',!flat);
  $('two').setAttribute('aria-pressed',flat);
  $('auto').disabled=flat;
  document.querySelector('.footnote use').setAttribute('href',flat?'#sun':'#mouse');
  $('hint').innerHTML=flat?'正面预览<span class="sep"></span>可调节光照方向':'拖动旋转<span class="sep"></span>双击复位';
  if(flat)reset();
}
$('angle').oninput=e=>light(Number(e.target.value));
$('signatureSize').onpointerdown=layout.begin;
$('signatureSize').onlostpointercapture=layout.end;
$('signatureSize').oninput=e=>{
  const percent=Number(e.target.value);
  if(layout.active||layout.has(layoutKey(edition,id)))layout.setScale(percent/100);
  else {sharedSize=percent/100;sizeInk(percent)}
};
$('signatureSize').onchange=()=>{layout.end();thumbnails()};
$('auto').onclick=()=>setSpin(!spin);
$('resetView').onclick=()=>reset(true);
$('three').onclick=()=>{layout.exit();mode(false)};
$('two').onclick=()=>{layout.exit();mode(true)};
$('focusView').onclick=()=>{
  const on=document.body.classList.toggle('focus');
  const btn=$('focusView');btn.setAttribute('aria-pressed',on);
  btn.setAttribute('aria-label',btn.title=on?'退出放大':'放大检视');
  btn.querySelector('use').setAttribute('href',on?'#shrink':'#fullscreen');
  if(!on)reveal();
  request();
};
platform.onpointerdown=e=>{
  if((flat&&!layout.active)||(layout.active&&layout.locked)||!e.isPrimary||e.button!==0)return;
  setSpin(false);
  drag={x:e.clientX,y:e.clientY,rx,ry,id:e.pointerId};
  if(layout.active){
    layout.begin();
    drag.origin=placementFor(edition,id);
    const rect=model.getBoundingClientRect();
    drag.units=1000/rect.width;
    drag.handle=e.target.dataset.handle;
    if(drag.handle){
      const {cx,cy}=StickerPrint.geometry(edition.art,id,drag.origin);
      drag.cx=rect.left+(cx+drag.origin.x)/drag.units;
      drag.cy=rect.top+(cy+drag.origin.y)/drag.units;
      drag.radius=Math.max(1,Math.hypot(drag.x-drag.cx,drag.y-drag.cy));
      drag.angle=Math.atan2(drag.y-drag.cy,drag.x-drag.cx);
    }
  }
  platform.setPointerCapture(e.pointerId);
};
platform.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.origin){
    if(drag.handle==='size'){
      layout.setScale(drag.origin.scale*Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)/drag.radius);
    }else if(drag.handle==='turn'){
      const delta=Math.atan2(e.clientY-drag.cy,e.clientX-drag.cx)-drag.angle;
      layout.setRotation((drag.origin.rotation+delta*180/Math.PI+540)%360-180);
    }else layout.set(drag.origin.x+(e.clientX-drag.x)*drag.units,drag.origin.y+(e.clientY-drag.y)*drag.units,!e.altKey);
    return;
  }
  if(flat)return;
  const factor=136/Math.max(235,model.offsetWidth);
  ry=clamp(drag.ry+(e.clientX-drag.x)*factor,-63,63);
  rx=clamp(drag.rx-(e.clientY-drag.y)*factor,-58,58);
  request();
};
platform.onlostpointercapture=()=>{drag=null;layout.end()};
platform.ondblclick=()=>{if(!layout.active)reset()};
platform.onkeydown=e=>{
  if(nudge(e))return;
  if(e.key==='Enter')reset();
  if(flat||!e.key.startsWith('Arrow'))return;
  e.preventDefault();e.stopPropagation();setSpin(false);
  rx=clamp(rx+(e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0),-58,58);
  ry=clamp(ry+(e.key==='ArrowRight'?5:e.key==='ArrowLeft'?-5:0),-63,63);
  request();
};
function step(delta){
  if(!personal)return choose(id+delta);
  const total=series.length*tiers.length;
  const current=series.indexOf(document.documentElement.dataset.edition)*tiers.length+tier;
  const next=(current+delta+total)%total;
  changeEdition(series[Math.floor(next/tiers.length)]);
  finish(next%tiers.length);
}
$('prev').onclick=$('focusPrev').onclick=()=>step(-1);
$('next').onclick=$('focusNext').onclick=()=>step(1);
$('strip').addEventListener('wheel',e=>{
  if(Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
  if(e.ctrlKey||innerWidth<=850)return;
  e.preventDefault();$('strip').scrollLeft+=e.deltaY;
},{passive:false});
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]') || e.target.tagName==='INPUT' || e.altKey || e.ctrlKey || e.metaKey)return;
  if(nudge(e))return;
  if(e.key==='Escape'&&layout.active&&!document.body.classList.contains('focus')){layout.exit();return}
  if(e.key==='Escape'&&document.body.classList.contains('focus'))$('focusView').click();
  if(e.key==='ArrowLeft')step(-1);
  if(e.key==='ArrowRight')step(1);
  if(/^[1-4]$/.test(e.key))finish(+e.key-1);
});
for(const dlg of document.querySelectorAll('dialog')){
  dlg.querySelector('.dismiss').onclick=()=>dlg.close();
  dlg.addEventListener('click',e=>{
    if(e.target!==dlg)return;
    const b=dlg.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dlg.close();
  });
}
function search(){
  const key=$('search').value.toLowerCase().replace(/\s+/g,'');
  visible.length=0;
  ROSTER.forEach((o,j)=>{
    const ok=(o.name+o.en+pad(j+1)+(j===0?'Me.':'')).toLowerCase().replace(/\s+/g,'').includes(key);
    tiles[j][1].hidden=!ok;
    if(ok)visible.push(j);
  });
  document.querySelector('.count').textContent=visible.length+' / '+ROSTER.length;
  $('empty').hidden=!!visible.length;
}
$('search').oninput=search;
$('search').onkeydown=e=>{
  if(!e.isComposing&&e.key==='Enter'&&visible.length){
    e.preventDefault();
    tiles[visible[0]][1].click();
  }
};
$('catalogue').onclick=()=>{
  $('search').value='';search();$('library').showModal();$('search').focus();
  tiles[id][1].scrollIntoView({block:'nearest'});
};

let snapshot,job=0,notice;
// Keep display names and local storage keys independent of filenames. This section is
// also included by both campus viewers, including their single-edition variants.
const slug=value=>String(value).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function exportParts(collection,i,tier){
  const item=collection.roster[i],key=sceneKeys.get(collection);
  const scene=key==='cologne'?project:({jlu:'jlu-feather',palace:'jlu-palace',lakes:'jlu-lakes',
    crest:'nju-crest',nju:project==='nju'?'nju-tower-solo':'nju-tower-pair'}[key]||key);
  const finish=tier===1&&key==='cologne'?'foil':['paper','glitter','holo','gold'][tier];
  let who;
  if(project==='operators')who='operator-'+slug(item.en);
  else if(teamOnly(collection,i))who='team';
  else if(project==='personal-L4rGE'){
    who='l4rge'+({'斜锋':'-slant','回环':'-loop','流线':'-flow'}[item.style]||'');
  }else{
    const id=project.startsWith('personal-')?project.slice(9):item.layoutId;
    who=['falcons','faze','base'].includes(id)?'signature-original':
      id==='L4rGE'?'l4rge':'signature-'+slug(id);
    if(item.original&&item.original!==item.name&&slug(item.name))who+='-'+slug(item.name);
  }
  return {scene,who,finish};
}
function message(text){
  clearTimeout(notice);
  $('status').textContent=text;$('status').hidden=false;
  notice=setTimeout(()=>$('status').hidden=true,3000);
}
$('export').onclick=()=>{
  snapshot={id,tier,light:lighting(),sharedSize,outdoor,layouts:layout.snapshot(),edition};
  $('choices').hidden=false;$('working').hidden=true;
  $('exportName').textContent=selectedName()+' · '+tiers[tier].name;
  const proof=$('proof');proof.width=proof.height=300;
  const p=placementFor(edition,id,snapshot);
  proof.getContext('2d').drawImage(sheet.render(384,id,tier,...snapshot.light,p.scale,edition.art,outdoor,p),0,0,300,300);
  $('out').showModal();
};
$('out').onclose=()=>job++;
function download(b,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
const blob=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),'image/png'));
async function save(kind){
  const run=++job,s=snapshot,N=+$('size').value;
  const list=kind==='set'?ROSTER.flatMap((_,i)=>tiers.map((_,j)=>[i,j])):
    kind==='both'?series.flatMap(key=>tiers.map((_,j)=>[s.id,j,EDITIONS[key]])):
    kind==='all'?ROSTER.map((_,i)=>[i,s.tier]):kind==='four'?tiers.map((_,j)=>[s.id,j]):[[s.id,s.tier]];
  const zip=kind==='one'?null:new StickerZip();
  const progress=$('working').querySelector('progress');
  progress.max=list.length;progress.value=0;
  $('working').hidden=false;$('choices').hidden=true;
  $('size').disabled=true;
  try{
    let b,file;
    for(const [i,j,collection=s.edition] of list){
      if(run!==job)return;
      $('working').querySelector('p').textContent='正在生成 '+(progress.value+1)+' / '+list.length+'　关闭窗口可取消';
      const p=placementFor(collection,i,s);
      const png=painter.render(N,i,j,...s.light,p.scale,collection.art,s.outdoor,p);
      if(painter.engine.lost?.())throw Error('Renderer unavailable');
      b=await blob(png);
      if(painter.engine.lost?.())throw Error('Renderer unavailable');
      const {scene,who,finish}=exportParts(collection,i,j);
      file=[scene,who,finish,N].join('-')+'.png';
      if(zip)await zip.add(file,b);
      progress.value++;
    }
    if(run!==job||!$('out').open)return;
    const {scene,who,finish}=exportParts(s.edition,s.id,s.tier);
    const prefix=kind==='both'?slug(project):scene;
    const what=kind==='all'?finish:kind==='set'||kind==='both'&&project==='nju-pair'?'all':who;
    if(zip)download(zip.finish(),[prefix,what,kind,N].join('-')+'.zip');
    else download(b,file);
    $('out').close();message('已生成 '+list.length+' 张透明 PNG');
  } catch(err){
    console.error(err);$('out').close();message('导出失败，请尝试较小的尺寸');
  }finally{$('size').disabled=false}
}
document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>save(b.dataset.kind));

// Compare an operator across the two editions without changing the light or view.
const crest=$('crest').getContext('2d');
function changeEdition(key){
  if(edition===EDITIONS[key])return;
  const previous=edition?.roster[id].name;
  edition=EDITIONS[key];
  const red=key==='re-ignition',cologne=key==='cologne';
  document.documentElement.style.removeProperty('--accent');
  document.documentElement.dataset.edition=key;
  if(!teamPrint)document.title=edition.name+' · '+(anthology?'个人签名印花':'危机合约'+document.querySelector('.brand span').textContent);
  tiers[1].en=cologne?'FOIL':'GLITTER';
  tabs[1].title='2 · '+tiers[1].en;
  Object.assign(window,{INK:edition.ink,ROSTER:edition.roster,StickerArt:edition.art});
  document.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.set===key));
  document.querySelector('.counter').textContent=ROSTER.length;
  if(personal)document.querySelector('[data-kind="both"] small').textContent=series.length*tiers.length+' 张 · ZIP';
  else document.querySelector('[data-kind="all"] small').textContent=ROSTER.length+' 张 · ZIP';
  document.querySelector('.collection').innerHTML='<i></i>'+edition.name+'<span>/</span>'+edition.operation.toUpperCase();
  $('operation').textContent=cologne?edition.operation:'Contingency Contract: '+edition.operation+' Experimental Operation';
  document.querySelector('.collection').title=edition.slogan;
  $('sticker').title=edition.slogan;
  crest.resetTransform();
  crest.clearRect(0,0,148,138);
  crest.setTransform(.35,0,0,.35,74,red?14:3);
  crest.fillStyle=red?'#ff5d4e':'#f8ee23';crest.fill(StickerArt.emblem);
  let lines='';
  for(let j=0;j<33;j++){
    const k=j*10;
    lines+=red?'<path d="M0 '+(383+k)+'l305 305h132l100 100 M1000 '+(410-k)+'L580 '+(-10-k)+'"/>':
      '<path d="M-70 '+(730-k)+' Q60 '+(698-k)+' 130 '+(720-k*.76)+' T380 '+(810-k*.35)+' L500 820 M'+(655+k*.46)+' -50 C'+(700+k*.6)+' 135 '+(890+k*.9)+' 75 1040 '+(366-k)+'"/>';
  }
  if(cologne){
    lines='';
    for(const [x,y] of [[-12,686],[1020,40]]){
      lines+='<g transform="translate('+x+' '+y+')">';
      for(const radius of [78,114,184,188,265,273,279,337,348,355])lines+='<circle r="'+radius+'"/>';
      for(let j=0;j<12;j++)lines+='<path transform="rotate('+(j*30)+')" d="M0 0L-62 -253 Q-49 -314 0 -349 Q49 -314 62 -253 Z M0 -78 L-39 -256 Q-12 -311 0 -316 Q12 -311 39 -256Z M0 -181V-269"/>';
      lines+='</g>';
    }
  }
  document.querySelector('.isobars').innerHTML=lines;
  $('strip').replaceChildren();$('gallery').replaceChildren();
  if(personal){
    tiles=[];
    setupAutographs();
    choose(Math.max(0,ROSTER.findIndex(o=>o.name===previous)),true);
    return;
  }
  tiles=ROSTER.map(createTile);
  if(teamPrint){
    const team=ROSTER.findIndex((_,i)=>edition.art.teamFor(i).teamOnly);
    teamPrint.onclick=()=>choose(team);
    signedPrint.onclick=()=>choose(lastSigned);
    choose(team,true);reveal();
    return;
  }
  const same=anthology?(previous===undefined?0:id):ROSTER.findIndex(o=>o.name===previous);
  choose(same<0?ROSTER.findIndex(o=>o.name===edition.first):same,true);
  const target=tiles[id][0];
  $('strip').scrollLeft=target.offsetLeft-$('strip').offsetLeft-($('strip').clientWidth-target.offsetWidth)/2;
  if(previous&&same<0)message(previous+' 未在本期海报中，已切换至'+edition.first);
}
if(anthology){
  const rename=$('rename'),field=$('nickname');
  $('editName').onclick=()=>{
    field.value=ROSTER[id].name;field.setCustomValidity('');
    rename.showModal();field.select();
  };
  $('restoreName').onclick=()=>{field.value=ROSTER[id].original;field.setCustomValidity('');field.focus()};
  field.oninput=()=>field.setCustomValidity('');
  $('editForm').onsubmit=e=>{
    e.preventDefault();
    const value=field.value.trim();
    if(!validName(value)){
      field.setCustomValidity('请输入可用作文件名的名称，末尾请勿加句点。');field.reportValidity();return;
    }
    ROSTER[id].name=value;
    try{localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(ROSTER.map(o=>[o.original,o.name]))))}
    catch{message('当前浏览器仅在本次打开时保留名称')}
    for(const b of tiles[id]){
      b.title=value+' / '+ROSTER[id].en;
      b.querySelector('span').textContent=value;
    }
    rename.close();choose(id);
  };
}
for(const button of document.querySelectorAll('[data-set]'))button.onclick=()=>changeEdition(button.dataset.set);
sizeInk(100);
const startKey=location.hash.slice(1).split('/')[0];
changeEdition(series.includes(startKey)?startKey:document.documentElement.dataset.edition);
})();
