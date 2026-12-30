import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'
const root=dirname(dirname(createRequire(import.meta.url).resolve('three')))
if(JSON.parse(readFileSync(join(root,'package.json'))).version!=='0.186.1')throw Error('Use three@0.186.1')
const names=[...new Set(Array.from(readFileSync('vinyl4000.js','utf8').matchAll(/\bT\.(\w+)/g),m=>m[1]))]
await build({stdin:{contents:'export {'+names.join(',')+'} from "three"',resolveDir:process.cwd()},bundle:true,minify:true,format:'iife',globalName:'StudioThree5000',target:'es2020',outfile:'studio-three.min.js',banner:{js:'/*!\n'+readFileSync(join(root,'LICENSE'),'utf8')+'*/'}})
