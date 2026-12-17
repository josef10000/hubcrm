import {expect,it} from 'vitest';
import {cityTitles,confirmedCitySale,paintEvolution} from './evolution45';

it('ignores unpaid amounts, estimated dates and returns for city monuments',()=>{
  const valid={status:'paid',cents:100,estimated:false};
  expect(confirmedCitySale({sales:[
    {...valid,status:'chargeback'},{...valid,status:'returned'},{...valid,status:'refunded'},
    {...valid,cents:0},{...valid,status:'pending'},{...valid,estimated:true},
  ]})).toBe(false);
  expect(confirmedCitySale({sales:[valid]})).toBe(true);
  expect(confirmedCitySale({sales:[{...valid,status:'delivered'}]})).toBe(true);
});

it('removes duplicate, archived and identifier-only catalog entries',()=>{
  expect(cityTitles([{name:' Aurora '},{name:'Aurora'},{name:'Antigo',archived:true},{name:'uid',id:'uid'}])).toEqual(['Aurora']);
});

it('renders no commercial signals with protected or missing data',()=>{
  expect(()=>paintEvolution({} as CanvasRenderingContext2D,1,{
    firstSale:false,goals:0,products:[],projects:[],celebrate:false,saleUntil:0,
  },false)).not.toThrow();
});
