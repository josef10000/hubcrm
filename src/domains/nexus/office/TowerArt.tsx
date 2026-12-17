import { memo, useLayoutEffect, useRef, useState } from 'react';
import { campusOf, fixed, cutaways } from './campus';
import type { OfficeAgent, OfficeFloor } from './officeModel';
import type { sunlight } from './phaser/sky';
import { roomPlan } from './phaser/officePlan';

type Props = {
  floors:OfficeFloor[];
  agents:OfficeAgent[];
  current:string;
  light:ReturnType<typeof sunlight>;
  rain:boolean;
  exploded:boolean;
  pick:(id:string)=>void;
};
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
const seed=(v:number)=>Math.abs(Math.sin(v*17.23)*3709.35)%1;
const color=(c:string)=>/^#[\da-f]{6}$/i.test(c)?c:'#95a8ab';
const windows=range(9);
const city=range(18);
const frame='#21374a';

function Skyline({night,height,rain,gold}:{night:boolean;height:number;rain:boolean;gold:number}){
  return <>
    <defs>
      <linearGradient id="office-skydome" x2="0" y2="1">
        <stop stopColor={night?'#10192d':rain?'#4c7082':'#4894b6'}/>
        <stop offset=".7" stopColor={night?'#66487b':rain?'#a5bcbb':'#bce5dd'}/>
        <stop offset="1" stopColor={night?'#d77c82':'#ffe1a8'}/>
      </linearGradient>
      <radialGradient id="office-halo">
        <stop stopColor="#fff8bc" stopOpacity=".75"/><stop offset="1" stopColor="#ffe597" stopOpacity="0"/>
      </radialGradient>
      <g id="office-tree" stroke="#273741" strokeWidth="2">
        <path d="M-3 0v-34h6V0Z" fill="#966049"/>
        <path d="M-17-20v-6h-5v-15h6v-8h6v-7H7v6h9v11h5v13h-6v7H0v-4h-6v3Z" fill={night?'#21485a':'#337064'}/>
        <path d="M-17-35v-6h6v-7h5v-5H6v6h6v7H6v7h-9v-4h-6v4Z" fill={night?'#307073':'#7dae63'} stroke="none"/>
        <path d="M-11-41h6v-5h7" stroke={night?'#4c8b87':'#c1d77c'} fill="none" strokeWidth="4"/>
      </g>
      <g id="office-car">
        <path d="M0-4v-9h7l6-8h19l8 8h7v9Z" fill="currentColor" stroke="#17283c" strokeWidth="2"/>
        <path d="M11-13l4-6h7v6zm14 0v-6h6l6 6Z" fill="#284259"/>
        <path d="M2-11h4v3H2Z" fill="#ff8c55"/><path d="M43-11h5v3h-5Z" fill="#ffeab0"/>
        {[10,37].map(x=><circle key={x} cx={x} cy="-4" r="3.5" fill="#96a2aa" stroke="#182333" strokeWidth="3"/>)}
      </g>
    </defs>
    <path d={'M0 0h640v'+height+'H0Z'} fill="url(#office-skydome)"/>
    <rect width="640" height={height} fill="#e88b57" opacity={gold*.48}/>
    {!rain&&<g>
      {night&&range(60).map(i=><rect key={i} x={Math.floor(seed(i+12)*640)} y={Math.floor(seed(i+89)*height*.55)} width={i%8?1:2} height="2" fill="#d7f3ff" opacity=".6"/>)}
      <circle cx="525" cy="88" r="86" fill="url(#office-halo)"/>
      <circle cx="525" cy="88" r="22" fill={night?'#e3ecff':'#fff8c9'}/>
      {night&&<path d="M516 78h6v6h-6zm11 12h9v7h-9z" fill="#c1d1ea"/>}
    </g>}
    {range(5).map(i=><path key={i} transform={'translate('+(i*142-12)+' '+(36+Math.floor(seed(i)*180))+')'} d="M0 0h14v-6h14v-7h20v6h16v5h13v6H0Z" fill="#fff6df" opacity={night?.08:.38}/>)}
    {[0,1].map(k=><g key={k} transform={'translate('+(k*-18)+' '+(height-92)+')'}>
      {city.map(i=>{
        const h=Math.floor((.11+seed(i+20*k)*.42)*height*(k?.72:1));
        return <g key={i} transform={'translate('+i*39+' '+(-h)+')'}>
          <path d={'M0 '+h+'V0h8v-6h14V0h20v'+h} fill={night?(k?'#212842':'#423965'):(k?'#537c90':'#799bad')}/>
          <path d={'M0 0h7v'+h+'H0Z'} fill="#102239" opacity=".2"/>
          {range(Math.floor(h/16)).map(j=><path key={j} transform={'translate(11 '+(9+j*16)+')'} d={seed(i+j+k)<.5?'M0 0h5m12 0h5':'M0 0h5m3 0h6m3 0h5'} stroke={night&&seed(i*99+j)>.6?'#ffcf81':'#a2c0c6'} strokeOpacity={night?.47:.64} strokeWidth="5"/>)}
        </g>;
      })}
    </g>)}
    <g transform={'translate(0 '+(height-94)+')'}>
      <path d="M0 0h640v94H0Z" fill={night?'#394054':'#95a5a7'}/>
      <path d="M0 42h640v52H0Z" fill="#334259"/>
      <path d="M0 40h640" stroke="#c1bbb4" strokeWidth="4"/>
      <path d="M0 70h640" stroke="#ded2a4" strokeWidth="3" strokeDasharray="18 14"/>
      {[25,84,131,506,545,613].map(x=><use key={x} href="#office-tree" x={x} y={x%17+7}/>)}
      <g transform="translate(0 63)"><use className="tower-car" href="#office-car" color="#da7856"/></g>
      <g transform="translate(640 89) scale(-1 1)"><use className="tower-car tower-car-back" href="#office-car" color="#8eced0"/></g>
    </g>
  </>;
}

