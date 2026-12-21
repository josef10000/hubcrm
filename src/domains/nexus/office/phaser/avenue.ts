import {avenues as original,loop60} from '../cityLoop';
import {riverPath,landscape70,animate70} from './valley70';
import {paintDistrict60,animateDistrict60,paintProgress70} from './districts60';
import {results60} from './results60';
import type {CityVisual60} from '../cityTypes60';
import {kits} from '../floorKit';
import {planOfficeLife} from '../useOfficeLife';
import {trackPoint} from '../urban45';
import {drawCampus,animateCampus} from './campusArt';
import {park50} from './parks50';
import {streetLife50} from './streetLife50';
import {depth50} from './depth50';
import type {OfficeFloor} from '../officeModel';
import Phaser from 'phaser';
import {blocks,center,type Block} from '../cityJourney';
import {shops,shopFor,isShopOpen,type Shop} from '../urbanHours';
import {drawBlock} from './avenueArt';
import {paintWalk80,wetWalk80} from './walk80';
import {ride,traffic,signalTrip} from './transit';
import {paintEvolution,type CityEvolution} from './evolution45';
import {outdoorAttire,outdoorPose} from './outdoorActor45';
import {sunlight,weatherDynamics,paintSky,type Conditions} from './sky';
import type {OfficeAgent} from '../officeModel';
import {officeAppearance} from '../../officeArt/HabblaudCharacter';
import {renderCharacter,CHAR_W,CHAR_H} from '../../officeArt/art/character/render';
import type {CharacterFrameRequest} from '../../officeArt/art/api';

export type StreetState={
  audio?:ReturnType<typeof import('./soundscape').soundscape>;
  visual:CityVisual60;
  openFacade:(index:number,slot:number)=>void;
  cinematic?:boolean; evolution?:CityEvolution;
  venues:{floor:OfficeFloor;key:string;agents:OfficeAgent[]}[];
  block:string; levels:number; lighting:string; weather?:Conditions;
  animated:boolean; paused:boolean; seconds:number; subject?:string;
  travelers:{agent:OfficeAgent;since:number;block:Block}[];
  show:(shop:Shop|'tower')=>void;
};

function landscape(c:CanvasRenderingContext2D,night:boolean,now:number,levels:number,level:number){
  const {width:circumference,route:avenues}=loop60(level);
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  rect(0,60,circumference,300,night?'#26334c':'#bac4ae');
  rect(0,200,circumference,160,night?'#394355':'#caba9f');
  for(let i=0;i<circumference;i+=20)for(let j=200;j<360;j+=10)
    rect(i,j,19,9,night?'#46516a':(i+j)%60?'#dfd1b9':'#e5d9c5');
  rect(0,252,circumference,61,'#25313f');rect(0,255,circumference,55,night?'#263044':'#515967');
  for(let x=0;x<circumference;x+=32)rect(x,282,16,1,'#e2c47b');
  for(let x=0;x<circumference;x+=500){
    paintWalk80(c,x/500,night);
    for(let i=0;i<10;i++)rect(x+225,257+i*5,50,3,night?'#637387':'#d7d6cb');
    for(const a of [22,465]){
      rect(x+a-6,242,15,3,'#3c4650');rect(x+a,201,3,43,'#223243');
      rect(x+a-4,195,11,11,'#243445');rect(x+a-2,197,7,7,night?'#ffe193':'#faf6d2');
    }
  }
  avenues.forEach((key,i)=>{
    if(i<4)return;
    c.save();c.translate(i*500,0);
    if(i>=original.length){
      paintDistrict60(c,i-original.length,night,level);
      c.restore();return;
    }
    park50(c,i,key,night);
    if(kits[key]||key==='pool'){
      c.save();
      c.beginPath();c.rect(90,0,320,205);c.clip();
      c.translate(90,0);c.scale(.32,.32);
      if(key==='pool')drawCampus(c,'pool');
      else kits[key].draw(c);
      c.restore();
      if(night){c.fillStyle='#08163975';c.fillRect(90,0,320,205);}
    }
    c.restore();
  });
  blocks.forEach((key,i)=>{
    c.save();c.translate(i*500,0);drawBlock(c,key,night,k=>isShopOpen(k,now),levels);c.restore();
  });
}

