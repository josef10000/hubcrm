import {beforeEach,expect,it,vi} from 'vitest';
import {cityOverview} from './cityOverview.js';
import {brDay} from '../../src/shared/intelligence.js';

type Record60={id:string;[key:string]:unknown};
const store=vi.hoisted(()=>({
  collections:new Map<string,Record60[]>(),reads:[] as string[],
  d1:vi.fn(),cutover:vi.fn(),
}));
vi.mock('./d1Journey.js',()=>({d1FromDay:store.cutover,readD1Daily:store.d1}));
vi.mock('../_operations/store.js',()=>({
  orgRef:(org:string)=>({collection:(name:string)=>{
    let data=store.collections.get(org+'/'+name)??[];
    return {
      where(key:string,op:string,value:number|string){
        data=data.filter(d=>op==='in'&&Array.isArray(value)?value.includes(d[key]):op==='=='?d[key]===value:
          op==='>='?Number(d[key])>=Number(value):Number(d[key])<Number(value));
        return this;
      },
      select(){return this;},
      limit(count:number){data=data.slice(0,count);return this;},
      async get(){
        store.reads.push(org+'/'+name);
        return {size:data.length,docs:data.map(d=>({id:d.id,data:()=>d}))};
      },
    };
  }}),
}));
beforeEach(()=>{
  store.collections.clear();store.reads.length=0;store.cutover.mockReset();store.d1.mockReset();
});

it('scopes the catalog to the owner organization and does not expose raw records or count inactive products',async()=>{
  store.collections.set('a/offers',[
    {id:'x',active:true,name:'Hub',productConfig:{kind:'micro_saas',integrationKey:'secret'}},
    {id:'c',active:false,name:'Course',productConfig:{kind:'course'},logoUrl:'javascript:secret'},
    {id:'d',active:true,name:'Digital',productConfig:{kind:'digital'},logoUrl:'https://example.org/item.png'},
  ]);
  store.collections.set('a/ecommerce_products',[
    {id:'shirt',status:'draft',name:'Shirt'},
    {id:'b',status:'active',salesModel:'affiliate',name:'Box'},
  ]);
  store.collections.set('a/distributionSites',[
    {id:'blog',kind:'blog',archived:false},{id:'old',kind:'blog',archived:true},{id:'shop',kind:'store'},
  ]);
  store.collections.set('a/hubads_creatives',[
    {id:'1',status:'active',campaignName:'Summer',origin:'own',productId:'x'},
    {id:'2',status:'active',campaignName:'Summer',origin:'own',productId:'x'},
    {id:'3',status:'active',campaignName:'Other',origin:'competitor',productId:'x'},
    {id:'4',status:'paused',campaignName:'Past',origin:'own',productId:'x'},
  ]);
  const result=await cityOverview('a');
  expect(result.campaigns).toBe(1);
  expect(result.products.filter(p=>p.active).map(p=>p.kind)).toEqual(['saas','digital','affiliate','blog']);
  expect(result.products[0]).toMatchObject({id:'offer:x',campaign:true});
  expect(result.products[2].cover).toBe('https://example.org/item.png');
  expect(JSON.stringify(result)).not.toContain('secret');
  const reads=store.reads.length;
  await cityOverview('a');
  expect(store.reads).toHaveLength(reads);
  expect((await cityOverview('b')).products).toEqual([]);
});

it('counts confirmed payments once and reconciles discounts across variants of one order',async()=>{
  const now=Date.now();
  store.collections.set('shop/offers',[{id:'ebook',active:true}]);
  const payment={amount:20,status:'paid',paidAt:now,paymentId:'pi1',offerId:'ebook'};
  store.collections.set('shop/orders',[
    {...payment,id:'p1'},{...payment,id:'duplicate'},
    {...payment,id:'p2',status:'refunded',paymentId:'pi2'},
    {...payment,id:'p3',paidAt:now-86400000,paymentId:'pi3'},
  ]);
  store.collections.set('shop/ecommerce_products',[{id:'x',status:'active'},{id:'y',status:'active'}]);
  store.collections.set('shop/ecommerce_orders',[{
    id:'x1',status:'shipped',paidAt:now,totalCents:2999,discountCents:1,subtotalCents:3000,shippingCents:0,
    lines:['x','x','y'].map(productId=>({productId,qty:1,unitPriceCents:1000})),
  }]);
  store.collections.set('shop/ecommerce_movements',[
    {id:'s1',kind:'sale',createdAt:now,referenceId:'x1'},
    {id:'s2',kind:'sale',createdAt:now,referenceId:'x1'},
    {id:'r1',kind:'receipt',createdAt:now,referenceId:'buy'},
  ]);
  store.collections.set('shop/growth_daily',[{id:'today',day:brDay(now),productId:'ebook',steps:{session_started:32}}]);
  const result=await cityOverview('shop');
  expect(result).toMatchObject({sales:2,shipped:1,received:1,traffic:32});
  expect(result.products[0]).toMatchObject({sales:1,revenue:20,visits:32});
  expect(result.products[1]).toMatchObject({sales:1,revenue:19.99});
  expect(result.products[2]).toMatchObject({sales:1,revenue:10});
});

