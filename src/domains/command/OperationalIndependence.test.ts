import { describe, expect, it } from 'vitest';
import { autonomySample } from './OperationalIndependence';
import type { Run } from '@/shared/automation';
const base = { id: 'r', event: '', index: 1, createdAt: 0, nextAt: 0, attempts: 0, error: '', log: [], flow: { id: 'f', name: 'Follow-up', trigger: 'orders' as const, enabled: true, steps: [{ kind: 'task' as const, text: 'Criar tarefa', agentId: '' }], revision: 1 } };
describe('autonomia observada', () => {
  it('conta apenas execuções automáticas encerradas e sem etapa de aprovação', () => {
    const rows = [
      { ...base, id: 'a', status: 'completed' as const },
      { ...base, id: 'b', status: 'failed' as const },
      { ...base, id: 'c', status: 'completed' as const, flow: { ...base.flow, steps: [{ kind: 'approval' as const, text: 'Revisar', agentId: '' }] } },
      { ...base, id: 'd', status: 'running' as const },
      { ...base, id: 'e', status: 'completed' as const, flow: { ...base.flow, trigger: 'manual' as const } },
    ] as Run[];
    expect(autonomySample(rows)).toEqual({ total: 3, completed: 2, withoutApproval: 1, share: 1/3 });
    expect(autonomySample([]).share).toBeNull();
  });
});
