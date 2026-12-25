import { describe, it, expect } from 'vitest';
import { assetInput } from '../digitalAssets';
import { workspaceManifest, workspaceDefaults, workspaceStatus } from './workspace21';
import { heartbeatSchema } from './contracts';
const brand = {
  ...assetInput.parse({
    name: 'Minha Marca',
    kind: 'brand',
    ownerNote: 'Responsável',
    notes: 'privado',
    workspace: workspaceDefaults,
    revision: 6,
  }),
  id: 'brand_01234567',
  createdAt: 5,
  updatedAt: 7,
};
describe('Isolamento por marca', () => {
  it('mantém as notas privadas fora do plano e identifica a revisão', () => {
    const plan = workspaceManifest('org', brand);
    expect(plan?.scope).toEqual({ orgId: 'org', brandId: brand.id, revision: 6 });
    expect(JSON.stringify(plan)).not.toMatch(/privado|Responsável/);
    expect(workspaceManifest('org', { ...brand, archived: true })).toBeUndefined();
    expect(workspaceManifest('org', { ...brand, ownerNote: '' })).toBeUndefined();
  });
  it('rejeita limites inválidos e perfis em outros ativos', () => {
    expect(assetInput.safeParse({ ...brand, kind: 'server' }).success).toBe(false);
    expect(assetInput.safeParse({ ...brand, workspace: { ...workspaceDefaults, cpu: 0 } }).success).toBe(false);
    expect(
      assetInput.safeParse({ ...brand, workspace: { ...workspaceDefaults, extra: 'invalid' } }).success,
    ).toBe(false);
  });
  it('aceita sinais somente da marca e da revisão correspondentes', () => {
    const plan = workspaceManifest('org', brand);
    const runtime = {
      ...heartbeatSchema.parse({
        workerId: 'worker01',
        version: '1',
        services: { workspace_brand_01234567: { status: 'ready', version: '6' } },
      }),
      lastSeenAtMs: Date.now(),
    };
    expect(workspaceStatus(plan, runtime)).toMatch(/confirmados/);
    expect(workspaceStatus(workspaceManifest('org', { ...brand, revision: 7 }), runtime)).toMatch(/Revalidar/);
    expect(workspaceStatus(workspaceManifest('org', { ...brand, id: 'brand_11234567' }), runtime)).toMatch(
      /Aguardando/,
    );
    expect(workspaceStatus(plan, null)).toMatch(/Aguardando/);
  });
});
