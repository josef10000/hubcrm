// Remotion is used at design time only. Sample cyclic motion into compact
// channel tables. The PWA interpolates them using the browser's CSS timeline.
import { Easing, interpolate, spring } from 'remotion'

const round = n => Math.round(n * 10) / 10
const sample = (n, fn) => Array.from({length:n+1}, (_,i) => fn(i/n).map(round))
const ease = Easing.bezier(.39,.02,.25,1)
const wave = x => Math.sin(2 * Math.PI * x)
const clamp = { extrapolateLeft:'clamp', extrapolateRight:'clamp' }

export function keyframes(){
  // Five independent attack and decay envelopes. All harmonics close at 1.
  const music=sample(32,t=>{
    const levels=[.4,.77,1,.82,.46]
    return levels.flatMap((level,i)=>{
      const clock=t-.057*i
      const punch=(1+wave(4*clock+.08*i))/2
      const drift=wave(2*t+i*.31)
      const envelope=interpolate(punch,[0,.6,1],[.03,.32,1],{easing:ease})
      const half=7+level*(19+14*envelope+6*drift)+8*envelope
      const center=64+[5,2,0,-5,-7][i]+4*wave(3*clock)
      const top=Math.max(5,center-half)
      return [top,Math.min(123,center+half)-top]
    })
  })
  const play=sample(28,t=>{
    const move=interpolate(t,[0,.23,.54,.8,1],[0,-1,.87,-.14,0],{easing:ease})
    const focus=interpolate(t,[0,.22,.64,1],[0,1,.16,0],{easing:ease})
    const bend=spring({fps:60,frame:t*144,config:{mass:.8,damping:13,stiffness:65}})*
      interpolate(t,[.24,.73,1],[1,0,0],{...clamp,easing:ease})
    // Turn, camera push, upper hinge, lower hinge, travelling highlight.
    return [32*move,10*focus,4*bend-returnAngle(t),-4*bend,25*bend+6*move,
      interpolate(t,[0,.63,1],[-98,108,108],{easing:Easing.bezier(.2,0,.52,1)})]
  })
  // The pigment stays in place. Two full sockets make a seamless planar loop.
  const hub=sample(32,t=>[90*t-4*wave(t)])
  const ramp=(t,start,end,easing=ease)=>interpolate(t,[start,end],[0,100],{...clamp,easing})
  // Fold the spokes before moving the mark. The actual landing position
  // and the current phase are measured at readiness.
  const finish=sample(24,t=>[
    ramp(t,0,.38,Easing.out(Easing.quad)),
    ramp(t,.22,.53,Easing.inOut(Easing.quad)),
    ramp(t,.02,.37)-ramp(t,.39,.72),
    ramp(t,.13,.62),
    ramp(t,.36,1,Easing.bezier(.48,.04,.18,1)),
    ramp(t,.17,.38)-ramp(t,.39,.68),
    ramp(t,.29,.85),
    ramp(t,.74,1),
  ])
  const home=sample(12,t=>[interpolate(t,[0,.42,1],[0,16,0],{easing:ease})])
  return {ms:{music:2240,play:2400,hub:2160,finish:480,quick:270,home:300},music,play,hub,finish,home}
}
function returnAngle(t){
  return interpolate(t,[0,.26,.55,.86,1],[0,0,3,0,0],{easing:ease})
}
