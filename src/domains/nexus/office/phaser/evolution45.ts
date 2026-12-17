export type CityEvolution = {
  firstSale: boolean;
  goals: number;
  products: string[];
  projects: string[];
  season?: string;
  celebrate: boolean;
  saleUntil: number;
};

type HistoricalSale = {cents:number;estimated:boolean;status:string};
export function confirmedCitySale(report?:{sales?:HistoricalSale[]}){
  return Boolean(report?.sales?.some(sale=>sale.estimated===false && Number.isSafeInteger(sale.cents) &&
    sale.cents>0 && ['paid','shipped','delivered','picking'].includes(sale.status)));
}

export function cityTitles(entries: {name:string;archived?:boolean;id?:string}[]=[]){
  return [...new Set(entries.flatMap(item=>{
    if(item.archived || typeof item.name!=='string'||item.name===item.id)return [];
    const name=item.name.trim().replace(/\s+/g,' ');
    return name?[name.slice(0,90)]:[];
  }))].slice(0,16);
}

export function paintEvolution(c:CanvasRenderingContext2D,t:number,data:CityEvolution,night:boolean){
  const {firstSale,goals,products,projects,season}=data;
  const celebrating=data.celebrate || data.saleUntil>Date.now();
  if(!firstSale&&!goals&&!products.length&&!projects.length&&!season&&!celebrating)return;
  c.save();
  const edge='#131f37', gold='#ffc15e',ivory='#ffefb1';
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function plate(x:number,y:number,w:number,h:number,tone:string){
    rect(x,y,w,h,edge);rect(x+1,y+1,w-2,h-2,tone);rect(x+2,y+1,w-4,1,'#ffffff68');
  }
  function sign(x:number,y:number,width:number,title:string,accent:string){
    plate(x,y,width,18,'#284561');rect(x+3,y+3,width-6,11,edge);
    rect(x+4,y+15,width-8,1,accent);
    c.font='bold 9px sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=accent;
    c.fillText(title.length>19?title.slice(0,18)+'…':title,x+width/2,y+9,width-10);
  }
  if(projects.length){
    // Rooftop lightbox above the restaurant, clear of the office's lobby.
    for(const x of [541,620])plate(x,36,4,16,'#77849a');
    sign(526,20,112,projects[Math.floor(t/6400)%projects.length],'#ffe397');
  }
  if(products.length){
    const index=Math.floor(t/5300)%products.length;
    sign(864,100,112,products[index],'#7aeedd');
    // Promotion on the shop's left display, behind the striped awning.
    const tone=['#ff8b70','#85e0df','#f2c779','#caaffc'][index%4];
    plate(869,164,22,23,night?'#24456a':'#355778');
    rect(873,171,14,13,tone);rect(871,169,18,5,tone);
    rect(879,169,2,15,ivory);rect(873,174,14,1,edge);
    rect(875,166,4,3,ivory);rect(881,166,4,3,ivory);
  }
  if(firstSale||goals){
    // Trophy and earned enamel badges stand on the left column of the Hub.
    const x=197;
    plate(x-16,204,33,5,'#616575');plate(x-12,192,25,13,'#8e6261');
    plate(x-14,188,29,6,'#b17a50');
    if(firstSale){
      for(const dx of [-12,6]){
        plate(x+dx,170,7,11,gold);rect(x+dx+2,173,3,5,edge);
      }
      plate(x-8,167,17,13,gold);rect(x-5,178,11,4,gold);rect(x-2,181,5,6,gold);
      rect(x-6,169,3,8,ivory);plate(x-10,165,21,5,ivory);plate(x-7,185,15,4,gold);
      const sparkle=Math.floor(t/450)%4;
      rect(x-12+sparkle*6,163,2,2,'#fff');
    }
    if(goals){
      const count=Math.min(5,goals);
      for(let i=0;i<count;i++)plate(x-2+5*i-(count-1)*2.5,196,5,6,['#67e9cb','#e5a5ff','#ffa877','#a3daff',gold][i]);
    }
  }
  if(season){
    const palette=/natal/i.test(season)?['#ff7056','#8ef3a0',ivory]:
      /halloween/i.test(season)?['#ffa04b','#c28bff','#f67446']:['#82d1fa',ivory,'#ee9adb'];
    for(const start of [0,340,500,668,840,1080,1580]){
      for(let i=0;i<24;i++){
        const x=start+10+i*6,y=10+Math.sin(i*Math.PI/23)*13;
        rect(x,y,7,1,edge);
        if(i%2===0){
          rect(x,y+1,4,4,palette[(i/2)%3]);rect(x+1,y+5,2,2,palette[(i/2)%3]);
        }
      }
    }
  }
  if(celebrating&&t>0){
    for(let b=0;b<8;b++){
      const p=(t/1800+b*.41)%1;
      const x=102+250*b,y=38+b%3*10;
      c.globalAlpha=1-p*p;
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10+.17*b,r=Math.sqrt(p)*(i%2===0?40:24);
        rect(x+Math.sin(a)*r,y+Math.cos(a)*r+24*p*p,2,3,[gold,'#7dffeb','#fff6bb','#ff948e'][(b+i)%4]);
      }
    }
  }
  c.restore();
}
