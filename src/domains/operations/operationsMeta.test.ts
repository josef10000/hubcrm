import { describe, expect, it } from 'vitest';
import { formatMoney, parseCents } from './operationsMeta';

describe('operations budget input',()=>{
  it('keeps dollar cents consistent for local and decimal input',()=>{
    expect(parseCents('20,00')).toBe(2000);
    expect(parseCents('20.00')).toBe(2000);
    expect(parseCents('1.234,56')).toBe(123456);
    expect(parseCents('0')).toBe(0);
    expect(formatMoney(2000)).toContain('US$');
  });
  it('rejects ambiguous malformed or negative limits',()=>{
    for(const value of ['-1','1,234','12.34.56','1 2','NaN',''])expect(parseCents(value),value).toBeNull();
  });
});