function Cutaway({floor,team}:{floor:OfficeFloor;team:OfficeAgent[]}){
  const campus=campusOf(floor.areas);
  return <g>
    <path d="M0 0l96-112h240L240 0Z" fill={color(floor.floorColor)} stroke="#b0d6cf" strokeWidth="3"/>
    <g transform="matrix(.24 0 -.15 .175 96 -112)">
      {range(15).map(i=><path key={i} d={'M0 '+i*44+'h1000'} stroke="#26383b" opacity=".22" strokeWidth="3"/>)}
      {campus&&cutaways[campus].map(([x,y,w,h],i)=><rect key={i} x={x} y={y} width={w} height={h} fill="#142338" opacity=".75"/>)}
      {campus&&fixed[campus].map(([x,y,w,h],i)=><rect key={i} x={x} y={y} width={w} height={h} stroke="#294251" strokeWidth="6" fill={campus==='pool'&&!i?'#65e6e8':campus==='atrium'?'#497b53':'#afbeae'}/>)}
      {floor.areas.filter(a=>!a.openPlan).map(area=>{
        const {walls,width}=roomPlan(area,floor.areas);
        return <g key={area.id}>
          <rect x={area.x*10-width/2} y={area.y*6.4-97} width={width} height="190" fill={color(area.color)} opacity=".68"/>
          {walls.map((wall,i)=><rect key={i} x={wall.x-wall.w/2} y={wall.y-wall.h/2} width={wall.w} height={wall.h} stroke="#294251" strokeWidth="4" fill="#fff1cc"/>)}
        </g>;
      })}
      {floor.props?.filter(p=>!p.hidden).map(p=><rect key={p.id} x={p.x*10-p.size/2} y={p.y*6.4-p.size*.27} width={p.size} height={p.size*.54} stroke={frame} strokeWidth="4" fill={p.kind==='plant'?'#4b965f':p.kind==='sofa'?'#cb7663':'#755850'}/>)}
    </g>
    {team.map((agent,i)=>{
      const area=floor.areas.find(a=>a.id===agent.areaId)??floor.areas[0];
      if(!area)return null;
      const offset=team.slice(0,i).filter(a=>a.areaId===agent.areaId).length;
      return <g key={agent.id} transform={'translate('+(96+area.x*2.4-area.y*.96+(offset%4-1)*10)+' '+(-112+area.y*1.12+Math.floor(offset/4)*10)+')'}>
        <ellipse rx="6" ry="2" fill="#0004"/>
        <rect x="-4" y="-10" width="8" height="9" fill={color(agent.color)} stroke={frame}/>
        <rect x="-3" y="-16" width="6" height="6" fill="#f2c6a0" stroke={frame}/>
        <path d="M-4-14v-4h8v3Z" fill={frame}/>
      </g>;
    })}
  </g>;
}