export class Avenue extends Phaser.Scene {
  private effects!:Phaser.GameObjects.Graphics;
  private surface=document.createElement('canvas');
  private side!:Phaser.Textures.CanvasTexture;
  private sideImage!:Phaser.GameObjects.Image;
  private banks=new Map<string,HTMLCanvasElement>();
  private panY=0;
  private panX=0;
  private street!:Phaser.Textures.CanvasTexture;
  private backdrop=document.createElement('canvas');
  private sky=document.createElement('canvas');
  private frames=new Map<string,HTMLCanvasElement>();
  private sceneKey='';
  private lastDraw=-100;
  private cached='';
  private from=0;

  private position=0;
  private reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  constructor(private read:()=>StreetState){super('city-hub');}
  private loop=loop60(0);
  create(){
    this.loop=loop60(this.read().visual.level);
    const circumference=this.loop.width;
    this.effects=this.make.graphics({x:0,y:0},false);
    this.surface.width=1000;this.surface.height=640;
    this.street=this.textures.createCanvas('avenue',circumference,360)!;
    this.backdrop.width=this.sky.width=circumference;this.backdrop.height=360;this.sky.height=60;
    for(const x of [-circumference,0,circumference])this.add.image(x,0,'avenue').setOrigin(0);
    // Reuse at most seven visible blocks on the secondary streets, even at
    // maximum expansion. Never allocate a full three-row world texture.
    this.side=this.textures.createCanvas('valley',3500,360)!;
    this.sideImage=this.add.image(0,360,'valley').setOrigin(0).setVisible(false);
    this.cameras.main.setBounds(-circumference,-360,circumference*3,1080);
    this.input.on('pointerup',(p:Phaser.Input.Pointer)=>{
      if(p.event.target!==this.game.canvas||p.getDistance()>9)return;
      const {x:worldX,y}=this.cameras.main.getWorldPoint(p.x,p.y);
      const x=(worldX+circumference)%circumference;
      if(y<40||y>205)return;
      if(x>=original.length*500){
        this.read().openFacade(Math.floor(x/500)-original.length,Math.floor((x%500)*3/500));return;
      }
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
  private elapsed=0;
  update(time:number,delta:number){
    const state=this.read(),now=Date.now();
    const {route:avenues,width:circumference,middle:midpoint,nearest:nearestCopy}=this.loop;
    const reduced=this.reduced.matches;
    const still=reduced||!state.animated;
    const clock=now+(state.visual.offset??0);
    const light=sunlight(clock,state.lighting,state.weather),night=light.daylight<.36;
    const rain=!!state.weather?.rain;
    const key=[night,new Date(now).getHours(),new Date(clock-10800000).getUTCHours(),state.levels].join(':');
    const changed=this.sceneKey!==state.block;
    if(changed)this.elapsed=0;
    else if(!state.paused)this.elapsed+=delta;
    if(changed){
      this.from=this.sceneKey?(this.position+circumference)%circumference:midpoint(state.block);
      this.sceneKey=state.block;
    }
    const duration=Math.min(4800,state.seconds*570);
    const p=reduced?1:Math.min(1,this.elapsed/duration);
    const ease=p*p*(3-2*p);
    const served=new Map<string,number>();
    const people=state.travelers.slice().sort((a,b)=>a.since-b.since).flatMap(({agent,block,since})=>{
      const choice=shopFor(block,agent.look,now);
      const delay=choice?Math.ceil(Math.max(0,(served.get(choice)??0)-since)/3000):0;
      const trip=signalTrip(agent,block,since,now,delay,clock);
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
        const cycle=Math.floor(clock/16000);
        const firstGreen=Math.ceil((clock-elapsed+7400)/16000);
        const phase=clock%16000;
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
    const focus=people.find(v=>v.agent.id===state.subject&&!v.visiting);
    const middle=midpoint(state.block);
    const target=nearestCopy(focus&&Math.abs(focus.x-middle)<240?focus.x:middle,this.from);
    if(changed||!state.paused){
      const active=Object.values(state.visual.events).some(at=>at&&now-at>=0&&now-at<15000);
      const path=riverPath(Math.floor(middle/500),this.elapsed,state.seconds,reduced||!!focus||active);
      const blend=reduced?1:Math.min(1,delta/190);
      this.panY+=(path.y-this.panY)*blend;
      this.panX+=(path.x-this.panX)*blend;
      if(Math.abs(this.panY)<.5)this.panY=0;
      const arc=Math.sin(Math.PI*Math.min(1,this.elapsed/(state.seconds*1000)));
      const wide=this.cameras.main.width>900?1.26:1;
      const zoom=reduced?1:wide+(state.subject ? .48:.24)*arc*ease;
      const aim=this.from+(target-this.from)*ease+this.panX;
      this.position=changed||reduced?aim:this.position+(aim-this.position)*Math.min(1,delta/150);
      this.cameras.main.setZoom(zoom).centerOn(this.position,180+this.panY+(reduced?0:middle>2000?-18:16)*arc*ease);
    }
    if(state.audio){
      const camera=this.cameras.main;
      state.audio.listen({x:this.position,y:camera.midPoint.y,zoom:camera.zoom,
        venue:state.block,outside:true,rain,source:{x:nearestCopy(middle,this.position),y:175}});
      if(!still)for(const person of people){
        if(!person.visiting)state.audio.cue(person.walking?'step':'voice',
          {x:nearestCopy(person.x,this.position),y:person.y});
      }
    }
    if(!changed&&key===this.cached&&time-this.lastDraw<(still?450:40))return;
    this.lastDraw=time;
    if(key!==this.cached){
      this.cached=key;this.banks.clear();
      const ctx=this.backdrop.getContext('2d')!;ctx.clearRect(0,0,circumference,360);
      landscape(ctx,night,now,state.levels,state.visual.level);
    }
    const c=this.street.context;
    const t=still?0:clock%86400000;
    c.imageSmoothingEnabled=false;
    paintSky(this.sky.getContext('2d')!,light,now,rain,state.weather?.clouds??.2,still,false);
    const visible=avenues.flatMap((key,i)=>Math.abs(nearestCopy(i*500+250,this.position)-this.position)<this.cameras.main.width/2+300?[{key,i}]:[]);
    const hour=({morning:7,day:13,evening:18,night:23} as Record<string,number>)[state.lighting]??new Date(clock-10800000).getUTCHours();
    c.save();c.beginPath();
    for(const {i} of visible)c.rect(i*500,0,500,360);
    c.clip();
    for(const {i} of visible){
      const x=i*500;
      c.drawImage(this.sky,x,0,500,60,x,0,500,60);
      c.drawImage(this.backdrop,x,0,500,360,x,0,500,360);
    }
    this.sideImage.setVisible(this.panY!==0);
    if(this.panY){
      const bank=this.panY<0?'north':'south';
      const top=bank==='north'?-360:360;
      const start=Math.min(...visible.map(({i})=>nearestCopy(i*500+250,this.position)-250));
      this.sideImage.setPosition(start,top);
      const layer=this.side.context;
      layer.imageSmoothingEnabled=false;
      for(const {i} of visible){
        const id=bank+i;
        let cache=this.banks.get(id);
        if(!cache){
          cache=document.createElement('canvas');cache.width=500;cache.height=420;
          landscape70(cache.getContext('2d')!,i,bank,night);
          if(this.banks.size>=8)this.banks.delete(this.banks.keys().next().value!);
          this.banks.set(id,cache);
        }
        const wx=i*500;
        const dx=nearestCopy(wx+250,this.position)-250-start;
        layer.save();layer.translate(dx,0);
        layer.beginPath();layer.rect(0,0,500,360);layer.clip();
        if(bank==='north'){
          layer.drawImage(this.sky,wx,0,500,60,0,0,500,60);
          c.save();c.globalAlpha=Math.min(1,-this.panY/18);
          c.drawImage(cache,0,360,500,60,wx,0,500,60);
          c.drawImage(this.backdrop,wx,0,500,60,wx,0,500,60);
          c.restore();
        }
        layer.drawImage(cache,0,0);
        animate70(layer,i,bank,t/1000,night);
        if(state.weather?.fog){layer.fillStyle='#cfdfe338';layer.fillRect(0,0,500,360);}
        if(rain){
          const w=weatherDynamics(state.weather,now);
          layer.fillStyle='#b9e4ff80';
          for(let j=0;j<40+205*w.showers;j++){
            const y=(j*79+t/(7-w.showers*3))%360;
            layer.fillRect(Math.floor((j*223+500+w.drift*y*.4)%500),Math.floor(y),1,3+w.showers*6);
          }
        }
        layer.restore();
      }
    }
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
    if(weather.wetness>0)for(const {i} of visible)wetWalk80(c,this.backdrop,i,t/1000,night,weather.wetness,rain);
    if(night){
      for(let i=0;i<avenues.length;i++)for(const x of [22,465]){
        const u=i*500+x;
        const beam=c.createRadialGradient(u,224,2,u,224,38);
        beam.addColorStop(0,'#ffdb7f70');beam.addColorStop(1,'#ffd55600');
        c.fillStyle=beam;c.fillRect(u-40,184,80,80);
      }
    }
    for(const {i,key} of visible){
      c.save();c.translate(i*500,0);
      const district=i-original.length;
      if(district>=0){
        animateDistrict60(c,district,t/1000,night,state.visual.signs[district]??[],!still&&now-(state.visual.events.launch??0)<15000);
        paintProgress70(c,district,t/1000,night,state.visual.plots?.[district]??[]);
      }
      streetLife50(c,i,t/1000,hour,night,rain,new Date(now).getHours());
      if(!still)results60(c,i,t/1000,night,state.visual);
      const venue=state.venues.find(v=>v.key===key);
      if(i>=4&&venue){
        const {floor,agents}=venue;
        const poses=planOfficeLife(agents,floor.areas,floor.props??[],true,now);
        // Reuse the room's animated props in the panorama, behind its occupants.
        if(kits[key]||key==='pool'){
          const g=this.effects.clear();
          const occupied=new Set<number>();
          for(const pose of poses.values())if(pose.stationIndex!==undefined)occupied.add(pose.stationIndex);
          if(key==='pool')animateCampus(g,'pool',t);
          else kits[key].animate(g,t,occupied,undefined,undefined,{daylight:light.daylight,rain,fog:!!state.weather?.fog});
          this.surface.getContext('2d')!.clearRect(0,0,1000,640);
          g.generateTexture(this.surface,1000,640);
          c.drawImage(this.surface,90,0,320,205);
        }
        agents.forEach((agent,j)=>{
          const pose=poses.get(agent.id);
          const lane=pose?.stationIndex??9;
          const run=key==='track'&&lane<4?trackPoint(lane,t):null;
          const seat=key==='garden'||key==='terrace';
          const x=seat&&j<2?167+j*166:90+(run?run.x*.32:(pose?.x??50)*3.2);
          const y=seat&&j<2?143:run?run.y*.32:(pose?.y??80)*2.048;
          const appearance=officeAppearance(agent.look,agent.color,agent.appearance,agent.name,state.weather?.temperature);
          outdoorAttire(appearance,state.weather?.temperature,rain);
          c.save();c.translate(Math.round(x),Math.round(y));c.scale(.74,.74);
          this.drawActor(c,agent,{appearance,dir:run?.facing??pose?.facing??'down',
            pose:run?'run':pose?.seated||seat?'sit':outdoorPose(pose?.label??'')??'stand',frame:Math.floor(t/(run?110:700))%(run?8:2),
            held:pose?.tray?'tray':key==='openCinema'?'popcorn':key==='terrace'?'coffee':undefined},0,0);
          c.restore();
          c.save();c.font='bold 9px sans-serif';c.textAlign='center';
          const title=agent.name.slice(0,18);
          const w=Math.ceil(c.measureText(title).width)+8;
          c.fillStyle='#142435df';c.fillRect(x-w/2,y-46,w,12);
          c.fillStyle='#fff';c.fillText(title,x,y-37);
          c.restore();
        });
      }
      c.restore();
    }
    for(let x=0;x<circumference;x+=2000){
      if(!visible.some(({i})=>Math.floor(i/4)*2000===x))continue;
      c.save();c.beginPath();c.rect(x,0,2000,360);c.clip();c.translate(x,0);
      traffic(c,t,night,rain,x?[]:people.filter(v=>v.riding),hour);
      c.restore();
    }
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
    for(const {i} of visible){
      c.save();c.translate(i*500,0);
      depth50(c,i,t/1000,hour,night,people.map(v=>({x:v.x-i*500,y:v.y})),state.weather);
      c.restore();
    }
    if(state.weather?.fog){c.fillStyle='#cfdfe338';c.fillRect(0,0,circumference,360);}
    if(rain){
      c.fillStyle='#b9e4ff80';
      for(let i=0;i<640+3400*weather.showers;i++){
        const y=Math.floor((i*79+t/(7-weather.showers*3))%360);
        c.fillRect(Math.floor((i*723+circumference+weather.drift*y*.4)%circumference),y,1,3+weather.showers*6);
      }
    }
    c.restore();
  }
}
