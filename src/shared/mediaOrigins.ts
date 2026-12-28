export function mediaOrigins(origin:string){
 const temporary=origin==='https://hubsymples-central.vercel.app'
 const play=temporary?'https://hubsymples-filmes.vercel.app':'https://filmes.hubsymples.com.br'
 const music=temporary?'https://hubsymples-music.vercel.app':'https://music.hubsymples.com.br'
 return {play,music,temporary,api:temporary?'/media-access':play}
}
export const media=mediaOrigins(typeof location==='undefined'?'':location.origin)
