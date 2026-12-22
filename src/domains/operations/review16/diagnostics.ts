import { OPERATIONS_CONTRACT_VERSION, type Overview } from '@/shared/operations/contracts';
import { gatewayIsFresh } from '../operationsSync';

type State = 'Confirmado' | 'Pendente' | 'Revisar';
export function checks(data: Overview | null | undefined, stale: boolean, now: number) {
  const snapshot = stale ? null : data;
  const runtime = snapshot?.runtime;
  const fresh = runtime && runtime.lastSeenAtMs <= now && gatewayIsFresh(runtime, now);
  const enabled = snapshot?.connections.filter((c) => c.enabled) ?? [];
  const rows: { name: string; state: State }[] = [];
  const add = (name: string, pass: boolean | undefined | null) =>
    rows.push({ name, state: pass == null ? 'Pendente' : pass ? 'Confirmado' : 'Revisar' });
  add('Versão da API', snapshot && snapshot.server.contractVersion === OPERATIONS_CONTRACT_VERSION);
  add('Criptografia de credenciais', snapshot?.server.encryptionReady);
  add('Destinos permitidos', snapshot?.server.allowedHostsConfigured);
  add('Sinal da VPS nos últimos dois minutos', fresh);
  add(
    'Conexões habilitadas',
    !enabled.length
      ? null
      : enabled.some((c) => c.status === 'error')
        ? false
        : enabled.every((c) => c.status === 'connected') && fresh
          ? true
          : null,
  );
  for (const [id, label] of Object.entries({
    akita: 'AI Memory do Akita',
    hermes: 'Hermes',
    telegram: 'Telegram',
    stt: 'Transcrição',
    backup: 'Monitoramento de backup',
  })) {
    const status = fresh ? runtime.services?.[id]?.status : undefined;
    add(label, !status || status === 'unknown' ? null : status === 'ready');
  }
  return rows;
}
export async function compareCopies(a: File, b: File) {
  if (!a.size || !b.size || Math.max(a.size, b.size) > 32 * 1024 * 1024) throw Error();
  if (a.size !== b.size) return false;
  const left = new Uint8Array(await a.arrayBuffer());
  const right = new Uint8Array(await b.arrayBuffer());
  return left.every((value, i) => right[i] === value);
}
