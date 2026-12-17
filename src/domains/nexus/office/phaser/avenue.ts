import Phaser from 'phaser';
import {blocks,center,journey,type Block} from '../cityJourney';
import {shops,shopFor,isShopOpen,type Shop} from '../urbanHours';
import {drawBlock} from './avenueArt';
import {ride,traffic} from './transit';
import {paintEvolution,type CityEvolution} from './evolution45';
import {outdoorAttire} from './outdoorActor45';
import {sunlight,weatherDynamics,paintSky,type Conditions} from './sky';
import type {OfficeAgent} from '../officeModel';
import {officeAppearance} from '../../officeArt/HabblaudCharacter';
import {renderCharacter,CHAR_W,CHAR_H} from '../../officeArt/art/character/render';
import type {CharacterFrameRequest} from '../../officeArt/art/api';

export type StreetState={
  cinematic?:boolean; evolution?:CityEvolution;
  block:Block; levels:number; lighting:string; weather?:Conditions;
  animated:boolean; paused:boolean; seconds:number; subject?:string;
  travelers:{agent:OfficeAgent;since:number;block:Block}[];
  show:(shop:Shop|'tower')=>void;
};

function landscape(c:CanvasRenderingContext2D,night:boolean,now:number,levels:number){
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  rect(0,60,2000,300,night?'#26334c':'#bac4ae');
  rect(0,200,2000,160,night?'#394355':'#caba9f');
  for(let i=0;i<2000;i+=20)for(let j=200;j<360;j+=10)
    rect(i,j,19,9,night?'#46516a':(i+j)%60?'#dfd1b9':'#e5d9c5');
  rect(0,252,2000,61,'#25313f');rect(0,255,2000,55,night?'#263044':'#515967');
  for(let x=0;x<2000;x+=32)rect(x,282,16,1,'#e2c47b');
  for(let x=0;x<2000;x+=500){
    for(let i=0;i<10;i++)rect(x+225,257+i*5,50,3,night?'#637387':'#d7d6cb');
    for(const a of [22,465]){
      rect(x+a-6,242,15,3,'#3c4650');rect(x+a,201,3,43,'#223243');
      rect(x+a-4,195,11,11,'#243445');rect(x+a-2,197,7,7,night?'#ffe193':'#faf6d2');
    }
    for(let i=0;i<7;i++){
      const dx=x+45+i*70;
      rect(dx-15,348,36,12,'#24504f');rect(dx,327,4,33,'#653832');
      for(const [ox,oy,r,color] of [[0,0,18,night?'#153041':'#285952'],[-4,-5,14,night?'#244454':'#49835f'],[6,-7,9,night?'#34596a':'#89ad65']] as const){
        c.fillStyle=color;c.beginPath();c.arc(dx+ox,335+oy,r,0,2*Math.PI);c.fill();
      }
    }
  }
  blocks.forEach((key,i)=>{
    c.save();c.translate(i*500,0);drawBlock(c,key,night,k=>isShopOpen(k,now),levels);c.restore();
  });
}

