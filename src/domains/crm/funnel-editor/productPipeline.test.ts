import { describe, expect, it } from 'vitest';
import { executionInputSchema } from '@/shared/operations/contracts';
import type { FunnelBlueprint } from '@/types';
import {
  done,
  isPipeline,
  productPipeline,
  prerequisites,
  productionOf,
  safeFile,
  stageRequest,
  type PipelineNode,
} from './productPipeline';

function launch(): FunnelBlueprint {
  return {
    ...productPipeline('Amostra', 'Briefing', 'physical', 'idea-1'),
    id: 'first',
    orgId: 'org',
    status: 'building',
  };
}

describe('produção no Arquiteto', () => {
  it('preserva a ideia de origem, categoria e os doze blocos editáveis', () => {
    const plan = launch();
    expect(isPipeline(plan)).toBe(true);
    expect(plan.nodes).toHaveLength(12);
    expect(plan.connections).toHaveLength(11);
    expect(plan.nodes.find((n) => n.type === 'offer')?.productCategory).toBe('physical');
    expect(productionOf(plan.nodes[0]).ideaId).toBe('idea-1');
    expect(plan.nodes.every((n) => !done(n))).toBe(true);
    expect(prerequisites(plan, plan.nodes[0].id)).toEqual([]);
    expect(prerequisites(plan, plan.nodes[1].id)).toEqual([plan.nodes[0]]);
  });
  it('bloqueia delegação antes das entregas e mantém uma chave por etapa e funil', () => {
    const plan = launch();
    const node: PipelineNode = {
      ...plan.nodes[1],
      production: { ...productionOf(plan.nodes[1]), agentId: 'davinci' },
    };
    expect(() => stageRequest(plan, node, false)).toThrow();
    plan.nodes[0].status = 'ready';
    const request = stageRequest(plan, node, false);
    expect(executionInputSchema.safeParse(request).success).toBe(true);
    expect(request.instructions).toContain('Briefing');
    expect(stageRequest(plan, node, false).requestKey).toBe(request.requestKey);
    expect(stageRequest({ ...plan, id: 'variant' }, node, false).requestKey).not.toBe(request.requestKey);
    expect(() => stageRequest(plan, { ...node, status: 'live' }, false)).toThrow();
  });
  it('ignora retornos explícitos e rejeita links inseguros', () => {
    const plan = launch();
    plan.connections[0].intent = 'loop';
    expect(prerequisites(plan, plan.nodes[1].id)).toEqual([]);
    expect(safeFile('https://example.com/doc')).toBe(true);
    for (const link of ['texto', 'javascript:void(0)', 'https://name:pwd@example.org', 'http://example.com'])
      expect(safeFile(link)).toBe(false);
  });
});
