// Optional end-to-end regression check. Downloads live only in a temporary browser context.
// Node 22+, Playwright, Chromium. Set STICKER_BROWSER to select an installed Chromium.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {crc32} from 'node:zlib';
import {checkStudio} from './check-studio.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.STICKERS_PLAYWRIGHT?.trim() || 'playwright');
const root=new URL('../',import.meta.url);
const browser=await chromium.launch({executablePath:process.env.STICKER_BROWSER || undefined,
  args:['--disable-background-networking','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1366,height:880},hasTouch:true,offline:true});
const errors=[];
context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
const index=await context.newPage();
const open=async url=>{
  const page=await context.newPage();
  await page.goto(new URL(url,root).href);
  return page;
};
const value=(page,id)=>page.inputValue('#'+id);
async function expectLayout(page,x,y,size=100){
  const read=await Promise.all(['layoutX','layoutY','signatureSize'].map(id=>value(page,id)));
  assert.deepEqual(read.map(Number),[x,y,size],page.url());
}
async function setLayout(page,x,y,scale=100){
  await page.fill('#layoutX',String(x));
  await page.fill('#layoutY',String(y));
  await page.locator('#signatureSize').evaluate((el,n)=>{
    el.value=n;
    el.dispatchEvent(new Event('input'));
    el.dispatchEvent(new Event('change'));
  },scale);
  await expectLayout(page,x,y,scale);
}
async function download(page,kind,size=512){
  await page.click('#export');
  await page.selectOption('#size',String(size));
  const [file]=await Promise.all([
    page.waitForEvent('download',{timeout:90000}),
    page.click('[data-kind="'+kind+'"]')
  ]);
  assert.equal(await file.failure(),null);
  assert.match(file.suggestedFilename(),/^[a-z0-9]+(-[a-z0-9]+)*\.(zip|png)$/);
  return {name:file.suggestedFilename(),bytes:await readFile(await file.path())};
}

// Test the stored ZIP format emitted by src/core/zip.js without extracting to disk.
function unpack({bytes},expected){
  const entries=new Map();
  let pos=0;
  while(bytes.readUInt32LE(pos)===0x04034b50){
    const start=pos+30,len=bytes.readUInt16LE(pos+26);
    const name=bytes.toString('utf8',start,start+len);
    assert.match(name,/^[a-z0-9]+(-[a-z0-9]+)*\.png$/);
    const data=start+len+bytes.readUInt16LE(pos+28);
    const png=bytes.subarray(data,data+bytes.readUInt32LE(pos+18));
    assert.equal(crc32(png),bytes.readUInt32LE(pos+14),name);
    assert.ok(!entries.has(name),name);
    entries.set(name,png);
    pos=data+png.length;
  }
  assert.equal(bytes.readUInt32LE(pos),0x02014b50);
  assert.equal(entries.size,expected);
  return entries;
}

// Compare the actual download to an independent render, bypassing viewer state and its cache.
async function checkPng(page,bytes,size,scene,id,tier,x,y,scale=1,rotation=0){
  assert.equal(bytes.readUInt32BE(16),size);
  assert.equal(bytes.readUInt32BE(20),size);
  assert.equal(bytes[25],6,'expected RGBA');
  const expected=await page.evaluate(async ({size,scene,id,tier,x,y,scale,rotation})=>{
    const painter=window.testPainter ||= new StickerRenderer(document.createElement('canvas'));
    const img=painter.render(size,id,tier,0,0,scale,EDITIONS[scene].art,false,{x,y,rotation});
    const blob=await new Promise(resolve=>img.toBlob(resolve,'image/png'));
    const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
    return [...new Uint8Array(digest)];
  },{size,scene,id,tier,x,y,scale,rotation});
  assert.equal(createHash('sha256').update(bytes).digest('hex'),Buffer.from(expected).toString('hex'),
    [size,scene,id,tier,x,y,scale].join(' / '));
}

try{
  await index.goto(new URL('index.html',root).href);
  if(!process.argv.includes('--studio')){
  const links=await index.evaluate(()=>ARCHIVE.groups.filter(g=>g.editor).map(g=>[g.id,g.editor]));
  assert.equal(links.length,12);
  // Check default downloads for every entry against the canonical standalone PNG names.
  const published=new Set(await index.evaluate(()=>ARCHIVE.files.filter(f=>f.role==='print').map(f=>f.path.split('/').at(-1))));
  for(const [group,url] of links){
    const check=await open(url);
    await check.waitForSelector('#layoutControls:visible');
    const file=await download(check,'one');
    assert.ok(published.has(file.name.replace('-512.png','.png')),group+' / '+file.name);
    await check.close();
  }
  console.log('All 12 editor entry points export canonical PNG names');
  await index.click('.work[data-detail="red"]');
  const [page]=await Promise.all([context.waitForEvent('page'),index.click('#intro .edit')]);
  await page.waitForSelector('#layoutControls:visible');
  await expectLayout(page,0,0);
  const canvas=await page.locator('#sticker').boundingBox();
  const cx=canvas.x+canvas.width/2,cy=canvas.y+canvas.height/2;
  await page.mouse.move(cx,cy);
  await page.mouse.down();
  await page.mouse.move(cx+canvas.width*.05,cy-canvas.height*.03,{steps:3});
  await page.mouse.up();
  await expectLayout(page,50,-30);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Shift+ArrowDown');
  await page.click('#layoutXPlus');
  await expectLayout(page,50,-20);
  await setLayout(page,50,-20,96);
  await page.click('#layoutSave');
  await page.click('#layoutToggle');
  assert.equal(await page.getAttribute('#three','aria-pressed'),'true');
  await page.click('#next');
  await expectLayout(page,0,0);
  await page.close();

  const again=await open('viewer.html');
  await expectLayout(again,50,-20,96);
  await again.click('#layoutToggle');
  await again.click('[data-set="indigo"]');
  await expectLayout(again,0,0);
  await again.click('[data-set="re-ignition"]');
  await expectLayout(again,50,-20,96);
  await again.keyboard.press('3');
  for(const size of [512,1024,2048]){
    const one=await download(again,'one',size);
    assert.equal(one.name,'re-ignition-operator-ember-holo-'+size+'.png');
    await checkPng(again,one.bytes,size,'re-ignition',9,2,50,-20,.96);
  }
  const four=unpack(await download(again,'four'),4);
  for(const [tier,bytes] of [...four.values()].entries())
    await checkPng(again,bytes,512,'re-ignition',9,tier,50,-20,.96);
  await again.click('#layoutReset');
  await expectLayout(again,0,0);
  await again.click('#layoutSave');
  await again.reload();
  await expectLayout(again,0,0);
  await again.close();
  console.log('Index → Viewer, drag, keyboard, persistent reset, three sizes and all four finishes OK');

  const falcons=await open('generated/viewers/falcons.html#edit');
  await setLayout(falcons,13,-7);
  await falcons.click('#layoutSave');
  await falcons.click('#editName');
  await falcons.fill('#nickname','DemoName');
  await falcons.click('#editForm [type=submit]');
  await expectLayout(falcons,13,-7);
  await falcons.click('[data-set="indigo"]');
  await setLayout(falcons,-16,28,91);
  await falcons.click('#layoutSave');
  await falcons.reload();
  await expectLayout(falcons,13,-7);
  const all=unpack(await download(falcons,'both'),12);
  for(const name of all.keys())assert.ok(name.includes('-l4rge-demoname-'));
  const samples=[...all.values()];
  await checkPng(falcons,samples[0],512,'cologne',0,0,13,-7);
  await checkPng(falcons,samples[4],512,'re-ignition',0,0,0,0);
  await checkPng(falcons,samples[8],512,'indigo',0,0,-16,28,.91);
  await falcons.close();
  console.log('Rename, previously unvisited layouts and three-series ZIP OK');

  const pair=await open('generated/viewers/nju-pair.html#edit');
  await setLayout(pair,25,15);
  await pair.click('#strip button:first-child');
  await expectLayout(pair,0,0);
  await setLayout(pair,-35,-10);
  await pair.click('[data-scene="nju"]');
  await expectLayout(pair,0,0);
  await setLayout(pair,19,11,94);
  const both=[...unpack(await download(pair,'both'),16).values()];
  await checkPng(pair,both[0],512,'crest',0,0,-35,-10);
  await checkPng(pair,both[4],512,'crest',1,0,25,15);
  await checkPng(pair,both[8],512,'nju',0,0,19,11,.94);
  await checkPng(pair,both[12],512,'nju',1,0,0,0);
  await pair.close();

  const faze=await open('generated/viewers/faze.html#edit');
  await setLayout(faze,10,-9);
  await faze.click('#teamPrint');
  assert.ok(await faze.isDisabled('#layoutToggle'));
  assert.ok(await faze.isHidden('#layoutControls'));
  await faze.click('#signedPrint');
  await expectLayout(faze,10,-9);
  await faze.close();
  console.log('Two people × two plates, unsaved drafts and team-only guard OK');
  }
  await checkStudio({index,open,context,download,unpack,checkPng,expectLayout});
  assert.deepEqual(errors,[]);
}finally{
  await context.close();
  await browser.close();
}