export class Avenue extends Phaser.Scene {
  private street!:Phaser.Textures.CanvasTexture;
  private backdrop=document.createElement('canvas');
  private sky=document.createElement('canvas');
  private frames=new Map<string,HTMLCanvasElement>();
  private sceneKey='';
  private lastDraw=-100;
  private cached='';
  private from=0;
  private start=0;
  private position=0;
  private reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  constructor(private read:()=>StreetState){super('city-hub');}
  create(){
    this.street=this.textures.createCanvas('avenue',2000,360)!;
    this.backdrop.width=this.sky.width=2000;this.backdrop.height=360;this.sky.height=60;
    this.add.image(0,0,'avenue').setOrigin(0);
    this.cameras.main.setBounds(0,0,2000,360);
    this.input.on('pointerup',(p:Phaser.Input.Pointer)=>{
      if(p.event.target!==this.game.canvas||p.getDistance()>9)return;
      const {x,y}=this.cameras.main.getWorldPoint(p.x,p.y);
      if(y<40||y>205)return;
      if(Math.abs(x-250)<80)this.read().show('tower');
      else {
        const shop=(Object.keys(shops) as Shop[]).find(k=>Math.abs(x-shops[k].x)<74);
        if(shop)this.read().show(shop);
      }
    });
  }
  private drawActor(c:CanvasRenderingContext2D,agent:OfficeAgent,req:CharacterFrameRequest,x:number,y:number){
    const key=agent.id+JSON.stringify(req);
    let image=this.frames.get(key);
    if(!image){
      const sprite=renderCharacter(req);
      image=document.createElement('canvas');image.width=CHAR_W;image.height=CHAR_H;
      image.getContext('2d')!.putImageData(new ImageData(sprite.buf.data,CHAR_W,CHAR_H),0,0);
      if(this.frames.size>=384)this.frames.clear();
      this.frames.set(key,image);
    }
    c.fillStyle='#1f25384d';c.fillRect(x-9,y-2,18,4);
    c.drawImage(image,x-CHAR_W/2,y-44);
  }
  update(time:number){
    const state=this.read(),now=Date.now();
    const reduced=this.reduced.matches;
    const still=reduced||!state.animated;
    const light=sunlight(now,state.lighting,state.weather),night=light.daylight<.36;
    const rain=!!state.weather?.rain;
    const key=[night,new Date(now).getHours(),state.levels].join(':');
    const changed=this.sceneKey!==state.block;
    if(changed){
      this.from=this.sceneKey?this.position:center(state.block);
      this.sceneKey=state.block;this.start=time;
    }
    const duration=Math.min(4800,state.seconds*570);
    const p=reduced?1:Math.min(1,(time-this.start)/duration);
    const ease=p*p*(3-2*p);
    const served=new Map<string,number>();
    const people=state.travelers.slice().sort((a,b)=>a.since-b.since).flatMap(({agent,block,since})=>{
      const choice=shopFor(block,agent.look,now);
      const delay=choice?Math.ceil(Math.max(0,(served.get(choice)??0)-since)/3000):0;
      const trip=journey(agent,block,since,now,delay);
      if(trip&&choice)served.set(choice,since+3000*(delay+1));
      return trip?[{agent,block,finished:now-since-20000-delay*3000,...trip}]:[];
    });
    // Walk from the storefront to the curb, wait for green and cross together.
    // The same 16-second phase drives the lights, cars and foot traffic.
    for(const block of blocks){
      const group=people.filter(v=>v.done&&v.block===block);
      for(let i=0;i<group.length;i++){
        const v=group[i],partner=group[i%2?i-1:i+1];
        const elapsed=Math.min(v.finished,partner?.finished??v.finished);
        if(still||elapsed<1800)continue;
        const approach=Math.min(1,(elapsed-1800)/5600);
        const cycle=Math.floor(time/16000);
        const firstGreen=Math.ceil((time-elapsed+7400)/16000);
        const phase=time%16000;
        const cross=cycle<firstGreen?0:Math.min(1,Math.max(0,(phase-500)/2900));
        const y=cycle<firstGreen?0:(cycle-firstGreen)%2===0?cross:1-cross;
        const walk=cycle<firstGreen?0:Math.sin(Math.PI*Math.min(1,Math.max(0,(phase-4000)/12000)));
        const target=center(block)-16+(i%2)*27+walk*91;
        v.direction=(approach<1?target>=v.x:phase<10000)?1:-1;
        v.x+=(target-v.x)*approach;
        v.y+=(239+76*y+Math.floor(i/2)*4-v.y)*approach;
        v.walking=approach<1||cross>0&&cross<1||walk>0;
      }
    }
    const focus=people.find(v=>v.agent.id===state.subject);
    const target=focus?.x??center(state.block);
    if(changed||!state.paused){
      this.position=this.from+(target-this.from)*ease;
      const zoom=reduced?1:1+(state.cinematic?(focus?.x ? .44:.18)*Math.sin(Math.PI*Math.min(1,(time-this.start)/(state.seconds*1000))):Math.min(.14,(time-this.start)/70000))*ease;
      this.cameras.main.setZoom(zoom).centerOn(this.position,180+16*ease);
    }
    if(!changed&&key===this.cached&&time-this.lastDraw<(still?450:40))return;
    this.lastDraw=time;
    if(key!==this.cached){
      this.cached=key;
      const ctx=this.backdrop.getContext('2d')!;ctx.clearRect(0,0,2000,360);
      landscape(ctx,night,now,state.levels);
    }
    const c=this.street.context;
    const t=still?0:time;
    c.imageSmoothingEnabled=false;
    paintSky(this.sky.getContext('2d')!,light,now,rain,state.weather?.clouds??.2,still,false);
    c.drawImage(this.sky,0,0);c.drawImage(this.backdrop,0,0);
    for(let i=0;i<4;i++){
      const phase=t/4200+i*.44;
      const x=Math.round((i<2?1135:1350)+28*Math.sin(phase)),y=Math.round(138+7*Math.cos(phase)+i%2*6);
      const d=Math.sign(Math.cos(phase));
      c.fillStyle=night?'#75a2ad':'#97dbd8';c.fillRect(x-8,y,17,1);
      c.fillStyle=night?'#91aebb':'#fff0c5';c.fillRect(x-5,y-4,10,4);
      c.fillRect(x+2*d-2,y-7,5,4);c.fillStyle='#ec9246';c.fillRect(x+5*d-1,y-5,3,2);
    }
    const weather=weatherDynamics(state.weather,now);
    if(state.evolution)paintEvolution(c,t,state.evolution,night);
    if(weather.wetness>0){
      c.save();c.globalAlpha=weather.wetness*.35;
      for(let k=0;k<33;k++){
        const x=k*183%2000,y=217+k*17%32;
        c.fillStyle=night?'#82c5ee':'#8da8b1';
        c.beginPath();c.ellipse(x,y,22,3,0,0,2*Math.PI);c.fill();
        c.fillStyle=night?'#ffd694':'#edf6fa';c.fillRect(x-10+Math.sin(t/600+k)*4,y,17,1);
      }
      c.restore();
    }
    if(night){
      for(let i=0;i<4;i++)for(const x of [22,465]){
        const u=i*500+x;
        const beam=c.createRadialGradient(u,224,2,u,224,38);
        beam.addColorStop(0,'#ffdb7f70');beam.addColorStop(1,'#ffd55600');
        c.fillStyle=beam;c.fillRect(u-40,184,80,80);
      }
    }
    traffic(c,t,night,rain,people.filter(v=>v.riding));
    for(const v of people.sort((a,b)=>a.y-b.y)){
      const {agent,choice,done}=v;
      if(v.visiting)continue;
      const x=Math.round(v.x),y=Math.round(v.y);
      if(v.riding)ride(c,x,y,v.mode,v.direction,t,night);
      else {
        const appearance=officeAppearance(agent.look,agent.color,agent.appearance,agent.name,state.weather?.temperature);
        outdoorAttire(appearance,state.weather?.temperature,rain);
        this.drawActor(c,agent,{
        appearance,
        dir:v.walking?(v.direction===1?'right':'left'):'down',
        pose:v.walking?'walk':done&&choice==='cafe'?'drink':'stand',
        frame:v.walking?Math.floor(t/105)%8:Math.floor(t/730)%2,
        held:!done||!choice?undefined:choice==='books'?'book':choice==='cafe'?'coffee':choice==='restaurant'?'tray':'shopping',
      },x,y);
        if(rain){
          c.fillStyle='#3a3241';c.fillRect(x+9,y-42,2,26);
          c.fillStyle=agent.color||'#da6659';
          c.beginPath();c.arc(x,y-36,19,Math.PI,Math.PI*2);c.fill();
          c.fillStyle='#ffdda1';c.fillRect(x-17,y-37,34,2);
        }
      }
      const text=agent.name.slice(0,18);
      c.font='bold 9px sans-serif';c.textAlign='center';
      const width=Math.ceil(c.measureText(text).width)+10;
      const top=y-(v.riding?42:rain?71:57);
      c.fillStyle='#142435de';c.fillRect(x-width/2,top,width,13);
      c.fillStyle='#fff';c.fillText(text,x,top+10);
    }
    if(state.weather?.fog){c.fillStyle='#cfdfe338';c.fillRect(0,0,2000,360);}
    if(rain){
      c.fillStyle='#b9e4ff80';
      for(let i=0;i<160+850*weather.showers;i++){
        const y=Math.floor((i*79+t/(7-weather.showers*3))%360);
        c.fillRect(Math.floor((i*723+2000+weather.drift*y*.4)%2000),y,1,3+weather.showers*6);
      }
    }
  }
}
