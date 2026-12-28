// The file:// panel is read-only. Selections contain IDs and the exact Manifest digest.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {review,files}=ARCHIVE;
  const {reports,verification:report,baseline}=review;
  const live=review.version==='released';
  const scenes={'re-ignition':'重燃',indigo:'浸蓝',falcons:'Falcons',faze:'FaZe',
    'jlu-palace':'地质宫','jlu-lakes':'清晏双湖','jlu-feather':'清湖飞羽',
    'nju-tower-solo':'紫金星阙 · 单人','nju-tower-pair':'紫金星阙 · 双人','nju-crest':'南京校徽',
    double:'双排',triple:'三排'};
  const finishes={paper:'普通',foil:'金属箔',glitter:'闪粉',holo:'全息',gold:'金色'};
  const active=new Set(), filters=new Map();
  const matches=f=>[...filters].every(([key,field])=>!field.value||field.value===f[key]);
  const reset=()=>{for(const field of filters.values())field.value='';};
  function compare(group){
    const button=document.createElement('button');
    button.className='version-compare';
    button.textContent='版本对照';
    button.onclick=()=>{
      const summary=$('releaseGroup');
      const [old,next]=review.comparisons[group.id];
      const describe=document.createElement('p');
      describe.textContent=`${group.title} · ${old.count} → ${next.count} 个文件，包内 ${old.entries} → ${next.entries} 项`;
      summary.replaceChildren(describe);
      if(!live){
        const link=document.createElement('a');
        link.href=ARCHIVE.appBase+'index.html#files/'+group.id;
        link.textContent='查看正式清单';
        summary.append(link);
      }
      summary.hidden=false;
      $('releaseCompare').showModal();
    };
    return button;
  }
  function choose(){
    $('releaseOrder').disabled=!active.size;
    $('releaseOrder').textContent=active.size?'导出选单 · '+active.size:'导出选单';
    $('releaseClear').disabled=!active.size;
  }
  function selection(list){
    for(const [i,cell] of [...$('files').children].entries()){
      const row=list[i],check=document.createElement('input');
      check.type='checkbox';check.checked=active.has(row.id);
      check.setAttribute('aria-label','选取 '+row.name);
      check.onchange=()=>{if(check.checked)active.add(row.id);else active.delete(row.id);choose();};
      cell.prepend(check);
    }
    $('releaseAll').disabled=!list.length;
    $('releaseAll').onclick=()=>{
      for(const row of list)active.add(row.id);
      for(const input of $('files').querySelectorAll('input'))input.checked=true;
      choose();
    };
    choose();
  }
  function init(render,notify,bytes){
    const bar=document.createElement('div');
    bar.className='release-context';
    bar.innerHTML=`<strong>${live?'已发布':'待验收'} <small></small></strong><span>${report.units} 个发布单元</span>
      <button id="releaseDiff">版本对照</button><a href="releases/manifest.json" download>下载根清单</a>`;
    bar.querySelector('small').textContent=review.batch+' · v'+report.version;
    if(!live){
      const link=document.createElement('a');
      link.href=ARCHIVE.appBase+'index.html#files';
      link.textContent='返回正式版';
      bar.append(link);
      $('heading').after(bar);
    }
    const summary=document.createElement('div');
    summary.id='releaseSummary';
    summary.innerHTML=`<div><b></b><span>资源总容量</span></div><div><b></b><span>独立 PNG</span></div>
      <div><b></b><span>ZIP 条目</span></div><div><b></b><span>异常项</span></div>
      <div><span>索引校验时间</span><time></time></div>`;
    const metrics=[bytes(report.bytes),report.imageCount,report.entries,
      report.issues.length+(report.unmapped||0)+(report.unexplained||0)+report.conflicts+report.missingReferences];
    summary.querySelectorAll('b').forEach((el,i)=>el.textContent=metrics[i]);
    const time=summary.querySelector('time');
    time.textContent=new Date(report.checked).toLocaleString('zh-CN',{hour12:false});
    time.dateTime=report.checked;
    const sub=document.createElement('div');
    sub.className='review-filters';
    for(const [key,name,options] of [['subject','签名或队徽'],['scene','版式',scenes],['finish','材质',finishes],
        ['dimensions','尺寸']]){
      const field=document.createElement('select');
      filters.set(key,field);
      field.setAttribute('aria-label','按'+name+'筛选');
      field.add(new Option('全部'+name,''));
      const values=new Set(files.map(f=>f[key]).filter(Boolean));
      for(const value of [...values].sort((a,b)=>a.localeCompare(b,'zh-CN',{numeric:true})))
        field.add(new Option(options?.[value]||value,value));
      field.onchange=render;
      sub.append(field);
    }
    const clear=document.createElement('button');clear.textContent='清除筛选';
    clear.onclick=()=>{reset();$('query').value='';$('scope').value='';$('kinds').firstChild.click();};
    sub.append(clear);
    $('inventory').prepend(summary);
    if(live)summary.before(bar);
    $('files').before(sub);
    {
      const actions=document.createElement('div');
      actions.className='release-actions';
      actions.innerHTML=`<span>勾选资源可跨筛选条件组合打包</span><button id="releaseAll">全选筛选结果</button>
        <button id="releaseClear">清空选单</button><button id="releaseOrder">导出选单</button>`;
      $('files').before(actions);
      $('releaseClear').onclick=()=>{active.clear();render();};
      $('releaseOrder').onclick=()=>{
        const order={schemaVersion:1,releaseId:review.batch,manifestSha256:report.manifestSha256,assets:[...active]};
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([JSON.stringify(order,null,2)],{type:'application/json'}));
        a.download=review.batch+'-selection.json';a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        notify('选单已导出。使用 tools/releases.py deliver 在本机打包');
      };
    }
    const dlg=document.createElement('dialog');
    dlg.id='releaseCompare';
    dlg.setAttribute('aria-label','版本对照');
    dlg.innerHTML=`<div class="dialog-head"><h2>版本对照</h2><button class="icon" aria-label="关闭">×</button></div>
      <div class="release-body"><div id="releaseGroup" hidden></div>
      <p>${live?'按迁移前记录与当前发布清单核对。旧目录与历史副本已清理。':
        '候选版与正式版独立存放。下表显示本批次验收结果。'}</p>
      <table><thead><tr><th>对照项</th><th>${live?'迁移前':'已发布'}</th><th>${live?'已发布':'待验收'}</th></tr></thead><tbody>
      <tr><td>文件数</td><td>${baseline.count}</td><td>${report.assets}</td></tr>
      <tr><td>文件容量</td><td>${bytes(baseline.bytes)}</td><td>${bytes(report.bytes)}</td></tr>
      <tr><td>包内条目</td><td>${baseline.entries}</td><td>${report.entries}</td></tr>
      </tbody></table>
      ${live?`<p>从 ZIP 提取了 ${report.recovered} 张原图，保留 ${report.imageCount} 张独立 PNG。重打包只更改路径和封装，逐项比对了原始内容。</p>`:
        `<p>本次有 ${report.changes.length} 项内容变化，详见校验报告。</p>`}
      <h3>校验结果</h3>
      <ul>${live?`<li>未映射 ${report.unmapped} · 未解释差异 ${report.unexplained}</li>`:''}
      <li>路径冲突 ${report.conflicts} · 重复内容 ${report.duplicates} · 失效引用 ${report.missingReferences}</li>
      <li>缺档和包内外不一致 ${report.issues.length}</li></ul>
      ${live?`<a download href="${reports}migration-map.csv">迁移映射 · ${report.mappingRows} 条</a>`:''}
      <a download href="${reports}verification.json">校验报告</a>
      <a download href="releases/manifest.json">根清单</a>
      </div>`;
    document.body.append(dlg);
    $('releaseDiff').onclick=()=>{$('releaseGroup').hidden=true;dlg.showModal();};
    dlg.querySelector('button').onclick=()=>dlg.close();
  }
  window.ReleaseReview={init,matches,selection,reset,compare};
})();