it('uses daily D1 sessions without querying legacy data or inventing traffic on failure',async()=>{
  store.cutover.mockReturnValue('2025-01-01');
  store.d1.mockResolvedValueOnce([{productId:'x',steps:{session_started:8}}]).mockRejectedValueOnce(new Error('offline'));
  expect((await cityOverview('d1')).traffic).toBe(8);
  expect((await cityOverview('offline')).traffic).toBeUndefined();
  expect(store.reads.some(name=>name.endsWith('/growth_daily'))).toBe(false);
});

it('rejects truncated catalog snapshots instead of reporting artificial retirements',async()=>{
  store.collections.set('overflow/offers',Array.from({length:1001},(_,i)=>({id:String(i),active:true})));
  await expect(cityOverview('overflow')).rejects.toMatchObject({code:'city_partial'});
});

it('attributes paid affiliate commissions without promoting historical sale records into new active products',async()=>{
  store.collections.set('agents/ecommerce_products',[{id:'phone',salesModel:'affiliate',status:'active'}]);
  const paidAt=Date.now();
  store.collections.set('agents/growth_affiliate_orders',[
    {id:'a',paidAt,status:'paid',productId:'phone',commissionCents:399},
    {id:'b',paidAt,status:'paid',productId:'closed',commissionCents:800},
    {id:'c',paidAt,status:'chargeback',productId:'phone',commissionCents:400},
  ]);
  const data=await cityOverview('agents');
  expect(data.sales).toBe(2);
  expect(data.products).toHaveLength(1);
  expect(data.products[0]).toMatchObject({kind:'affiliate',sales:1,revenue:3.99});
});

it('preserves the catalog without showing false order counts above the daily budget',async()=>{
  store.collections.set('heavy/offers',[{id:'x',active:true}]);
  store.collections.set('heavy/orders',Array.from({length:3001},(_,i)=>({id:String(i),paidAt:Date.now()})));
  const snapshot=await cityOverview('heavy');
  expect(snapshot.sales).toBeUndefined();
  expect(snapshot.products[0]).toMatchObject({id:'offer:x',active:true});
  expect(snapshot.products[0].revenue).toBeUndefined();
});

it('projects only verified reorder alerts for tracked variants in this organization',async()=>{
  const variants=[{id:'sku',reorderPoint:2,costCents:4321}];
  store.collections.set('alerts/ecommerce_products',[
    {id:'low'},{id:'enough'},{id:'missing'},{id:'untracked',trackInventory:false},{id:'combo',productType:'bundle'},
  ].map(row=>({...row,status:'active',variants})));
  store.collections.set('alerts/ecommerce_inventory',['low','enough','untracked','combo'].map(productId=>({
    id:productId,productId,variantId:'sku',onHand:4,reserved:productId==='enough'?1:2,
  })));
  const {products}=await cityOverview('alerts');
  expect(products.filter(p=>p.lowStock).map(p=>p.id)).toEqual(['physical:low']);
  expect(JSON.stringify(products)).not.toMatch(/sku|costCents|reserved|onHand/);
});

it('keeps the city available without stock signals if the inventory exceeds the visual read budget',async()=>{
  store.collections.set('large/ecommerce_products',[{id:'p',status:'active',variants:[{id:'0',reorderPoint:1}]}]);
  store.collections.set('large/ecommerce_inventory',Array.from({length:65},(_,i)=>({
    id:String(i),variantId:String(i),productId:'p',onHand:0,reserved:0,
  })));
  const {products}=await cityOverview('large');
  expect(products[0].id).toBe('physical:p');
  expect(products[0].lowStock).toBeUndefined();
});
