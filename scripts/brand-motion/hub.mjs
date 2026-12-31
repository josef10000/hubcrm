// Shared by Remotion and the live transition. Positions are in viewport pixels,
// except for the spokes, which are drawn in the 96-unit SVG viewBox.
export function hubPose(row, angle, mark, target) {
  const [turn,align,fold,shrink,travel,pulse,clear,name]=row.map(v=>v/100)
  // Coast a few degrees. Only align with the next socket while the tips
  // are tucked in, so completing just after a 45° boundary cannot cause a jerk.
  const remaining=Math.ceil(angle/45)*45-angle
  const coast=Math.min(remaining,4)
  const rotation=angle+coast*turn+(remaining-coast)*align
  const scale=target?Math.min(target.width,target.height)/mark.width:.36
  const x=target?(target.left+target.width/2-mark.left-mark.width/2)*travel:0
  const y=target?(target.top+target.height/2-mark.top-mark.height/2)*travel:0
  return {
    '.orbit':{transform:'rotate('+rotation+'deg)'},
    '.satellite':{transform:'translateY('+(23*fold)+'px)'},
    '.arm':{transform:'scaleY('+(1-fold)+')'},
    '.core':{opacity:.55*pulse,transform:'scale('+(.55+.45*pulse)+')'},
    '.scene':{transform:'translate('+x+'px,'+y+'px) scale('+(1-.55*shrink+(scale-.45)*travel)+')'},
    '.veil':{opacity:1-clear},
    'h1':{opacity:Math.max(0,1-1.3*fold-2*shrink)},
    '[data-hub-name]':{opacity:name,transform:'translateX('+(name*5-5)+'px)'},
  }
}
