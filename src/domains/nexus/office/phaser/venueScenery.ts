import { venueOf } from "../lifeFloors";
import type { OfficeArea, OfficeProp } from "../officeModel";
import type { Obstacle } from "../officeNavigation";
import { roomPlan } from "./officePlan";

// Paint once, on a 2 px grid. Keep the upper arcade, doorways and lift landing clear.
export function drawVenueScenery(
  ctx: CanvasRenderingContext2D,
  areas: OfficeArea[],
  props: OfficeProp[],
): Obstacle[] {
  const theme = venueOf(areas[0]);
  if (!theme) return [];
  ctx.save();
  ctx.scale(2,2);
  ctx.beginPath();
  ctx.rect(0,theme==='garden'||theme==='terrace'?32:43,500,288);
  ctx.clip();
  const boxes: Obstacle[] = [];
  const rooms = areas.filter(a => !a.openPlan).map(a => ({
    x:a.x*10, y:a.y*6.4, w:roomPlan(a,areas).width, h:206
  }));
  const occupied = props.filter(p=>!p.hidden).map(p=>({x:p.x*10,y:p.y*6.4,w:p.size,h:p.size}));
  // A custom layout takes precedence. A decorative fixture and its collision
  // footprint are always installed together or both omitted.
  function place(x:number,y:number,w:number,h:number,render:()=>void) {
    const obstacle={x:2*x,y:2*y,w:2*w,h:2*h};
    if([...rooms,...occupied,...boxes].some(b=>Math.abs(obstacle.x-b.x)<w+b.w/2+8 && Math.abs(obstacle.y-b.y)<h+b.h/2+8))return;
    boxes.push(obstacle);
    render();
  }
  let seed = 3217;
  function rand(n:number) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(seed/4294967296*n);
  }
  function r(x:number,y:number,w:number,h:number,c:string) {
    ctx.fillStyle=c;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function oval(x:number,y:number,w:number,h:number,c:string) {
    for(let i=-h;i<=h;i++){
      const d=Math.round(w*Math.sqrt(1-(i/(h+.5))**2));
      r(x-d,y+i,d*2+1,1,c);
    }
  }
  const edge="#292336",brass="#d7a663",light="#ffde97";
  function slab(x:number,y:number,w:number,h:number,depth:number,top:string,face:string) {
    r(x+3,y+5,w+2,h+depth,"#150f263e");
    r(x,y,w,h+depth,edge); r(x+1,y+1,w-2,h+depth-2,face);
    r(x+1,y+1,w-2,h-1,top); r(x+2,y+1,w-4,1,"#ffffff62");
    r(x+1,y+h,w-2,1,"#24172d91");r(x+w-4,y+2,3,h+depth-3,"#12112636");
  }
  function flower(x:number,y:number){
    const c=["#ffe8b4","#ffaaa3","#fcdd72","#efb1dc"][rand(4)];
    r(x,y,1,4,"#355c49");r(x-1,y+2,2,1,"#bad875");r(x-1,y-1,3,1,c);r(x,y-2,1,3,c);r(x,y-1,1,1,"#c57138");
  }
  function tree(x:number,y:number,pink:boolean){
    oval(x+4,y,22,6,"#1b363957");oval(x,y,10,3,"#27363d88");
    r(x-3,y-28,7,28,"#45383a");r(x-2,y-22,2,20,"#a96f42");
    for(let i=0;i<13;i++)for(const side of [-1,1])r(x+i*side,y-13-i,3,5,"#624239");
    const p = pink?["#743951","#ae5574","#de7591","#ffb59c","#ffe0b7"]:["#20413e","#295c46","#418154","#78a859","#bad16e"];
    for(const [dx,dy,size] of [[0,-35,17],[-13,-29,11],[13,-30,12],[-5,-22,13],[6,-19,9],[-5,-39,12],[6,-35,10]]){
      for(let i=0;i<4;i++)oval(x+dx-i,y+dy-i*2,size-i,Math.floor(size*.78)-i,p[i]);
      for(let i=0;i<16;i++)r(x+dx+rand(size*2)-size-1,y+dy+rand(size)-size,2,1,p[rand(3)+2]);
    }
  }
  function stripe(y:number,w:number,base:string,band:string) {
    r(0,y-w,500,w*2,edge);r(0,y-w+1,500,2*w-2,base);
    for(const s of [-1,1]){
      r(0,y+s*(w-3),500,1,band);
      for(let x=1;x<500;x+=6)r(x,y+s*(w-5),3,1,band);
    }
  }
  if(theme==="garden"){
    r(0,32,500,288,"#639458");
    for(let x=0;x<500;x+=7){
      const h=rand(8);
      oval(x,35,9,4+h,"#2d694b");
      oval(x+3,34,8,3+h,"#488749");
      flower(x+1,36);
    }
    for(let i=0;i<4200;i++){
      const x=rand(500),y=43+rand(277);
      r(x,y,rand(4)+1,1,["#537e4f","#82aa5e","#98b961","#537f4c"][rand(4)]);
      if(i%19===0)flower(x,y);
    }
    // Narrow curved paths lead to individual benches.
    for(const x of [95,250,405]){
      for(let j=0;j<16;j++){
        const center=x+Math.sin(j*.41)*12;
        const y=78+j*6;
        oval(center,y,46-j*2,6,"#a58657");
        oval(center,y-1,44-j*2,5,"#e7cf9c");
        for(let k=-1;k<2;k++)r(center+k*10,y-1,6,1,"#b38d57");
      }
    }
    for(let j=0;j<21;j++){
      const y=177+j*6;
      oval(250+11*Math.cos(y*.059),y,20,6,"#b09968");
      oval(250+11*Math.cos(y*.059),y-1,18,5,"#dcc083");
    }
    // Two winding flagstone paths and a koi pond.
    for(let x=0;x<500;x+=12)for(const mid of [169,299]){
      const y=mid+Math.sin(x/36)*4;
      for(let i=-1;i<2;i++){
        const left=x+(i===0?5:0);
        r(left,y+i*7-4,11,7,"#6c714f");r(left,y+i*7-4,11,6,["#ccb27e","#d6bc8d","#c0ac7d"][rand(3)]);
        r(left+1,y+i*7-4,9,1,"#e7d2a2");
      }
    }
    place(78,236,114,74,()=>{
      for(const [x,y,w,h] of [[77,238,53,29],[101,222,29,20],[48,224,23,16]]){
        for(const [i,c] of ["#405e4c","#a89972","#5c675f","#245364","#377c82","#4e9fa0"].entries())
          oval(x,y,w-i,h-i,c);
      }
      for(let i=0;i<80;i++)r(38+rand(76),221+rand(33),rand(6)+1,1,"#a7f5d558");
      for(const [x,y] of [[44,224],[101,241],[68,250],[111,220],[50,233]]){
        oval(x,y+2,5,3,"#23545b");oval(x,y,5,3,"#8bb94d");r(x,y,5,1,"#50884a");flower(x-3,y-1);
      }
      for(const [x,y] of [[76,232],[86,243],[89,225]]){
        oval(x+1,y+2,5,2,"#207785");oval(x,y,5,2,"#fff5d4");r(x-2,y-2,4,4,"#f57840");r(x-7,y-1,3,3,"#ffb065");r(x+3,y,1,1,edge);
      }
      tree(32,217,true);
    });
    place(412,235,108,55,()=>{
      for(let i=0;i<200;i++)flower(362+rand(100),220+rand(40));
      for(const x of [381,443,412])tree(x,x===412?246:232,x===412);
      for(let i=0;i<40;i++)r(373+rand(80),249+rand(13),2,1,"#ffceac");
    });
  } else if(theme==="terrace" || theme==="library"){
    const deck=theme==="terrace";
    r(0,43,500,277,deck?"#715043":"#4b3130");
    for(let y=43;y<320;y+=7)for(let x=-45+(y%2)*24;x<500;x+=46){
      r(x,y,45,6,(deck?["#ba7750","#bc8052","#b37551"]:["#925340","#89523c","#885038"])[rand(3)]);
      r(x,y,45,1,"#ffefab40");r(x+rand(15),y+rand(3)+2,rand(20)+7,1,"#6a422937");
    }
    if(deck){
      r(0,32,500,11,"#623f33");
      r(0,32,500,4,"#ecb36a");
      for(let i=0;i<500;i+=24){
        r(i,33,3,12,edge);r(i,34,1,9,brass);
        if(i%72===0){r(i-2,33,7,7,edge);r(i,34,3,4,light);}
      }
      for(const x of [135,365]){
        oval(x,116,74,29,"#6738405e");
        oval(x,113,72,29,"#31575e");oval(x,113,69,27,"#ffd298");oval(x,113,66,25,"#427976");
        for(let k=-4;k<=4;k++)r(x-55,115+4*k,110,1,"#8ec9a444");
      }
      for(const x of [38,250,462]){
        place(x,74,38,22,()=>{
          oval(x+7,77,24,8,"#35263c55");
          slab(x-11,73,22,4,5,"#ddb272","#7e5034");
          r(x-1,46,3,29,"#855936");
          for(let i=-24;i<=24;i++){
            const h=17-Math.floor(Math.abs(i)*.52);
            r(x+i,59-h,1,h+3,edge);
            r(x+i,60-h,1,h+1,Math.abs(i)%18<9?"#e67351":"#ffe6ac");
          }
          r(x-2,41,5,4,brass);
        });
      }
    }
    for(const x of [86,414]){
      if(deck){
        place(x,230,114,56,()=>{
          for(const dx of [-46,44])for(const y of [199,248])slab(x+dx,y,5,4,12,brass,"#6e4741");
          for(let i=0;i<10;i++){
            const xx=x-50+11*i;
            r(xx+7,204,6,57,"#482f3c4a");slab(xx,187,6,54,2,"#d49a62","#8c5442");
            for(let j=0;j<8;j++)oval(xx+rand(8),187+rand(10),4,2,["#346848","#76a556","#9fbc52"][rand(3)]);
          }
          slab(x-56,186,113,4,5,"#f7c179","#805035");slab(x-56,237,113,4,5,"#ebaf67","#73442f");
          for(let i=-5;i<=5;i++) {
            const y=246+Math.round(6*Math.cos(i/3));r(x+10*i-5,y,11,1,edge);r(x+10*i-1,y+1,3,3,light);
          }
        });
      }else{
        place(x,227,102,67,()=>{
          for(const top of [184,228]){
            slab(x-49,top,98,8,33,"#bd8051","#593136");
            for(const y of [top+9,top+24]){
              r(x-46,y,92,14,"#382337");
              for(let i=0;i<30;i++){
                const h=7+rand(6),left=x-45+i*3;
                r(left,y+13-h,2,h,["#b8604c","#77a195","#d5a561","#766b90","#b58265"][rand(5)]);
                r(left,y+15-h,2,1,"#fff0b697");
              }
              r(x-47,y+14,94,1,brass);
            }
            for(const dx of [-48,0,46])r(x+dx,top+7,2,33,"#ac6445");
          }
          for(let i=0;i<6;i++)r(x-23+i,232+i*7,13,2,light);
          for(let i=0;i<42;i++)for(const dx of [-23,-12])r(x+dx+Math.floor(i/7),229+i,2,1,"#c9814d");
        });
      }
    }
    for(const y of [170,302])stripe(y,12,deck?"#65787a":"#366059",deck?"#f6dfa5":brass);
  } else if(theme==="spa"){
    r(0,43,500,277,"#51757c");
    for(let y=43;y<320;y+=12)for(let x=0;x<500;x+=12){
      r(x,y,11,11,["#91b6b4","#96bcb7","#96b8b6"][rand(3)]);
      r(x,y,11,1,"#cde3d9");r(x,y,1,11,"#bbe0d6");
      r(x+10,y+10,3,3,"#537e88");
    }
    for(const y of [170,301])stripe(y,11,"#457c85","#c3eee3");
    for(const x of [85,415])place(x,227,110,69,()=>{
      // Lockers, changing bench and a stack of towels.
      slab(x-54,186,108,8,41,"#e7d0a3","#364c5f");
      for(let i=0;i<6;i++){
        const left=x-52+i*17;
        r(left,196,16,37,"#80abaf");r(left+1,197,1,35,"#d0e4ce");
        r(left+14,197,2,35,"#629197");
        for(const y of [200,202,204,228])r(left+4,y,8,1,"#456777");
        r(left+3,212,3,5,"#486274");r(left+3,212,2,2,light);
        r(left+7,214,5,2,"#e9ebcd");
      }
      slab(x-47,244,94,12,6,"#d7a562","#785043");
      for(const y of [247,251,255])r(x-46,y,92,1,"#926344");
      for(let i=0;i<3;i++)slab(x+14+i,245-i*4,21,3,2,i===1?"#79b6b6":"#fff6df","#b3bfba");
      for(const dx of [-30,-21]){r(x+dx,238,6,12,"#508792");r(x+dx+1,236,4,3,light);r(x+dx,242,6,4,"#f6e9ba");}
    });
  } else {
    const film=theme==="cinema", accent=film?"#f3c170":"#66eaea";
    r(0,43,500,277,film?"#36233b":"#201f38");
    for(let y=44;y<320;y+=10)for(let x=0;x<500;x+=10){
      if(film){
        r(x+4,y+2,1,5,"#7a3e54");r(x+2,y+4,5,1,"#70384e");r(x+4,y+4,1,1,"#c37e65");
      }else{
        r(x,y,9,9,rand(2)?"#403955":"#393751");r(x+1,y+1,7,1,"#504768");
      }
    }
    for(const y of [170,302]){
      stripe(y,13,film?"#9d3449":"#383453",accent);
      for(let x=0;x<500;x+=8){
        if(film){
          for(const dy of [-9,8])r(x,y+dy,3,2,"#f4af69");
        }else{
          const height=1+Math.round(Math.abs(Math.sin(x*.08)*Math.cos(x*.05))*6);
          r(x,y-height,3,height*2,"#7873a1");r(x,y-height,3,1,accent);
        }
      }
    }
    for(const [xCenter,y] of [[24,232],[476,232]])place(xCenter,y,38,66,()=>{
      ctx.save();
      ctx.translate(xCenter,0);
      ctx.scale(.63,.9);
      ctx.translate(0,26);
      ctx.translate(-250,0);
      if(film){
        // Projector booth and a striped concession counter.
        slab(222,y-26,56,12,43,"#9b5360","#482337");
        r(225,y-11,50,28,"#211f31");
        for(let i=0;i<12;i++)r(226+i*4,y-24,4,12,i%2?"#fbd793":"#bc4051");
        for(let i=0;i<11;i++)r(226+i*4,y-14,2,2,"#ffedab");
        if(xCenter===24){
          for(const x of [241,259]){
            oval(x,y,9,9,"#52405a");oval(x,y,8,8,"#ccb1a6");
            for(const dx of [-3,3])for(const dy of [-3,3])oval(x+dx,y+dy,2,2,"#473949");
          }
          slab(237,y+9,27,4,7,"#907484","#58495f");r(264,y+11,6,6,brass);
        }else{
          for(const x of [235,249,263]){
            for(let i=0;i<9;i++)r(x-4+i,y+5,1,12,i%2?"#a93941":"#ffe6be");
            for(let i=0;i<16;i++)r(x-5+rand(10),y+rand(6),2,2,rand(2)?light:"#fff0c2");
          }
        }
        slab(220,y+17,60,5,7,"#e6af73","#884052");
        for(let i=0;i<14;i++)r(223+i*4,y+24,2,2,light);
      }else{
        slab(222,y-29,56,10,49,"#716488","#1c192c");
        for(const x of [236,264]){
          for(const dy of [-9,10]){
            oval(x,y+dy,10,10,"#494559");oval(x,y+dy,8,8,"#181b2c");oval(x,y+dy,6,6,"#343348");
            oval(x,y+dy,3,3,dy>0?accent:"#bb86ec");r(x-2,y+dy-2,2,1,"#f0cafa");
          }
        }
        for(let i=0;i<9;i++)r(248,y+17-i*4,4,2,i<6?accent:"#f483a9");
        r(224,y-27,51,1,accent);r(224,y+26,51,1,"#eb7bad");
      }
      ctx.restore();
    });
  }
  ctx.restore();
  return boxes;
}
