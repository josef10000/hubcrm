// Run when the Play home-screen artwork changes.
import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 const svg=readFileSync(new URL('app-icon.svg',import.meta.url),'utf8')
 for(const n of [180,192,512]){
  const data=await page.evaluate(async([svg,n])=>{
   const img=new Image();img.src='data:image/svg+xml,'+encodeURIComponent(svg);await img.decode()
   const canvas=document.createElement('canvas');canvas.width=canvas.height=n
   const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high'
   ctx.drawImage(img,0,0,n,n)
   return canvas.toDataURL().split(',')[1]
  },[svg,n])
  const png=execFileSync('convert',['png:-','+dither','-colors','256','-strip','PNG8:-'],{input:Buffer.from(data,'base64')})
  writeFileSync(new URL('play'+n+'.png',import.meta.url),png)
 }
}finally{await browser.close()}
