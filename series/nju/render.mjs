// node series/nju/render.mjs [pair] [all|preview|cpu|check] [output directory]
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {basename,dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {asset,changes,previews,unit,print,output,pack,save,subject} from '../../tools/outputs.mjs';
import {artSource,build,pair,read} from './build.mjs';

const [mode='all',dest]=process.argv.slice(pair?3:2);
if(!['all','preview','cpu','check'].includes(mode))throw Error('Unknown render mode: '+mode);
const code=pair?'nju-pair':'nju';
const proof=['preview','cpu'].includes(mode);
const base=output(dest??(proof?previews:changes));
const out=join(base,unit(code));
const exe=process.env.STICKER_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const tiers=['paper','glitter','holo','gold'];
const labels={crest:'校徽版',nju:'紫金星阙'};
// Each row corresponds to one four-image Edge run and one row in the pair proof.
const batches=(pair?['crest','nju']:['nju']).flatMap(key=>
  (pair?['D','H']:['D']).map((letter,id)=>{
    const scene=pair?(key==='crest'?'nju-crest':'nju-tower-pair'):'nju-tower-solo';
    return {key,id,files:tiers.map(tier=>print(code,scene,subject(letter),tier).slice(unit(code).length+1,-4))};
  })
);
const parent=resolve(tmpdir());
const temp=fs.mkdtempSync(join(parent,'nju-prints-'));
const artPage='<!doctype html><meta charset="utf-8"><body><script>'+artSource+'</script>';

// Keep each browser run isolated from the user's profile, including cache locks
// that can outlive a headless Edge process on Windows.
function render(script,html=artPage){
  const page=join(temp,'proof.html');
  const profile=fs.mkdtempSync(join(temp,'profile-'));
  fs.writeFileSync(page,html.split('</body>')[0]+`
  <script>
    try{
      const output=[];
      const save=(canvas,file)=>output.push([file,canvas.toDataURL('image/png').split(',')[1]]);
      ${script}
      document.body.textContent='RESULT'+JSON.stringify(output);
    }catch(e){document.body.textContent='FAILED '+e.stack}
  </script></body></html>`);
  const result=spawnSync(exe,['--headless','--no-first-run','--disable-background-networking',
    '--disable-background-mode','--disable-extensions','--enable-unsafe-swiftshader',
    '--user-data-dir='+profile,'--dump-dom',pathToFileURL(page).href],
    {encoding:'utf8',timeout:145000,maxBuffer:120*1024*1024,windowsHide:true});
  const data=result.stdout?.match(/<body[^>]*>RESULT(\[[^<]*\])<\/body>/);
  if(!data)throw Error([result.error,result.status,result.stdout?.slice(-800),result.stderr?.slice(-500)].join(' '));
  for(const [file,b64] of JSON.parse(data[1])){
    const png=Buffer.from(b64,'base64');
    if(!proof)asset(code,file+'.png');
    save(out,file+'.png',png);
    console.log(file,png.readUInt32BE(16),png.readUInt32BE(20),png.length);
  }
}

const renderer=`
  if(${mode==='cpu'}){
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl'?null:get.call(this,type,...args);
    };
  }
  const r=new StickerRenderer(document.createElement('canvas'));
  if(!r.engine.lost && ${mode!=='cpu'})throw Error('WebGL unavailable');
`;

function checkViewer(){
  render(`
    const byId=id=>document.getElementById(id);
    const assert=(value,label)=>{if(!value)throw Error(label)};
    const key=k=>document.dispatchEvent(new KeyboardEvent('keydown',{key:k}));
    const signature=()=>byId('operator').textContent;
    const tabs=document.querySelectorAll('#swatches button');
    assert(signature()==='${pair?'签名 H':'签名 D'}','signature');
    assert(tabs.length===4 && byId('finishTitle').textContent==='HOLO','initial material');
    key('ArrowLeft');
    if(${pair}){
      assert(signature()==='签名 D'&&byId('finishTitle').textContent==='HOLO','previous signature');
      key('ArrowRight');
      assert(signature()==='签名 H','next signature');
      key('2');
    }
    assert(byId('finishTitle').textContent==='GLITTER','keyboard material');
    const size=byId('signatureSize');
    size.value=115;
    size.dispatchEvent(new Event('input'));
    assert(byId('sizeValue').textContent==='115%','size change');
    byId('resetView').click();
    assert(size.value==='100','reset');
    tabs[3].click();
    assert(byId('finishTitle').textContent==='GOLD','material selection');
    byId('dayGold').click();
    assert(byId('dayGold').getAttribute('aria-pressed')==='true','outdoor gold');
    if(${pair}){
      const people=document.querySelectorAll('#strip button');
      const scene=k=>document.querySelector('[data-scene="'+k+'"]');
      const active=k=>window.StickerArt===EDITIONS[k].art&&byId('sceneName').textContent===${JSON.stringify(labels)}[k];
      assert(people.length===2&&active('crest'),'initial pair scene');
      const angle=byId('angle');
      angle.value=27;angle.dispatchEvent(new Event('input'));
      size.value=92;size.dispatchEvent(new Event('input'));
      const preserved=()=>byId('finishTitle').textContent==='GOLD'&&
        byId('dayGold').getAttribute('aria-pressed')==='true'&&angle.value==='27'&&size.value==='92';
      people[0].click();
      assert(signature()==='签名 D'&&preserved(),'select D');
      scene('nju').click();
      assert(active('nju')&&signature()==='签名 D'&&preserved(),'switch to 紫金星阙');
      people[1].click();
      assert(signature()==='签名 H'&&active('nju')&&preserved(),'select H');
      scene('crest').click();
      assert(active('crest')&&signature()==='签名 H'&&preserved(),'return to 校徽版');
      byId('studioGold').click();
      assert(byId('studioGold').getAttribute('aria-pressed')==='true','studio gold');
    }
    byId('export').click();
    const kinds=Array.from(byId('out').querySelectorAll('[data-kind]'),b=>b.dataset.kind);
    assert(byId('out').open && kinds.join(',')==='${pair?'one,four,set,both':'one,four'}','export options');
    assert(byId('size').value==='2048','export resolution');
    const proof=byId('proof'),g=proof.getContext('2d',{willReadFrequently:true});
    assert(g.getImageData(proof.width/2,proof.height/2,1,1).data[3]===255,'blank proof');
    assert(g.getImageData(0,0,1,1).data[3]===0,'opaque background');
  `,build(out));
  console.log('Viewer OK');
}

function originals(){
  for(const {files,id,key} of batches){
    render(renderer+`
      ${JSON.stringify(files)}.forEach((name,i)=>{
        save(r.render(2048,${id},i,0,0,1,EDITIONS.${key}.art),name);
        if(r.engine.lost())throw Error('WebGL context lost');
      });
    `);
  }
  pack(base,...(pair?['nju-crest','nju-double']:['nju-tower-solo']));
}

try{
  if(mode==='all'||mode==='check')checkViewer();
  if(mode==='all'){
    originals();
    render(renderer+read('series/nju/proof.js'));
  }else if(mode!=='check'){
    render(renderer+`
      const c=document.createElement('canvas'),side=${pair?446:670},cols=${pair?4:2};
      c.width=c.height=side*cols;
      const g=c.getContext('2d');
      g.fillStyle='#251e38';g.fillRect(0,0,c.width,c.height);
      g.imageSmoothingQuality='high';
      let i=0;
      for(const {key,id} of ${JSON.stringify(batches)})for(let tier=0;tier<4;tier++){
        const tile=r.render(1024,id,tier,0,0,1,EDITIONS[key].art);
        if(r.engine.lost?.())throw Error('WebGL context lost');
        g.drawImage(tile,(i%cols)*side,Math.floor(i/cols)*side,side,side);
        i++;
      }
      save(c,'nju-${pair?'pair-':''}${mode}');
    `);
  }
}finally{
  if(dirname(temp)===parent && /^nju-prints-[a-zA-Z0-9]{6}$/.test(basename(temp))){
    try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:7,retryDelay:250})}
    catch(e){console.warn('Temporary browser cache still in use:',temp,e.code)}
  }
}
