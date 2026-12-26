import {cityConnected,publishCity} from './cityBridge70.js';
import type { Query } from 'firebase-admin/firestore';
import { orgRef } from '../_operations/store.js';
import { OperationsError } from '../_operations/errors.js';
import { expiringCache } from '../_utils/expiringCache.js';
import { d1FromDay, readD1Daily } from './d1Journey.js';
import { brDay } from '../../src/shared/intelligence.js';
import { lineRevenue, netOrderRevenue } from '../../src/shared/commercialRevenue.js';
import type { CityData60, CityProduct60 as Product } from '../../src/domains/nexus/office/cityTypes60.js';

// Projection only. Don't pass customer, checkout, tracking credentials or raw documents to the scene.
type Row = Record<string, unknown> & { id:string };
const overviewCache=expiringCache<CityData60>(240_000,12);
const catalogCache=expiringCache<Awaited<ReturnType<typeof catalog>>>(900_000,12);

async function rows(query:Query,fields:string[],limit=1000):Promise<Row[]> {
  const result=await query.select(...fields).limit(limit+1).get();
  // Never turn a partial window into a low sales count or a false product retirement.
  if(result.size>limit)throw new OperationsError(503,'city_partial','A consulta da cidade excedeu o limite de registros.');
  return result.docs.map(doc=>({...doc.data(),id:doc.id}));
}

function coverUrl(value:unknown) {
  if(typeof value!=='string'||value.length>1024)return;
  try {
    const url=new URL(value);
    if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;
  }catch { /* A product without a public cover still has a storefront. */ }
}

function item(prefix:string,row:Row,kind:Product['kind'],active:boolean,image?:unknown):Product {
  return {id:prefix+':'+row.id,name:String(row.name||row.id).slice(0,120),kind,active,cover:coverUrl(image)};
}

async function catalog(org:string){
  const root=orgRef(org);
  const [offers,stock,blogs,ads]=await Promise.all([
    rows(root.collection('offers'),['name','active','productConfig.kind','productType','logoUrl']),
    rows(root.collection('ecommerce_products'),['name','status','salesModel','imageUrls','variants','productType','trackInventory']),
    rows(root.collection('distributionSites').where('kind','==','blog'),['name','archived']),
    rows(root.collection('hubads_creatives').where('status','==','active'),['origin','productId','campaignName']),
  ]);
  const products:Product[]=[];
  for(const offer of offers){
    const kind=(offer.productConfig as {kind?:string}|undefined)?.kind;
    products.push(item('offer',offer,offer.productType==='affiliate'?'affiliate':
      kind==='micro_saas'||kind==='software'?'saas':kind==='course'?'course':'digital',offer.active===true,offer.logoUrl));
  }
  for(const product of stock)products.push(item('physical',product,product.salesModel==='affiliate'?'affiliate':'physical',
    product.status==='active',Array.isArray(product.imageUrls)?product.imageUrls[0]:undefined));
  // Use the same available-stock rule as Hub Commerce. Only a warning leaves the server.
  const tracked=stock.filter(row=>row.status==='active'&&row.salesModel!=='affiliate'&&
    row.productType!=='bundle'&&row.trackInventory!==false&&Array.isArray(row.variants)&&row.variants.length);
  if(tracked.length){
    // Keep the decorative layer within a small read budget. Never infer
    // a shortage from truncated data or load an entire large warehouse.
    const source=root.collection('ecommerce_inventory');
    const query=tracked.length<=30?source.where('productId','in',tracked.map(row=>row.id)):source;
    const inventory=await rows(query,['productId','variantId','onHand','reserved'],64)
      .catch(()=>undefined);
    if(inventory){
      const available=new Map<string,number>();
      for(const {productId,variantId,onHand,reserved} of inventory){
        if(typeof productId!=='string'||typeof variantId!=='string'||!Number.isSafeInteger(onHand)||!Number.isSafeInteger(reserved))continue;
        available.set(JSON.stringify([productId,variantId]),Number(onHand)-Number(reserved));
      }
      const indexed=new Map(products.map(product=>[product.id,product]));
      for(const row of tracked){
        const variants=row.variants as Array<{id?:string;reorderPoint?:number}>;
        if(variants.some(v=>{
          if(!v?.id||!Number.isSafeInteger(v.reorderPoint))return false;
          const units=available.get(JSON.stringify([row.id,v.id]));
          return units!==undefined&&units<=v.reorderPoint!;
        }))indexed.get('physical:'+row.id)!.lowStock=true;
      }
    }
  }
  for(const site of blogs)products.push(item('blog',site,'blog',site.archived===false));
  const campaigns=new Set<string>(),linked=new Set<string>();
  for(const ad of ads){
    const name=String(ad.campaignName??'').trim();
    if(ad.origin!=='own'||!name)continue;
    campaigns.add(name);
    if(ad.productId)linked.add(String(ad.productId));
  }
  // HubAds links to offers. A matching document key in another collection is unrelated.
  for(const product of products)product.campaign=product.id.startsWith('offer:')&&linked.has(product.id.slice(6));
  return {products,campaigns:campaigns.size};
}

