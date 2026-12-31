import {evo,strokes} from "./evolution.mjs"
function Evolution(){const f=useCurrentFrame();return <AbsoluteFill style={{background:"#0d1717",alignItems:"center",justifyContent:"center"}}><svg width="180" viewBox="0 0 100 100" fill="none" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">{strokes.map((d,i)=><path d={d} key={d} stroke={i?"#bdf9ae":"#56bfa3"} style={evo(f,i)}/>)}</svg></AbsoluteFill>}
import {Sorte} from "./Sorte.jsx"
import React,{useLayoutEffect,useRef} from 'react'
import {AbsoluteFill,Composition,interpolate,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion'
import {scene} from './scene.mjs'
import {keyframes} from './timeline.mjs'
import {hubPose} from './hub.mjs'
import {interactions} from './interactions.mjs'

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
const ui=interactions()
function Interactions(){
  const ms=useCurrentFrame()*1000/useVideoConfig().fps
  function at(name,delay){
    const [duration,points]=ui[name]
    return sample(points.map(x=>[x]),Math.min(1,Math.max(0,(ms-delay)/duration)))[0]
  }
  const sweep=at('sweep',480),cross=at('cross',1100),play=at('enter',1820)
  return <AbsoluteFill style={{background:'#0b0c11',padding:'88px 80px',fontFamily:'Arial',color:'#fff'}}>
    <div style={{fontSize:19,letterSpacing:5,color:'#adb0bf'}}>SYMPLES　 /　 MOVIMENTO</div>
    <div style={{display:'flex',gap:26,marginTop:54}}>
      {['Hub Central','Music','Play'].map((name,i)=>{
        const rise=at('rise',100+i*95)
        const color=['#ffad36','#f77c9e','#ff705c'][i]
        return <div key={name} style={{flex:1,border:'1px solid #ffffff15',borderRadius:30,background:'linear-gradient(165deg,'+color+'16,#15161e 60%)',padding:40,opacity:Math.min(1,rise),transform:'translateY('+(1-rise)*24+'px)'}}>
          <div style={{fontSize:25,fontWeight:700}}>{name}</div>
          <div style={{height:220,position:'relative',display:'flex',justifyContent:'center',alignItems:'center'}}>
            {i===0?<div style={{width:'100%',background:'#ffffff15',borderRadius:5}}><div style={{background:color,width:100*sweep+'%',height:8,borderRadius:5}}/></div>:
             i===1?<><div style={{position:'absolute',background:'radial-gradient(circle,#13131c 4%,#eb7e80 5% 25%,transparent 26%),repeating-radial-gradient(#18181f 1px,#08090e 3px)',width:152,height:152,borderRadius:'50%',transform:'translateX('+cross*50+'px)'}}/>
               <div style={{width:160,height:160,borderRadius:9,background:'radial-gradient(circle at 48% 53%,#ffe291 3%,#fe7958 21%,transparent 22%),linear-gradient(165deg,#241957,#e05b88 65%,#120a28 66%)',transform:'translateX('+cross*-40+'px)'}}/>
               <div style={{position:'absolute',right:10,bottom:20,fontSize:42,color,transform:'scale('+at('pop',1490)+')'}}>♥</div></>:
             <div style={{display:'flex',alignItems:'center',justifyContent:'center',width:122+180*play,height:174,borderRadius:14,background:'linear-gradient(145deg,#583234,#25141c 75%)',overflow:'hidden'}}><div style={{color,fontSize:60,opacity:play}}>▶</div></div>}
          </div>
          <div style={{fontSize:21,color:'#c4c5cd'}}>{['Envio confirmado','Vinyl e favoritos','Do cartaz ao player'][i]}</div>
        </div>
      })}
    </div>
  </AbsoluteFill>
}
function Root(){
  return <>
    <Composition id="Evolution" component={Evolution} width={1280} height={720} durationInFrames={132} fps={60}/>
    <Composition id="Sorte" component={Sorte} width={1280} height={720} durationInFrames={96} fps={60}/>
    <Composition id="Interactions" component={Interactions} width={1440} height={640} durationInFrames={180} fps={60}/>
    <Composition id="Hub" component={Hub} width={1280} height={720} durationInFrames={210} fps={60}/>
    <Composition id="Symples" component={Symples} width={1440} height={640} durationInFrames={180} fps={30}/>
  </>
}
registerRoot(Root)
