// One format for the viewer, catalog and the offline batch renderer.
// A key is a JSON tuple. Existing v1 records without rotation are still valid.
(() => {
  'use strict';
  const prefix = 'sticker.layout.v1.', names = 'sticker.presets.v1.';
  const initial = Object.freeze({x:0, y:0, scale:1, rotation:0});
  const keyOf = (project, scene, id) => JSON.stringify([project,scene,id]);
  const same = (a,b) => a === b || (!!a && !!b && Object.keys(initial).every(k => a[k] === b[k]));
  const range = (value,min,max) => Math.min(max, Math.max(min, Math.round(value))) || 0;
  const normalize = value => Object.freeze({
    x:range(value.x,-300,300), y:range(value.y,-300,300),
    scale:range((value.scale+Number.EPSILON)*100,75,115)/100,
    rotation:range(value.rotation ?? 0,-45,45)
  });
  function checked(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)
        || Object.keys(value).some(k => !Object.hasOwn(initial,k))) throw Error('排版字段不正确');
    const v = {...initial,...value};
    if (!['x','y','scale'].every(k => Object.hasOwn(value,k)) ||
        !Object.values(v).every(Number.isFinite) || !same(v,normalize(v)))
      throw Error('排版数据超出范围或精度不正确');
    return normalize(v);
  }
  function label(name) {
    if (typeof name !== 'string' || !name.trim() || name.length > 32 || /[\u0000-\u001f]/.test(name))
      throw Error('预设名称需为 1 至 32 个字符');
    return name.trim();
  }
  function encode(entries) {
    return JSON.stringify({schemaVersion:1, layouts:Array.from(entries,([key,value]) => {
      const [project,scene,subjectId] = JSON.parse(key);
      return {project,scene,subjectId,...checked(value)};
    })},null,2)+'\n';
  }
  // Validate the complete file before staging a single change.
  function decode(raw, allowed) {
    if (typeof raw !== 'string' || raw.length > 1048576) throw Error('预设文件过大');
    let doc;
    try { doc = JSON.parse(raw.replace(/^\uFEFF/,'')); } catch { throw Error('无法解析 JSON 文件'); }
    if (doc?.schemaVersion !== 1 || !Array.isArray(doc.layouts) || !doc.layouts.length ||
        doc.layouts.length > 2000) throw Error('不支持的预设版本或空清单');
    const entries = new Map();
    for (const row of doc.layouts) {
      if (!row || typeof row !== 'object') throw Error('预设条目不正确');
      const {project,scene,subjectId,...value} = row;
      const key = keyOf(project,scene,subjectId);
      if (!allowed.has(key)) throw Error('含当前页面不支持的版式或签名，请在签名库导入');
      if (entries.has(key)) throw Error('同一版式和签名出现多次');
      entries.set(key,checked(value));
    }
    return entries;
  }

  function create(onExternal = () => {}) {
    const saved = new Map(), drafts = new Map(), locks = new Set();
    const histories = new Map();
    let unavailable = false;
    function reload() {
      try {
        const store = window.localStorage, next = new Map();
        for (let i = 0; i < store.length; ++i) {
          const name = store.key(i);
          if (!name?.startsWith(prefix)) continue;
          try { next.set(name.slice(prefix.length),checked(JSON.parse(store.getItem(name)))); }
          catch { /* Invalid records are isolated by key. */ }
        }
        saved.clear();
        for (const [key,value] of next) saved.set(key,value);
        unavailable = false;
      } catch { unavailable = true; }
    }
    reload();
    const changed = event => {
      if (event.key && !event.key.startsWith(prefix) && !event.key.startsWith(names)) return;
      reload();
      onExternal();
    };
    window.addEventListener('storage',changed);
    const history = scope => {
      if (!histories.has(scope)) histories.set(scope,{past:[],future:[]});
      return histories.get(scope);
    };
    const get = (key,scale=1) => drafts.get(key) || saved.get(key) ||
      (scale === 1 ? initial : normalize({...initial,scale}));
    const has = key => drafts.has(key) || saved.has(key);
    function stage(key,value) {
      if (same(saved.get(key),value)) drafts.delete(key);
      else drafts.set(key,value);
    }
    // Consecutive pointer events share a token. A drag or multi-selection is one step.
    function apply(scope, entries, {token,scale=1}={}) {
      const rows = Array.from(entries,([key,value])=>[key,checked(value)]);
      if (rows.some(([key])=>locks.has(key))) throw Error('请先解锁选中的排版');
      const h = history(scope);
      const last = h.past.at(-1);
      const step = token && last?.token===token ? last : {token,before:new Map(),after:new Map(),implicit:new Set()};
      let modified=false;
      for (const [key,value] of rows) {
        const previous = get(key,scale);
        if (same(previous,value)) continue;
        if (!step.before.has(key)) {
          step.before.set(key,previous);
          if (!has(key)) step.implicit.add(key);
        }
        step.after.set(key,value);
        stage(key,value);
        modified=true;
      }
      if (modified) {
        if (step!==last) h.past.push(step);
        if (h.past.length>100) h.past.shift();
        h.future.length=0;
      }
      return modified;
    }
    function travel(scope, redo=false) {
      const {past,future} = history(scope);
      const from = redo ? future : past, to = redo ? past : future;
      const step = from.at(-1);
      if (!step) return false;
      if ([...step.before.keys()].some(k=>locks.has(k))) throw Error('请先解锁选中的排版');
      for (const [key,value] of (redo ? step.after : step.before)) {
        if (!redo && step.implicit.has(key) && !saved.has(key)) drafts.delete(key);
        else stage(key,value);
      }
      to.push(from.pop());
      return true;
    }
    // A failed group save keeps all drafts and restores the earlier persisted values.
    function save(keys, scale=1) {
      const values = Array.from(new Set(keys),key=>[key,get(key,scale)]);
      const written = [];
      try {
        const store=window.localStorage;
        for (const [key,value] of values) {
          const old=store.getItem(prefix+key);
          store.setItem(prefix+key,JSON.stringify(value));
          written.push([prefix+key,old]);
        }
        for (const [key,value] of values) { saved.set(key,value); drafts.delete(key); }
        unavailable=false;
        return true;
      } catch {
        for (const [name,old] of written.reverse()) {
          try { if (old===null) localStorage.removeItem(name); else localStorage.setItem(name,old); }
          catch { /* Keep the in-memory draft even if the storage permission changed. */ }
        }
        for (const [key,value] of values) drafts.set(key,value);
        unavailable=true;
        return false;
      }
    }
    function presets(key) {
      const list = new Map();
      try {
        for (const [name,value] of JSON.parse(localStorage.getItem(names+key)||'[]'))
          list.set(label(name),checked(value));
      } catch { /* Defaults are always available. */ }
      return list;
    }
    function remember(key,name,value) {
      const list=presets(key), title=label(name);
      if (value) list.set(title,checked(value));
      else list.delete(title);
      try { localStorage.setItem(names+key,JSON.stringify([...list])); }
      catch { throw Error('无法写入预设，请导出 JSON 留存'); }
      return title;
    }
    function snapshot() {
      const copy=new Map([...saved,...drafts]);
      const read=key=>copy.get(key)||initial;
      read.has=key=>copy.has(key);
      return read;
    }
    return {get,has,history,apply,travel,save,presets,remember,snapshot,locks,
      dirty:key=>drafts.has(key),get unavailable(){return unavailable;},
      dispose:()=>window.removeEventListener('storage',changed)};
  }
  window.StickerPresets = {initial,keyOf,normalize,encode,decode,create};
})();
