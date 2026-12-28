// Render an exported layout document into a new, isolated directory.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,existsSync,realpathSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const [input,batch,size='1024',finish='all',...extra]=process.argv.slice(2);
const options=['paper','second','holo','gold'];
if(!input||!batch||batch.length>40||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(batch)||extra.length||
   !['512','1024','2048'].includes(size)||(!options.includes(finish)&&finish!=='all'))
  throw Error('Usage: node tools/render-presets.mjs file.json batch-id [512|1024|2048] [all|paper|second|holo|gold]');
const raw=readFileSync(input,'utf8');
const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const builds=join(root,'builds');
if(!existsSync(builds))mkdirSync(builds);
if(realpathSync(builds)!==builds)throw Error('Do not use linked output directories');
const target=join(builds,batch);
if(existsSync(target))throw Error('Batch already exists. Select a new ID.');
const {chromium}=createRequire(import.meta.url)(process.env.STICKERS_PLAYWRIGHT?.trim()||'playwright');
const browser=await chromium.launch({executablePath:process.env.STICKER_BROWSER||undefined,
  args:['--disable-background-networking','--enable-unsafe-swiftshader']});
let count=0;
try{
  const page=await browser.newPage({offline:true});
  page.on('pageerror',err=>console.error(err.message));
  await page.goto(new URL('../index.html#signatures',import.meta.url).href);
  await page.waitForFunction(()=>window.SignatureStudio?.ready);
  await page.evaluate(text=>{window.runBatch=SignatureStudio.batch(text);},raw);
  mkdirSync(target);
  await page.exposeFunction('receiveFile',(name,base64)=>{
    if(!/^[a-z0-9]+(-[a-z0-9]+)*\.png$/.test(name))throw Error('Invalid output name');
    const data=Buffer.from(base64,'base64');
    if(data.readUInt32BE(16)!==+size||data.readUInt32BE(20)!==+size||data[25]!==6)throw Error('PNG validation failed');
    writeFileSync(join(target,name),data,{flag:'wx'});
    count++;
  });
  await page.evaluate(async ([pixels,tiers])=>{
    await window.runBatch(pixels,tiers,async (name,blob)=>{
      const url=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=reject;
        reader.readAsDataURL(blob);
      });
      await window.receiveFile(name,url.split(',')[1]);
    });
  },[+size,finish==='all'?[0,1,2,3]:[options.indexOf(finish)]]);
  writeFileSync(join(target,'layouts.json'),raw,{flag:'wx'});
  console.log('Rendered',count,'PNGs in',target);
}finally{await browser.close();}
