// Offline batch rasterizer. The input is just the plate and a synchronous canvas
// drawing, independent of the interactive app, browser profile and network.
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import fs from 'node:fs';
import {asset,changes,previews,print,output,pack,save,saveCollection,subject} from '../../tools/outputs.mjs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {load,artSource,members,ccExtras,doubleExtras,composeArt,fazeMembers,fazeTeam} from './build.mjs';
const exe=process.env.STICKER_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const scenes={cologne:'falcons','re-ignition':'re-ignition',indigo:'indigo'};
// "double H" prints only that autograph, keeping its regular collection number.
const [task='preview',target,dest]=process.argv.slice(2);
// FaZe is a different roster and print destination for the same Cologne edition.
const faze=target==='faze',team=task==='team',goldBook=task==='gold'&&target==='cologne';
const options=faze?['single','full','angles','png','team']
  :['personal','double','single','preview','full','hero','png','test','cpu','angles',...(goldBook?['gold']:[])];
const extraIndex=task==='double'?doubleExtras.findIndex(([id])=>id===target):-1;
const doubleSheet=task==='double'&&(!target||extraIndex>=0);
const key=faze?'cologne':doubleSheet?'re-ignition':target??'cologne';
if(!Object.hasOwn(scenes,key)||!options.includes(task))throw Error('Unknown print option');
if(['angles','single'].includes(task)&&key!=='cologne')throw Error('This sheet requires the Cologne edition');
const drawings=goldBook?['gold-proof']:team?['individual','angles']:task==='angles'?['angles']
  :['personal','double','single'].includes(task)?['individual']:['proofs'];
const drawingSource=drawings.map(file=>load('series/collection/'+file+'.js')).join('\n');
const roster=team?fazeTeam:faze?fazeMembers:task==='single'?[...members,...ccExtras]:members;
const sourceArt=goldBook?composeArt([...members,...ccExtras]):faze||task==='single'?composeArt(roster):task==='double'?composeArt(doubleExtras,false):artSource;
const scratch=['preview','test','cpu'].includes(task);
const goldOnly=process.argv[5]==='--gold-only';
if(goldOnly&&!dest)throw Error('Gold pass requires an independent scratch directory');
const out=output(dest??(scratch?previews:changes));
if(goldOnly&&out===changes)throw Error('Partial proofs cannot enter a change set');
const club=faze?'faze':'falcons';
const scene=faze?'faze':scenes[key];
const nameOf=(code,path)=>asset(code,path+'.png').full.slice(0,-4);
const proof=role=>nameOf(key==='cologne'?club:'multi',
  'previews/'+(key==='cologne'?'':key+'-')+role);
