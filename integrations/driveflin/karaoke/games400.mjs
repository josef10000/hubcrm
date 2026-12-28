import {readFileSync} from "node:fs"
import {runInNewContext} from "node:vm"
import assert from "node:assert/strict"
const src=readFileSync(new URL("client.txt",import.meta.url),"utf8")
const games=runInNewContext(src.slice(src.indexOf("function games400"))+";games400",{esc:String})
const make=(owner,points)=>({owner,name:owner,video:owner,cheers:5,points})
const history=[make('A',90),make('B',90),make('C',60),make('D',70)]
assert.match(games(history.toReversed()),/Desempate/)
history.push(make('A',30),make('B',40),make('B',92),make('D',65))
assert.match(games(history.toReversed()),/🏆 B/)
assert.match(games(history.toReversed()),/Bingo!/)
assert.doesNotMatch(games([]),/Copa da noite/)
console.log("OK bingo, semifinais, empate e final")
