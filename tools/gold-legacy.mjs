// Prepare the operator and personal gold refresh in builds/<batch>/changes.
// Existing non-gold files are read and verified by the Manifest packer.
import fs from 'node:fs';
import {basename,dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {operatorPage,packagePage} from './package.mjs';
import {asset,assets,batch,output,pack,plan,released,root,save,unit} from './outputs.mjs';

const [id=batch,...extra]=process.argv.slice(2);
if(extra.length||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
  throw Error('Expected batch-id. Direct publishing is disabled.');
const dest=output(join(root,'builds',id,'changes'));
const browser=process.env.STICKER_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const red='re-ignition',blue='indigo';
const editions={red:null,blue:null,solo:'','sig-a':'A','sig-b':'B',l4rge:'L4rGE'};
const viewers=Object.keys(editions),proofs=[];
const parent=resolve(tmpdir());
const work=fs.mkdtempSync(join(parent,'gold-legacy-'));

function packageViewers(){
  const builds=new Map();
  for(const [code,person] of Object.entries(editions)){
    const page=person===null?operatorPage(code==='red'?red:blue):packagePage(person);
    const viewer=asset(code,'viewer.html');
    const scripts=text=>[...text.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
    const current=scripts(page),renderer=s=>s.includes('window.StickerRenderer');
    const last=current.findIndex(renderer);
    const previous=scripts(released(viewer).toString()).find(renderer);
    assert(last>0&&previous,'Missing renderer: '+code);
    builds.set(code,{current:current.slice(0,last+1).join('\n'),previous});
    save(dest,viewer.full,page);
  }
  return builds;
}

function draw(library,fn,jobs,images=[]){
  const page=join(work,'print.html');
  const tags=images.map(img=>'<img src="data:image/png;base64,'+img.toString('base64')+'">').join('');
  const code='window.onerror=(m,f,l)=>document.body.textContent="ERROR "+m+" at "+l;\n'+library+
    '\nwindow.onload=()=>{ const png=('+fn.toString()+')('+JSON.stringify(jobs)+');'+
    'document.body.textContent="DATA"+JSON.stringify(png); };';
  fs.writeFileSync(page,'<!doctype html><meta charset="utf-8">'+
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; img-src data:">'+
    '<body>'+tags+'<script>'+code+'</script></body>');
  const r=spawnSync(browser,['--headless','--no-first-run','--disable-background-networking',
    '--disable-extensions','--enable-unsafe-swiftshader','--user-data-dir='+join(work,'profile'),
    '--dump-dom',pathToFileURL(page).href],{windowsHide:true,maxBuffer:180*1024*1024,timeout:180000});
  const html=r.stdout?.toString()||'',data=html.match(/<body>DATA(\[[^<]+\])<\/body>/);
  if(!data)throw Error([r.error,r.status,html.slice(-420),r.stderr?.toString().slice(-300)].join(' '));
  return JSON.parse(data[1]).map(s=>Buffer.from(s,'base64'));
}
function printGold(jobs){
  const r=new StickerRenderer(document.createElement('canvas'));
  if(!r.engine.lost)throw Error('WebGL required');
  return jobs.map(({key,name,index,size})=>{
    const {art,roster}=EDITIONS[key];
    const id=roster.findIndex(o=>o.name===name);
    if(id<0||(index!=null&&index!==id))throw Error('Wrong autograph index for '+name);
    const canvas=r.render(size,id,3,0,0,1,art);
    if(r.engine.lost())throw Error('Lost GPU context');
    return canvas.toDataURL().split(',')[1];
  });
}
function checkPng(png,size){
  assert.equal(png.readUInt32BE(0),0x89504e47);
  assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
  assert.equal(png[25],6);
}
function refresh(code,source,count){
  const gold=[...assets().values()].filter(row=>row.code===code&&row.finish==='gold');
  assert.equal(gold.length,count);
  const doc=JSON.parse(fs.readFileSync(join(root,'releases',unit(code),'manifest.json')));
  const operator=editions[code]===null;
  const size=operator?1024:2048;
  const jobs=gold.map(row=>{
    checkPng(released(row),size);
    const person=doc.subjects.find(p=>p.id===row.subjectId);
    assert(person);
    const variant=Object.keys(plan.variants).find(v=>plan.variants[v]===row.variant);
    const name=operator?person.nameZh:code==='l4rge'?'L4rGE-'+variant:
      '专属签名'+(editions[code]?'-'+editions[code]:'');
    return {key:row.scene,name,size};
  });
  const stride=operator?12:6;
  for(let i=0;i<count;i+=stride){
    const group=jobs.slice(i,i+stride);
    const pngs=draw(source.current,printGold,group);
    assert.equal(pngs.length,group.length);
    pngs.forEach((bytes,j)=>{
      checkPng(bytes,size);
      save(dest,gold[i+j].full,bytes);
    });
  }
  console.log(code,count,'gold PNGs');
}

function proof(code,role,viewer,...placements){
  const size=viewer<2?1024:1536;
  const tiles=placements.map(([key,name,x,y,w])=>({key,name,x,y,w,size}));
  proofs.push({row:asset(code,'previews/'+role+'.png'),viewer,tiles});
}
proof('red','finishes',0,[red,'余烬',1352,35,410]);
proof('blue','finishes',1,[blue,'陈千语',1352,35,410]);
proof('operators','comparison',0,[red,'佩丽卡',1372,24,402],[blue,'佩丽卡',1372,524,402]);
proof('l4rge','variants',5,[blue,'L4rGE-流线',1090,831,350]);
for(const [code,name,role] of [
  ['solo','专属签名','finishes'],['sig-a','专属签名-A','finishes'],['sig-b','专属签名-B','finishes'],
  ['l4rge','L4rGE-斜锋','slant-finishes'],['l4rge','L4rGE-连锋','linked-finishes']
])proof(code,role,viewers.indexOf(code),[red,name,1383.5,101,426],[blue,name,1383.5,585,426]);

function proofPixels(tiles){
  const base=document.images[0],canvas=document.createElement('canvas');
  canvas.width=base.naturalWidth;canvas.height=base.naturalHeight;
  const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(base,0,0);
  const prior=new LegacyRenderer(document.createElement('canvas'));
  const current=new StickerRenderer(document.createElement('canvas'));
  if(!prior.engine.lost||!current.engine.lost)throw Error('WebGL required');
  tiles.forEach(({key,name,size,x,y,w})=>{
    const {art,roster}=EDITIONS[key],id=roster.findIndex(o=>o.name===name);
    if(id<0)throw Error('Missing proof autograph '+name);
    const left=Math.floor(x),width=w+1;
    const pixels=g.getImageData(left,y,width,w),data=pixels.data;
    function sample(renderer){
      // Match the original WebGL-to-Canvas draw, including its sampling grid.
      const layer=document.createElement('canvas');
      layer.width=width;layer.height=w;
      const c=layer.getContext('2d');c.imageSmoothingQuality='high';
      c.drawImage(renderer.render(size,id,3,0,0,1,art),x-left,0,w,w);
      if(renderer.engine.lost())throw Error('Lost GPU context');
      return c.getImageData(0,0,width,w).data;
    }
    const prev=sample(prior),next=sample(current);
    for(let i=0;i<data.length;i+=4){
      const a=next[i+3];
      if(!a)continue;
      for(let k=i;k<i+3;k++){
        // Only the premultiplied color delta changes on the antialiased edge.
        data[k]=a===255?next[k]:data[k]+(next[k]-prev[k])*a/255;
      }
    }
    g.putImageData(pixels,left,y);
  });
  return [canvas.toDataURL().split(',')[1]];
}
try{
  const sources=packageViewers();
  const counts=[28,34,2,2,2,8];
  viewers.forEach((code,i)=>refresh(code,sources.get(code),counts[i]));
  for(const {row,viewer,tiles} of proofs){
    const before=released(row),{current,previous}=sources.get(viewers[viewer]);
    const compare=previous+'\nconst LegacyRenderer=window.StickerRenderer;\n'+current;
    const [after]=draw(compare,proofPixels,tiles,[before]);
    assert(before.subarray(16,24).equals(after.subarray(16,24)),row.full);
    save(dest,row.full,after);
  }
  pack(dest,'re-ignition-prints','indigo-prints','original-prints','signature-a-prints',
    'signature-b-prints','signatures-ab-prints','alternate-prints','linked-prints');
  console.log('Verified',sources.size,'viewers,',proofs.length,'proofs in',dest);
}finally{
  if(dirname(work)===parent&&/^gold-legacy-[a-zA-Z0-9]{6}$/.test(basename(work)))
    fs.rmSync(work,{recursive:true,force:true,maxRetries:4});
}
