import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const hash=data=>createHash('sha256').update(data).digest('hex');
async function file(page,selector) {
  const [download]=await Promise.all([page.waitForEvent('download',{timeout:75000}),page.click(selector)]);
  assert.equal(await download.failure(),null);
  return {name:download.suggestedFilename(),bytes:await readFile(await download.path())};
}
function jsonFile(doc){
  return {name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))};
}
async function drag(page,target,dx,dy,steps=7){
  const rect=await page.locator(target).boundingBox();
  const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+dx,y+dy,{steps});
  await page.mouse.up();
}
export async function checkStudio({index,open,context,download,unpack,checkPng,expectLayout}){
  const p=await open('generated/viewers/faze.html#edit?who=B');
  p.setDefaultTimeout(6500);
  await p.waitForSelector('.ink-frame');
  const rotate=()=>p.inputValue('#layoutRotation').then(Number);
  const change=async(selector,n)=>p.fill(selector,String(n));
  const turn='[data-handle=turn]',zoom='[data-handle=size]';
  await drag(p,turn,0,42);
  assert.ok(await rotate()>1,'rotation handle should rotate');
  await p.click('#layoutUndo');assert.equal(await rotate(),0);
  await p.click('#layoutRedo');assert.ok(await rotate()>1);
  await drag(p,zoom,-20,-10);
  assert.ok(+(await p.inputValue('#signatureSize'))<100);
  await p.click('#layoutUndo');await expectLayout(p,0,0);
  await p.click('#layoutReset');
  await p.click('#layoutSnap');
  const rect=await p.locator('#sticker').boundingBox();
  await drag(p,'#sticker',rect.width*.005,rect.height*.004);
  await expectLayout(p,0,0);
  await drag(p,'#sticker',rect.width*.035,-rect.height*.028);
  await expectLayout(p,35,-28);
  await p.keyboard.press('Control+z');await expectLayout(p,0,0);
  await p.keyboard.press('Control+Shift+z');await expectLayout(p,35,-28);
  await p.click('#layoutLock');
  assert.ok(await p.isDisabled('#signatureSize')&&await p.isDisabled('#layoutX'));
  await drag(p,'#sticker',30,15);
  await expectLayout(p,35,-28);
  await p.click('#layoutLock');
  await change('#layoutRotation',13);
  await change('#layoutX',300);
  assert.ok(await p.isVisible('#layoutWarning'));
  await p.click('#layoutUndo');
  await p.click('#layoutPresets');
  await p.fill('#presetName','试样 A');await p.click('#presetAdd');
  assert.equal(await p.inputValue('#presetList'),'试样 A');
  const doc=JSON.parse((await file(p,'#presetWrite')).bytes);
  assert.deepEqual(doc,{schemaVersion:1,layouts:[{project:'faze',scene:'cologne',subjectId:'B',x:35,y:-28,scale:1,rotation:13}]});
  await p.selectOption('#presetList','');await p.click('#presetApply');
  await expectLayout(p,0,0);assert.equal(await rotate(),0);
  await p.click('#layoutPresets');
  await p.selectOption('#presetList','试样 A');await p.click('#presetApply');
  await expectLayout(p,35,-28);assert.equal(await rotate(),13);
  await p.click('#layoutSave');
  await p.reload();
  await expectLayout(p,35,-28);assert.equal(await rotate(),13);
  await p.click('#layoutReset');await p.click('#layoutPresets');
  const entry=doc.layouts[0];
  for(const bad of [{...doc,schemaVersion:2},{...doc,layouts:[{...entry,scale:2}]},
    {...doc,layouts:[{...entry,subjectId:'faze-team'}]},{...doc,layouts:[entry,entry]}]){
    await p.setInputFiles('#presetFile',jsonFile(bad));
    await p.waitForFunction(()=>document.querySelector('#presetInfo').textContent.length>0);
    await expectLayout(p,0,0);
  }
  await p.setInputFiles('#presetFile',jsonFile(doc));
  await p.waitForSelector('.preset-dialog',{state:'hidden'});
  await expectLayout(p,35,-28);assert.equal(await rotate(),13);
  await checkPng(p,(await download(p,'one',1024)).bytes,1024,'cologne',6,2,35,-28,1,13);
  await p.close();
  console.log('Rotation, scale, single-step history, lock, snap, named presets and strict import OK');

  await index.goto(new URL('../index.html#signatures',import.meta.url).href);
  index.setDefaultTimeout(8000);
  await index.waitForSelector('#inkGrid canvas');
  assert.equal(await index.locator('#inkNames button').count(),48);
  await index.fill('#query','B');
  assert.equal(await index.innerText('#inkTitle'),'签名 B');
  await index.fill('#query','No1Ta');
  assert.equal(await index.locator('#inkNames button').count(),1);
  assert.equal(await index.locator('#inkGrid .ink-cell').count(),9);
  await index.click('#inkStar');
  const dump=async()=>JSON.parse((await file(index,'#inkJSON')).bytes);
  const edit=async(axis,n)=>{
    const input=index.locator('#inkFields [data-axis='+axis+']');
    await input.fill(String(n));await input.press('Enter');
  };
  await edit('x',23);await edit('y',-32);await edit('rotation',-11);await edit('scale',91);
  const a=await dump();
  assert.equal(a.layouts[0].x,23);
  assert.equal(a.layouts[1].x,0);
  const check=index.locator('.ink-cell input');
  for(const i of [1,2,6,7,8])await check.nth(i).check();
  await index.click('#inkSync');
  const b=await dump();
  for(const i of [1,2,6,7,8])assert.equal(b.layouts[i].rotation,-11);
  for(const i of [3,4,5])assert.equal(b.layouts[i].x,a.layouts[i].x);
  await index.click('#inkUndo');assert.deepEqual(await dump(),a);
  await index.click('#inkRedo');assert.deepEqual(await dump(),b);
  await index.click('#inkSave');
  await index.reload();await index.waitForSelector('#inkGrid canvas');
  await index.click('#inkPins');
  assert.equal(await index.innerText('#inkTitle'),'签名 B');
  assert.deepEqual(await dump(),b);
  await index.click('#inkReset');
  const current=await dump();
  await index.setInputFiles('#inkFile',jsonFile({...b,layouts:[...b.layouts,{...entry,scene:'unknown'}]}));
  await index.waitForFunction(()=>document.getElementById('notice').textContent.includes('不支持'));
  assert.deepEqual(await dump(),current);
  await index.setInputFiles('#inkFile',jsonFile(b));
  await index.waitForFunction(()=>document.querySelector('[data-axis=x]').value==='23');
  assert.deepEqual(await dump(),b);
  await index.selectOption('#inkSize','512');
  const zip=unpack(await file(index,'#inkZip'),9);
  const one=await file(index,'#inkPNG');
  assert.ok(zip.has(one.name));
  assert.equal(hash(zip.get(one.name)),hash(one.bytes));
  for(const [i,name] of [...zip.keys()].entries()){
    const spec=b.layouts[i];
    const [view]=await Promise.all([context.waitForEvent('page'),(async()=>{
      await index.locator('.ink-label').nth(i).click();
      await index.click('#plateOpen');
    })()]);
    await view.waitForSelector('#layoutControls:visible');
    await expectLayout(view,spec.x,spec.y,Math.round(spec.scale*100));
    assert.equal(+(await view.inputValue('#layoutRotation')),spec.rotation);
    const idx=await view.evaluate(({scene,subjectId})=>EDITIONS[scene].roster.findIndex(o=>
      (o.layoutId??o.style??o.en)===subjectId),spec);
    assert.ok(idx>=0);
    await checkPng(view,zip.get(name),512,spec.scene,idx,2,spec.x,spec.y,spec.scale,spec.rotation);
    await view.close();
  }
  await index.click('#inkPins');await index.fill('#query','A1gae');
  assert.equal(await index.locator('.ink-cell').count(),2);
  assert.ok(await index.isHidden('#plateOpen'));
  await index.fill('#query','签名 D');
  const d=await dump();
  assert.equal(d.layouts.filter(v=>v.scene==='nju').length,2);
  await index.setViewportSize({width:375,height:812});
  assert.equal(await index.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  console.log('Alias, favorite, scoped sync and grouped undo/redo, JSON round-trip and nine independent PNG matches OK');
}
