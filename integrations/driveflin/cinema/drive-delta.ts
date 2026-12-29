// Reuse only complete directory snapshots. The cursor advances after the scan succeeds.
export async function driveDelta(env:any,drive:any,at:number,report:any){
 const db=env.DB
 const query=(sql:string,...args:any[])=>db.prepare(sql).bind(...args)
 const root='https://www.googleapis.com/drive/v3/changes'
 const libraries=(await query("SELECT Id,FolderId,CollectionType FROM Libraries ORDER BY Id").all()).results
 const scope=JSON.stringify(libraries)
 const previous=JSON.parse(String(await query("SELECT Value FROM Config WHERE Key='CinemaChanges32'").first('Value')||'{}'))
 const list=new Map<string,any[]>(),changed=new Set<string>(),visited=new Set<string>()
 const removed=new Set<string>(),dirty=new Set<string>()
 let token='',incremental=false
 const get=async(path:string)=>{
  const response=await fetch(root+path,{headers:{Authorization:'Bearer '+await drive.getAccessToken()}})
  if(!response.ok)throw Error('Cursor indisponível')
  return await response.json() as any
 }
 const manual=!env.CINEMA_INCREMENTAL||previous.playIndex!==3
 try{
  if(!manual&&previous.scope===scope&&previous.token&&at-previous.scan<86400000&&!drive.teamDriveId&&!libraries.some((l:any)=>l.FolderId==='root')){
   const pages=(await query("SELECT Key,Value FROM Config WHERE Key LIKE 'CinemaFolder40:%'").all()).results
   for(const row of pages)list.set(row.Key.slice(15),JSON.parse(row.Value))
   if(!list.size)throw Error('Sem índice')
   let cursor=previous.token
   const changes=new Map<string,any>()
   for(let n=0;n<12;n++){
    const page=await get('?'+new URLSearchParams({pageSize:'250',pageToken:cursor,fields:'nextPageToken,newStartPageToken,changes(fileId,removed,file(id,name,mimeType,size,createdTime,driveId,parents,trashed,shortcutDetails(targetId,targetMimeType)))'}))
    if(!Array.isArray(page.changes))throw Error('Resposta incompleta')
    for(const c of page.changes){
     if(!c.fileId||(!c.removed&&(!c.file?.id||!c.file?.name)))throw Error('Mudança incompleta')
     changes.set(c.fileId,c)
    }
    if(!page.nextPageToken){token=page.newStartPageToken;break}
    cursor=page.nextPageToken
   }
   if(!token)throw Error('Cursor incompleto')
   for(const [id,c] of changes){
    for(const [folder,files] of list){
     const idx=files.findIndex(f=>f.id===id)
     const belongs=!c.removed&&!c.file.trashed&&c.file.parents?.includes(folder)
     if(idx<0&&!belongs)continue
     if(idx>=0)files.splice(idx,1)
     dirty.add(c.file?.shortcutDetails?.targetId||id)
     if(belongs)files.push(c.file)
     else if(idx>=0&&(c.removed||c.file?.trashed))removed.add(id)
     changed.add(folder)
    }
    // A directory entering the library has no trusted children until listed.
    if(list.has(id)&&(c.removed||c.file?.trashed||c.file?.mimeType==='application/vnd.google-apps.folder')){
     changed.add(id);list.delete(id)
    }
   }
   incremental=true
   report.deltaFiles=changes.size
  }
 }catch{list.clear();changed.clear();removed.clear();token=''}
 if(!incremental){
  try{token=(await get('/startPageToken')).startPageToken||''}catch{token=''}
 }
 const original=drive.listFolder.bind(drive)
 drive.listFolder=async(raw:string)=>{
  const folder=raw.match(/[-\w]{25,}/)?.[0]||raw
  visited.add(folder)
  if(!list.has(folder)){
   const result=await original(raw)
   if(!Array.isArray(result?.files))throw Error('Pasta incompleta')
   if(incremental)for(const f of result.files)dirty.add(f.shortcutDetails?.targetId||f.id)
   list.set(folder,result.files);changed.add(folder)
  }
  return {files:list.get(folder)}
 }
 const skip=incremental&&!changed.size
 return {skip,removed,dirty:incremental?dirty:null,commit:async()=>{
  const writes:any[]=[]
  if(!incremental)writes.push(query("DELETE FROM Config WHERE Key LIKE 'CinemaFolder40:%'"))
  if(!skip)for(const [key,files] of list){
   if(!visited.has(key)){
    writes.push(query("DELETE FROM Config WHERE Key=?",'CinemaFolder40:'+key));continue
   }
   if(!changed.has(key))continue
   const json=JSON.stringify(files)
   if(new TextEncoder().encode(json).length>800000){
    writes.push(query("DELETE FROM Config WHERE Key=?",'CinemaFolder40:'+key))
    token='';continue
   }
   writes.push(query("INSERT OR REPLACE INTO Config VALUES(?,?)",'CinemaFolder40:'+key,json))
  }
  const cursor={scope,token,playIndex:3,scan:incremental?previous.scan:at}
  writes.push(query("INSERT OR REPLACE INTO Config VALUES('CinemaChanges32',?)",JSON.stringify(cursor)))
  await db.batch(writes)
  report.folders=visited.size;report.updatedFolders=changed.size;report.incremental=incremental
 }}
}
