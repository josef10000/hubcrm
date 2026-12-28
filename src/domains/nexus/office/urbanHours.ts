export const shops = {
  cafe:{name:'Café da Praça',start:6,end:22,x:80,item:'Café'},
  books:{name:'Livraria e loja de discos',start:9,end:21,x:420,item:'Livros e vinis'},
  restaurant:{name:'Restaurante',start:11,end:23,x:580,item:'Refeição'},
  grocery:{name:'Supermercado',start:7,end:23,x:750,item:'Mantimentos'},
  store:{name:'Loja de acessórios',start:9,end:20,x:920,item:'Acessório'},
};
export type Shop = keyof typeof shops;
export function isShopOpen(shop:Shop,now:number){
  const hour=new Date(now).getHours();
  return hour>=shops[shop].start && hour<shops[shop].end;
}
export function shopFor(stop:string,look:number,now:number):Shop|undefined {
  const choices:Shop[]=stop==='plaza'?['cafe','books']:stop==='market'?['restaurant','grocery','store']:[];
  const available=choices.filter(key=>isShopOpen(key,now));
  return available[Math.abs(look)%available.length];
}
