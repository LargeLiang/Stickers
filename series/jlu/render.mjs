// node series/jlu/render.mjs [campus] [preview|cpu|check|all|gold] [output directory]
import fs from 'node:fs';
import {asset,changes,previews,unit,print,output,pack,save,subject} from '../../tools/outputs.mjs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {spawnSync} from 'node:child_process';
import {artSource,build,html,people,read,dual} from './build.mjs';

const [mode='all',dest]=process.argv.slice(dual?3:2);
if(!['preview','cpu','check','all','gold'].includes(mode))throw Error('Unknown render mode');
const code=dual?'jlu-duo':'jlu';
const proof=['preview','cpu'].includes(mode);
const base=output(dest??(proof?previews:changes));
const out=join(base,unit(code));
const exe=process.env.STICKER_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const temp=fs.mkdtempSync(join(tmpdir(),'jlu-prints-'));
const tiers=['paper','glitter','holo','gold'];
const editions=dual?['palace','lakes']:['jlu'];
const scene={jlu:'jlu-feather',palace:'jlu-palace',lakes:'jlu-lakes'};
const name=(key,id,i)=>print(code,scene[key],subject(people[id][0]),tiers[i]).slice(unit(code).length+1,-4);
function render(script,viewer=false){
  const page=join(temp,'proof.html');
  const start=viewer?html().split('</body>')[0]:
    '<!doctype html><meta charset="utf-8"><body><script>'+artSource+'</script>';
  const body=`<script>
    try{
      const output=[];
      const save=(c,file)=>output.push([file,c.toDataURL('image/png').split(',')[1]]);
      ${script}
      document.body.textContent="RESULT"+JSON.stringify(output);
    }catch(e){document.body.textContent='FAILED '+e.stack}
  </script></body>`;
  fs.writeFileSync(page,start+body);
  const r=spawnSync(exe,['--headless','--no-first-run','--disable-background-networking','--disable-extensions','--disable-background-mode',
    '--enable-unsafe-swiftshader','--user-data-dir='+join(temp,'profile'),
    '--dump-dom',pathToFileURL(page).href],{encoding:'utf8',windowsHide:true,timeout:145000,maxBuffer:120*1024*1024});
  const data=r.stdout?.match(/<body[^>]*>RESULT(\[[^<]*\])<\/body>/);
  if(!data)throw Error([r.error,r.status,r.stdout?.slice(-480),r.stderr?.slice(-520)].join(' '));
  for(const [file,b64] of JSON.parse(data[1])){
    if(mode==='gold'&&!file.endsWith('-gold')&&file!=='previews/finishes')continue;
    const png=Buffer.from(b64,'base64');
    if(!proof)asset(code,file+'.png');
    save(out,file+'.png',png);
    console.log(file,png.readUInt32BE(16),png.readUInt32BE(20),png.length);
  }
}
const renderer=`
  ${mode==='cpu'?`const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:get.call(this,type,...args)};`:''}
  const r=new StickerRenderer(document.createElement('canvas'));
  if(!r.engine.lost && '${mode}'!=='cpu')throw Error('WebGL unavailable');
`;
try{
  if(mode==='all'||mode==='check'||mode==='gold'){
    build(out);
    render(`
      const assert=(v,label)=>{if(!v)throw Error(label)};
      const buttons=s=>document.querySelectorAll(s);
      const active=()=>document.querySelector('#operator').textContent;
      assert(active()==='No1Ta','initial signature');
      buttons('#strip button')[1].click();
      assert(active()==='feng','switch');
      if(${dual}){
        buttons('[data-scene]')[1].click();
        assert(StickerArt===EDITIONS.lakes.art&&active()==='feng','scene');
        assert(document.querySelector('#sceneDetail').textContent==='清湖月夜','caption');
      }
      buttons('#swatches button')[3].click();
      assert(document.querySelector('#finishTitle').textContent==='GOLD','tier');
      assert(!document.getElementById('goldLight').hidden,'light selector');
      document.getElementById('dayGold').click();
      assert(document.getElementById('dayGold').getAttribute('aria-pressed')==='true','daylight');
      document.querySelector('#export').click();
      assert(document.querySelector('#out').open && buttons('[data-kind]').length===4,'export');
      const proof=document.querySelector('#proof');
      assert(proof.getContext('2d').getImageData(150,150,1,1).data[3]===255,'blank');
    `,true);
    console.log('Viewer OK');
  }
  if(mode==='all'||mode==='gold'){
    for(const key of editions)for(const [id] of people.entries()){
      render(renderer+tiers.map((_,i)=>mode==='gold'&&i!==3?'':`
        save(r.render(2048,${id},${i},0,0,1,EDITIONS.${key}.art),'${name(key,id,i)}');
        if(r.engine.lost())throw Error('context lost');`).join('\n'));
    }
    pack(base,dual?'jlu-double':'jlu-feather');
    render(renderer+read('series/jlu/proof.js'));
  }else if(mode!=='check'){
    render(renderer+`
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=2000;c.height=${dual?2000:1000};g.fillStyle='#1e293c';g.fillRect(0,0,c.width,c.height);
      g.imageSmoothingQuality='high';
      for(let i=0;i<${editions.length*8};i++){
        const im=r.render(1024,i>>2&1,i%4,0,0,1,EDITIONS[${JSON.stringify(editions)}[i>>3]].art);
        g.drawImage(im,i%4*500,(i>>2)*500,500,500);
      }
      save(c,'${dual?'campus':'jlu'}-${mode}');
    `);
  }
}finally{
  // On Windows, Edge may briefly keep a handle to a cache or log after exit.
  if(temp.startsWith(join(tmpdir(),'jlu-prints-'))){
    for(let n=0;n<7;n++){
      try{fs.rmSync(temp,{recursive:true,force:true});break}
      catch(e){
        if(!['EPERM','EBUSY','ENOTEMPTY'].includes(e.code))throw e;
        if(n===6)console.warn('Temporary Edge profile still in use:',temp);
        else await delay(275*(n+1));
      }
    }
  }
}
