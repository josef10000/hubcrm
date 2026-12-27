import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
const source=readFileSync(new URL('cinema/sessions.js',import.meta.url),'utf8')
const lib={items:[{id:'a',duration:720}],notes:[]}
let version=0
const api=async(_,request)=>({stamp:++version})
const {put25,entries25,legacy25,customTV25}=Function('location','library','profile','api','noteFor',source+';return {put25,entries25,legacy25,customTV25}')({},lib,{id:'p'},api,()=> '2030-08-18T20:00')
test('agendamento antigo e duas sessões no mesmo título',async()=>{
 assert.equal(legacy25(lib.items[0]).date,'2030-08-18T20:00')
 const a=await put25({type:'ticket',item:'a',date:'2030-08-18'})
 const b=await put25({...a,date:'2030-08-19'})
 assert.equal(a.id,b.id)
 await put25({type:'ticket',item:'a',date:'2030-08-20'})
 assert.equal(entries25().length,2)
 const cancelled=await put25({...b,type:'cancelled'})
 assert.equal(entries25().filter(e=>e.type==='ticket').length,1)
 await put25({...cancelled,type:'ticket'})
 assert.equal(entries25().filter(e=>e.type==='ticket').length,2)
})
test('canal usa apenas os títulos disponíveis',async()=>{
 await put25({type:'channel',name:'teste',ids:['a','oculto']})
 const map=new Map()
 customTV25(map)
 assert.deepEqual([...map.values()][0],lib.items)
})

test("agenda ordena várias sessões e preserva calendário antigo",()=>{
 const {agendaData251,countries25}=Function('location','noteFor',source+';return {agendaData251,countries25}')({},()=> '2030-04-04T15:00')
 const items=[{id:'movie'}]
 const dates=agendaData251(items,[{item:'movie',type:'ticket',date:'2030-04-04T14:01'},{item:'movie',type:'ticket',date:'2030-04-04T15:09'},{type:'cancelled',date:'2030-04-04T14:30'}])
 assert.equal(dates.length,3)
 assert.ok(dates[1].legacy)
 const world=JSON.parse(readFileSync(new URL('cinema/world.json',import.meta.url),'utf8'))
 const groups=countries25(world,['Brazil','Brasil','França','USA','JP','DE'].map(n=>['Passaporte · '+n,items]))
 assert.equal(groups.size,5)
})

test('contagem e tradução',()=>{
 const {countdown32,pt32}=Function('location',source+';return {countdown32,pt32}')({})
 const start=new Date(2030,3,1,15,0)
 assert.match(countdown32(new Date(+start+300000),start,600),/5 min 0+ s/)
 assert.match(countdown32(new Date(+start+86400000),start,600),/Amanhã/)
 assert.doesNotMatch(countdown32(new Date(2031,3,1),start,600),/ h /)
 assert.equal(pt32('Brazil'),'Brasil')
})
test('recomendação considera o histórico fora da seleção',()=>{
 const a={id:'a',meta:{genres:['Ficção']}},b={...a,id:'b'},c={id:'c'}
 const rank=Function('location','library','rating','opts','profile','setting12',source+';return rank32')({},{items:[a,b,c],history:[{item:'a',ends:1}]},()=>null,()=>({}),{},()=>null)
 assert.deepEqual(rank([c,b]),[b])
})
