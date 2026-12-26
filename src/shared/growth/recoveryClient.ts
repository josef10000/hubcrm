import { toast } from 'sonner';
import { SUPER_ADMIN_EMAIL } from '../../../shared/constants';
import { auth } from '@/lib/firebase';
import { growthRequest } from './growthApi';
import type { Kind } from '../recovery15';

export function recoveryRequest<T>(
  org: string,
  scope: 'appearance' | 'org' | 'finance',
  input: Record<string, unknown>,
) {
  const user = auth.currentUser;
  const owner = user?.emailVerified && user.email === SUPER_ADMIN_EMAIL;
  return growthRequest<T>(org, owner && scope === 'org' ? 'recovery' : 'recovery-member', {
    ...input,
    scope,
  });
}

export async function moveToTrash(org: string, kind: Kind, id: string, version?: number) {
  const user = auth.currentUser;
  if (!user) throw new Error('Entre novamente para continuar.');
  const finance = kind === 'tools' || kind === 'assets' || kind === 'planning';
  if ((finance || kind === 'notes') && org !== user.uid) throw Error('Conta financeira alterada.');
  const scope = finance ? 'finance' : kind === 'appearance' || kind === 'notes' ? 'appearance' : 'org';
  const { key } = await recoveryRequest<{ key: string }>(org, scope, { action: 'move', kind, id, version });
  if (!key) throw new Error('Movimentação não confirmada.');
  if (finance || scope === 'appearance' || (user.emailVerified && user.email === SUPER_ADMIN_EMAIL)) {
    toast.success('Registro enviado à lixeira.', {
      duration: 7000,
      action: {
        label: 'Desfazer',
        onClick: () => {
          if (auth.currentUser?.uid !== user.uid) return;
          void recoveryRequest(org, scope, { action: 'restore', key })
            .then(() => toast.success('Registro restaurado. Reabra a lista para atualizar.'))
            .catch((error: unknown) =>
              toast.error(error instanceof Error ? error.message : 'Não foi possível restaurar.'),
            );
        },
      },
    });
  }
}
