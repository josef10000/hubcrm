import {chromium} from 'playwright'
import assert from 'node:assert/strict'
if(process.env.CINEMA_DISPOSABLE_DB!=='yes'||!process.env.LOCAL_CINEMA_TEST_PASSWORD)throw Error('Use um ambiente de teste isolado.')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const p=await browser.newPage()
 await p.goto('http://127.0.0.1:8802/')
 await p.click('[data-a=login]')
 await p.fill('[name=pass]',process.env.LOCAL_CINEMA_TEST_PASSWORD)
 await p.click('form button')
 await p.click('[data-a=choose][data-v=home]')
 await p.waitForSelector('[data-a=flow]')
 const id=await p.evaluate(async()=>{
  const t=tracks.find(t=>!t.manual&&t.title==='Teste')
  if(!t||!me.owner)throw Error('Requer faixa Teste sem capa e responsável')
  const data=await call('recognition',{id:t.id,applied:true,data:{title:'Teste',artist:'Teste',confidence:98,source:'Áudio local'}})
  if(data.matchStatus!=='applied')throw Error('Identificação não foi salva')
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  await saveArt50(t,await new Promise(ok=>canvas.toBlob(ok,'image/jpeg')),false)
  return t.id
 })
 await p.reload()
 await p.waitForSelector('[data-a=flow]')
 const ok=await p.evaluate(async id=>{
  const t=tracks.find(t=>t.id===id)
  const img=new Image()
  img.src=picture50(t)
  await img.decode()
  return t.matchStatus==='applied'&&!!t.picture&&img.naturalWidth===64
 },id)
 assert.ok(ok)
 console.log('PASS authenticated persisted metadata and cover')
}finally{await browser.close()}