async function trafficRows(org:string,day:string){
  const cutover=d1FromDay();
  if(cutover&&day>=cutover){
    const daily=await readD1Daily(org,{from:day,to:day});
    if(daily.length>15000)return;
    return daily.map(row=>({productId:row.productId,checkouts:row.steps?.checkout_started,count:row.steps?.session_started}));
  }
  const daily=await rows(orgRef(org).collection('growth_daily').where('day','==',day),['productId','steps.session_started','steps.checkout_started'],2000);
  return daily.map(row=>({productId:String(row.productId??''),checkouts:(row.steps as {checkout_started?:number})?.checkout_started,count:(row.steps as {session_started?:number})?.session_started}));
}

type PhysicalOrder=Parameters<typeof netOrderRevenue>[0] & {lines:Array<Parameters<typeof lineRevenue>[0]&{productId:string}>};
async function collect(org:string,day:string):Promise<CityData60>{
  const root=orgRef(org),start=Date.parse(day+'T00:00:00-03:00');
  const today=(name:string,field:string,fields:string[])=>rows(root.collection(name)
    .where(field,'>=',start).where(field,'<',start+86400000),fields,3000)
    .catch(error=>{
      if(error instanceof OperationsError&&error.code==='city_partial')return undefined;
      throw error;
    });
  const [base,digital,affiliate,physical,movements,daily]=await Promise.all([
    catalogCache.get(org,()=>catalog(org)),
    today('orders','paidAt',['status','paymentId','offerId','amount','refundCents']),
    today('growth_affiliate_orders','paidAt',['status','productId','commissionCents']),
    today('ecommerce_orders','paidAt',['status','lines','totalCents','subtotalCents','discountCents','shippingCents','refundCents']),
    today('ecommerce_movements','createdAt',['kind','referenceId']),
    trafficRows(org,day).catch(()=>undefined),
  ]);
  const products=base.products.map(product=>({...product}));
  const byId=new Map(products.map(p=>[p.id,p]));
  const result:CityData60={products,period:day,campaigns:base.campaigns};
  if(daily?.length){
    let traffic=0;
    for(const {productId,count,checkouts} of daily){
      const product=byId.get('offer:'+productId)??byId.get('physical:'+productId);
      if(product&&checkouts&&Number.isSafeInteger(checkouts)&&checkouts>0)product.checkouts=(product.checkouts??0)+checkouts;
      if(!count||!Number.isSafeInteger(count)||count<0)continue;
      traffic+=count;
      if(product)product.visits=(product.visits??0)+count;
    }
    result.traffic=traffic;
  }
  if(movements){
    const count=(kind:string)=>new Set(movements.filter(m=>m.kind===kind&&m.referenceId).map(m=>m.referenceId)).size;
    result.received=count('receipt');
    result.shipped=count('sale');
  }
  if(digital&&affiliate&&physical){
    let sales=0;
    const payments=new Set<string>();
    const totals=new Map<string,{sales:number;cents:number}>();
    const record=(id:string,cents:number)=>{
      const previous=totals.get(id)??{sales:0,cents:0};
      totals.set(id,{sales:previous.sales+1,cents:previous.cents+cents});
    };
    for(const [source,orders] of [['digital',digital],['affiliate',affiliate]] as const){
      for(const order of orders){
        if(order.status!=='paid')continue;
        const cents=source==='digital'?Math.round(Number(order.amount)*100)-Number(order.refundCents??0):Number(order.commissionCents);
        if(!Number.isSafeInteger(cents)||cents<=0)continue;
        const payment=String(order.paymentId??'');
        if(payment&&payments.has(payment))continue;
        if(payment)payments.add(payment);
        sales++;
        const rawId=String(order.offerId??order.productId);
        const target=source==='affiliate'&&!byId.has('offer:'+rawId)&&byId.get('physical:'+rawId)?.kind==='affiliate'
          ? 'physical:'+rawId : 'offer:'+rawId;
        record(target,cents);
      }
    }
    for(const raw of physical){
      if(!['paid','picking','shipped','delivered'].includes(String(raw.status))||!Array.isArray(raw.lines))continue;
      const order=raw as unknown as PhysicalOrder;
      const cents=netOrderRevenue(order);
      if(!Number.isSafeInteger(cents)||cents<=0)continue;
      sales++;
      const weights=new Map<string,number>();
      for(const line of order.lines){
        const weight=lineRevenue(line);
        if(Number.isSafeInteger(weight)&&weight>0)weights.set(line.productId,(weights.get(line.productId)??0)+weight);
      }
      // Attribute each order once per product. Reconcile rounding to the net order total.
      const total=[...weights.values()].reduce((a,b)=>a+b,0);
      let credited=0,running=0;
      for(const [id,weight] of weights){
        running+=weight;
        const share=Math.round(cents*running/total);
        record('physical:'+id,share-credited);
        credited=share;
      }
    }
    result.sales=sales;
    for(const product of products){
      if(product.kind==='blog')continue;
      const total=totals.get(product.id);
      product.sales=total?.sales??0;
      product.revenue=(total?.cents??0)/100;
    }
  }
  if(cityConnected(org)){result.connected=true;await publishCity(org,result);}
  return result;
}

export function cityOverview(org:string){
  const day=brDay(Date.now());
  return overviewCache.get(JSON.stringify([org,day]),()=>collect(org,day));
}
