import {Easing,interpolate,spring} from 'remotion'

// Unitless samples shared by the Studio and Web Animations. Native layout,
// the media clock and network acknowledgements determine when to play them.
export function interactions(){
  const glide=Easing.bezier(.28,.04,.16,1)
  const sample=(ms,fn)=>[ms,Array.from({length:17},(_,i)=>Math.round(fn(i/16)*1000)/1000)]
  return {
    enter:sample(225,glide),
    cross:sample(365,Easing.bezier(.32,0,.15,1)),
    pop:sample(260,t=>interpolate(t,[0,.16,.49,1],[1,.89,1.15,1],{easing:glide})),
    rise:sample(420,t=>t===1?1:spring({fps:60,frame:t*25,config:{mass:.8,damping:17,stiffness:225}})),
    sweep:sample(560,Easing.inOut(Easing.cubic)),
    vinyl:sample(1050,t=>Math.sin(t*Math.PI)),
  }
}
