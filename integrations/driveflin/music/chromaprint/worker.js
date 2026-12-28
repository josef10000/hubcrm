import * as glue from './rusty_chromaprint_wasm_bg.js'
const ready=WebAssembly.instantiateStreaming(fetch('/chromaprint.wasm'),{'./rusty_chromaprint_wasm_bg.js':glue}).then(({instance})=>{
 glue.__wbg_set_wasm(instance.exports)
 instance.exports.__wbindgen_start()
})
onmessage=async({data})=>{
 try{
  await ready
  const result=glue.fingerprintFromSamples(11025,1,data)
  const raw=result.raw,compressed=result.compressed
  result.free()
  postMessage({raw,compressed})
 }catch{postMessage({error:'Não foi possível gerar a assinatura do áudio.'})}
}