const strip=(id,type)=>nameOf(faze?'faze':'sheets','previews/individual/'+type+'-'+subject(id));
const printName=(code,series,id,finish)=>print(code,series,id,finish).slice(0,-4);
const temp=fs.mkdtempSync(join(tmpdir(),'autographs-'));
const page=join(temp,'print.html');
function draw(source){
  const html=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'">
  <body><script>
  window.onerror=(message,name,line)=>{document.body.textContent='ERROR '+message+' '+line};
  ${sourceArt}
  ${goldOnly?`
  const blank=document.createElement('canvas');
  window.StickerRenderer=class extends window.StickerRenderer {
    render(size,id,tier,...args){
      if(!this.engine.lost)throw Error('Gold pass requires WebGL');
      return tier===3?super.render(size,id,tier,...args):blank;
    }
  };`:''}
  ${drawingSource}
  const edition=EDITIONS[${JSON.stringify(key)}], results=[];
  function save(c,name){results.push([name,c.toDataURL('image/png').split(',')[1]])}
  ${source}
  document.body.textContent='DATA'+JSON.stringify(results);
  </script></body>`;
  fs.writeFileSync(page,html);
  const result=spawnSync(exe,['--headless','--no-first-run','--disable-background-networking',
    '--disable-extensions','--enable-unsafe-swiftshader','--user-data-dir='+join(temp,'render'),
    '--dump-dom',pathToFileURL(page).href],{windowsHide:true,maxBuffer:260*1024*1024,timeout:150000});
  const dump=result.stdout?.toString()||'';
  const data=dump.match(/<body>DATA(\[[^<]+\])<\/body>/);
  if(!data)throw Error([result.error,result.status,dump.slice(-550),result.stderr?.toString().slice(-380)].join(' '));
  for(const [name,b64] of JSON.parse(data[1])){
    const file=name+'.png',png=Buffer.from(b64,'base64');
    if(scratch)save(out,file,png);
    else saveCollection(out,file,png);
    console.log(file,png.length);
  }
}
function cologneStrips(){
  const names=roster.map(([id])=>strip(id,club));
  for(let j=0;j<names.length;j+=5)draw(`
    const r=new StickerRenderer(document.createElement('canvas'));
    const names=${JSON.stringify(names.slice(j,j+5))};
    names.forEach((name,i)=>save(cologneStrip(${j}+i,r),name));`);
  if(!goldOnly)pack(out,club+'-previews');
}
try{
  if(goldBook){
    for(const [edition,series] of Object.entries(scenes)){
      const names=ccExtras.map(([id])=>printName('gold',series,subject(id),'gold'));
      draw(`
        const r=new StickerRenderer(document.createElement('canvas'));
        if(!r.engine.lost)throw Error('GPU renderer missing');
        const series=EDITIONS['${edition}'];
        ${JSON.stringify(names)}.forEach((name,i)=>{
          save(r.render(2048,${members.length}+i,3,0,0,1,series.art),name);
          if(r.engine.lost())throw Error('GPU context lost');
        });`);
    }
    draw(`
      const falcons=edition;
      ${composeArt([...fazeTeam,...fazeMembers])}
      save(goldProof(falcons,EDITIONS.cologne),'${nameOf("gold","previews/lighting")}');
    `);
  }else if(task==='single'){
    cologneStrips();
  }else if(task==='personal'||task==='double'){
    const double=task==='double',people=double?doubleExtras:members;
    const names=people.map(([id])=>[strip(id,'double'),double?null:strip(id,'triple')]);
    const first=extraIndex<0?0:extraIndex,end=extraIndex<0?people.length:extraIndex+1;
    for(let j=first;j<end;j+=3)draw(`
      const r=new StickerRenderer(document.createElement('canvas'));
      const names=${JSON.stringify(names)};
      for(let i=${j};i<${Math.min(end,j+3)};i++){
        const [cc,combined]=personalSheets(i,r,${!double});
        save(cc,names[i][0]);
        if(combined)save(combined,names[i][1]);
      }`);
  }else if(task==='angles'){
    draw(`save(makeAngles(edition),'${proof("angles")}')`);
  }else if(task==='png'||team){
    if(team)draw(`
      const r=new StickerRenderer(document.createElement('canvas'));
      save(cologneStrip(0,r),'${proof("team-row")}');
      save(makeAngles(edition),'${proof("team-angles")}');`);
    const finishes=['paper',key==='cologne'?'foil':'glitter','holo','gold'];
    const files=roster.map(([id])=>finishes.map(tier=>printName(faze?'faze':'multi',scene,team?'faze-team':subject(id),tier)));
    for(let j=0;j<roster.length;j+=2)draw(`
      const r=new StickerRenderer(document.createElement('canvas'));
      if(!r.engine.lost)throw Error('GPU renderer missing');
      const names=${JSON.stringify(files)};
      for(let id=${j};id<Math.min(edition.roster.length,${j+2});id++){
        for(let t=${goldOnly?3:0};t<4;t++){
          save(r.render(2048,id,t,0,0,1,edition.art),names[id][t]);
          if(r.engine.lost())throw Error('GPU context lost');
        }
      }`);
    if(faze&&!goldOnly)pack(out,team?'faze-team':'faze-signatures');
  }else if(task==='preview'||task==='test'||task==='cpu'){
    draw(`
      ${task==='cpu'?"const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return k==='webgl'?null:orig.call(this,k,...a)};":''}
      const r=new StickerRenderer(document.createElement('canvas'));
      if(!r.engine.lost && '${task}'!=='cpu')throw Error('GPU renderer missing');
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=1560;c.height=1170;
      g.fillStyle='#202931';g.fillRect(0,0,c.width,c.height);
      g.imageSmoothingQuality='high';
      for(let j=0;j<12;j++){
        const id=j<4?0:j<=9?j-3:j-9,tier=j<4?j:2;
        const zoom='${task}'==='test'?1.15:1;
        const img=r.render(780,id,tier,j===10?-15:0,j===11?30:0,zoom,edition.art);
        g.drawImage(img,j%4*390,Math.floor(j/4)*390,390,390);
      }
      save(c,'${key}-${task}');`);
  }else draw(`save(makeProof('${key}','${task}'),'${proof(task==='hero'?'overview':'finishes')}')`);
}finally{
  if(fs.existsSync(page))fs.unlinkSync(page);
  // This private profile was created above solely for the current render job.
  if(temp.startsWith(join(tmpdir(),'autographs-')))fs.rmSync(temp,{recursive:true,force:true,maxRetries:3});
}
