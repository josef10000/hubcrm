import React,{useLayoutEffect,useRef} from 'react'
import {AbsoluteFill,Composition,interpolate,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion'
import {scene} from './scene.mjs'
import {keyframes} from './timeline.mjs'

const tracks=keyframes()

// Resolve every channel directly from the video frame, including staggered
// parts. A render can seek backwards or render out of order without timers.
function Mark({kind}){
  const frame=useCurrentFrame()
  const {fps}=useVideoConfig()
  const node=useRef(null)
  useLayoutEffect(()=>{
    const root=node.current.shadowRoot||node.current.attachShadow({mode:'open'})
    const sample=(rows,ms,delay)=>{
      const t=(Math.max(0,frame*1000/fps-delay)%ms)/ms
      const position=t*(rows.length-1)
      const left=Math.floor(position)
      const pose=rows[left].map((v,i)=>interpolate(position,[left,left+1],[v,rows[left+1][i]]))
      return [pose,t]
    }
    root.innerHTML=scene(kind,tracks,sample)+
      '<style>:host{position:relative;flex:1;height:100%;--size:180px}button{display:none}.scene{--size:180px}h1{font-size:37px}</style>'
  },[frame,fps,kind])
  return <div ref={node}/>
}
function Symples(){
  return <AbsoluteFill style={{background:'#030305',flexDirection:'row'}}>
    <Mark kind="music"/><Mark kind="play"/><Mark kind="hub"/>
  </AbsoluteFill>
}
function Root(){
  return <Composition id="Symples" component={Symples} width={1440} height={640} durationInFrames={180} fps={30}/>
}
registerRoot(Root)
