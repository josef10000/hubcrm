import React,{useLayoutEffect,useRef} from 'react'
import {AbsoluteFill,Composition,interpolate,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion'
import {scene} from './scene.mjs'
import {keyframes} from './timeline.mjs'
import {hubPose} from './hub.mjs'

const tracks=keyframes()

// Seekable, including the handoff. No wall clock, loading timer or native
// animations in the renderer. Only the review video has a fixed ready frame.
function sample(rows,t){
  const position=t*(rows.length-1)
  const left=Math.min(Math.floor(position),rows.length-2)
  return rows[left].map((v,i)=>interpolate(position,[left,left+1],[v,rows[left+1][i]]))
}
function Mark({kind,ready=Infinity}){
  const frame=useCurrentFrame()
  const {fps}=useVideoConfig()
  const node=useRef(null)
  useLayoutEffect(()=>{
    const root=node.current.shadowRoot||node.current.attachShadow({mode:'open'})
    const ms=frame*1000/fps
    const cycle=(rows,length,delay)=>{
      const t=(Math.max(0,Math.min(ms,ready)-delay)%length)/length
      return [sample(rows,t),t]
    }
    root.innerHTML=scene(kind,tracks,cycle)+
      '<style>:host{position:relative;flex:1;height:100%;background:#090b10}button{display:none}.scene{--size:180px}h1{font-size:37px}</style>'
    if(kind!=='hub'||ms<ready)return
    const stage=root.querySelector('.scene'),logo=root.querySelector('.logo')
    const mark={left:stage.offsetLeft+logo.offsetLeft,top:stage.offsetTop+logo.offsetTop,width:logo.offsetWidth,height:logo.offsetHeight}
    const target={left:26,top:20,width:34,height:34}
    const time=Math.min(1,(ms-ready)/tracks.ms.finish)
    const [[angle]]=cycle(tracks.hub,tracks.ms.hub,0)
    const pose=hubPose(sample(tracks.finish,time),angle,mark,target)
    stage.style.transformOrigin=(logo.offsetLeft+mark.width/2)+'px '+(logo.offsetTop+mark.height/2)+'px'
    root.querySelector('.veil').insertAdjacentHTML('beforebegin','<div style="position:absolute;inset:0 0 auto;height:73px;display:flex;align-items:center;padding-left:70px;border-bottom:1px solid #ffffff14;background:#07080c;font:600 20px system-ui;letter-spacing:-.5px"><span data-hub-name>Hub Central</span></div>')
    for(const [selector,style] of Object.entries(pose)){
      root.querySelectorAll(selector).forEach(el=>Object.assign(el.style,style))
    }
  },[frame,fps,kind,ready])
  return <div ref={node}/>
}
function Symples(){
  return <AbsoluteFill style={{background:'#030305',flexDirection:'row'}}>
    <Mark kind="music"/><Mark kind="play"/><Mark kind="hub" ready={4600}/>
  </AbsoluteFill>
}
function Hub(){
  return <AbsoluteFill><Mark kind="hub" ready={2250}/></AbsoluteFill>
}
function Root(){
  return <>
    <Composition id="Hub" component={Hub} width={1280} height={720} durationInFrames={210} fps={60}/>
    <Composition id="Symples" component={Symples} width={1440} height={640} durationInFrames={180} fps={30}/>
  </>
}
registerRoot(Root)
