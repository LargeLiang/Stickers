(() => {
  'use strict';
  if (!window.ARCHIVE) return;
  const {groups, files, guide} = window.ARCHIVE;
  const {appBase,assetBase}=ARCHIVE;
  const management=window.ReleaseReview;
  const $ = id => document.getElementById(id);
  const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const normalize = s => s.toLowerCase().replace(/[\s·_-]+/g, '');
  const bytes = size => {
    const i = size < 1024 ? 0 : Math.min(3, Math.floor(Math.log2(size)/10));
    return Number((size/1024**i).toFixed(i === 3 ? 2 : 1)) + ' ' + ['B','KiB','MiB','GiB'][i];
  };
  const groupById = new Map(groups.map(g => [g.id, g]));
  const extensions = [...new Set(files.map(f => f.type))];
  const categories = [...new Set(groups.map(g => g.category))];
  const isImage = f => ['PNG','SVG','GIF'].includes(f.type);
  // Browsers can ignore download on file: links. Leave the library open for Save As.
  const openOriginal = f => location.protocol === 'file:' && f.type !== 'ZIP';
  const saveLabel = f => openOriginal(f) ? '在新标签页打开原文件，可另存为' : '下载原文件';
  const total = items => bytes(items.reduce((n, f) => n + f.size, 0));
  const byName = new Intl.Collator('zh-CN', {numeric:true});
  const sortType = ['HTML','ZIP','PNG','GIF','SVG'];
  for (const [i, f] of files.entries()) {
    f.index = i;
    f.url = assetBase + f.path.split('/').map(encodeURIComponent).join('/');
    f.name = f.nameZh || f.path.split('/').at(-1);
    f.group = groupById.get(f.groups[0]);
    f.contents = normalize([f.path, f.name, f.aliases, f.subjectId, f.previous, ...(f.members || []), ...(f.previousMembers||[])].join('|'));
    f.search = normalize([f.contents, ...f.groups.flatMap(id => {
      const g = groupById.get(id);
      return [g.title, g.category, g.aliases];
    })].join('|'));
  }
  const defaultOrder = (a, b) => sortType.indexOf(a.type) - sortType.indexOf(b.type)
    || a.path.split('/').length - b.path.split('/').length
    || byName.compare(a.path, b.path);
  for (const [i, g] of groups.entries()) {
    g.index = i;
    g.files = files.filter(f => f.groups.includes(g.id)).sort(defaultOrder);
    g.viewer = g.files.find(f => f.role==='viewer');
    // Both operator editions deliberately share the same local storage location.
    const editor=g.editorId;
    g.options = window.EDITOR_CHOICES?.[editor];
    if (g.options) g.editor = appBase + (editor === 'red' ? 'viewer.html#re-ignition/edit'
      : editor === 'blue' ? 'viewer.html#indigo/edit' : 'generated/viewers/' + editor + '.html#edit');
    // Shared releases link to both groups, without copying the sibling's title or aliases.
    g.search = normalize([g.title, g.subtitle, g.category, g.aliases, ...(g.options?.people || []).flat(),
      ...g.files.map(f => f.contents)].join('|'));
  }

  const savedKey = 'stickers.archive.saved.v1';
  const saved = new Set();
  let view = 'tiles';
  try {
    for (const id of JSON.parse(localStorage.getItem(savedKey) || '[]')) if (groupById.has(id)) saved.add(id);
    if (localStorage.getItem('stickers.archive.view') === 'rows') view = 'rows';
  } catch {}
  let page, category = '', kind = '', current = 0, timer;
  const query = () => normalize($('query').value);
  function notify(message) {
    clearTimeout(timer);
    $('notice').textContent = message;
    $('notice').hidden = false;
    timer = setTimeout(() => $('notice').hidden = true, 2600);
  }
  function star(g) {
    const active = saved.has(g.id);
    const label = (active ? '取消收藏' : '收藏') + g.title;
    return `<button class="icon favorite" data-star="${g.id}" aria-pressed="${active}" title="${label}" aria-label="${label}">${icon('star')}</button>`;
  }
  function toggleSaved(id) {
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    try {
      localStorage.setItem(savedKey, JSON.stringify([...saved]));
      notify(saved.has(id) ? '已加入我的收藏' : '已取消收藏');
    } catch { notify('浏览器未开放本地存储，收藏仅本次有效'); }
    $('savedCount').textContent = saved.size || '';
    if (page === 'saved') render();
    document.querySelectorAll(`[data-star="${id}"]`).forEach(el => {
      const focused = document.activeElement === el;
      const parent = el.parentNode;
      el.outerHTML = star(groupById.get(id));
      if (focused) parent.querySelector('.favorite').focus({preventScroll:true});
    });
  }

  const features = [
    ['falcons', '科隆 2026 · Falcons', '7 枚个人签名 · 4 档材质 · 28 张透明印花'],
    ['red', '重燃测试作战', '危机合约 01 · 28 位干员 · 112 张透明印花'],
    ['nju-pair', '南京大学 · 双人双版', '校徽版与紫金星阙 · 签名 D 和 H · 16 张透明印花'],
    ['jlu-duo', '吉林大学 · 校园双景', '地质宫与清晏双湖 · No1Ta 和 feng · 16 张透明印花'],
  ].filter(([id]) => groupById.get(id)?.viewer);
  function showFeature(delta) {
    current = (current + delta + features.length) % features.length;
    const [id, title, text] = features[current], g = groupById.get(id);
    $('feature').style.setProperty('--tone', g.color);
    $('featureTitle').textContent = title;
    $('featureSummary').textContent = text;
    $('featureViewer').href = g.viewer.url;
    $('featureDetails').dataset.detail = id;
    $('medals').innerHTML = g.images.map(url => `<img src="${url}" alt="">`).join('');
    $('counter').innerHTML = `<b>0${current+1}</b> / 0${features.length}`;
  }
  $('previous').onclick = () => showFeature(-1);
  $('next').onclick = () => showFeature(1);

  function filters(container, items, active, change) {
    const buttons = items.map(([value, label, count]) => {
      const button = document.createElement('button');
      button.setAttribute('aria-pressed', value === active);
      button.textContent = label;
      if (count !== undefined) {
        const n = document.createElement('span');
        n.textContent = count;
        button.append(n);
      }
      button.onclick = () => {
        const i = buttons.indexOf(button);
        change(value);
        render();
        container.children[i].focus({preventScroll:true});
      };
      return button;
    });
    container.replaceChildren(...buttons);
  }

  function card(g) {
    const link = g.viewer
      ? `<a class="quick icon" target="_blank" rel="noopener" href="${g.viewer.url}" title="打开检视器" aria-label="打开${g.title}检视器">${icon('arrow')}</a>`
      : `<button class="quick icon" data-detail="${g.id}" title="查看文件" aria-label="查看${g.title}文件">${icon('folder')}</button>`;
    return `<article class="card" style="--tone:${g.color}">
      <button class="work" data-detail="${g.id}" aria-label="查看${g.title}详情">
        <span class="cover"><img src="${g.images[0]}" loading="lazy" alt=""></span>
        <span class="label">${g.category}</span>
        <span class="caption"><strong>${g.title}</strong><span>${g.subtitle}</span></span>
      </button>
      ${star(g)}${link}
    </article>`;
  }

  function drawCards(key) {
    const bookmarks = page === 'saved';
    const matches = groups.filter(g => (!bookmarks || saved.has(g.id)) && g.search.includes(key));
    const result = matches.filter(g => !category || g.category === category);
    $('summary').hidden = !bookmarks && !key;
    $('summary').innerHTML = `<h2>${bookmarks ? '我的收藏' : '搜索结果'}</h2><span>${result.length} 组作品</span>`
      + (key ? '<a href="#files">在文件清单中查找' + icon('right') + '</a>' : '');
    filters($('categories'), [
      ['', bookmarks ? '全部收藏' : '全部作品', matches.length],
      ...categories.map(name => [name, name])
    ], category, value => category = value);
    for (const id of ['tiles','rows']) $(id).setAttribute('aria-pressed', view === id);
    $('cards').className = view;
    $('cards').innerHTML = result.map(card).join('');
    $('announce').textContent = result.length + ' 组作品';
    return result.length;
  }
  for (const id of ['tiles','rows']) $(id).onclick = () => {
    view = id;
    try { localStorage.setItem('stickers.archive.view', view); } catch {}
    render();
  };

  function fileRow(f) {
    const info = f.members ? `${f.members.length} 项` : f.dimensions || '';
    const html = f.type === 'HTML';
    const previewable = f.members || isImage(f);
    const open = previewable ? `<button data-file="${f.index}"` : `<a href="${f.url}" target="_blank" rel="noopener"`;
    const label = f.members ? '查看包内清单' : isImage(f) ? '预览原图' : '打开文件';
    return `<div class="file">
      ${open} class="filename" title="${label} · ${escape(f.path)}">
        <span class="ext ${escape(f.type)}">${escape(f.type)}</span>
        <span class="name"><b>${escape(f.name)}</b><small>${escape(f.path)}</small></span>
        <span class="meta">${info}</span><span class="size">${bytes(f.size)}</span>${icon(html ? 'arrow' : 'right')}
      </${previewable ? 'button' : 'a'}>
      <a class="icon save" href="${f.url}" download ${openOriginal(f) ? 'target="_blank" rel="noopener"' : ''}
        aria-label="${saveLabel(f)} ${escape(f.name)}" title="${saveLabel(f)}">${icon('save')}</a>
    </div>`;
  }
  let libraryFiles = [];
  function drawFiles(key) {
    const scope = $('scope').value;
    const matches = files.filter(f => (!scope || f.groups.includes(scope)) && f.search.includes(key)
      && (!management || management.matches(f)));
    const sort = $('order').value;
    libraryFiles = matches.filter(f => !kind || f.type === kind).sort((a, b) => {
      if (sort === 'size') return b.size - a.size;
      if (sort === 'name') return byName.compare(a.name, b.name);
      return (a.group?.index ?? groups.length) - (b.group?.index ?? groups.length) || defaultOrder(a, b);
    });
    filters($('kinds'), [['','全部',matches.length], ...extensions.map(t => [t,t,matches.filter(f => f.type === t).length])],
      kind, value => kind = value);
    $('totals').textContent = `${libraryFiles.length} 个文件 · ${total(libraryFiles)}`;
    $('exportList').disabled = !libraryFiles.length;
    $('announce').textContent = $('totals').textContent;
    $('files').innerHTML = libraryFiles.map(fileRow).join('');
    management?.selection(libraryFiles);
    return libraryFiles.length;
  }
  $('scope').add(new Option('全部作品',''));
  for (const g of groups) $('scope').add(new Option(g.title,g.id));
  $('order').onchange = $('scope').onchange = () => render();
  $('exportList').onclick = () => {
    const rows = [['作品','文件名','相对路径','类型','字节数','尺寸','包内文件数','资源 ID','主体','版式','材质','SHA-256']];
    for (const f of libraryFiles) rows.push([f.groups.map(id => groupById.get(id).title).join(' / '),
      f.name, assetBase + f.path, f.type, f.size, f.dimensions || '', f.members?.length || '',
      f.id, f.subject || '', f.scene || '', f.finish || '', f.sha256]);
    const field = value => '"' + String(value).replace(/^(?=\s*[=+@-])/, "'").replaceAll('"','""') + '"';
    const csv = rows.map(row => row.map(field).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.download = ARCHIVE.review.batch + '-files-' + libraryFiles.length + '.csv';
    a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], {type:'text/csv;charset=utf-8'}));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };

  let detailGroup;
  function editorChoices(g) {
    const bar = $('editChoices'), link = bar.querySelector('a');
    const params = new URLSearchParams();
    function select(name, label, choices, first) {
      if (!choices?.length) return;
      const input = document.createElement('select');
      input.setAttribute('aria-label', label);
      input.id = 'choose-' + name;
      for (const [id, title] of choices) input.add(new Option(title,id));
      if (first) input.value = first;
      input.onchange = () => {
        params.set(name,input.value);
        link.href = g.editor + '?' + params;
      };
      input.onchange();
      bar.insertBefore(input,link);
    }
    const {people,scenes,first} = g.options;
    const match = query() && people?.find(pair => pair.some(s => normalize(s).includes(query())));
    select('scene','编辑版式',scenes);
    select('who','编辑签名',people,match?.[0] || first);
    const more=document.createElement('div');
    more.className='compare-actions';
    const compare=document.createElement('button');
    compare.textContent='在签名库对照';
    compare.onclick=()=>{
      const matches=row=>row.editor===g.id && (!params.has('who')||row.subjectId===params.get('who'))
        && (!params.has('scene')||row.scene===params.get('scene'));
      const person=STUDIO_SUBJECTS.find(p=>p.plates.some(matches));
      if(!person)return notify('没有可对照的笔迹');
      const target=person.plates.find(matches);
      resetFilters();
      $('detail').close();
      location.hash=['signatures',person.id,target.project,target.scene].join('/');
    };
    more.append(compare);
    if(management)more.append(management.compare(g));
    bar.after(more);
  }
  function detail(g) {
    detailGroup = g;
    $('detailTitle').textContent = g.title;
    $('intro').style.setProperty('--tone', g.color);
    const viewer = g.viewer ? `<a class="primary" href="${g.viewer.url}" target="_blank" rel="noopener">${icon('cube')}打开检视器</a>` : '';
    const edit = g.editor ? `<a class="secondary edit" href="${g.editor}" target="_blank" rel="noopener">${icon('move')}编辑排版</a>` : '';
    const proof = g.files.find(f => f.path === g.proof);
    const action = proof ? `<button class="${viewer ? 'secondary' : 'primary'}" data-file="${proof.index}">查看对照图</button>` : '';
    $('intro').innerHTML = `<div class="cover"><img src="${g.images[0]}" alt=""></div>
      <div><strong>${g.subtitle}</strong><p>${g.note}</p>
      <div class="buttons">${viewer}${action}${star(g)}</div>
      ${edit ? '<div id="editChoices">'+edit+'</div>' : ''}</div>`;
    if (edit) editorChoices(g);
    else if(management)$('intro').querySelector('.buttons').append(management.compare(g));
    $('assets').innerHTML = `<div class="section-title"><h3>相关文件</h3><span>${g.files.length} 个 · ${total(g.files)}</span>
      <button id="filterGroup">筛选文件${icon('right')}</button></div>` + g.files.map(fileRow).join('');
    $('filterGroup').onclick = () => {
      management?.reset();
      $('scope').value = g.id;
      kind = '';
      $('query').value = '';
      $('detail').close();
      location.hash = 'files';
    };
    $('detail').showModal();
    $('detail').querySelector('.scroll').scrollTop = 0;
  }

  let pictures, index, archive;
  function listMembers() {
    const key = normalize($('within').value);
    const hits = archive.members.map((name,i)=>archive.previousMembers ? archive.previousMembers[i]+'　/　'+name : name)
      .filter(name => normalize(name).includes(key));
    $('match').textContent = `包内文件　${hits.length} / ${archive.members.length}`;
    $('members').innerHTML = hits.map(name => `<li>${escape(name)}</li>`).join('');
    $('members').scrollTop = 0;
  }
  $('within').oninput = listMembers;
  const picture = $('image');
  const stage = $('imageArea');
  picture.onerror = () => { picture.hidden = true; stage.querySelector('p').hidden = false; };
  function resetScale() {
    stage.classList.remove('actual');
    $('scale').setAttribute('aria-pressed', false);
    stage.scrollTo(0,0);
  }
  $('scale').onclick = picture.onclick = () => {
    const actual = stage.classList.toggle('actual');
    $('scale').setAttribute('aria-pressed', actual);
    if (actual) stage.scrollTo((stage.scrollWidth-stage.clientWidth)/2, (stage.scrollHeight-stage.clientHeight)/2);
  };
  $('background').onclick = () => $('background').setAttribute('aria-pressed', stage.classList.toggle('light'));
  function preview(f) {
    const zip = !!f.members;
    $('fileTitle').textContent = f.name;
    $('fileInfo').textContent = [f.type, f.dimensions, bytes(f.size)].filter(Boolean).join(' · ');
    $('download').href = f.url;
    $('download').target = openOriginal(f) ? '_blank' : '_self';
    $('download').rel = 'noopener';
    $('download').setAttribute('aria-label', $('download').title = saveLabel(f));
    $('archive').hidden = !zip;
    stage.hidden = $('scale').hidden = $('background').hidden = zip;
    $('preview').classList.toggle('zip', zip);
    $('browse').hidden = zip || pictures.length < 2;
    if (zip) {
      archive = f;
      const key = query();
      $('within').value = key && [...f.members,...(f.previousMembers||[])].some(name => normalize(name).includes(key)) ? $('query').value : '';
      listMembers();
    } else {
      picture.hidden = false;
      stage.querySelector('p').hidden = true;
      picture.alt = f.name;
      picture.src = f.url;
      resetScale();
      $('browse').querySelector('span').textContent = (index + 1) + ' / ' + pictures.length;
    }
    if (!$('preview').open) $('preview').showModal();
    if (zip) $('within').focus();
  }
  function step(delta) {
    if ($('browse').hidden) return;
    index = (index + delta + pictures.length) % pictures.length;
    preview(pictures[index]);
  }
  $('browse').firstElementChild.onclick = () => step(-1);
  $('browse').lastElementChild.onclick = () => step(1);
  $('preview').onclose = () => picture.removeAttribute('src');
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelector('.dismiss').onclick = () => dialog.close();
    dialog.onclick = e => {
      if (e.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
    };
  }
  document.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.star) toggleSaved(d.star);
    if (d.detail) detail(groupById.get(d.detail));
    if (d.file !== undefined) {
      const f = files[+d.file];
      if (!isImage(f) && !f.members) return;
      pictures = ($('detail').open ? detailGroup.files : libraryFiles).filter(isImage);
      index = pictures.indexOf(f);
      preview(f);
    }
  });

  $('manual').innerHTML = guide;
  for (const [i, h] of $('manual').querySelectorAll('h2').entries()) {
    h.id = 'step-' + (i+1);
    const link = document.createElement('a');
    link.href = '#guide/' + h.id;
    link.textContent = h.textContent;
    $('chapters').append(link);
  }
  for (const table of $('manual').querySelectorAll('table')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'table-wrap';
    table.replaceWith(wrapper);
    wrapper.append(table);
  }
  for (const link of $('manual').querySelectorAll('a')) {
    if (link.getAttribute('href') === 'index.html') link.href = '#works';
    else { link.target = '_blank'; link.rel = 'noopener'; }
  }
  for (const block of $('manual').querySelectorAll('pre')) {
    const copy = document.createElement('button');
    copy.textContent = '复制';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(block.querySelector('code').textContent);
        notify('已复制代码');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(block.querySelector('code'));
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        notify('已选中代码，请手动复制');
      }
    };
    block.prepend(copy);
  }

  function render(focus) {
    const key = query();
    const manual = page === 'guide', inventory = page === 'files', studio = page === 'signatures';
    $('library').hidden = manual || inventory || studio;
    $('signatures').hidden = !studio;
    $('inventory').hidden = !inventory;
    $('guide').hidden = !manual;
    $('feature').hidden = !features.length || page !== 'works' || !!key || !!category;
    if (!$('feature').hidden && !$('medals').children.length) showFeature(0);
    const n = manual ? 1 : studio ? SignatureStudio.show(key,groupById,notify,focus) : inventory ? drawFiles(key) : drawCards(key);
    $('empty').hidden = !!n;
    if (!n) {
      const emptySaved = page === 'saved' && !saved.size;
      $('empty').querySelector('h2').textContent = emptySaved ? '还没有收藏' : '没有匹配的' + (inventory ? '文件' : '作品');
      $('empty').querySelector('p').textContent = emptySaved ? '点作品右上角的星标，即可在这里找到它。' : '试试其他签名、系列名或文件类型。';
      $('empty').querySelector('button').textContent = emptySaved ? '查看全部作品' : '清除筛选';
    }
  }
  function resetFilters() {
    category = kind = $('query').value = $('scope').value = '';
    management?.reset();
  }
  $('empty').querySelector('button').onclick = () => {
    resetFilters();
    if (page === 'saved' && !saved.size) location.hash = 'works';
    else render();
  };
  const pages = {works:'作品库', signatures:'签名库', files:'文件清单', saved:'我的收藏', guide:'制作手册'};
  function route() {
    for (const dlg of document.querySelectorAll('dialog[open]')) dlg.close();
    const [tab, chapter] = location.hash.slice(1).split('/');
    page = Object.hasOwn(pages,tab) ? tab : 'works';
    for (const link of document.querySelectorAll('nav a, #saved')) {
      if (link.hash === '#' + page) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    $('heading').textContent = pages[page];
    document.title = '印花档案 · ' + pages[page];
    if(page==='files' && groupById.has(chapter))$('scope').value=chapter;
    render(page==='signatures' && chapter ? location.hash.slice(1).split('/').slice(1) : undefined);
    if (page === 'guide' && /^step-\d+$/.test(chapter)) $(chapter)?.scrollIntoView();
    else window.scrollTo(0,0);
  }
  for (const link of document.querySelectorAll('.mast a')) link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    resetFilters();
    if (link.hash === location.hash) { e.preventDefault(); route(); }
  });
  $('query').oninput = () => {
    if (page === 'guide') location.hash = 'works';
    else { render(); window.scrollTo(0,0); }
  };
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    if ($('preview').open) {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
      return;
    }
    if (document.querySelector('dialog[open]') || e.target.matches('textarea, input:not(#query)')) return;
    if (e.target === $('query')) {
      if (e.key === 'Enter' && page !== 'files' && page !== 'signatures') {
        $('scope').value = kind = '';
        location.hash = 'files';
        e.target.blur();
      }
      return;
    }
    if (e.key === '/') { e.preventDefault(); $('query').select(); }
  });
  $('stats').textContent = `${groups.length} 组作品　/　${files.length} 个文件　/　${total(files)}`;
  $('savedCount').textContent = saved.size || '';
  window.addEventListener('hashchange', route);
  // A file:// navigation to #files otherwise scrolls past the filters on first load.
  window.addEventListener('load',()=>{
    if(['#files','#guide','#signatures'].includes(location.hash))requestAnimationFrame(()=>window.scrollTo(0,0));
  });
  management?.init(render,notify,bytes);
  route();
  $('fallback').hidden = true;
})();
