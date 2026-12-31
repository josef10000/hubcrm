import { Easing, interpolate, spring } from 'remotion'

export const leaf='M18 18H9C-1 18-1 5 6 6C5 -1 18 -1 18 9Z'
export const backdrop='radial-gradient(ellipse at 50% 48%,#1a5644,#0b2d29 47%,#071e1c)'
export const cycle=96
export function pose(frame) {
  const t=(frame%cycle)/cycle
  const wind=interpolate(t,[0,.68,1],[0,90,90],{easing:Easing.bezier(.42,0,.2,1)})
  const lift=spring({frame:Math.min(frame%cycle,60),fps:60,config:{mass:.62,damping:10,stiffness:94}})
  const open=(1-lift)*interpolate(t,[0,.55,1],[1,0,0])
  return {turn:wind-22*open,size:1-.27*open}
}
export function petal(t) {
  const v=interpolate(t,[0,.24,.61,1],[0,1,0,0],{easing:Easing.inOut(Easing.sin)})
  return {scale:1-.14*v,opacity:1-.32*v}
}
