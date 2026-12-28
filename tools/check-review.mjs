// Offline acceptance for the formal panel and an optional independent batch.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const id=process.argv.slice(2).find(a=>!a.startsWith('--'));
if(id)assert.match(id,/^[a-z0-9]+(-[a-z0-9]+)*$/);
const root=new URL('../',import.meta.url);
const {chromium}=createRequire(import.meta.url)(process.env.STICKERS_PLAYWRIGHT?.trim()||'playwright');
const browser=await chromium.launch({executablePath:process.env.STICKER_BROWSER||undefined,
  args:['--disable-background-networking','--enable-unsafe-swiftshader']});
const context=await browser.newContext({offline:true,viewport:{width:1366,height:850}});
const errors=[];
context.on('page',page=>{
  page.setDefaultTimeout(20000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url());});
});
const page=await context.newPage();
async function download(btn){
  const [file]=await Promise.all([page.waitForEvent('download'),btn.click()]);
  assert.equal(await file.failure(),null);
  return file;
}
const click=selector=>page.click(selector);
const noScroll=async()=>{
  await page.waitForFunction(()=>window.scrollY===0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
};
const search=key=>page.fill('#query',key);
const json=async file=>JSON.parse(await readFile(await file.path(),'utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
async function inspect(version){
  const candidate=version==='candidate';
  const batch=candidate?new URL('builds/'+id+'/',root):root;
  await page.goto(new URL('index.html#files',batch).href);
  await page.waitForSelector('#releaseSummary');
  await noScroll();
  const data=await page.evaluate(()=>({
    count:ARCHIVE.files.length,groups:ARCHIVE.groups.length,legacy:ARCHIVE.review.baseline.count,
    candidate:ARCHIVE.review.verification.assets,editors:ARCHIVE.groups.filter(g=>g.editor).length,
    urls:ARCHIVE.files.map(f=>[new URL(f.url,location.href).href,f.size]),
    proof:ARCHIVE.groups.every(g=>g.files.some(f=>f.path===g.proof)),
    images:ARCHIVE.groups.flatMap(g=>g.images).map(p=>new URL(p,location.href).href)
  }));
  assert.equal(data.groups,14);assert.equal(data.editors,12);assert.ok(data.proof);
  assert.equal(data.count,604);
  assert.equal(data.count,data.candidate);
  assert.equal(data.legacy,candidate?604:239);
  assert.equal(await page.evaluate(()=>ARCHIVE.review.version),version);
  const prefix=new URL('releases/',batch).href;
  for(const [url,size] of data.urls){
    assert.ok(url.startsWith(prefix),url);
    assert.equal((await stat(new URL(url))).size,size,url);
  }
  for(const path of data.images)assert.ok((await stat(new URL(path))).size>500);
  await click('#releaseDiff');
  assert.ok((await page.innerText('#releaseCompare')).includes(candidate?'路径冲突 0':'未映射 0'));
  const fits=()=>page.locator('.release-body').evaluate(el=>el.scrollWidth<=el.clientWidth);
  assert.ok(await fits(),'Desktop comparison table overflows');
  await page.setViewportSize({width:360,height:800});
  assert.ok(await fits(),'Mobile comparison table overflows');
  await page.setViewportSize({width:1366,height:850});
  if(!candidate){
    const mapping=await download(page.locator('#releaseCompare a').first());
    assert.ok((await readFile(await mapping.path(),'utf8')).includes('11-A1gae'));
  }
  const linksInDialog=await page.locator('#releaseCompare a').evaluateAll(rows=>rows.map(a=>a.href));
  for(const url of linksInDialog)assert.ok((await stat(new URL(url))).isFile());
  await page.keyboard.press('Escape');
  await search('潮起云涌');
  const zip=page.locator('#files .file').filter({hasText:'136张透明印花'}).first();
  await zip.locator('.filename').click();
  await page.fill('#within','陈千语');
  assert.equal(await page.locator('#members li').count(),4);
  await click('#preview .dismiss');
  await search('南京大学-校徽版-签名H-全息.png');
  await page.locator('#files .file').filter({hasText:'南京大学-校徽版-签名H-全息.png'}).first().locator('.filename').click();
  await page.waitForFunction(()=>document.getElementById('image').naturalWidth===2048);
  await click('#preview .dismiss');
  await search('');
  await page.selectOption('#scope','faze');
  for(const [label,value] of [['按材质筛选','foil'],['按版式筛选','faze'],['按尺寸筛选','2048 × 2048']])
    await page.getByLabel(label,{exact:true}).selectOption(value);
  assert.equal(await page.locator('#files .file').count(),11);
  await page.getByLabel('按签名或队徽筛选').selectOption('签名 B');
  assert.equal(await page.locator('#files .file').count(),1);
  const csv=await download(page.locator('#exportList'));
  const list=await readFile(await csv.path(),'utf8');
  assert.ok(list.includes('签名 B')&&list.includes('releases/cologne-2026/faze/')&&list.includes('SHA-256'));
  {
    await click('#releaseAll');
    await page.getByLabel('按材质筛选',{exact:true}).selectOption('holo');
    await click('#releaseAll');
    const order=await download(page.locator('#releaseOrder'));
    assert.equal((await json(order)).assets.length,2);
    if(process.argv.includes('--deliver')){
      const python=process.env.PYTHON||'python';
      console.log(execFileSync(python,['-B','-X','utf8','tools/releases.py','deliver',await order.path(),...(candidate?['--batch',id]:[])],
        {cwd:fileURLToPath(root),encoding:'utf8',windowsHide:true}).trim());
    }
    await click('#releaseClear');
    await click('.review-filters button');
    await search('连锋-签名包');
    const choice=page.locator('#files .file').filter({hasText:'连锋-签名包.zip'}).first();
    const pkg=await download(choice.locator('a.save'));
    assert.equal(sha(await readFile(await pkg.path())),await page.evaluate(()=>ARCHIVE.files.find(f=>f.name.includes('连锋-签名包.zip')).sha256));
  }
  await click('.mast a[href="#works"]');
  assert.equal(await page.locator('#cards .work').count(),14);
  if(!candidate)await click('.favorite[data-star="nju-pair"]');
  assert.equal(await page.getAttribute('.favorite[data-star="nju-pair"]','aria-pressed'),'true');
  await click('.work[data-detail="gold"]');
  assert.equal(await page.locator('#intro .edit').count(),0);
  await click('#intro .version-compare');
  await click('#releaseCompare button');
  await page.keyboard.press('Escape');
  await click('.work[data-detail="nju-pair"]');
  assert.equal(await page.locator('#intro .buttons a').count(),1);
  await click('#intro .version-compare');
  assert.ok((await page.innerText('#releaseGroup')).includes('双人双版'));
  await click('#releaseCompare button');
  await page.locator('#editChoices select').first().selectOption('nju');
  await page.locator('#editChoices select').last().selectOption('D');
  const [editor]=await Promise.all([context.waitForEvent('page'),click('#intro .edit')]);
  await editor.waitForSelector('#layoutControls:visible');
  assert.ok(editor.url().startsWith(new URL('generated/viewers/nju-pair.html#edit',root).href));
  if(!candidate){
    await editor.fill('#layoutX','31');await editor.fill('#layoutRotation','9');await editor.click('#layoutSave');
  }
  assert.equal(await editor.inputValue('#layoutX'),'31');
  assert.equal(await editor.inputValue('#layoutRotation'),'9');
  await editor.reload();
  await editor.waitForSelector('#layoutControls:visible');
  assert.equal(await editor.inputValue('#layoutX'),'31');
  await editor.close();
  await click('.compare-actions button:first-child');
  await page.waitForSelector('#inkGrid canvas');
  assert.equal(await page.innerText('#inkTitle'),'签名 D');
  assert.equal(await page.innerText('#plateTitle'),'南大 · 紫金星阙（双人）');
  await search('No1Ta');
  assert.equal(await page.innerText('#inkTitle'),'签名 B');
  await click('.mast a[href="#guide"]');
  const links=await page.evaluate(()=>[...document.querySelectorAll('#manual a, #guide aside a[download]')].map(a=>a.href));
  for(const link of links)if(link.startsWith('file:'))await stat(new URL(link.split('#')[0]));
  await page.setViewportSize({width:375,height:812});
  await click('.mast a[href="#files"]');
  await noScroll();
  await page.setViewportSize({width:1366,height:850});
  console.log(version,data.count,'offline paths, archive search, preview, CSV, aliases, favorites and editor state OK');
}
try{
  await inspect('released');
  if(process.argv.includes('--pages')){
    const pages=await page.evaluate(()=>ARCHIVE.files.filter(f=>f.type==='HTML').map(f=>[f.url,f.role]));
    assert.equal(pages.length,13);
    for(const [url,role] of pages){
      const viewer=await context.newPage();
      await viewer.goto(new URL(url,root).href);
      if(role==='viewer'){
        await viewer.waitForSelector('#swatches button');
        assert.equal(await viewer.locator('#swatches button').count(),4,url);
        await viewer.locator('#swatches button').last().click();
        await viewer.click('#export');
        await viewer.waitForSelector('#out[open]');
        assert.ok(await viewer.locator('#proof').evaluate(c=>{
          const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          return pixels.some((v,i)=>i%4===3&&v>0);
        }),url);
      }else{
        assert.equal(role,'replay');
        await viewer.click('#play');
        assert.equal(await viewer.locator('canvas').count(),1);
      }
      await viewer.close();
    }
    console.log('12 released viewers: gold preview OK, replay page OK');
  }
  if(id)await inspect('candidate');
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
