import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {personalFiles} from './personal.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
globalThis.window = globalThis;
const red=process.argv[3]==='re-ignition';
const personal=process.argv[3]==='personal';
const root=personal?personalFiles(process.argv[4]).root:red?'series/re-ignition/':'series/indigo/';
if(!process.argv[2] || (!!process.argv[3]&&!red&&!personal)) throw Error('Usage: node tools/trace.mjs image [re-ignition|personal [ID]]');
let image=process.argv[2];
// Older commands name the poster directory before it moved under assets/.
if(!personal && !fs.existsSync(image)){
  const aliases=JSON.parse(fs.readFileSync('config/posters.json','utf8'));
  let legacy=relative('.',image).split(sep).join('/');
  if(legacy.startsWith('危机合约/'))legacy='assets/'+legacy;
  for(const [old,current] of Object.entries(aliases)){
    if(old===legacy||current===legacy)image=fs.existsSync('assets/posters')?current:old;
  }
}
const [width,height]=personal?execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',process.argv[2]],{encoding:'utf8'}).trim().split(',').map(Number):[3840,2160];
const rgb=execFileSync('ffmpeg',['-loglevel','error','-i',image,'-f','rawvideo','-pix_fmt','rgb24','-frames:v','1','-'], {maxBuffer:width*height*3+65536});
if(rgb.length!==width*height*3) throw Error('Unexpected image dimensions.');
const darkness=t=>255-(.299*rgb[t]+.587*rgb[t+1]+.114*rgb[t+2]);
// Keep pale dry-brush marks on paper, but use a tighter edge on clean white artwork.
const inkThreshold=personal && process.argv[4]?105:70;
const fineTrace=personal && width<1300;
// One isolated brush signature on light paper. Ignore the blank paper margins.
if(personal){
  let x=width,y=height,right=-1,bottom=-1;
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    if(darkness((j*width+i)*3)<inkThreshold)continue;
    x=Math.min(x,i);y=Math.min(y,j);right=Math.max(right,i);bottom=Math.max(bottom,j);
  }
  if(right<x)throw Error('No dark ink on the page.');
  window.ROSTER=[{x,y,w:right-x+1,h:bottom-y+1,name:'专属签名'}];
  fs.mkdirSync(root,{recursive:true});
}else await import('../'+root+'roster.js');
// Vectorize ink as isocontours, with subpixel crossings on the source grid.
// Store only geometry, so neither the screenshot nor a network request is needed at runtime.
function trace({x,y,w,h,name,exclude=[]}, index){
  const pixels=Array.from({length:h},(_,j)=>Array.from({length:w},(_,i)=>{
    const t=3*((j+y)*width+x+i);
    if(personal)return darkness(t);
    // Neighbouring flourishes extend into these two rectangular bounds.
    if (!red && index===0 && x+i>=1300 && y+j>=1158) return 17;
    if (!red && index===24 && x+i>=2200 && y+j<1190) return 17;
    if (exclude.some(([a,b,c,d])=>x+i>=a && y+j>=b && x+i<c && y+j<d)) return 10;
    return Math.min(rgb[t], rgb[t+1], rgb[t+2]);
  }));
  let base=0,threshold=inkThreshold;
  if(!personal){
    const values=pixels.flat().sort((a,b)=>b-a);
    base=values[Math.floor(values.length*.62)];
    threshold=red?Math.max(76,base+(values[50]-base)*.425):base+Math.min(90,Math.max(45,(values[50]-base)*.36));
  }
  const vertices=new Map();
  function edge(u,v) {u.n.push(v);v.n.push(u)}
  for(let j=-1;j<h;j++) for(let i=-1;i<w;i++){
    if(personal){
      const inside=pixels[j]?.[i]>threshold;
      if(inside===(pixels[j]?.[i+1]>threshold)&&inside===(pixels[j+1]?.[i]>threshold)&&inside===(pixels[j+1]?.[i+1]>threshold))continue;
    }
    const corners=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
    const a=corners.map(([x,y])=>(pixels[y]?.[x]??base)-threshold);
    const pts=[];
    for(let k=0;k<4;k++){
      let l=(k+1)%4;
      if((a[k]>0)===(a[l]>0)) continue;
      const t=a[k]/(a[k]-a[l]);
      const [x1,y1]=corners[k], [x2,y2]=corners[l];
      const id=(x1+x2)+','+(y1+y2);
      if(!vertices.has(id)) vertices.set(id,{x:x1+t*(x2-x1),y:y1+t*(y2-y1),n:[]});
      pts.push(vertices.get(id));
    }
    if(pts.length===4 && (a[0]>0)===(a.reduce((p,c)=>p+c,0)>0)) {edge(pts[0],pts[1]); edge(pts[2],pts[3]);}
    else if(pts.length===4) {edge(pts[0],pts[3]);edge(pts[1],pts[2]);}
    else if(pts.length) edge(...pts);
  }
  const paths=[];
  for(let p of vertices.values()){
    if(p.used) continue;
    const ring=[];
    while(!p.used){ring.push(p);p.used=true;p=p.n.find(q=>!q.used)??p;}
    if(ring.length<5)continue;
    const area=Math.abs(ring.reduce((s,v,k)=>s+v.x*ring[(k+1)%ring.length].y-v.y*ring[(k+1)%ring.length].x,0))/2;
    if(area<(personal?3:.76))continue;
    let r=ring;
    for(let k=0;k<(personal&&!fineTrace?6:2);k++) r=r.map((p,i)=>{
      const l=r[(i+r.length-1)%r.length],n=r[(i+1)%r.length];
      return {x:.6*p.x+.2*(l.x+n.x),y:.6*p.y+.2*(l.y+n.y)};
    });
    const stride=personal&&!fineTrace&&r.length>=28?4:2;
    const simpler=r.filter((p,i)=>i%stride===0||r.length<14);
    paths.push(simpler);
  }
  const ps=paths.flat(),xs=ps.map(p=>p.x),ys=ps.map(p=>p.y);
  if(!ps.length)throw Error('No ink for '+name);
  const left=Math.min(...xs),top=Math.min(...ys);
  const q=v=>Math.round(v*(personal?4:50));
  const cmd=paths.map(r=>{
    let out='';
    for(let i=0;i<r.length;i++){
      const v=r[i],n=r[(i+1)%r.length];
      const mid=q((v.x+n.x)/2-left)+' '+q((v.y+n.y)/2-top);
      if(i===r.length-1)out='M'+mid+'Q'+out;
      out+=q(v.x-left)+' '+q(v.y-top)+' '+mid+' ';
    }
    return out+'Z';
  }).join('');
  return {w:q(Math.max(...xs)-left),h:q(Math.max(...ys)-top),d:cmd};
}
const source=personal?'handwritten signature':'4K '+(red?'RE-IGNITION':'INDIGO')+' poster';
fs.writeFileSync(root+'ink.js','// Contours from the supplied '+source+'. See tools/trace.mjs.\nwindow.INK = [\n'+ROSTER.map((o,i)=>JSON.stringify(trace(o,i))).join(',\n')+'\n];\n');

