import { z } from 'zod';
import type { DigitalAsset } from '../digitalAssets';
import type { RuntimeHealth } from './contracts';

export const workspaceSchema = z
  .object({
    isolation: z.enum(['container', 'vm']),
    cpu: z.number().int().min(1).max(16),
    memoryMB: z.number().int().min(512).max(65536),
  })
  .strict();
export const workspaceDefaults = { isolation: 'container' as const, cpu: 1, memoryMB: 2048 };
export function workspaceManifest(orgId: string, brand: DigitalAsset) {
  if (brand.kind !== 'brand' || !brand.active || brand.archived || !brand.ownerNote?.trim() || !brand.workspace)
    return;
  const profile = workspaceSchema.safeParse(brand.workspace);
  if (!profile.success) return;
  return {
    version: 1,
    scope: { orgId, brandId: brand.id, revision: brand.revision },
    limits: profile.data,
    access: 'owner-only',
    network: 'private',
    lifecycle: 'on-demand',
    isolationRequired: ['files', 'session', 'credentials', 'profile', 'processes'],
    probes: ['cross-brand-denied', 'restore-tested', 'private-access'],
    heartbeat: { key: 'workspace_' + brand.id, version: String(brand.revision) },
  };
}
export function workspaceStatus(
  manifest: ReturnType<typeof workspaceManifest>,
  runtime?: RuntimeHealth | null,
) {
  if (!manifest) return 'Cadastro incompleto';
  const signal = runtime?.services?.[manifest.heartbeat.key];
  if (!signal) return 'Aguardando testes da VPS';
  if (signal.version !== manifest.heartbeat.version) return 'Revalidar após edição';
  if (signal.status === 'ready') return 'Testes confirmados pela VPS';
  return signal.status === 'error' ? 'Falha nos testes' : 'Testes pendentes';
}
