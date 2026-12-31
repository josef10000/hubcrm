async function analyse54(id,ticket){
 const res=await fetch('/task54?id='+encodeURIComponent(id),{headers:{'X-Task54':ticket}})
 if(!res.ok)throw Error('Drive '+res.status)
 const blob=await res.blob()
 const tags=await Promise.race([new Promise(ok=>jsmediatags.read(blob,{onSuccess:r=>ok(r.tags),onError:()=>ok({})})),sleep51(1800).then(()=>({}))])
 let picture=''
 try{
  if(tags.picture?.data?.length<4000000){
   const im=await createImageBitmap(new Blob([new Uint8Array(tags.picture.data)]))
   const c=document.createElement('canvas'),scale=Math.min(1,300/Math.max(im.width,im.height))
   c.width=im.width*scale;c.height=im.height*scale;c.getContext('2d').drawImage(im,0,0,c.width,c.height)
   picture=c.toDataURL('image/jpeg',.78).split(',')[1]
  }
 }catch{}
 const info={embedded:tags.lyrics?.lyrics||tags.USLT?.data?.lyrics||tags.ULT?.data?.lyrics,picture,title:tags.title,artist:tags.artist,album:tags.album,year:tags.year,genre:tags.genre}
 try{
  const f=await fingerprint51({bytes:blob.size},blob)
  return {...info,duration:f.duration,fp:f.compressed}
 }catch{return info}
}
