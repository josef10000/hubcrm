import { describe, it, expect } from 'vitest';
import { newStep, scenario, seed, simulate, validate } from './model';
const campaigns = new Map([['welcome', 'Oferta']]);
function example(label = 'Boas-vindas') {
  return seed(label).map((node) => (node.kind === 'E-mail' ? { ...node, value: 'welcome' } : node));
}
describe('Jornadas de e-mail', () => {
  it('impede ciclos mesmo por um ramo não selecionado', () => {
    const nodes = example('Carrinho abandonado');
    nodes[2].next = '3';
    expect(() => simulate(nodes, scenario, campaigns)).toThrow(/Ciclo/);
  });
  it('exige saídas conectadas e campanhas da marca', () => {
    const nodes = example();
    expect(validate(nodes, [])).toContain('campanha');
    nodes[1].next = 'missing';
    expect(validate(nodes, ['welcome'])).toContain('Conecte');
  });
  it('não oferece novamente após a compra', () => {
    const nodes = example('Carrinho abandonado');
    expect(simulate(nodes, scenario, campaigns).join()).toContain('+2 h · E-mail');
    expect(simulate(nodes, { ...scenario, answers: ['4'] }, campaigns).join()).not.toContain('E-mail');
  });
  it('revê consentimento depois da espera e respeita o limite', () => {
    const nodes = example('Carrinho abandonado');
    expect(simulate(nodes, { ...scenario, revoked: true }, campaigns).join()).toContain('bloqueado');
    expect(simulate(nodes, { ...scenario, limit: 0 }, campaigns).join()).toContain('Limite atingido');
  });
  it('impede duplicidade de campanha', () => {
    const nodes = example();
    nodes[1].next = 'dup';
    nodes.splice(2, 0, { ...newStep('dup', 'E-mail', '5'), value: 'welcome' });
    expect(simulate(nodes, scenario, campaigns).join()).toContain('Campanha repetida');
  });
});
