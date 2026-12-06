import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
const notices=await readFile('THIRD_PARTY_LICENSES.txt','utf8');
await build({entryPoints:['src/main.ts'],bundle:true,format:'cjs',platform:'browser',target:'es2020',outfile:'main.js',external:['obsidian','@codemirror/state','@codemirror/view'],legalComments:'eof',banner:{js:'/*!\n'+notices.replaceAll('*/','* /')+'\n*/'}});
