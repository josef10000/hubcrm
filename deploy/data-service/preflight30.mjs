// Offline validation of the existing export, without database writes or logging personal data.
import {createReadStream} from 'node:fs'
import {createInterface} from 'node:readline'
import {pathToFileURL} from 'node:url'
import {inScope,moduleScope} from './scope.mjs'

export async function preflight(lines,scope=null){
 const paths=new Set(),offers=new Set(),references=[]
 let contacts=0,blocked=0,brands=0
 for await(const line of lines){
   let row
   try{row=JSON.parse(line)}catch{throw Error('Invalid JSON at line '+(paths.size+1))}
   const {path,data}=row||{}
   if(!inScope(path,scope)||path.length>1500||paths.has(path)||!data||typeof data!=='object'||Array.isArray(data)||line.includes('\\u0000'))throw Error('Invalid or duplicate record at line '+(paths.size+1))
   paths.add(path)
   const parts=path.split('/')
   if(parts[0]==='organizations'&&parts[2]==='offers'&&parts.length===4)offers.add(path)
   if(!scope&&parts[0]==='organizations'&&parts.length===4&&['channelCosts38','launch32'].includes(parts[2]))references.push('organizations/'+parts[1]+'/offers/'+parts[3])
   if(parts[0]!=='mail28Brands')continue
   if(parts.length===2){
     brands++
     if(!data.org||!Array.isArray(data.productIds??[]))throw Error('Invalid brand at line '+paths.size)
     for(const id of data.productIds||[])references.push('organizations/'+data.org+'/offers/'+id)
   }
   if(parts.length===4&&parts[2]==='items'&&data.kind==='contact'){
     contacts++
     if(['blocked','revoked'].includes(data.status))blocked++
     else if(data.redacted||!['pending','confirmed'].includes(data.status))throw Error('Invalid suppression at line '+paths.size)
   }
 }
 if(!paths.size)throw Error('Empty export')
 const missingProducts=references.filter(p=>!offers.has(p)).length
 return {documents:paths.size,brands,contacts,blocked,missingProducts}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [file,...args]=process.argv.slice(2)
 if(!file)throw Error('Expected NDJSON file')
 const report=await preflight(createInterface({input:createReadStream(file),crlfDelay:Infinity}),moduleScope(args))
 console.log(JSON.stringify(report))
 if(report.missingProducts)process.exitCode=1
}
