import React from 'react'
import {AbsoluteFill,useCurrentFrame} from 'remotion'
import {backdrop,cycle,leaf,petal,pose} from './sorte.mjs'
export function Sorte(){
 const frame=useCurrentFrame(),p=pose(frame)
 return <AbsoluteFill style={{background:backdrop,justifyContent:'center',alignItems:'center',color:'#fff',font:'800 36px Arial',letterSpacing:-1.8}}>
 <svg width="114" height="114" viewBox="0 0 40 40" fill="#b5f587" style={{transform:'rotate('+p.turn+'deg) scale('+p.size+')',overflow:'visible'}}>
 {[0,1,2,3].map(i=>{
 const step=petal(((frame/cycle+1-i/8)%1))
 return <g key={i} transform={'rotate('+90*i+' 20 20)'}><path d={leaf} opacity={step.opacity} transform={'translate(18 18) scale('+step.scale+') translate(-18 -18)'}/></g>
 })}
 </svg>
 <div style={{marginTop:22}}>Hub<span style={{color:'#b5f587'}}>Sorte</span></div></AbsoluteFill>
}
