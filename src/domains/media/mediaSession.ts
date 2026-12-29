import { auth } from '@/lib/authClient';

type Session = { getIdToken(force?: boolean): Promise<string> };
const refreshes = new WeakMap<Session, Promise<string>>();
function renew(user: Session) {
  const active = refreshes.get(user);
  if (active) return active;
  const pending = user.getIdToken(true).finally(() => refreshes.delete(user));
  refreshes.set(user, pending);
  return pending;
}

// Authentication failures are returned before an operation is dispatched.
// Never retry a mutation after an ambiguous timeout or network failure.
export async function request<T>(op: string, data?: object): Promise<T> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw Error('Entre novamente no Hub Central.');
  const read = !data || ['page150','report151'].includes(String((data as { action?: string }).action));
  let token = await user.getIdToken();
  let refreshed = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (auth.currentUser !== user) throw Error('A conta do Hub mudou.');
    const headers: Record<string,string> = { 'X-Hub-Token': token };
    if (data) Object.assign(headers, { 'Content-Type': 'application/json', 'X-Cinema': '1' });
    const res = await fetch('/media-access/cinema/' + op, {
      redirect: 'error', credentials: 'omit', cache: 'no-store', headers,
      method: data ? 'POST' : 'GET', body: data ? JSON.stringify(data) : undefined,
    });
    if (auth.currentUser !== user) throw Error('A conta do Hub mudou.');
    const json = await res.json().catch(() => null);
    if (res.ok && json) return json;
    const expired = res.status === 401 || (res.status === 403 && json?.error === 'Sessão do proprietário não confirmada');
    if (expired && !refreshed && attempt < 2) {
      refreshed = true;
      token = await renew(user);
      continue;
    }
    if (read && [502,503,504].includes(res.status) && attempt < 2) {
      await new Promise(resolve => setTimeout(resolve, 750 * (attempt + 1)));
      continue;
    }
    if (expired) throw Error('A sessão do Hub Central expirou. Entre novamente no Hub.');
    if (res.status === 429) throw Error('Limite de consultas atingido. Aguarde um minuto.');
    throw Error(json?.error || 'Serviço de mídia indisponível. Tente novamente em instantes.');
  }
  throw Error('Serviço de mídia indisponível.');
}
