import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const lock=JSON.parse(await readFile('package-lock.json','utf8'));
const sections=[];
for(const [path,pkg] of Object.entries(lock.packages??{})){
 if(!path.startsWith('node_modules/')||pkg.dev===true||pkg.optional===true)continue;
 const dir=path;
 const names=(await readdir(dir)).filter(n=>/^(licen[cs]e|copying|notice)(\.|$)/i.test(n));
 if(!names.length)throw Error('Missing license file: '+path);
 const texts=await Promise.all(names.map(async n=>n+'\n'+await readFile(join(dir,n),'utf8')));
 sections.push(path.replace(/^node_modules\//,'')+' @ '+pkg.version+'\n'+texts.join('\n\n'));
}
await writeFile('THIRD_PARTY_LICENSES.txt','MOMOTASK bundled dependency notices\n\n'+sections.join('\n\n---\n\n')+'\n');
