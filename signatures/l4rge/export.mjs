// Export compact paths without any dependence on installed fonts.
import {folderFor,plan,save} from '../../tools/outputs.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../..',import.meta.url)));
globalThis.window=globalThis;
await import('./ink.js');
await import('./pen.js');
await import('./preset.js');
const out=folderFor('l4rge');
for(const [i,{d,w,h,rule='evenodd'}] of INK.entries()){
  if(process.argv[2] && ROSTER[i].style!==process.argv[2])continue;
  const pad=i===0?Math.round(w*.026):28;
  const dims=[-pad,-pad,w+pad*2,h+pad*2].join(' ');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(w+pad*2)+'" height="'+(h+pad*2)+'" viewBox="'+dims+'" role="img" aria-label="L4rGE">\n'+
    '  <title>'+ROSTER[i].name+'</title>\n'+
    '  <path fill="#000000" fill-rule="'+rule+'" d="'+d.trim().replace(/\s+/g,' ')+'"/>\n</svg>\n';
  save(out,'ink/'+plan.variants[ROSTER[i].style]+'-outline.svg',svg);
  if(i===0){
    const line='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="'+Math.round(1200*(h+2*pad)/(w+2*pad))+'" viewBox="'+dims+'">\n'+
      '  <title>L4rGE · 单线笔迹</title>\n'+
      '  <path fill="none" stroke="#000" stroke-width="76" stroke-linejoin="round" stroke-linecap="round" d="'+L4pen.center+'"/>\n</svg>\n';
    save(out,'ink/linked-skeleton.svg',line);
  }
}
