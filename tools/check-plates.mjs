// The recorded values are hashes of default plate and overprint pixels, not copies of the artwork.
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url);
const proof=process.argv[2];
const record=new URL('config/plate-checksums.json',root);
const references=JSON.parse(readFileSync(record,'utf8'));
const {chromium}=createRequire(import.meta.url)(process.env.STICKERS_PLAYWRIGHT?.trim()||'playwright');
async function plates(page){
  return page.evaluate(async()=>{
    const surface=()=>Object.assign(document.createElement('canvas'),{width:384,height:384});
    const base=surface(),top=surface(),values=[];
    const checksum=async canvas=>{
      const bytes=canvas.getContext('2d').getImageData(0,0,384,384).data;
      const digest=await crypto.subtle.digest('SHA-256',bytes);
      return Array.from(new Uint8Array(digest)).join('-');
    };
    for(const [scene,{art,roster}] of Object.entries(EDITIONS)){
      for(let i=0;i<roster.length;++i){
        art.plate(base,i,1,top);
        values.push([scene,i,await checksum(base),art.cologne?await checksum(top):null]);
      }
    }
    return values;
  });
}
const browser=await chromium.launch({executablePath:process.env.STICKER_BROWSER||undefined,
  args:['--disable-background-networking','--enable-unsafe-swiftshader']});
try{
  const ctx=await browser.newContext({offline:true}),errors=[];
  ctx.on('page',page=>page.on('pageerror',err=>errors.push(err.message)));
  let matches=0;
  const ids=['solo','sig-a','sig-b','l4rge','falcons','faze','jlu','jlu-duo','nju','nju-pair'];
  for(const file of ['viewer.html',...ids.map(id=>'generated/viewers/'+id+'.html')]){
    const src=new URL(file,root).href;
    const page=await ctx.newPage();
    await page.goto(src);
    const current=await plates(page);
    const hash=createHash('sha256').update(JSON.stringify(current)).digest('hex');
    assert.equal(hash,references[file],file);
    matches+=current.length;
    await page.close();
  }
  console.log(matches,'default raw plate and overprint combinations match the earlier source.');
  if(proof){
    const folder=proof;
    const doc=JSON.parse(readFileSync(folder+'/layouts.json','utf8'));
    const page=await ctx.newPage();
    for(const row of doc.layouts){
      const url=row.project==='operators'?'viewer.html':'generated/viewers/'+row.project+'.html';
      await page.goto(new URL(url,root).href);
      const hashes=await page.evaluate(async row=>{
        const {art,roster}=EDITIONS[row.scene],idx=roster.findIndex(o=>(o.layoutId??o.style??o.en)===row.subjectId);
        const renderer=new StickerRenderer(document.createElement('canvas')),hashes=[];
        for(let tier=0;tier<4;tier++){
          const c=renderer.render(512,idx,tier,0,0,row.scale,art,false,row);
          const png=await new Promise(done=>c.toBlob(done,'image/png'));
          hashes.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',await png.arrayBuffer()))]);
        }
        return hashes;
      },row);
      for(const [i,hash] of hashes.entries()){
        const finish=['paper',row.scene==='cologne'?'foil':'glitter','holo','gold'][i];
        const filename=[row.project,row.scene,'signature-b',finish].join('-')+'.png';
        assert.equal(createHash('sha256').update(readFileSync(folder+'/'+filename)).digest('hex'),Buffer.from(hash).toString('hex'),filename);
      }
    }
    console.log(doc.layouts.length*4,'example CLI PNGs match the independent viewer renders.');
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
