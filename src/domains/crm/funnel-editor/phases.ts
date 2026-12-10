import type { FunnelBlueprint, FunnelFrame, FunnelNode } from '@/types';
import { getNodeDimensions } from './geometry';

const phases: Array<{id:string;title:string;color:FunnelFrame['color']}> = [
  {id:'attract',title:'Atrair',color:'cyan'}, {id:'engage',title:'Engajar',color:'indigo'},
  {id:'convert',title:'Converter',color:'emerald'}, {id:'deliver',title:'Entregar',color:'amber'},
  {id:'retain',title:'Reter',color:'rose'},
];
function phaseId(node: FunnelNode) {
  if (node.type === 'traffic') return 'attract';
  if (['thank_you_page','client_onboarding','digital_delivery','physical_fulfillment','member_area'].includes(node.subType)) return 'deliver';
  if (node.type === 'cs' || ['remarketing','abandoned_checkout','pix_recovery'].includes(node.subType)) return 'retain';
  if (node.type === 'offer' || ['checkout','sales_page','upsell_page','application_page'].includes(node.subType)) return 'convert';
  return 'engage';
}

export function organizeFunnelPhases(funnel: FunnelBlueprint): FunnelBlueprint {
  const nodes = new Map(funnel.nodes.map(node => [node.id,node]));
  const frames = (funnel.frames || []).filter(frame => !frame.id.startsWith('journey-phase:'));
  let column = 0;
  for (const phase of phases) {
    const members = funnel.nodes.filter(node => !['sticky_note','icp_persona'].includes(node.subType) && phaseId(node) === phase.id).sort((a,b) => a.y-b.y || a.id.localeCompare(b.id));
    if (!members.length) continue;
    const left = column * 440 + 80;
    let top = 170;
    let width = 300;
    for (const node of members) {
      nodes.set(node.id,{...node,x:left+36,y:top});
      const size = getNodeDimensions(node.subType);
      top += size.height+40;
      width = Math.max(width,size.width+72);
    }
    frames.push({id:'journey-phase:'+phase.id,title:phase.title,color:phase.color,x:left,y:90,width,height:Math.max(280,top-90)});
    column++;
  }
  let strategyIndex = 0;
  for(const node of funnel.nodes.filter(node => ['sticky_note','icp_persona'].includes(node.subType))){
    nodes.set(node.id,{...node,x:80+strategyIndex*300,y:-210});
    strategyIndex++;
  }
  return {...funnel,nodes:[...nodes.values()],frames};
}
