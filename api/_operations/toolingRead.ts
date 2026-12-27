import {review} from '../../src/shared/books58.js';
import { db } from '../_utils/firebase.js';
import { OperationToolError } from './toolingErrors.js';

// Fixed paths and explicit output projections. Never forward raw business documents to a model.
const resources = {
  'product.read': 'offers', 'icp.read': 'icps', 'commerce.read': 'ecommerce_products',
  'funnel.read': 'funnels', 'office.read': 'agent_office','finance.read':'books58',
};
type ReadTool = keyof typeof resources;
export function isSummary(name: string): name is ReadTool { return Object.hasOwn(resources, name); }
const clean = (s: unknown) => typeof s === 'string' ? s.slice(0, 200) : undefined;
const number = (n: unknown) => typeof n === 'number' && Number.isFinite(n) ? n : undefined;

export async function readSummary(tx: FirebaseFirestore.Transaction, root: string, name: ReadTool, id: string, agentId?:string) {
  const path = root + '/' + resources[name] + '/' + (name === 'office.read' ? 'runtime' : id);
  const record = (await tx.get(db.doc(path))).data();
  const data = name === 'office.read' ? (Array.isArray(record?.agents) && record.agents.find(a => a?.id === id)) : record;
  if (!data) throw new OperationToolError(404, 'RECORD_NOT_FOUND', 'Registro indisponível nesta organização.');
  const title = clean(data.name ?? data.title);
  const status = clean(data.status);
  switch (name) {
    case 'finance.read': {
      if(!agentId||data.agentId!==agentId)throw new OperationToolError(403,'TOOL_NOT_ALLOWED','Competência não autorizada.');
      return JSON.stringify({closed:data.closed,unit:'BRL cents',...(data.pages78?data.summary:review(data))});
    }
    case 'product.read': return JSON.stringify({id,title,price:number(data.price),active:data.active === true,type:clean(data.type)});
    case 'icp.read': return JSON.stringify({id,title,niche:clean(data.niche),ageGroup:clean(data.ageGroup),avgTicket:number(data.avgTicket)});
    case 'commerce.read': return JSON.stringify({id,title,status,category:clean(data.category),
      variants:Array.isArray(data.variants)?data.variants.slice(0,30).map((v:Record<string,unknown>)=>({sku:clean(v?.sku),priceCents:number(v?.priceCents)})):[]});
    case 'funnel.read': return JSON.stringify({id,title,status,category:clean(data.category),
      steps:Array.isArray(data.nodes)?data.nodes.slice(0,50).map((n:Record<string,unknown>)=>({label:clean(n?.label),type:clean(n?.type)})):[]});
    case 'office.read': return JSON.stringify({id,title,status,lastSeenAt:number(data.lastSeenAt),role:clean(data.role)});
  }
}
