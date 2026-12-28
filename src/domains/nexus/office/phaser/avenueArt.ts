import type { Shop } from '../urbanHours';
import type { Block } from '../cityJourney';

export function drawBlock(c:CanvasRenderingContext2D,key:Block,night:boolean,open:(shop:Shop)=>boolean,levels:number):void {
  c.save();
  c.beginPath();c.rect(0,5,500,200);c.clip();
  c.imageSmoothingEnabled=false;
  const ink='#192338',deep='#121e32',shadow='#0c122c61';
  const ivory=night?'#9aa1bc':'#fff1d6',tile=night?'#535979':'#c7b5a9';
  const amber='#ffcc75',lit='#fff4b7',steel=night?'#354666':'#768294';
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  const box=(x:number,y:number,w:number,h:number,color:string)=>{
    r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,color);
    r(x+1,y+1,w-2,1,'#ffffff40');r(x+1,y+h-2,w-2,1,'#13092e4a');
  };
  function disc(x:number,y:number,w:number,h:number,color:string) {
    for(let k=-h;k<=h;k++){
      const n=Math.round(Math.sqrt(1-(k/h)**2)*w);
      r(x-n,y+k,1+2*n,1,color);
    }
  }
  function glow(x:number,y:number,d:number){
    if(!night)return;
    const halo=c.createRadialGradient(x,y,0,x,y,d);
    halo.addColorStop(0,'#ffc75361');halo.addColorStop(1,'#ffa94700');
    c.fillStyle=halo;c.fillRect(x-d,y-d,d*2,d*2);
  }
  function sign(x:number,y:number,text:string,color:string,size=9){
    c.font='bold '+size+'px monospace';
    c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=ink;c.fillText(text,x,y+1);
    c.fillStyle=color;c.fillText(text,x,y);
  }
  const grass=night?'#255561':'#7cac66';
  const leaf=night?['#16293f','#194554','#296165','#528575']:['#174550','#226656','#4e995d','#a5cb68'];
  function tuft(x:number,y:number,s:number,red=false){
    const colors=red ? night?['#312542','#5c3554','#935163','#c57671']:['#753451','#b24c49','#db7053','#ffb957']:leaf;
    disc(x,y,s,s-2,ink);
    disc(x,y,s-1,s-3,colors[0]);
    disc(x-1,y-2,s-2,s-4,colors[1]);
    disc(x-2,y-4,s-4,s-6,colors[2]);
    for(let i=1;i<s;i++){
      r(x-s+1+i,y-s+4+(i*7%5),3,2,colors[3]);
      r(x+i-3,y+1+i*5%6,2,2,colors[0]);
    }
  }
  function tree(x:number,y:number,red=false){
    disc(x,y,21,4,shadow);
    box(x-5,y-36,11,36,night?'#5a4254':'#864c3d');
    for(let i=0;i<10;i++)r(x-2-i,y-22-i,4,3,ink);
    r(x-3,y-25,2,21,night?'#85534c':'#b5744c');
    tuft(x+7,y-38,15,red);tuft(x-8,y-33,15,red);tuft(x+2,y-50,16,red);tuft(x,y-34,10,red);
  }
  function pot(x:number,y:number){
    box(x-9,y-10,19,10,night?'#723f55':'#c06c4c');
    tuft(x,y-15,9);box(x-11,y-12,23,5,night?'#88505e':'#e79066');
    for(let j=0;j<5;j++)r(x-8+4*j,y-16-(j*2)%5,3,3,j%2?amber:'#ed7695');
  }
  function pine(x:number,y:number){
    disc(x,y,14,3,shadow);box(x-3,y-30,7,30,night?'#5a4254':'#864c3d');
    for(let i=0;i<3;i++){
      const u=17-i*3,v=y-8-i*15;
      for(let j=0;j<u;j++){
        const z=v-2*j;
        r(x-u+j,z,(u-j)*2+1,3,ink);
        r(x-u+j+1,z+1,2*(u-j)-1,2,leaf[1]);
        r(x-u+j+1,z+1,u-j,2,leaf[2]);
        if(j%3===0)r(x-u+j+1,z,2,2,leaf[3]);
      }
    }
  }
  function lamp(x:number,y:number){
    box(x-5,y-6,11,7,steel);box(x-2,y-45,5,42,steel);
    box(x-6,y-57,13,15,night?lit:ivory);
    r(x,y-55,1,12,steel);box(x-8,y-60,17,5,steel);
    r(x-2,y-63,5,3,ink);glow(x,y-50,30);
    if(night)disc(x,y,21,4,'#ffcc7545');
  }
  function glass(x:number,y:number,w:number,h:number,on:boolean){
    box(x,y,w,h,on&&night?'#cb7961':night?'#22314d':'#42718a');
    r(x+2,y+2,w-4,h-6,on&&night?amber:night?'#263b58':'#669bab');
    // A shared skyline runs through the glass, even on narrow office panes.
    if(!on||!night){
      for(let j=2;j<w-3;j+=3){
        const height=1+Math.floor((Math.sin(Math.floor((x+j)/7)*7)+1)*.16*h);
        r(x+j,y+h-4-height,Math.min(w-2-j,3),height,night?'#10193188':'#18435f52');
      }
      r(x+2,y+2,w-4,Math.max(1,Math.floor(h*.27)),night?'#759eda39':'#bfeffa51');
    }else{
      r(x+2,y+2,2,h-6,'#ac523c80');
      r(x+w-4,y+2,2,h-6,'#b35e4970');
    }
    r(x+2,y+2,w-4,3,shadow);
    for(let j=0;j<Math.min(h-7,w-7);j++){
      r(x+w-6-j,y+4+j,3,1,'#ffffff37');
      if(j<w-11)r(x+w-10-j,y+4+j,1,1,'#ffffff45');
    }
    r(x+2,y+h-4,w-4,1,'#17203271');
  }
  function door(x:number,on:boolean){
    box(x-14,158,29,42,steel);
    for(const a of [-12,1]){
      glass(x+a,160,12,38,on);
      r(x+(a<0?-3:2),180,2,7,lit);
    }
    box(x-16,198,33,4,tile);
    if(on){
      r(x-8,162,17,2,'#57e9b8');glow(x,170,22);
      if(night)disc(x,202,17,2,'#fba05670');
    }else{
      for(let i=0;i<15;i++)r(x-12,166+i*2,25,2,i%2?'#394159':'#565e73');
      r(x-9,177,19,4,'#f6947c');
    }
  }
  function shop(x:number,y:number,id:Shop,label:string,color:string,wall:string){
    const on=open(id), bright=on?lit:ivory;
    // Recessed storefronts, sun-facing reveals and a narrow right-hand return.
    r(x-67,y+8,144,195-y,shadow);
    for(let k=0;k<6;k++){
      r(x+71+k,y+k+1,1,199-y,night?'#282a44':'#6e5153');
      r(x+71+k,y+k+1,1,4,steel);
    }
    box(x-71,y,142,201-y,night?'#494869':wall);
    const wood=id==='restaurant',masonry=id==='books',metal=id==='store';
    if(wood||metal){
      // Dark wood slats and a metal rainscreen have different joint spacing.
      const stride=wood?5:13;
      for(let k=-69;k<68;k+=stride){
        r(x+k,y+4,1,118-y,shadow);r(x+k+1,y+4,1,118-y,'#ffedb755');
        if(wood)r(x+k+2,y+12+(k+69)%18,1,9,'#753e3536');
      }
    }else{
      const height=masonry?9:5,width=masonry?24:13;
      let course=0;
      for(let j=y+6;j<121;j+=height){
        r(x-69,j,138,1,'#381f3d35');
        for(let u=-69+course%2*Math.floor(width/2);u<68;u+=width){
          r(x+u,j-height+1,1,height-1,shadow);
          if((u+course)%3===0)r(x+u+1,j-height+1,Math.min(width-1,68-u),height-1,'#ffedc624');
        }
        course++;
      }
    }
    r(x-69,y+5,3,117-y,'#ffecc040');r(x+58,y+5,11,117-y,'#1a153436');
    for(const dx of [-58,20]){
      box(x+dx,y-9,30,11,steel);
      for(let k=0;k<6;k++)r(x+dx+3+k*4,y-7,2,6,ink);
    }
    box(x-74,y-2,148,7,ivory);
    box(x-72,y+4,144,5,color);
    r(x-70,y+9,140,3,shadow);
    for(let p=y+14;p<102;p+=26)for(let j=0;j<5;j++){
      const u=x-61+j*26;
      glass(u,p,19,21,on&&j%3===0);
      r(u+9,p+1,2,19,ink);r(u,p+6,19,2,ink);box(u-2,p+19,23,4,ivory);
    }
    if(masonry){
      for(const dx of [-63,-37,-11,15,41]){
        box(x+dx,111,24,4,ivory);
        for(let k=0;k<5;k++)r(x+dx+2+k*4,103,2,8,steel);
        r(x+dx,102,24,2,ink);
      }
    }
    if(id==='grocery'){
      // Industrial skylights over the market hall.
      for(const wing of [-65,34]){
        for(let k=0;k<6;k++){
          r(x+wing+k*5,y-5-k*2,6,5+k*2,ink);
          r(x+wing+k*5+1,y-4-k*2,4,4+k*2,night?'#49737d':'#9cdae1');
        }
      }
    }
    for(const edge of [-69,65]){
      r(x+edge,y+10,5,112-y,'#3e223845');
      r(x+edge,y+10,1,112-y,'#fff0bf66');
      for(let j=y+12;j<118;j+=9)r(x+edge,j,4,2,'#ffe8cc59');
    }
    if(id==='books'||id==='cafe'){
      for(const u of [x-62,x+42]){
        box(u,y+33,21,5,night?'#803f46':'#a45640');
        for(let i=0;i<6;i++){
          const v=u+2+3*i;
          r(v,y+30-i%3,3,4,leaf[2]);
          r(v,y+29-i%3,2,2,i%2?amber:'#fa857a');
        }
      }
    }
    // A distinctive roofline makes each store recognizable before its sign is readable.
    if(id==='books'){
      for(let i=0;i<6;i++)box(x-48+i*6,y-3-i*4,96-i*12,5,ivory);
      disc(x,y-11,10,10,ink);disc(x,y-11,8,8,ivory);
      r(x,y-17,1,7,ink);r(x,y-11,5,1,ink);
      for(let i=0;i<5;i++)box(x-65+i*26,118,27,6,tile);
    }else if(id==='restaurant'||id==='cafe'){
      for(let j=0;j<6;j++){
        box(x-72+j*2,y-j*3,144-j*4,5,color);
        for(let i=0;i<14;i++)r(x-66+i*10+(j%2)*3,y+1-j*3,2,3,shadow);
      }
      if(id==='cafe'){
        box(x-24,y-30,48,31,'#75394b');
        disc(x+9,y-16,6,5,amber);disc(x+9,y-16,4,3,'#75394b');
        r(x-10,y-22,20,11,bright);disc(x,y-12,9,3,bright);r(x-14,y-8,28,2,amber);
        r(x-8,y-21,16,2,'#96543b');glow(x,y-18,16);
      }else{
        box(x-53,y-32,19,21,night?'#76546a':wall);r(x-55,y-33,23,5,ink);
        r(x+12,y-29,44,2,ink);
        r(x+12,y-27,2,15,ink);r(x+54,y-27,2,15,ink);
        for(let j=0;j<3;j++){
          const u=x+20+j*14;
          r(u,y-28,1,15,ink);disc(u,y-22,5,7,ink);disc(u,y-22,4,6,on?'#ff654e':color);
          r(u-2,y-25,2,7,on?amber:'#b65367');if(on)glow(u,y-23,14);
        }
      }
    }else if(id==='grocery'){
      box(x-28,y-22,56,25,color);
      for(let j=0;j<3;j++){
        const u=x-14+j*14;
        disc(u,y-10,7,7,ink);disc(u,y-10,6,6,['#fa7162','#ffd268','#75cb72'][j]);
        r(u-2,y-13,2,2,ivory);r(u,y-18,4,2,leaf[3]);
      }
      for(let u=x-40;u<x+45;u+=26){tuft(u+6,y+55,8);box(u-5,y+57,22,7,'#975142');}
    }else{
      box(x-45,y-18,90,17,steel);
      for(let i=0;i<6;i++)box(x-42+i*14,y-16,14,13,'#4f7598');
      for(const a of [-51,52]){
        tuft(x+a,y+13,11);tuft(x+a+2,y+23,9);
      }
    }
    box(x-72,122,144,24,color);
    box(x-56,125,112,18,ink);sign(x,135,label,bright,11);
    for(const a of [-64,64]){r(x+a-2,132,5,5,bright);glow(x+a,134,12);}
    box(x-68,151,136,49,steel);
    for(const a of [-61,18]){
      const u=x+a;
      glass(u,156,43,37,on);
      if(on){
        for(let i=0;i<2;i++){
          const z=177+i*11;r(u+2,z,39,3,ink);
          for(let j=0;j<8;j++){
            const hue=['#eb9972','#ffe190','#83c47e','#c3bafc','#ed695f'][(j+i*2)%5];
            const v=u+4+j*4;
            if(id==='books'){if(a<0)r(v,z-6-j%3,3,6+j%3,hue);else if(j%2===0){r(v,z-9,9,9,hue);disc(v+5,z-5,4,4,ink);disc(v+5,z-5,1,1,ivory);}}
            else if(id==='grocery')disc(v,z-4,2,3,hue);
            else if(id==='store'){
              if(j%2===0){box(v,z-9,5,6,hue);box(v-2,z-6,9,7,hue);}
            }
            else {r(v,z-3,3,3,ivory);r(v,z-4,3,1,'#96543b');}
          }
        }
        for(const j of [10,31]){r(u+j,157,1,9,ink);disc(u+j,166,4,2,lit);glow(u+j,166,13);}
      } else for(let k=0;k<9;k++)box(u,158+k*4,43,5,steel);
      r(u+20,157,2,35,ink);box(u-1,192,45,5,ivory);
    }
    if(on){
      // Reflections are on the outer pane in front of the displayed goods.
      for(const a of [-61,18]){
        for(let i=0;i<29;i++){
          const u=x+a+34-i;
          r(u,162+i,4,1,night?'#fff6d61c':'#ccf9ff38');
          r(u+6,162+i,1,1,'#ffffff5b');
        }
        r(x+a+2,161,39,4,shadow);
      }
    }
    door(x,on);
    box(x-72,145,144,14,color);
    r(x-68,158,136,7,shadow);
    for(let i=0;i<14;i++){
      const left=x-70+i*10, tone=i%2?color:ivory;
      if(metal||masonry){
        r(left,146,10,10,masonry?ivory:steel);
        r(left,146,1,9,shadow);r(left+1,147,8,1,'#fffee887');
        if(i%2===0)r(left+2,154,6,1,on?lit:ink);
        continue;
      }
      r(left,146,10,10,tone);disc(left+4,156,5,4,ink);disc(left+4,155,5,4,tone);
    }
    pot(x-58,201);pot(x+58,201);
    if(!on)sign(x,181,'FECHADO','#ffe3cf',6);
  }
  function tower(){
    r(244,6,2,20,steel);r(243,6,4,3,'#ff5f6c');
    // A stepped service penthouse and light-catching fins give the HQ a side elevation.
    for(let i=0;i<7;i++){
      r(316+i,23+i,1,25,night?'#20324a':'#405771');
      r(330+i,46+i,1,154,night?'#172c40':'#395876');
      if(i%2)r(330+i,50+i,1,141,'#6799a97d');
    }
    box(203,15,94,36,steel);box(184,23,132,124,ink);box(170,46,160,154,steel);
    box(184,28,132,122,'#27435b');
    const rows=Math.max(3,Math.min(11,Math.ceil(levels/2)));
    const h=Math.floor(114/rows);
    for(let i=0;i<rows;i++){
      const y=145-(i+1)*h;
      for(let j=0;j<10;j++){
        const x=187+j*13,on=((j*13+i*9+i*j)%13)<5;
        glass(x,y,13,h,on);
        if(on){
          r(x+3,y+h-4,4,2,ink);
          if(!night)r(x+4,y+2,5,1,lit);
        }
      }
    }
    for(const x of [172,319]){box(x,47,9,107,ink);r(x+3,49,2,102,'#4eead4');}
    box(171,145,158,56,ink);
    for(const x of [177,270])for(let i=0;i<3;i++)glass(x+i*18,166,18,31,true);
    door(250,true);
    box(166,143,168,23,'#26435b');r(168,163,164,2,'#53e3ce');
    sign(254,154,'HUB CENTRAL','#ddffff',12);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      disc(203+Math.cos(a)*5,154+Math.sin(a)*5,1,1,['#37caf3','#296bed','#43cebc','#ffb443','#ff5312','#ff3208','#ffa22b','#8fc436'][i]);
    }
    pot(186,200);pot(314,200);
  }
  r(0,120,500,80,grass);
  if(key==='plaza'||key==='market'){
    for(let j=0;j<20;j++)tuft(8+j*26,126,15);
    r(0,164,500,36,tile);
    if(key==='plaza'){
      shop(80,78,'cafe','CAFÉ DA PRAÇA','#a45042','#d39969');
      shop(420,60,'books','LIVROS E DISCOS','#397476','#89b4a5');
      tower();
    }else{
      shop(80,81,'restaurant','RESTAURANTE','#ae4852','#dbad8d');
      shop(250,54,'grocery','SUPERMERCADO','#348265','#cc9778');
      shop(420,76,'store','ACESSÓRIOS','#745393','#d7aca5');
    }
    for(const x of [7,163,337,492])tree(x,193,x===337);
  }else{
    for(let j=0;j<24;j++){
      const u=j*22,v=105+(j*41)%19;
      if(j%7===0||j%7===5)pine(u,v);
      else tree(u,v,j%7===2);
      if(j%3)tuft(u-12,v+1,8);
    }
    for(let i=0;i<220;i++)r(i*113%500,110+i*71%90,3,1,leaf[i%4]);
    if(key==='lake'){
      disc(250,139,219,44,leaf[0]);disc(250,138,217,42,night?'#22517a':'#4198ac');
      for(let i=0;i<120;i++){
        const y=104+i*17%68;
        const x=250+Math.sin(i*3)*Math.sqrt(42**2-(y-138)**2)*4;
        r(x,y,5+i%11,1,night?'#477099':'#81ced1');
        if(i%9===1){disc(x,y,6,2,leaf[1]);disc(x,y-2,2,1,'#ffa6a1');}
      }
      for(const x of [20,108,381,478]){
        for(let j=0;j<4;j++) {
          const y=182-(x<40||x>460?16:5)+j%2*3;
          r(x+j*3,y-15,1,17,leaf[0]);r(x+j*3-1,y-19,2,6,night?'#704449':'#a75a3c');
        }
      }
      for(let i=0;i<12;i++)box(200,133+i*6,100,7,night?'#6b5265':'#ca895a');
      for(const x of [201,294])for(let j=0;j<3;j++){
        box(x,122+26*j,6,24,ink);r(x+1,123+26*j,4,5,ivory);
      }
      for(const x of [202,293]){
        for(let y=134;y<194;y+=26){
          r(x,y-6,4,3,night?amber:ivory);
          if(y<186){
            r(x+1,y-3,2,21,ink);
            r(x+1,y-3,1,21,'#ffd192');
          }
          if(night)glow(x,y-6,10);
        }
      }
      for(const x of [61,390]){
        for(const a of [5,40])box(x+a,176,5,22,steel);
        for(let j=0;j<3;j++)box(x,173+j*6,50,7,night?'#76546a':'#bf6844');
      }
      for(const x of [31,151,348,469])tree(x,190,x===151);
      lamp(185,192);lamp(315,192);
    }else{
      box(20,113,460,87,night?'#333d53':'#646775');
      for(let j=0;j<10;j++){
        const x=27+j*45;
        r(x,119,2,49,ivory);r(x,118,45,2,ivory);
        if(j===1||j===4||j===5||j===8)continue;
        const color=['#ce544e','#387b8c','#d69249','#85a7ba'][j%4];
        disc(x+23,163,21,4,shadow);
        box(x+5,112,35,51,color);glass(x+8,125,29,16,false);
        box(x+7,141,31,15,color);
        for(const a of [9,30]){r(x+a,155,6,4,lit);glow(x+a,157,9);}
        r(x+17,157,11,4,ink);
      }
      for(const x of [75,390]){
        box(x+5,117,28,46,night?'#1e6464':'#439480');
        box(x+10,98,18,31,ivory);
        box(x+12,101,14,14,'#196172');r(x+15,107,8,2,'#8affc2');
        box(x+25,110,7,12,steel);r(x+29,115,2,14,ink);r(x+21,127,9,2,ink);
        box(x+16,119,5,10,steel);r(x+11,140,16,3,ivory);
        for(let i=0;i<6;i++)r(x+17-i,140+i*2,5,2,ivory);
      }
      for(let j=0;j<14;j++)r(38+j*32,183,14,2,ivory);
      for(const x of [15,485]){tree(x,161);lamp(x,192);}
      box(232,91,36,36,'#305078');sign(250,110,'P',lit,24);
      for(const x of [55,411]){
        box(x,170,32,7,ink);
        for(let k=0;k<4;k++)r(x+1+k*8,171,4,5,amber);
        box(x+12,174,8,19,steel);
        r(x+14,177,4,3,'#76ffd6');
        glow(x+16,178,10);
      }
    }
  }
  c.restore();
}
