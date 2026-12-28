// Only the page builders package controls. Batch plate renderers do not load browser preferences.
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8').replaceAll('\r\n','\n').trim();
export function standalone(page,{project,art,controls,css=''}) {
  if(project)page=page.replace('data-project="operators"','data-project="'+project+'"');
  page=page.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,path)=>
    '<style>\n'+read(path)+(path.endsWith('/layout.css')?'\n'+css:'')+'\n</style>');
  if(art) {
    const script=[art,read('src/core/zip.js'),read('src/core/presets.js'),
      read('src/viewer/layout.js'),controls||read('src/viewer/app.js')].join('\n');
    page=page.replace(/<script src="src\/core\/print\.js">[\s\S]+?<\/body>/,()=>'<script>\n'+script+'\n</script></body>');
  } else {
    page=page.replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>');
  }
  if(/<script src=|<link rel="stylesheet"/.test(page) || !page.includes('id="layoutControls"') ||
     !page.includes('SignatureLayout.create(') || !page.includes('data-project="'+project+'"'))
    throw Error('Incomplete viewer: '+project);
  for(const [,script] of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(script,{filename:project});
  return page+'\n';
}
