import { describe, expect, it } from 'vitest';
import type { Offer } from '@/types';
import type { GrowthOverview } from '@/shared/growth/contracts';
import { productPerformance, productRelation, weeklySignals } from '@/shared/products/productContextModel';

const offer: Offer = { id:'p', name:'Teste', active:true, type:'SINGLE', price:10, createdAt:1 };
const overview: GrowthOverview = {
  from:'2026-01-01', to:'2026-01-30', partial:false, secretsReady:false,
  publications:[], products:[], sites:[], queue:[], connections:[], sessions:[],
  daily:[{id:'1',day:'2026-01-02',source:'direct',productId:'p',publicationId:'',steps:{session_started:150,checkout_started:10}}],
  orders:[{id:'o',offerId:'other',amount:200,status:'paid'}],
};

describe('Contexto do produto', () => {
  it('usa vínculos explícitos e codifica as rotas do Studio', () => {
    expect(productRelation(offer,'ideas','deleted',{trashedAt:5,relations:[{id:'studio:product:p'}]})).toBeNull();
    expect(productRelation(offer,'ideas','t&a',{relations:[{id:'studio:product:p'}]})?.href).toBe('/ideas-studio?ideaId=t%26a');
    expect(productRelation(offer,'ideas','t',{title:'Teste',relations:[{id:'studio:product:pp'}]})).toBeNull();
    expect(productRelation(offer,'funnels','f',{nodes:[{offerId:'p'}]})?.href).toBe('/funnels/f');
    expect(productRelation(offer,'hubads_creatives','c',{productId:'p',origin:'competitor'})).toBeNull();
    expect(productRelation(offer,'icps','i',{linkedOfferIds:['p']})?.href).toBe('/icp?icpId=i');
  });
  it('separa vendas de outro produto e evita inferências de amostra parcial', () => {
    expect(productPerformance('p',overview).insights[0]).toContain('checkout');
    expect(productPerformance('p',{...overview, partial:true}).insights).toEqual([]);
    expect(productPerformance('p',overview).spend).toBeNull();
  });
  it('soma apenas pagos, reconhecendo só a comissão de afiliado e convertendo centavos', () => {
    const result = productPerformance('p',{...overview,orders:[
      {id:'1',offerId:'p',amount:200,status:'paid',kind:'affiliate',commissionCents:1250},
      {id:'2',offerId:'p',amount:10,status:'paid'},
      {id:'3',offerId:'p',amount:100,status:'refunded'},
    ]});
    expect(result.revenue).toBe(22.5);
    expect(result.sales).toHaveLength(2);
  });
});

it('compares complete weeks only and skips low-volume niches', () => {
  const input = {...overview, products: [{id:'p', name:'p', niche:'Café', kind:'own' as const}],
    daily:['2026-01-16','2026-01-23','2026-01-30'].map((day,i) => ({...overview.daily[0],day,steps:{session_started:[50,70,500][i]}}))};
  expect(weeklySignals(input).niches.get('Café')).toEqual([50,70]);
  input.daily[0].steps.session_started = 49;
  expect(weeklySignals(input).niches.size).toBe(0);
});
