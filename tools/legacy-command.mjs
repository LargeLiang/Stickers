import {relative} from 'node:path';
import {fileURLToPath} from 'node:url';

// Keep the original arguments and exit status. Builders check argv[1] before publishing.
export async function forward(entry,target){
  if(!process.argv[1] || relative(process.argv[1],fileURLToPath(entry)))return;
  const command=new URL(target,entry);
  process.argv[1]=fileURLToPath(command);
  await import(command);
}
