// Editing UI for all editions. The overlay is DOM-only and never enters a PNG.
(() => {
  'use strict';
  const {initial,normalize,encode,decode} = StickerPresets;
  const byId = id => document.getElementById(id);
  function download(entries,name) {
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([encode(entries)],{type:'application/json'}));
    link.download=name+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  // Preset names are per layout. Reading a JSON file stages changes, never saves them.
  function presetMenu({store,context,apply,notify}) {
    const dlg=document.createElement('dialog');
    dlg.className='preset-dialog';
    dlg.setAttribute('aria-labelledby','presetHeading');
    dlg.innerHTML=`<div class="dlgHead"><h2 id="presetHeading">排版预设</h2>
      <button class="dismiss" title="关闭" aria-label="关闭">×</button></div>
      <p id="presetTarget"></p>
      <div class="preset-row"><select id="presetList" aria-label="选择预设"></select>
        <button id="presetApply">应用</button><button id="presetRemove">删除</button></div>
      <div class="preset-row"><input id="presetName" placeholder="为当前排版命名" maxlength="32" aria-label="预设名称">
        <button id="presetAdd">存为预设</button></div>
      <div class="preset-row"><button id="presetRead">导入 JSON</button>
        <input id="presetFile" type="file" accept="application/json,.json" hidden>
        <button id="presetWrite">导出当前</button></div>
      <p>预设按签名和版式分别保存。导入或应用后先预览，点击保存才会替换本机排版。</p>
      <p id="presetInfo" role="status"></p>`;
    document.body.append(dlg);
    const list=byId('presetList'), name=byId('presetName'), info=byId('presetInfo'), file=byId('presetFile');
    let item;
    const remove=byId('presetRemove');
    const sync=()=>{
      remove.disabled=!list.value;
      remove.textContent='删除';
      name.value=list.value;
    };
    const show=(selected='')=>{
      list.replaceChildren(new Option('推荐排版',''));
      for(const title of store.presets(item.key).keys())list.add(new Option(title,title));
      list.value=selected;
      sync();
    };
    list.onchange=sync;
    const guard=fn=>async()=>{
      info.textContent='';
      try { await fn(); } catch(err) { info.textContent=err.message; }
    };
    byId('presetAdd').onclick=guard(()=>{
      if(store.presets(item.key).has(name.value.trim()))throw Error('已有同名预设，请换一个名称');
      show(store.remember(item.key,name.value,item.value));
      info.textContent='当前预设已保存到本机';
    });
    remove.onclick=guard(()=>{
      if(remove.textContent==='删除'){remove.textContent='确认删除';return;}
      store.remember(item.key,list.value,null);
      show();
      info.textContent='已移除该预设，当前排版保持不变';
    });
    byId('presetApply').onclick=guard(()=>{
      const value=list.value?store.presets(item.key).get(list.value):initial;
      if(!value)throw Error('预设已变更，请重新打开');
      apply(new Map([[item.key,value]]));
      dlg.close();
    });
    byId('presetWrite').onclick=guard(()=>download([[item.key,item.value]],'sticker-layout'));
    byId('presetRead').onclick=()=>file.click();
    file.onchange=guard(async()=>{
      const chosen=file.files[0],target=item;
      file.value='';
      if(!chosen)return;
      if(chosen.size>1048576)throw Error('预设文件过大');
      const entries=decode(await chosen.text(),new Set([target.key]));
      if(item!==target || !dlg.open || context().key!==target.key)return;
      apply(entries);
      dlg.close();
      notify('已导入预设，检查后请保存');
    });
    dlg.querySelector('.dismiss').onclick=()=>dlg.close();
    return ()=>{
      item=context();
      byId('presetTarget').textContent=item.title;
      info.textContent='';
      show();
      dlg.showModal();
    };
  }
  function create({getContext,onChange,onMode,notify}) {
    const toggle=byId('layoutToggle'),controls=byId('layoutControls');
    const model=document.querySelector('.model');
    const box=document.createElement('div');
    box.className='ink-frame';
    box.innerHTML=`<button data-handle="turn" aria-label="旋转签名" title="拖动旋转 · 左右键微调">↻</button>
      <button data-handle="size" aria-label="缩放签名" title="拖动缩放 · 左右键微调">↘</button>`;
    model.append(box);
    const axes=[['x','X','水平','向左','向右',300],['y','Y','垂直','向上','向下',300],
      ['rotation','Rotation','旋转','逆时针','顺时针',45]];
    controls.innerHTML=axes.map(([key,id,label,minus,plus,max])=>`<div class="layout-axis">
      <label for="layout${id}"><b>${max===45?'°':id}</b>${label}${max===45?'角度':'偏移'}</label>
      <button type="button" id="layout${id}Minus" aria-label="${minus} 1">−</button>
      <input id="layout${id}" type="number" min="-${max}" max="${max}" step="1" value="0" autocomplete="off">
      <button type="button" id="layout${id}Plus" aria-label="${plus} 1">+</button></div>`).join('')+
      `<div class="layout-tools"><button id="layoutUndo" title="撤销 Ctrl+Z">撤销</button>
        <button id="layoutRedo" title="重做 Ctrl+Y">重做</button>
        <button id="layoutSnap" aria-pressed="false" title="拖动靠近推荐位置或画板中心时吸附，按住 Alt 可临时关闭">吸附</button>
        <button id="layoutLock" aria-pressed="false" title="锁定当前签名与版式">锁定</button>
        <button id="layoutPresets">预设</button></div>
      <div id="layoutWarning" role="status" hidden>笔迹接近画板边缘，导出可能被裁切</div>
      <div class="layout-actions">
        <span id="layoutStatus" role="status"></span>
        <button type="button" id="layoutReset" title="复位位置、角度和大小">复位</button>
        <button type="button" id="layoutSave" title="保存当前签名的排版">保存</button>
      </div>`;
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','签名排版');
    controls.hidden=true;
    toggle.setAttribute('aria-controls',controls.id);
    const status=byId('layoutStatus'),reset=byId('layoutReset'),save=byId('layoutSave');
    const undo=byId('layoutUndo'),redo=byId('layoutRedo'),lock=byId('layoutLock');
    const snap=byId('layoutSnap'),warning=byId('layoutWarning');
    const store=StickerPresets.create(()=>{update();onChange();});
    let active=false, token=null;
    const current=()=>{const {key,scale}=getContext();return store.get(key,scale);};
    function frame(context,value){
      const {cx,cy,width,height}=StickerPrint.geometry(context.art,context.id,value);
      const x=cx+value.x,y=cy+value.y,angle=value.rotation*Math.PI/180;
      const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
      const near=Math.abs(x-500)+(width*c+height*s)/2>478 || Math.abs(y-500)+(width*s+height*c)/2>478;
      Object.assign(box.style,{left:x/10+'%',top:y/10+'%',width:(width+34)/10+'%',height:(height+34)/10+'%',
        transform:`translate(-50%,-50%) rotate(${value.rotation}deg)`});
      box.classList.toggle('unsafe',near);
      warning.hidden=!near;
    }
    function update(){
      const context=getContext(),{key,disabled}=context;
      toggle.disabled=!!disabled;
      toggle.title=disabled?'当前款式没有签名':'调整位置、大小和旋转';
      const locked=store.locks.has(key);
      byId('signatureSize').disabled=disabled||locked;
      if(disabled){mode(false);return;}
      const value=current(),dirty=store.dirty(key),history=store.history(key);
      for(const [axis,id,,,,max] of axes){
        const field=byId('layout'+id),n=value[axis];
        if(field.value!==String(n))field.value=String(n);
        field.disabled=locked;
        byId('layout'+id+'Minus').disabled=locked||n<=-max;
        byId('layout'+id+'Plus').disabled=locked||n>=max;
      }
      lock.setAttribute('aria-pressed',locked);
      lock.textContent=locked?'解锁':'锁定';
      model.classList.toggle('locked',locked);
      reset.disabled=locked || Object.keys(initial).every(k=>initial[k]===value[k]);
      save.disabled=!dirty && (store.has(key)||value.scale===1);
      undo.disabled=locked||!history.past.length;
      redo.disabled=locked||!history.future.length;
      status.textContent=store.unavailable?(dirty?'仅本页 · 未保存':'本机存储不可用')
        :dirty?'尚未保存':store.has(key)?'已保存到本机':value.scale===1?'默认排版':'沿用当前大小';
      status.toggleAttribute('data-warning',dirty||store.unavailable);
      if(active)frame(context,value);
    }
    function mode(next){
      if(next===active)return;
      active=next;token=null;
      controls.hidden=!active;
      toggle.setAttribute('aria-pressed',String(active));
      onMode(active);
      if(active)update();
    }
    function apply(entries){
      const {key,scale}=getContext();
      if(store.apply(key,entries,{token,scale})){update();onChange();}
    }
    function edit(changes){
      const {key,disabled}=getContext();
      if(!disabled&&!store.locks.has(key))apply([[key,normalize({...current(),...changes})]]);
    }
    function set(x,y,drag=false){
      if(!active||!Number.isFinite(x)||!Number.isFinite(y))return;
      delete model.dataset.snapX;delete model.dataset.snapY;
      if(drag&&snap.getAttribute('aria-pressed')==='true'){
        const {art,id}=getContext(),{cx,cy}=StickerPrint.geometry(art,id,current());
        const align=(n,center,axis)=>{
          const target=Math.abs(n)<=6?0:Math.abs(center+n-500)<=6?500-center:null;
          if(target===null)return n;
          model.dataset['snap'+axis]='';
          model.style.setProperty('--snap-'+axis,(center+target)/10+'%');
          return target;
        };
        x=align(x,cx,'X');y=align(y,cy,'Y');
      }
      edit({x,y});
    }
    const setScale=scale=>{if(Number.isFinite(scale))edit({scale});};
    const setRotation=rotation=>{if(Number.isFinite(rotation))edit({rotation});};
    const begin=()=>{token={};},end=()=>{
      token=null;
      delete model.dataset.snapX;delete model.dataset.snapY;
    };
    const travel=forward=>{
      const {key}=getContext();
      if(!store.locks.has(key)&&store.travel(key,forward)){update();onChange();}
    };
    toggle.onclick=()=>{update();if(!toggle.disabled)mode(!active);};
    for(const [axis,id] of axes){
      const field=byId('layout'+id);
      const step=delta=>edit({[axis]:current()[axis]+delta});
      byId('layout'+id+'Minus').onclick=()=>step(-1);
      byId('layout'+id+'Plus').onclick=()=>step(1);
      field.oninput=()=>{
        if(Number.isFinite(field.valueAsNumber))edit({[axis]:field.valueAsNumber});
      };
      field.onblur=update;
      field.onkeydown=e=>{if(e.key==='Enter')field.blur();};
    }
    box.onkeydown=e=>{
      if(!e.key.startsWith('Arrow'))return;
      const delta=(e.key==='ArrowUp'||e.key==='ArrowRight'?1:-1)*(e.shiftKey?5:1);
      e.preventDefault();e.stopPropagation();
      if(e.target.dataset.handle==='size')setScale(current().scale+delta/100);
      else setRotation(current().rotation+delta);
    };
    document.addEventListener('keydown',e=>{
      if(!active||!(e.ctrlKey||e.metaKey)||e.altKey||document.querySelector('dialog[open]')||
         e.target.matches('input:not([type=range]),textarea,select'))return;
      const key=e.key.toLowerCase();
      if(key==='z'||key==='y'){e.preventDefault();travel(key==='y'||e.shiftKey);}
    });
    undo.onclick=()=>travel(false);
    redo.onclick=()=>travel(true);
    snap.onclick=()=>snap.setAttribute('aria-pressed',snap.getAttribute('aria-pressed')!=='true');
    lock.onclick=()=>{
      const {key}=getContext();
      if(store.locks.has(key))store.locks.delete(key);else store.locks.add(key);
      update();
    };
    byId('layoutPresets').onclick=presetMenu({store,apply,notify,context:()=>{
      const {key,title}=getContext();
      return {key,title,value:current()};
    }});
    reset.onclick=()=>edit(initial);
    save.onclick=()=>{
      const {key,scale,disabled}=getContext();
      if(disabled||save.disabled)return;
      const ok=store.save([key],scale);
      update();
      notify(ok?'当前签名排版已保存':'无法保存到本机，调整仍在当前页面');
    };
    function receive(raw){
      const {key,disabled}=getContext();
      if(disabled||!active)return;
      try{
        const value=JSON.parse(raw);
        const [project,scene,subjectId]=JSON.parse(key);
        const rows=decode(JSON.stringify({schemaVersion:1,layouts:[{...value,project,scene,subjectId}]}),new Set([key]));
        if(store.apply(key,rows)){update();onChange();notify('已带入签名库草稿，核对后请保存');}
      }catch{notify('无法读取传入的排版，已保留本机记录');}
    }
    return {update,get:store.get,has:store.has,snapshot:store.snapshot,set,setScale,setRotation,begin,end,receive,
      exit:()=>mode(false),get active(){return active;},get locked(){return store.locks.has(getContext().key);}};
  }
  window.SignatureLayout={create,presetMenu,download};
})();
