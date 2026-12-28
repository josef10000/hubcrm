import { readFileSync } from "node:fs";
export function karaokeBundle() {
  const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
  const css = read("../karaoke/page.html")
    .split("<style>")[1]
    .split("</style>")[0];
  return [
    read("karaoke.js"),
    "function installRoom300(musicBridge,document,location,localStorage,sessionStorage,fetch,setInterval){",
    read("../karaoke/qr.txt"),
    read("../karaoke/client.txt"),
    `return {async open(mode,session){
 if(session){room=session.room;token=session.token;await enter('state',{});return}
 landing(mode==='create')
 const form=$('create')||$('join')
 form.elements.name.value=musicBridge.name
 form.elements.avatar.value=musicBridge.avatar
 if(form.elements.title)form.elements.title.value=musicBridge.title
 if(form.elements.room)form.elements.room.value=musicBridge.code||''
 if(mode==='schedule')await enter('create',{title:musicBridge.title,name:musicBridge.name,scheduled:musicBridge.scheduled,palette:musicBridge.palette,avatar:musicBridge.avatar,auto:true,score:true,fair:true})
 },tab:switchTab,stop(){musicBridge.disposed=true;clearTimeout(poll);ws?.close()},add:x=>act('add',{link:'https://youtu.be/'+x.video,title:x.title})}
 }
 const roomCSS300=` + JSON.stringify(css),
  ].join("\n");
}
