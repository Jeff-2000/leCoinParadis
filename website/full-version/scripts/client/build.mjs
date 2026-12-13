import {readdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';const {minify}=createRequire(import.meta.url)('next/dist/compiled/terser');

const directory=new URL('./',import.meta.url);
const check=process.argv.includes('--check');
const scripts=(await readdir(directory)).filter(file=>file.endsWith('.js'));
for(const script of scripts) {
  const source=await readFile(new URL(script,directory),'utf8');
  const output=resolve('public',script);
  const result=await minify(source,{compress:{passes:2},format:{comments:false}});
  const body=result.code+'\n';
  if (check) {
    if (await readFile(output,'utf8')!==body) throw new Error(script+' needs regeneration');
  } else await writeFile(output,body);
}
