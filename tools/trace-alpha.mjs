// Use the ordinary personal tracing pipeline with ink coverage from an RGBA source.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {personalFiles} from './personal.mjs';

const [, , input, id] = process.argv;
if (!input || !id) throw Error('Usage: node tools/trace-alpha.mjs signature.png ID');
const source = resolve(input);
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const {root} = personalFiles(id);
const [width, height] = execFileSync('ffprobe', [
  '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
  '-of', 'csv=p=0', source
], {encoding:'utf8'}).trim().split(',').map(Number);
const rgba = execFileSync('ffmpeg', [
  '-loglevel', 'error', '-i', source, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-frames:v', '1', '-'
], {maxBuffer: width*height*4+65536});
if (rgba.length !== width*height*4) throw Error('Unexpected image dimensions.');

// The coordinate tracer uses darkness on white. Keep fractional coverage along the pen edges.
const mask = Buffer.alloc(width*height);
for (let i = 0, j = 0; i < rgba.length; i += 4, j++) {
  const luminance = .299*rgba[i] + .587*rgba[i+1] + .114*rgba[i+2];
  mask[j] = 255 - Math.round((255-luminance)*rgba[i+3]/255);
}
fs.mkdirSync(root,{recursive:true});
const file = root+'.mask-'+process.pid+'.pgm';
const header = Buffer.from('P5\n'+width+' '+height+'\n255\n');
fs.writeFileSync(file,Buffer.concat([header,mask]),{flag:'wx'});
try {
  execFileSync(process.execPath, ['tools/trace.mjs',file,'personal',id],{stdio:'inherit'});
} finally {
  fs.unlinkSync(file);
}
