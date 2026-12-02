import {build} from 'esbuild';
await build({entryPoints:['src/main.ts'],bundle:true,format:'cjs',platform:'browser',target:'es2020',outfile:'main.js',external:['obsidian','@codemirror/state','@codemirror/view'],legalComments:'eof'});
