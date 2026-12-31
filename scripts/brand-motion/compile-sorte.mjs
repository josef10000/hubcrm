import {readFileSync,writeFileSync} from 'node:fs'
import {pose,petal,cycle} from './sorte.mjs'
const r=x=>+x.toFixed(3)
function track(name,fn){
  return '@keyframes '+name+'{'+Array.from({length:25},(_,i)=>r(i*100/24)+'%{'+fn(i/24)+'}').join('')+'}'
}
const css=track('sorteTurn',t=>{
 const p=pose(Math.min(cycle-.001,t*cycle))
 return 'transform:rotate('+r(p.turn)+'deg) scale('+r(p.size)+')'
})+track('sorteLeaf',t=>{
 const p=petal(t)
 return 'transform:scale('+r(p.scale)+');opacity:'+r(p.opacity)
})
const target=new URL('../../integrations/hub-sorte/app/sorte-motion.css',import.meta.url)
const output='/* Remotion · node scripts/brand-motion/compile-sorte.mjs */\n'+css+'\n'
if (process.argv.includes('--check')) {
 if(readFileSync(target,'utf8')!==output)throw Error('Recompile a abertura do Sorte')
} else writeFileSync(target,output)
