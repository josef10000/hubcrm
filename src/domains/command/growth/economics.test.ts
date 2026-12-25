import { describe, expect, it } from 'vitest';
import { economics, emptyInputs, readSearchDays, searchTotals } from './economics';

describe('Economia dos clientes', () => {
  const example = { cost: '300,00', newClients: '10', opening: '100', lost: '5', arpu: '20', margin: '60' };
  it('separa aquisições da base inicial e usa margem para LTV', () => {
    expect(economics(example)).toEqual({ cac: 30, churn: 0.05, ltv: 240, ratio: 8 });
  });
  it('não extrapola dados ausentes ou impossíveis', () => {
    expect(economics(emptyInputs)).toEqual({ cac: null, churn: null, ltv: null, ratio: null });
    expect(economics({ ...example, lost: '0' })).toMatchObject({ churn: 0, ltv: null, ratio: null });
    expect(economics({ ...example, newClients: '0.5', lost: '101' })).toEqual({
      cac: null,
      churn: null,
      ltv: null,
      ratio: null,
    });
    expect(economics({ ...example, margin: '101' }).ltv).toBeNull();
  });
});

describe('SEO por data', () => {
  it('preserva cobertura parcial e descarta informações de outras colunas', () => {
    const days = readSearchDays('Data;Cliques;Impressões;CTR\n02/01/2027;2;10;20%\n03/01/2027;3;10;30%');
    expect(searchTotals(days, '2027-01-01', '2027-01-02')).toEqual({ days: 1, clicks: 2, impressions: 10 });
    expect(searchTotals(days, '2026-12-01', '2026-12-31')).toBeNull();
    expect(readSearchDays('"Date","Clicks","Impressions"\n2027-01-02,2,10')).toEqual([days[0]]);
  });
  it('rejeita datas repetidas, erros de total e formato', () => {
    const header = 'Date,Clicks,Impressions\n';
    expect(() => readSearchDays(header + '2027-01-02,2,10\n2027-01-02,2,10')).toThrow();
    expect(() => readSearchDays(header + '2027-01-02,11,10')).toThrow();
    expect(() => readSearchDays(header + '2027-02-30,1,10')).toThrow();
    expect(() => readSearchDays('query,Clicks,Impressions\ntexto,1,10')).toThrow();
  });
});
