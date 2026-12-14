// Page-lifetime counters only. Never retain exception messages, URLs or user data.
let snapshot = { errors:0, rejections:0, lcpMs:0, longestInteractionMs:0, online:true };
const listeners=new Set<()=>void>();
function update(patch:Partial<typeof snapshot>){
  snapshot={...snapshot,...patch};
  listeners.forEach(listener=>listener());
}
export function subscribeHealth(listener:()=>void){
  listeners.add(listener);
  return ()=>{listeners.delete(listener)};
}
export const readHealth=()=>snapshot;
export function startHealth(){
  update({online:navigator.onLine});
  window.addEventListener('online',()=>update({online:true}));
  window.addEventListener('offline',()=>update({online:false}));
  window.addEventListener('error',()=>update({errors:snapshot.errors+1}));
  window.addEventListener('unhandledrejection',()=>update({rejections:snapshot.rejections+1}));
  if(typeof PerformanceObserver==='undefined')return;
  for(const type of ['largest-contentful-paint','event']){
    if(!PerformanceObserver.supportedEntryTypes?.includes(type))continue;
    try{
      new PerformanceObserver(list=>{
        for(const entry of list.getEntries()){
          if(type==='largest-contentful-paint')update({lcpMs:Math.round(entry.startTime)});
          else if(entry.duration>snapshot.longestInteractionMs)update({longestInteractionMs:Math.round(entry.duration)});
        }
      }).observe({type,buffered:true});
    }catch{ /* Some browsers only support observing entryTypes. */ }
  }
}
