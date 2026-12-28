// The local signature library shares placement keys and renderers with the viewers.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {initial,keyOf,create,normalize,decode}=StickerPresets;
  const people=window.STUDIO_SUBJECTS, pins=new Set(), selected=new Set();
  const pinKey='stickers.archive.signature-favorites.v1',renames='autograph-collection.names.v1';
  let groups,notify,loading,renderer,person,plate,category='',pinned=false,search='',gesture,frame;
  const work=document.querySelector('.ink-work'),tools=document.querySelector('.ink-tools');
  const store=create(()=>{if(renderer&&!$('signatures').hidden)show(search,groups,notify);});
  const entries=new Map();
  const scope=()=>person.id;
  const text=s=>s.toLowerCase().replace(/[\s·_-]+/g,'');
  const byKey=key=>store.get(key);
  const named=p=>p.nickname||p.name;
  const bounds={x:['水平偏移',-300,300,'X'],y:['垂直偏移',-300,300,'Y'],
    scale:['签名大小',75,115,'%'],rotation:['旋转角度',-45,45,'°']};
  try { for(const id of JSON.parse(localStorage.getItem(pinKey)||'[]'))pins.add(id); } catch {}
  function script(path){
    return new Promise((resolve,reject)=>{
      const file=document.createElement('script');
      file.src=(ARCHIVE.codeBase||'')+path;
      file.onload=resolve;
      file.onerror=()=>reject(Error('无法加载 '+path));
      document.head.append(file);
    });
  }
  async function initialize(){
    await Promise.all(['src/core/print.js','src/core/material.js'].map(script));
    await script('generated/viewers/plates.js');
    for(const p of people){
      for(const row of p.plates){
        const {scene,subjectId,project}=row;
        row.key=keyOf(project,scene,subjectId);
        row.edition=window.STUDIO_PLATES[project][scene];
        row.idx=row.edition.roster.findIndex(o=>(o.layoutId??o.style??o.en)===subjectId);
        if(row.idx<0 || entries.has(row.key))throw Error('请核对签名表 '+row.key);
        entries.set(row.key,{row,p});
      }
    }
    renderer=new StickerRenderer(document.createElement('canvas'));
    bind();
  }
  function names(){
    let custom;
    try { custom=JSON.parse(localStorage.getItem(renames)); } catch {}
    for(const p of people){
      const title=!p.operator&&custom?.[p.name];
      p.nickname=typeof title==='string' && title.length<=20 && title.trim()?title:'';
    }
    const matches=people.filter(p=>(!category||(category==='operator')===!!p.operator)&&(!pinned||pins.has(p.id)));
    const find=matches.filter(p=>text([p.name,p.id,p.nickname,...p.aliases,...p.plates.map(item=>item.label)].join('|')).includes(search));
    // An exact alias ("B", "No1Ta") takes priority over a substring of a series name.
    const exact=p=>!!search&&[p.name,p.nickname,...p.aliases,p.id].some(n=>text(n)===search);
    find.sort((a,b)=>Number(exact(b))-Number(exact(a)));
    $('signatureCount').textContent=find.length+' / '+people.length+' 枚笔迹';
    $('inkPins').setAttribute('aria-pressed',pinned);
    $('inkTypes').replaceChildren(...[['','全部'],['personal','个人'],['operator','干员']].map(([key,label])=>{
      const btn=document.createElement('button');
      btn.textContent=label;btn.setAttribute('aria-pressed',category===key);
      btn.onclick=()=>{category=key;names();};
      return btn;
    }));
    if(!find.includes(person)||(find.some(exact)&&!exact(person))){
      person=find[0];plate=person?.plates[0];selected.clear();
    }
    work.hidden=tools.hidden=!person;
    $('inkLoading').textContent=person?'':'未找到签名，请更换搜索词或筛选条件。';
    $('inkNames').replaceChildren(...find.map(p=>{
      const btn=document.createElement('button');
      btn.dataset.subject=p.id;
      btn.setAttribute('aria-pressed',person===p);
      const name=document.createElement('b'),count=document.createElement('small');
      name.textContent=named(p);count.textContent=(pins.has(p.id)?'★  ':'')+p.plates.length;
      btn.title=[p.name,...p.aliases].join(' / ');
      btn.append(name,count);
      btn.onclick=()=>{
        person=p;plate=p.plates[0];selected.clear();
        for(const node of $('inkNames').children)node.setAttribute('aria-pressed',node===btn);
        build();
      };
      return btn;
    }));
    if(person)build();
  }
  function raw(){
    const {idx,edition}=plate,ink=edition.ink[idx];
    const canvas=$('inkSource'),ctx=canvas.getContext('2d');
    ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
    const k=Math.min(304/ink.w,104/ink.h);
    ctx.setTransform(k,0,0,k,159-ink.w*k/2,58-ink.h*k/2);
    ctx.fillStyle='#fff';ctx.fill(edition.art.shapes[idx],ink.rule||'evenodd');
  }
  function choose(row){
    if(plate!==row){plate=row;selected.clear();}
    raw();update();
  }
  function build(){
    gesture=null;
    $('inkTitle').textContent=named(person);
    const labels=[...new Set([person.name,...person.aliases].filter(n=>n!==named(person)))];
    $('inkAliases').textContent=[...labels,person.plates.length+' 个版式'].join('  /  ');
    $('inkStar').setAttribute('aria-pressed',pins.has(person.id));
    $('inkGrid').replaceChildren(...person.plates.map((row,i)=>{
      const cell=document.createElement('div');
      cell.className='ink-cell';cell.dataset.scene=row.scene;cell.dataset.project=row.project;
      cell.innerHTML=`<button class="ink-view"><canvas width="480" height="480"></canvas></button>
        <div><button class="ink-label"></button><label><input type="checkbox">同步</label>
        <span>当前</span></div><small></small>`;
      const view=cell.querySelector('.ink-view'),label=cell.querySelector('.ink-label'),check=cell.querySelector('input');
      label.textContent=row.label;
      label.onclick=()=>choose(row);
      view.setAttribute('aria-label','调整 '+row.label);
      view.onclick=()=>choose(row);
      check.setAttribute('aria-label','同步到 '+row.label);
      check.onchange=()=>{if(check.checked)selected.add(row.key);else selected.delete(row.key);update();};
      view.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        choose(row);
        gesture={x:e.clientX,y:e.clientY,old:byKey(row.key),unit:1000/view.querySelector('canvas').getBoundingClientRect().width};
        view.setPointerCapture(e.pointerId);
      };
      view.onpointermove=e=>{
        if(!gesture||!view.hasPointerCapture(e.pointerId))return;
        const {x,y,unit,old}=gesture;
        change({x:old.x+(e.clientX-x)*unit,y:old.y+(e.clientY-y)*unit},gesture);
      };
      view.onlostpointercapture=()=>gesture=null;
      view.onkeydown=e=>{
        if(!e.key.startsWith('Arrow'))return;
        e.preventDefault();choose(row);
        const delta=e.shiftKey?10:1,{x,y}=byKey(row.key);
        change({x:x+delta*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),
          y:y+delta*((e.key==='ArrowDown')-(e.key==='ArrowUp'))});
      };
      return cell;
    }));
    raw();update();
  }
  function draw(row,size,tier,value){
    const canvas=renderer.render(size,row.idx,tier,0,0,value.scale,row.edition.art,false,value);
    if(renderer.engine.lost?.())throw Error('图形上下文不可用，请重试');
    return canvas;
  }
  function redraw(){
    frame=null;
    if(!person||$('signatures').hidden)return;
    const tier=+$('inkTier').value;
    for(const [i,cell] of [...$('inkGrid').children].entries()){
      const row=person.plates[i],value=byKey(row.key),stamp=JSON.stringify([tier,value]);
      if(cell.dataset.stamp===stamp)continue;
      const c=cell.querySelector('canvas'),g=c.getContext('2d');
      g.clearRect(0,0,c.width,c.height);
      g.drawImage(draw(row,c.width,tier,value),0,0);
      cell.dataset.stamp=stamp;
    }
  }
  function update(){
    const {key,editor,scene,subjectId}=plate,value=byKey(key);
    const pending=person.plates.filter(p=>store.dirty(p.key));
    const history=store.history(scope());
    $('plateTitle').textContent=plate.label;
    $('inkUndo').disabled=!history.past.length;
    $('inkRedo').disabled=!history.future.length;
    $('inkSync').disabled=!selected.size;
    $('inkSync').textContent=selected.size?'复制到选中的 '+selected.size+' 个版式':'勾选其他版式后同步';
    $('inkSave').disabled=!pending.length;
    $('inkSave').textContent=pending.length?'保存 '+pending.length+' 个改动':'保存排版';
    $('inkState').textContent=store.unavailable?'存储不可用，可导出 JSON':pending.length?'本签名有未保存的调整':'本机排版 · 已是最新';
    $('inkState').classList.toggle('dirty',!!pending.length||store.unavailable);
    const open=$('plateOpen');
    open.hidden=!editor;
    if(editor){
      const params=new URLSearchParams({who:subjectId,scene});
      if(store.has(key))params.set('draft',JSON.stringify(value));
      open.href=groups.get(editor).editor+'?'+params;
    }
    for(const field of $('inkFields').querySelectorAll('input')){
      const axis=field.dataset.axis;
      const n=axis==='scale'?Math.round(value.scale*100):value[axis];
      if(field.value!==String(n))field.value=n;
    }
    for(const [i,cell] of [...$('inkGrid').children].entries()){
      const row=person.plates[i],v=byKey(row.key);
      cell.classList.toggle('active',row===plate);
      cell.querySelector('.ink-view').setAttribute('aria-pressed',row===plate);
      cell.querySelector('input').checked=selected.has(row.key);
      cell.querySelector('small').textContent=`${store.dirty(row.key)?'● ':''}X ${v.x}　Y ${v.y}　${Math.round(v.scale*100)}%　${v.rotation}°`;
    }
    if(!frame)frame=requestAnimationFrame(redraw);
  }
  function apply(rows,token){
    if(store.apply(scope(),rows,{token}))update();
  }
  function change(part,token){
    apply([[plate.key,normalize({...byKey(plate.key),...part})]],token);
  }
  const selection=()=>person.plates.map(row=>[row.key,byKey(row.key)]);
  const finishes=['paper','glitter','holo','gold'];
  function filename(row,p,tier){
    const finish=row.scene==='cologne'&&tier===1?'foil':finishes[tier];
    return [row.project.toLowerCase(),row.scene,p.id,finish].join('-')+'.png';
  }
  async function renderBatch(entries,size,tiers,progress=()=>{}){
    if(![512,1024,2048].includes(size)||!tiers.length||tiers.some(t=>![0,1,2,3].includes(t)))throw Error('导出参数不正确');
    const files=[];
    for(const [key,value] of entries)for(const tier of tiers){
      const {row,p}=getEntry(key);
      const canvas=draw(row,size,tier,value);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob||renderer.engine.lost?.())throw Error('无法生成 PNG');
      files.push([filename(row,p,tier),blob]);
      progress(files.length,entries.length*tiers.length);
    }
    return files;
  }
  function getEntry(key){
    const item=entries.get(key);
    if(!item)throw Error('没有此版式');
    return item;
  }
  async function exportImages(all){
    $('inkZip').disabled=$('inkPNG').disabled=true;
    const id=person.id,n=+$('inkSize').value,tier=+$('inkTier').value;
    try{
      const frozen=all?selection():[[plate.key,byKey(plate.key)]];
      const files=await renderBatch(frozen,n,[tier],(i,count)=>$('inkProgress').textContent=`正在导出 ${i} / ${count}`);
      let [name,file]=files[0];
      if(all){
        const zip=new StickerZip();
        for(const entry of files)await zip.add(...entry);
        name=`${id}-comparison-${n}.zip`;file=zip.finish();
      }
      const link=document.createElement('a');
      link.download=name;link.href=URL.createObjectURL(file);link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      $('inkProgress').textContent='已导出 '+files.length+' 张透明印花';
    }catch(err){$('inkProgress').textContent=err.message;}
    finally{$('inkZip').disabled=$('inkPNG').disabled=false;}
  }
  function bind(){
    for(const [axis,[label,min,max,unit]] of Object.entries(bounds)){
      const wrapper=document.createElement('label');
      wrapper.innerHTML=`${label}<b>${unit}</b><input type="number" data-axis="${axis}" min="${min}" max="${max}" step="1">`;
      const input=wrapper.querySelector('input');
      input.onchange=()=>{
        if(Number.isFinite(input.valueAsNumber))change({[axis]:input.valueAsNumber/(axis==='scale'?100:1)});
        update();
      };
      input.onkeydown=e=>{if(e.key==='Enter')input.blur();};
      $('inkFields').append(wrapper);
    }
    $('inkTier').onchange=update;
    $('inkUndo').onclick=()=>{store.travel(scope());update();};
    $('inkRedo').onclick=()=>{store.travel(scope(),true);update();};
    $('inkReset').onclick=()=>change(initial);
    $('inkSync').onclick=()=>{
      apply([...selected].map(key=>[key,byKey(plate.key)]));
      selected.clear();update();
    };
    $('inkSave').onclick=()=>{
      const keys=person.plates.map(row=>row.key).filter(store.dirty);
      const ok=store.save(keys);
      notify(ok?'已保存 '+keys.length+' 个版式':'保存失败，草稿仍在当前页面');
      update();
    };
    $('inkStar').onclick=()=>{
      if(pins.has(person.id))pins.delete(person.id);else pins.add(person.id);
      try{localStorage.setItem(pinKey,JSON.stringify([...pins]));}catch{notify('仅在本页保留收藏');}
      names();
    };
    $('inkPins').onclick=()=>{pinned=!pinned;names();};
    $('inkPreset').onclick=SignatureLayout.presetMenu({store,apply,notify,context:()=>
      ({key:plate.key,value:byKey(plate.key),title:named(person)+' · '+plate.label})});
    $('inkJSON').onclick=()=>SignatureLayout.download(selection(),person.id+'-layouts');
    $('inkImport').onclick=()=>$('inkFile').click();
    $('inkFile').onchange=async e=>{
      const file=e.target.files[0],target=person;
      e.target.value='';
      if(!file)return;
      try{
        if(file.size>1048576)throw Error('预设文件过大');
        const rows=decode(await file.text(),new Set(target.plates.map(row=>row.key)));
        if(target!==person)return;
        apply(rows);
        notify('已导入 '+rows.size+' 个版式，核对后请保存');
      }catch(err){notify(err.message);}
    };
    $('inkPNG').onclick=()=>exportImages(false);
    $('inkZip').onclick=()=>exportImages(true);
    document.addEventListener('keydown',e=>{
      if(!person||$('signatures').hidden||e.target.matches('input,select')||document.querySelector('dialog[open]'))return;
      if(!(e.ctrlKey||e.metaKey)||!['z','y'].includes(e.key.toLowerCase()))return;
      e.preventDefault();
      store.travel(scope(),e.key.toLowerCase()==='y'||e.shiftKey);update();
    });
  }
  function show(key,lookup,report,focus){
    search=key;groups=lookup;notify=report;
    if(Array.isArray(focus)){
      const [id,project,scene]=focus,found=people.find(p=>p.id===id);
      if(found){
        person=found;category='';pinned=false;selected.clear();
        plate=found.plates.find(p=>p.project===project&&p.scene===scene)||found.plates[0];
      }
    }
    if(renderer)names();
    else if(!loading){
      $('inkLoading').textContent='正在载入本地笔迹与版式…';
      loading=initialize().then(names).catch(err=>{$('inkLoading').textContent='签名库加载失败 · '+err.message;});
    }
    return 1;
  }
  // The CLI feeds a verified document and consumes one blob at a time.
  function batch(raw){
    const layouts=decode(raw,entries);
    return async (size,tiers,write)=>{
      for(const entry of layouts){
        for(const [name,blob] of await renderBatch([entry],size,tiers))await write(name,blob);
      }
    };
  }
  window.SignatureStudio={show,batch,get ready(){return !!renderer;}};
})();