const Backdrop=memo(Skyline);
export function TowerArt({floors,current,agents,exploded,light,rain,pick}:Props){
  const night=light.daylight<.4;
  const selected=floors.findIndex(f=>f.id===current);
  const step=exploded?47:32;
  const svg=useRef<SVGSVGElement>(null);
  const [ratio,setRatio]=useState(1);
  useLayoutEffect(()=>{
    const container=svg.current?.parentElement;
    if(!container)return;
    const observer=new ResizeObserver(([{contentRect:{width,height}}])=>{
      if(width&&height)setRatio(width/height);
    });
    observer.observe(container);
    return ()=>observer.disconnect();
  },[]);
  const height=Math.max(362,146+floors.length*step+(exploded?118:0));
  const viewWidth=Math.max(360,Math.min(640,ratio*height));
  const viewHeight=Math.max(height,viewWidth/ratio);
  const top=height-72-floors.length*step-(exploded?118:0);
  const groups=new Map<string,OfficeAgent[]>();
  for(const agent of agents){
    if(agent.status==='offline')continue;
    const team=groups.get(agent.floorId)??[];
    team.push(agent);
    groups.set(agent.floorId,team);
  }
  return <svg ref={svg} viewBox={[(640-viewWidth)/2,height-viewHeight,viewWidth,viewHeight].join(' ')}
    aria-hidden="true" style={{minHeight:Math.max(240,height*.78),aspectRatio:viewWidth/viewHeight}} shapeRendering="crispEdges">
    <rect y={height-viewHeight} width="640" height={viewHeight} fill={night?'#10192d':rain?'#4c7082':'#4894b6'}/>
    <Backdrop night={night} rain={rain} gold={light.gold} height={height}/>
    <g transform="translate(164 0)">
      <path d={'M-12 '+(height-71)+'h260l83-30v12l-80 33H-12Z'} fill="#142733" opacity=".65"/>
      {floors.map((floor,index)=>{
        const active=current===floor.id;
        const team=groups.get(floor.id)??[];
        const y=height-72-(index+1)*step-(exploded&&index>selected?118:0);
        const dx=exploded&&active?96:72,dy=exploded&&active?112:30;
        const h=exploded?19:32;
        const edge=active?'#88ffda':'#d8d7cb';
        const lit=night?'#ffd183':'#a5ddd6';
        return <g key={floor.id} transform={'translate(0 '+y+')'} className="tower-slab" data-current={active} onClick={()=>pick(floor.id)}>
          <title>{floor.name}</title>
          {exploded&&active?<Cutaway floor={floor} team={team}/>:<path d="M0 0l72-30h240L240 0Z" fill={color(floor.floorColor)} stroke={frame} strokeWidth="2"/>}
          <path d={'M240 0l'+dx+' -'+dy+'v'+h+'l-'+dx+' '+dy+'Z'} fill={active?'#3b8e8a':'#29465c'} stroke={frame} strokeWidth="2"/>
          <g transform={'translate(240 0) skewY('+(-Math.atan2(dy,dx)*180/Math.PI)+')'}>
            {range(4).map(i=><rect key={i} x={5+i*dx/4} y="4" width={dx/4-9} height={h-10} fill={(i+index)%3===0&&team.length?lit:night?'#1e3048':'#467293'}/>)}
            <path d={'M0 0h'+dx} stroke={edge} strokeWidth="3" opacity=".65"/>
          </g>
          <rect width="240" height={h} fill={active?'#45877e':night?'#43536b':'#899da5'} stroke={frame} strokeWidth="2"/>
          {windows.map(i=>{
            const on=team.length&&(i%3===1||seed(i*47+index)>.56);
            return <g key={i} transform={'translate('+(i*25+10)+' 4)'}>
              <rect width="19" height={h-10} fill={on?lit:night?'#21364e':'#5d9abb'} stroke={frame} strokeWidth="2"/>
              {!exploded&&<>
                <path d="M2 18L15 2h2L4 18Z" fill="#fff" opacity=".16"/>
                <path d="M0 14h19M10 0v22" stroke={frame} strokeWidth="1.5" opacity=".62"/>
                <path d="M0 0h19v3H0Z" fill="#192543" opacity=".42"/>
              </>}
            </g>;
          })}
          <path d={'M0 '+(h-2)+'h240'} stroke="#263648" strokeWidth="3"/>
          <path className="tower-edge" d="M0 0h240" stroke={edge} strokeWidth="3"/>
          {!exploded&&[4,232].map(x=><rect key={x} x={x} width="4" height={h} fill={edge} opacity=".72"/>)}
          {active&&<path d={'M-28 '+(h/2-9)+'l15 9-15 9Z'} fill={edge} stroke="#20384c" strokeWidth="2"/>}
        </g>;
      }).reverse()}
      {!exploded&&<g transform={'translate(0 '+top+')'} pointerEvents="none">
        <path d="M0 0l72-30h240L240 0Z" fill="#7b9093" stroke="#d1e4dc" strokeWidth="3"/>
        <path d="M55-13v-19l24-10h52v18l-24 11Z" fill="#45586e" stroke={frame} strokeWidth="2"/>
        <path d="M55-32l24-10h52l-24 10Z" fill="#b4c6bf"/>
        <path d="M61-27h38m-38 5h38" stroke="#152b44" strokeWidth="3"/>
        <path d="M99-37v-25m-8 9h16" stroke={frame} strokeWidth="3"/>
        <rect x="97" y="-64" width="4" height="4" fill="#ff7d54"/>
        {[163,191,219].map(x=><use key={x} href="#office-tree" transform={'translate('+x+' -14) scale(.64)'}/>)}
        <path d="M142-10h86v6h-86Z" fill="#916243"/>
      </g>}
    </g>
    {rain&&<g pointerEvents="none" className="tower-rain">{range(125).map(i=><path key={i} d={'M'+Math.floor(seed(i)*640)+' '+Math.floor(seed(i+400)*height)+'l-3 10'} stroke="#e3f5ff" opacity=".5"/>)}</g>}
  </svg>;
}
