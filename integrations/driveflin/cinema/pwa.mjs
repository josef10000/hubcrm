export const playManifest = {
  name:'Symples Play', short_name:'Play', lang:'pt-BR',
  description:'Filmes e séries da sua biblioteca.',
  id:'/', start_url:'/', scope:'/', display:'standalone',
  background_color:'#030305', theme_color:'#090a13',
  categories:['entertainment','video'],
  icons:[
    ...[192,512].map(n=>({src:'/play'+n+'.png',sizes:n+'x'+n,type:'image/png'})),
    {src:'/play512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
  ],
  shortcuts:[{name:'Minha lista',url:'/#lista'},{name:'Buscar',url:'/#buscar'},{name:'Sala de cinema',url:'/#sala'}]
}
