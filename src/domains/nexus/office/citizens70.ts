import {shops} from './urbanHours';

// No simulated person ever gets an agent id. A stable block and job reproduce
// the same identity on another device, after a reload or after camera culling.
type Job='barista'|'reader'|'courier'|'gardener'|'vendor'|'regular'|'driver';
export function citizen70(block:number,job:Job){
  const jobs:Job[]=['barista','reader','courier','gardener','vendor','regular','driver'];
  const first=['Dora','Yara','Ana','Luiz','Rosa','Teo','Flora','Edu','João','Lia','Ivo','Raul','Beto'];
  const last=['Lima','Cruz','Sales','Simões','Reis','Franco','Sousa','Silva','Amaral','Couto','Santos','Luz','Paz'];
  const slot=jobs.indexOf(job);
  const look=block*jobs.length+slot;
  return {id:'citizen/'+block+'/'+job,job,block,look,name:first[(look*5)%first.length]+' '+last[Math.floor(look/first.length)%last.length]};
}

export function streetSchedule70(index:number,hour:number,rain:boolean){
  const rush=hour>=6&&hour<10||hour>=17&&hour<20;
  const lunch=hour>=11&&hour<15;
  const quiet=hour>=23||hour<5;
  const garden=index%3===2;
  const vendor=index%3===1&&hour>=10&&hour<22;
  return {
    rush,lunch,quiet,garden,vendor,regular:vendor&&(lunch||hour>=18),
    gardener:garden&&hour>=6&&hour<16,
    barista:index===0&&hour>=shops.cafe.start&&hour<shops.cafe.end,
    reader:index===0&&hour>=shops.books.start&&hour<shops.books.end,
    courier:(index===1||index===16||index===20)&&hour>=8&&hour<20,
    shelter:rain&&!quiet,
    // All lanes use the same pedestrian phase. Extra cars occupy free slots.
    cars:quiet?1:rush?4:3,walkers:quiet?3:rain?4:rush?9:6,
  };
}

export function foliage70(month:number,seed:number){
  // Southern hemisphere months, zero-based. Keep evergreens through winter.
  if(month>=2&&month<=4&&seed%3!==0)return 1;
  if(month>=5&&month<=7&&seed%3!==0)return 3;
  if(month>=8&&month<=10&&seed%4===1)return 4;
  return seed%9===2?1:seed%2===0?2:0;
}

const ease=(value:number)=>{
  const p=Math.min(1,Math.max(0,value));
  return p*p*(3-2*p);
};

// Approach along the existing central aisle, reverse into the vacant space
// beside the P sign, then pull out towards the exit. Distances in art pixels.
export function parking70(t:number){
  const phase=t%44;
  const backing=ease((phase-5)/3);
  const departing=ease((phase-32)/3);
  const inBay=backing-departing;
  return {
    x:382-106*ease(phase/5)+106*ease((phase-35)/5),
    y:183-39*inBay,
    angle:-Math.PI/2*(1-ease((phase-4)/1.5)+ease((phase-34.5)/1.5)),
    reversing:phase<8,
    parked:phase>=8&&phase<32,
  };
}
