// Render gold swatches into a private pass, then merge them into a batch of changes.
import fs from 'node:fs';
import {dirname,join,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import {buildPage} from './build.mjs';
import {assets,batch,output,released,root,unit,saveCollection} from '../../tools/outputs.mjs';

const [, ,id=batch,option,...rest]=process.argv;
if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)||rest.length||option&&option!=='--merge')
  throw Error('Expected batch-id [--merge]');
const raw=output(join(root,'builds',id,'gold-pass'));
const updated=output(join(root,'builds',id,'changes'));
if(!option){
  if(fs.existsSync(raw))throw Error('Gold pass exists. Use --merge or a new batch ID.');
  const render=(target,tasks)=>{
    for(const task of tasks)execFileSync(process.execPath,[
      'series/collection/render.mjs',task,target,raw,'--gold-only'
    ],{stdio:'inherit',windowsHide:true});
  };
  render('cologne',['hero','full','angles','png','personal','single']);
  render('re-ignition',['hero','full','png','double']);
  render('indigo',['hero','full','png']);
  render('faze',['full','angles','team','single','png']);
}
const inventory=assets();
const groups=new Set(['multi','sheets','falcons','faze']);
const sheets=[...inventory.values()].filter(row=>groups.has(row.code)&&
  (row.role==='individual'||row.role.startsWith('preview-')));
const names=fs.readdirSync(raw,{recursive:true}).filter(name=>name.endsWith('.png')).map(name=>name.replaceAll('\\','/'));
const prints=names.filter(name=>inventory.get(name)?.finish==='gold');
assert.equal(sheets.length,49);
assert.equal(prints.length,32);
assert.deepEqual(new Set(names),new Set([...sheets.map(row=>row.full),...prints]));
buildPage(false,join(updated,unit('multi')));
buildPage(true,join(updated,unit('faze')));

// Work in RGBA, never YUV. Copy only the gold cells, retaining the released
// layouts, typography, names and all pixels in the three other columns.
function pixels(path,width,height){
  const size=width*height*4;
  const data=execFileSync('ffmpeg',['-v','error','-i',path,'-frames:v','1',
    '-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:size+65536});
  assert.equal(data.length,size,path);
  return data;
}
function cells(w,h){
  // See individual.js, proofs.js and angles.js. Fail on new layouts.
  if(w===1840&&[556,1040,1524].includes(h))return [[1372,68,450,h-68]];
  if(w===1800&&h===1080)return [[920,59,392,392],[56,563,392,392]];
  if(w===2160&&[3384,4668].includes(h))return [[1658,336,446,h-388]];
  if(w===2160&&h===4170)return [[1658,316,446,h-372]];
  throw Error('Unrecognized proof '+w+'x'+h);
}
function dimensions(path){
  const png=fs.readFileSync(path);
  return [png.readUInt32BE(16),png.readUInt32BE(20)];
}
function merge(row){
  const name=row.full;
  const original=join(root,'releases',name),fresh=join(raw,name),out=output(join(updated,name));
  released(row);
  fs.mkdirSync(dirname(out),{recursive:true});
  const [w,h]=dimensions(original);
  assert.deepEqual(dimensions(fresh),[w,h],name);
  const base=pixels(original,w,h),gold=pixels(fresh,w,h);
  for(const [x,y,width,height] of cells(w,h)){
    for(let j=y;j<y+height;j++){
      const start=(j*w+x)*4;
      gold.copy(base,start,start,start+width*4);
    }
  }
  execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,
    '-i','-','-frames:v','1','-pred','mixed','-y',out],{input:base});
  assert(pixels(out,w,h).equals(base),'PNG round-trip failed: '+name);
}
for(const row of sheets)merge(row);
for(const name of prints){
  const path=output(join(raw,name));
  assert.deepEqual(dimensions(path),[2048,2048],name);
  const rgba=pixels(path,2048,2048);
  let solid=0;
  for(let i=3;i<rgba.length;i+=4)if(rgba[i]===255)solid++;
  assert(!rgba[3]&&solid>100000&&solid<2048*2048*.95,'Unexpected alpha coverage: '+name);
  saveCollection(updated,name,fs.readFileSync(path));
}
console.log(sheets.length+' proofs, '+prints.length+' transparent gold prints');
execFileSync(process.env.PYTHON||'python',['-B','-X','utf8','series/collection/gold-archives.py',id],
  {stdio:'inherit',windowsHide:true});
console.log('Verified updates in '+relative(process.cwd(),updated));
